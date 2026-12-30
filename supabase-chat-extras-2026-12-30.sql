-- 말풍선 꾸미기(코인으로 사기) + 방 AI 캐릭터. 약속 카드는 SQL이 필요 없어요. 다시 실행해도 안전해요.

-- 1) 코인 기록 종류에 'bubble_fx' 추가 (기존 종류는 그대로)
do $$
declare d text;
begin
  select pg_get_constraintdef(oid) into d from pg_constraint
   where conrelid = 'public.ff_coin_log'::regclass and conname = 'ff_coin_log_reason_check';
  if d is not null and d not like '%bubble_fx%' then
    alter table public.ff_coin_log drop constraint ff_coin_log_reason_check;
    execute 'alter table public.ff_coin_log add constraint ff_coin_log_reason_check '
      || replace(d, ']', ', ''bubble_fx''::text]');
  end if;
end $$;

-- 2) 말풍선 꾸미기: 가진 것(own)과 쓰는 것(sel)
create table if not exists public.ffc_fx (
  user_id uuid primary key references auth.users(id) on delete cascade,
  own text[] not null default '{}',
  sel text
);
alter table public.ffc_fx enable row level security;
drop policy if exists ffc_fx_sel on public.ffc_fx;
create policy ffc_fx_sel on public.ffc_fx for select to authenticated using (user_id = auth.uid());

create or replace function public.ffc_fx_buy(p_fx text)
returns int language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); pr int; left_ int;
begin
  if uid is null then raise exception 'login required'; end if;
  pr := case p_fx when 'gold' then 50 when 'neon' then 100 when 'rainbow' then 150 when 'glit' then 150
                  when 'fire' then 200 when 'ice' then 100 when 'sakura' then 100 when 'star' then 120 else null end;
  if pr is null then raise exception 'bad fx'; end if;
  insert into public.ffc_fx (user_id) values (uid) on conflict do nothing;
  if exists (select 1 from public.ffc_fx where user_id = uid and p_fx = any(own)) then
    select coins into left_ from public.ff_coins where user_id = uid; return coalesce(left_, 0);
  end if;
  insert into public.ff_coins (user_id) values (uid) on conflict (user_id) do nothing;
  update public.ff_coins c set coins = c.coins - pr, updated_at = now()
   where c.user_id = uid and c.coins >= pr returning c.coins into left_;
  if not found then raise exception 'not enough coins'; end if;
  insert into public.ff_coin_log (user_id, delta, reason, game) values (uid, -pr, 'bubble_fx', 'chat');
  update public.ffc_fx set own = array_append(own, p_fx), sel = p_fx where user_id = uid;
  return left_;
end $$;
revoke all on function public.ffc_fx_buy(text) from public, anon;
grant execute on function public.ffc_fx_buy(text) to authenticated;

create or replace function public.ffc_fx_pick(p_fx text)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'login required'; end if;
  insert into public.ffc_fx (user_id) values (uid) on conflict do nothing;
  if coalesce(p_fx, '') = '' then update public.ffc_fx set sel = null where user_id = uid; return; end if;
  if not exists (select 1 from public.ffc_fx where user_id = uid and p_fx = any(own)) then raise exception 'not owned'; end if;
  update public.ffc_fx set sel = p_fx where user_id = uid;
end $$;
revoke all on function public.ffc_fx_pick(text) from public, anon;
grant execute on function public.ffc_fx_pick(text) to authenticated;

-- 가지지 않은 꾸미기를 메시지에 몰래 붙여도 저장할 때 지워요
create or replace function public.ffc_msg_fx_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.meta is not null and new.meta ? 'fx' then
    if not exists (select 1 from public.ffc_fx f where f.user_id = new.user_id and (new.meta->>'fx') = any(f.own)) then
      new.meta := new.meta - 'fx';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists ffc_msg_fx_guard on public.ffc_msgs;
create trigger ffc_msg_fx_guard before insert on public.ffc_msgs for each row execute function public.ffc_msg_fx_guard();

-- 3) 방 AI 캐릭터: 방마다 이름, 말투, 색 (이름이 비면 지워요). 1:1은 둘 다, 그룹은 방장만 바꿔요
alter table public.ffc_rooms add column if not exists persona jsonb;
create or replace function public.ffc_persona_set(rid uuid, nm text, st text, col text)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); rk text; owner_ uuid;
begin
  if uid is null then raise exception 'login required'; end if;
  if not public.ffc_is_member(rid) then raise exception 'not a member'; end if;
  select kind, created_by into rk, owner_ from public.ffc_rooms where id = rid;
  if rk = 'group' and owner_ is distinct from uid then raise exception 'owner only'; end if;
  nm := left(btrim(coalesce(nm, '')), 12);
  if char_length(nm) = 0 then update public.ffc_rooms set persona = null where id = rid; return; end if;
  if nm ~ '[\s@]' then raise exception 'bad name'; end if;
  if coalesce(col, '') !~ '^#[0-9a-f]{6}$' then col := '#8c9bff'; end if;
  update public.ffc_rooms set persona = jsonb_build_object('n', nm, 's', left(btrim(coalesce(st, '')), 120), 'c', col) where id = rid;
end $$;
revoke all on function public.ffc_persona_set(uuid, text, text, text) from public, anon;
grant execute on function public.ffc_persona_set(uuid, text, text, text) to authenticated;
