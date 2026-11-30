-- 2단계 인증: 백업 코드 + 이메일 코드 (Taloric 로그인 인증에서 사용)
-- 켜져 있으면 그 방법으로, 꺼져 있으면 기존대로 chat(업데이트 소식)으로 인증해요.

alter table public.ff_tal_codes add column if not exists kind text not null default 'chat';

create table if not exists public.ff_mfa(
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  email_ok boolean not null default false,
  backup_on boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.ff_mfa enable row level security;
revoke all on public.ff_mfa from anon, authenticated;

create table if not exists public.ff_mfa_backup(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  code_hash text not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.ff_mfa_backup enable row level security;
revoke all on public.ff_mfa_backup from anon, authenticated;
create index if not exists ff_mfa_backup_user on public.ff_mfa_backup(user_id);

create table if not exists public.ff_mfa_fail(
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now()
);
alter table public.ff_mfa_fail enable row level security;
revoke all on public.ff_mfa_fail from anon, authenticated;
create index if not exists ff_mfa_fail_user on public.ff_mfa_fail(user_id, at desc);

-- 내 2단계 인증 상태 (이메일은 가려서)
create or replace function public.ff_mfa_status() returns jsonb
language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); r public.ff_mfa%rowtype; left_n int;
begin
  if me is null then raise exception 'login'; end if;
  select * into r from public.ff_mfa where user_id=me;
  select count(*) into left_n from public.ff_mfa_backup where user_id=me and used_at is null;
  return jsonb_build_object(
    'email', case when r.email is null then null else regexp_replace(r.email,'^(.).*(@.*)$','\1***\2') end,
    'email_ok', coalesce(r.email_ok,false),
    'backup_on', coalesce(r.backup_on,false),
    'backup_left', case when coalesce(r.backup_on,false) then left_n else 0 end,
    'enabled', coalesce(r.email_ok,false) or coalesce(r.backup_on,false));
end $$;

-- 로그인 인증 방법: 켜져 있으면 'mfa', 아니면 'chat'
create or replace function public.ff_tal_method() returns text
language plpgsql stable security definer set search_path=public as $$
declare me uuid := auth.uid();
begin
  if me is not null and exists(select 1 from public.ff_mfa where user_id=me and (email_ok or backup_on)) then return 'mfa'; end if;
  return 'chat';
end $$;

create or replace function public.ff_tal_methods() returns jsonb
language plpgsql stable security definer set search_path=public as $$
declare me uuid := auth.uid(); r public.ff_mfa%rowtype;
begin
  if me is null then raise exception 'login'; end if;
  select * into r from public.ff_mfa where user_id=me;
  if r.user_id is null or not (r.email_ok or r.backup_on) then return jsonb_build_object('mode','chat'); end if;
  return jsonb_build_object('mode','mfa','email', case when r.email_ok then regexp_replace(r.email,'^(.).*(@.*)$','\1***\2') else null end,'backup', r.backup_on);
end $$;

-- 코드 하나를 확인하고 쓴 걸로 표시 (설정 화면용). 내부 전용
create or replace function public.ff_mfa_code_ok(u uuid, c text, hst text) returns boolean
language plpgsql security definer set search_path=public as $$
declare r public.ff_tal_codes%rowtype;
begin
  select * into r from public.ff_tal_codes where user_id=u and host=hst and not used and verified_at is null order by created_at desc limit 1 for update;
  if not found then raise exception 'nocode'; end if;
  if r.expires_at < now() then raise exception 'expired'; end if;
  if r.tries >= 5 then raise exception 'locked'; end if;
  update public.ff_tal_codes set tries=tries+1 where id=r.id;
  if c is null or c !~ '^[0-9]{6}$' then return false; end if;
  if encode(sha256(convert_to(r.id::text||c,'UTF8')),'hex') = r.code_hash then
    update public.ff_tal_codes set used=true, verified_at=now() where id=r.id;
    return true;
  end if;
  return false;
end $$;
revoke all on function public.ff_mfa_code_ok(uuid,text,text) from public, anon, authenticated;

-- 백업 코드 하나 확인하고 쓴 걸로 표시. 내부 전용 (5번 틀리면 15분 잠금)
create or replace function public.ff_mfa_backup_ok(u uuid, c text) returns boolean
language plpgsql security definer set search_path=public as $$
declare n text := lower(regexp_replace(coalesce(c,''),'[^0-9a-fA-F]','','g')); hh text; k int;
begin
  if (select count(*) from public.ff_mfa_fail where user_id=u and at > now()-interval '15 minutes') >= 5 then raise exception 'locked'; end if;
  if length(n) <> 10 then insert into public.ff_mfa_fail(user_id) values (u); return false; end if;
  hh := encode(sha256(convert_to(u::text||':'||n,'UTF8')),'hex');
  update public.ff_mfa_backup set used_at=now() where id=(select id from public.ff_mfa_backup where user_id=u and used_at is null and code_hash=hh limit 1);
  get diagnostics k = row_count;
  if k = 0 then insert into public.ff_mfa_fail(user_id) values (u); return false; end if;
  return true;
end $$;
revoke all on function public.ff_mfa_backup_ok(uuid,text) from public, anon, authenticated;

-- 이미 켜져 있을 때 바꾸려면 증명이 필요해요: 이메일 코드(6자리) 또는 백업 코드
create or replace function public.ff_mfa_proof(u uuid, p text) returns boolean
language plpgsql security definer set search_path=public as $$
begin
  if p is null then return false; end if;
  if p ~ '^[0-9]{6}$' then return public.ff_mfa_code_ok(u, p, 'mfa:change'); end if;
  return public.ff_mfa_backup_ok(u, p);
end $$;
revoke all on function public.ff_mfa_proof(uuid,text) from public, anon, authenticated;

-- 이메일 주소 등록 (확인 전까지는 쓰지 않아요). 이미 이메일 인증이 켜져 있으면 먼저 증명이 필요해요
create or replace function public.ff_mfa_email_set(e text, proof text default null) returns boolean
language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); cur public.ff_mfa%rowtype; x text := lower(btrim(coalesce(e,'')));
begin
  if me is null then raise exception 'login'; end if;
  if x !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(x) > 200 then raise exception 'email'; end if;
  select * into cur from public.ff_mfa where user_id=me;
  if cur.user_id is not null and (cur.email_ok or cur.backup_on) then
    if not public.ff_mfa_proof(me, proof) then return false; end if;
  end if;
  insert into public.ff_mfa(user_id,email,email_ok) values (me,x,false)
    on conflict (user_id) do update set email=x, email_ok=false, updated_at=now();
  return true;
