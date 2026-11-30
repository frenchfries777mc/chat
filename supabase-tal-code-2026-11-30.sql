-- Taloric 로그인: 업데이트 소식 채팅방으로 인증 코드 보내기 (6자리, 5분, 5번까지)
create table if not exists public.ff_tal_codes(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  host text not null,
  code_hash text not null,
  msg_id bigint,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  tries int not null default 0,
  verified_at timestamptz,
  used boolean not null default false
);
alter table public.ff_tal_codes enable row level security;
revoke all on public.ff_tal_codes from anon, authenticated;
create index if not exists ff_tal_codes_user on public.ff_tal_codes(user_id, created_at desc);

-- 인증 방법 자리: 지금은 모두 'chat'. 2단계 인증이 생기면 이 함수가 그 방법 이름을 돌려줘요.
create or replace function public.ff_tal_method() returns text language sql stable as $$ select 'chat'::text $$;

create or replace function public.ff_tal_send(h text) returns jsonb
language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); rid uuid := gen_random_uuid(); c text; room uuid; mid bigint; ex timestamptz := now()+interval '5 minutes';
begin
  if me is null then raise exception 'login'; end if;
  if h not in ('taloric.frenchfries777.com','trlc.frenchfries777.com','frenchfries777mc.github.io') then raise exception 'host'; end if;
  if public.ff_tal_method() <> 'chat' then raise exception 'method'; end if;
  if exists(select 1 from public.ff_tal_codes where user_id=me and created_at > now()-interval '30 seconds') then raise exception 'wait'; end if;
  if (select count(*) from public.ff_tal_codes where user_id=me and created_at > now()-interval '1 hour') >= 6 then raise exception 'limit'; end if;
  update public.ffc_msgs set body='만료된 인증 코드예요' where id in (select msg_id from public.ff_tal_codes where user_id=me and not used and msg_id is not null);
  update public.ff_tal_codes set used=true where user_id=me and not used;
  c := lpad(((('x'||left(replace(gen_random_uuid()::text,'-',''),8))::bit(32)::bigint) % 1000000)::text, 6, '0');
  room := public.ff_news_room_for(me);
  insert into public.ffc_msgs(room_id,user_id,kind,body)
    values (room, public.ff_news_bot(), 'text', left(h,60)||' 로그인 인증 코드: '||c||E'\n5분 안에 입력해 주세요. 본인이 한 로그인이 아니라면 무시하고, 코드를 남에게 알려 주지 마세요.')
    returning id into mid;
  insert into public.ff_tal_codes(id,user_id,host,code_hash,msg_id,expires_at)
    values (rid, me, h, encode(sha256(convert_to(rid::text||c,'UTF8')),'hex'), mid, ex);
  return jsonb_build_object('exp', ex);
end $$;

create or replace function public.ff_tal_check(c text) returns boolean
language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); r public.ff_tal_codes%rowtype;
begin
  if me is null then raise exception 'login'; end if;
  select * into r from public.ff_tal_codes where user_id=me and not used and verified_at is null order by created_at desc limit 1 for update;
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

-- 표를 내주기 직전에 서버(Edge Function)만 부르는 함수: 인증된 코드를 딱 한 번 소모해요
create or replace function public.ff_tal_consume(u uuid, h text) returns boolean
language plpgsql security definer set search_path=public as $$
declare n int;
begin
  update public.ff_tal_codes set used=true
   where user_id=u and host=h and verified_at is not null and not used and verified_at > now()-interval '2 minutes';
  get diagnostics n = row_count;
  return n > 0;
end $$;

revoke all on function public.ff_tal_method() from public, anon;
revoke all on function public.ff_tal_send(text) from public, anon;
revoke all on function public.ff_tal_check(text) from public, anon;
revoke all on function public.ff_tal_consume(uuid,text) from public, anon, authenticated;
grant execute on function public.ff_tal_method() to authenticated;
grant execute on function public.ff_tal_send(text) to authenticated;
grant execute on function public.ff_tal_check(text) to authenticated;
grant execute on function public.ff_tal_consume(uuid,text) to service_role;