end $$;

-- 이메일로 받은 코드로 이메일 인증 켜기
create or replace function public.ff_mfa_email_confirm(c text) returns boolean
language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'login'; end if;
  if not public.ff_mfa_code_ok(me, c, 'mfa:enroll') then return false; end if;
  update public.ff_mfa set email_ok=true, updated_at=now() where user_id=me;
  return true;
end $$;

-- 백업 코드 10개 새로 만들기 (옛 코드는 모두 무효). 이미 켜져 있으면 증명 필요. 코드는 이때 한 번만 보여요
create or replace function public.ff_mfa_backup_make(proof text default null) returns jsonb
language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); cur public.ff_mfa%rowtype; out text[] := '{}'; i int; n text;
begin
  if me is null then raise exception 'login'; end if;
  select * into cur from public.ff_mfa where user_id=me;
  if cur.user_id is not null and (cur.email_ok or cur.backup_on) then
    if not public.ff_mfa_proof(me, proof) then return null; end if;
  end if;
  delete from public.ff_mfa_backup where user_id=me;
  for i in 1..10 loop
    n := left(replace(gen_random_uuid()::text,'-',''),10);
    out := out || (left(n,5)||'-'||right(n,5));
    insert into public.ff_mfa_backup(user_id,code_hash) values (me, encode(sha256(convert_to(me::text||':'||n,'UTF8')),'hex'));
  end loop;
  insert into public.ff_mfa(user_id,backup_on) values (me,true)
    on conflict (user_id) do update set backup_on=true, updated_at=now();
  return to_jsonb(out);
end $$;

-- 2단계 인증 모두 끄기 (증명 필요). 증명이 틀리면 false (예외로 던지면 틀린 횟수 기록이 되돌려져서 false로 돌려줘요)
create or replace function public.ff_mfa_disable(proof text) returns boolean
language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'login'; end if;
  if not exists(select 1 from public.ff_mfa where user_id=me and (email_ok or backup_on)) then return true; end if;
  if not public.ff_mfa_proof(me, proof) then return false; end if;
  delete from public.ff_mfa_backup where user_id=me;
  update public.ff_mfa set email=null, email_ok=false, backup_on=false, updated_at=now() where user_id=me;
  return true;
end $$;

-- 이메일 코드 만들기: 서버(edge function, service_role)만 부를 수 있어요. 코드 원문은 메일로만 나가요
create or replace function public.ff_mfa_issue(u uuid, p text, h text) returns jsonb
language plpgsql security definer set search_path=public as $$
declare r public.ff_mfa%rowtype; rid uuid := gen_random_uuid(); c text; hst text; ex timestamptz := now()+interval '5 minutes';
begin
  if p not in ('login','enroll','change') then raise exception 'purpose'; end if;
  select * into r from public.ff_mfa where user_id=u;
  if r.user_id is null or r.email is null then raise exception 'noemail'; end if;
  if p='enroll' and r.email_ok then raise exception 'noemail'; end if;
  if p<>'enroll' and not r.email_ok then raise exception 'noemail'; end if;
  if p='login' then
    if h not in ('taloric.frenchfries777.com','trlc.frenchfries777.com','frenchfries777mc.github.io') then raise exception 'host'; end if;
    hst := h;
  else hst := 'mfa:'||p; end if;
  if exists(select 1 from public.ff_tal_codes where user_id=u and kind='email' and created_at > now()-interval '30 seconds') then raise exception 'wait'; end if;
  if (select count(*) from public.ff_tal_codes where user_id=u and kind='email' and created_at > now()-interval '1 hour') >= 6 then raise exception 'limit'; end if;
  update public.ff_tal_codes set used=true where user_id=u and kind='email' and not used and host=hst;
  c := lpad(((('x'||left(replace(gen_random_uuid()::text,'-',''),8))::bit(32)::bigint) % 1000000)::text, 6, '0');
  insert into public.ff_tal_codes(id,user_id,host,code_hash,expires_at,kind)
    values (rid, u, hst, encode(sha256(convert_to(rid::text||c,'UTF8')),'hex'), ex, 'email');
  return jsonb_build_object('code', c, 'email', r.email, 'exp', ex);
end $$;
revoke all on function public.ff_mfa_issue(uuid,text,text) from public, anon, authenticated;
grant execute on function public.ff_mfa_issue(uuid,text,text) to service_role;

-- 로그인 코드 확인: chat 코드와 이메일 코드 둘 다 (설정용 mfa: 코드는 제외)
create or replace function public.ff_tal_check(c text) returns boolean
language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); r public.ff_tal_codes%rowtype;
begin
  if me is null then raise exception 'login'; end if;
  select * into r from public.ff_tal_codes where user_id=me and not used and verified_at is null and host not like 'mfa:%' and kind in ('chat','email') order by created_at desc limit 1 for update;
  if not found then raise exception 'nocode'; end if;
  if r.expires_at < now() then raise exception 'expired'; end if;
  if r.tries >= 5 then raise exception 'locked'; end if;
  update public.ff_tal_codes set tries=tries+1 where id=r.id;
  if c is null or c !~ '^[0-9]{6}$' then return false; end if;
  if encode(sha256(convert_to(r.id::text||c,'UTF8')),'hex') = r.code_hash then
    update public.ff_tal_codes set verified_at=now() where id=r.id;
    if r.msg_id is not null then update public.ffc_msgs set body='사용한 인증 코드예요' where id=r.msg_id; end if;
    return true;
  end if;
  return false;
end $$;

-- 로그인에서 백업 코드로 인증
create or replace function public.ff_tal_backup(c text, h text) returns boolean
language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'login'; end if;
  if h not in ('taloric.frenchfries777.com','trlc.frenchfries777.com','frenchfries777mc.github.io') then raise exception 'host'; end if;
  if not exists(select 1 from public.ff_mfa where user_id=me and backup_on) then raise exception 'method'; end if;
  if not public.ff_mfa_backup_ok(me, c) then return false; end if;
  insert into public.ff_tal_codes(user_id,host,code_hash,expires_at,verified_at,kind)
    values (me, h, '', now()+interval '5 minutes', now(), 'backup');
  return true;
end $$;

grant execute on function public.ff_mfa_status() to authenticated;
grant execute on function public.ff_tal_methods() to authenticated;
grant execute on function public.ff_mfa_email_set(text,text) to authenticated;
grant execute on function public.ff_mfa_email_confirm(text) to authenticated;
grant execute on function public.ff_mfa_backup_make(text) to authenticated;
grant execute on function public.ff_mfa_disable(text) to authenticated;
grant execute on function public.ff_tal_backup(text,text) to authenticated;
notify pgrst, 'reload schema';
