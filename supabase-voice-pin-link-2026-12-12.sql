-- 2026-12-12: 음성 메시지 · 대화방 고정 · 방장 전용 초대 링크
-- 1) 대화방 고정: 내 줄(ffc_members)에 고정한 시각을 적어요. 고치는 건 기존 정책(ffc_members_upd: 내 줄만)으로 돼요
alter table public.ffc_members add column if not exists pinned_at timestamptz;

-- 2) 음성 메시지: 메시지 종류 'voice'와 음성 파일 버킷(ffc-voice, 2MB, 내 폴더에만 올리기)
alter table public.ffc_msgs drop constraint if exists ffc_msgs_kind_check;
alter table public.ffc_msgs add constraint ffc_msgs_kind_check check (kind = any (array['text','sticker','result','ai','bet','bracket','image','sys','del','poll','voice']));
drop policy if exists ffc_msgs_ins on public.ffc_msgs;
create policy ffc_msgs_ins on public.ffc_msgs for insert to authenticated
  with check (user_id = auth.uid() and public.ffc_is_member(room_id) and kind = any (array['text','sticker','result','ai','image','voice']));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values ('ffc-voice','ffc-voice',true,2097152,array['audio/webm','audio/mp4','audio/ogg','audio/mpeg','audio/aac'])
  on conflict (id) do nothing;
drop policy if exists ffc_voice_add on storage.objects;
create policy ffc_voice_add on storage.objects for insert to authenticated
  with check (bucket_id = 'ffc-voice' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists ffc_voice_del on storage.objects;
create policy ffc_voice_del on storage.objects for delete to authenticated
  using (bucket_id = 'ffc-voice' and ((storage.foldername(name))[1] = auth.uid()::text or public.ff_is_admin()));

-- 3) 초대 링크: 그룹 방마다 링크 하나. 만들기·바꾸기·끄기는 방장만. 표는 함수로만 읽고 써요(정책 없음 = 직접 접근 불가)
create table if not exists public.ffc_links(
  room_id uuid primary key references public.ffc_rooms(id) on delete cascade,
  token text not null unique,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now());
alter table public.ffc_links enable row level security;

create or replace function public.ffc_link_get(rid uuid, renew boolean default false) returns text
language plpgsql security definer set search_path to 'public' as $$
declare me uuid:=auth.uid(); t text; begin
  if me is null or not exists(select 1 from public.ffc_rooms where id=rid and kind='group' and created_by=me) then raise exception 'owner only'; end if;
  if renew then delete from public.ffc_links where room_id=rid; end if;
  select token into t from public.ffc_links where room_id=rid;
  if t is null then t:=replace(gen_random_uuid()::text,'-',''); insert into public.ffc_links(room_id,token,created_by) values(rid,t,me); end if;
  return t;
end $$;

create or replace function public.ffc_link_off(rid uuid) returns void
language plpgsql security definer set search_path to 'public' as $$
declare me uuid:=auth.uid(); begin
  if me is null or not exists(select 1 from public.ffc_rooms where id=rid and kind='group' and created_by=me) then raise exception 'owner only'; end if;
  delete from public.ffc_links where room_id=rid;
end $$;

-- 링크를 연 사람에게 방 이름과 인원만 먼저 보여줘요 (들어갈지 고르기 전)
create or replace function public.ffc_link_peek(tok text) returns json
language plpgsql stable security definer set search_path to 'public' as $$
declare me uuid:=auth.uid(); rid uuid; nm text; n int; begin
  if me is null or tok is null or tok !~ '^[0-9a-f]{32}$' then return null; end if;
  select l.room_id, r.name into rid, nm from public.ffc_links l join public.ffc_rooms r on r.id=l.room_id where l.token=tok and r.kind='group';
  if rid is null then return null; end if;
  select count(*) into n from public.ffc_members where room_id=rid;
  return json_build_object('room',rid,'name',coalesce(nm,'그룹 채팅'),'members',n,
    'joined',exists(select 1 from public.ffc_members where room_id=rid and user_id=me),
    'banned',exists(select 1 from public.ffc_bans where room_id=rid and user_id=me));
end $$;

create or replace function public.ffc_link_join(tok text) returns uuid
language plpgsql security definer set search_path to 'public' as $$
declare me uuid:=auth.uid(); rid uuid; n int; begin
  if me is null then raise exception 'login'; end if;
  if tok is null or tok !~ '^[0-9a-f]{32}$' then raise exception 'bad link'; end if;
  select l.room_id into rid from public.ffc_links l join public.ffc_rooms r on r.id=l.room_id where l.token=tok and r.kind='group';
  if rid is null then raise exception 'bad link'; end if;
  if exists(select 1 from public.ffc_members where room_id=rid and user_id=me) then return rid; end if;
  if exists(select 1 from public.ffc_bans where room_id=rid and user_id=me) then raise exception 'banned'; end if;   -- 추방된 사람은 방장이 직접 다시 초대해야 해요
  select count(*) into n from public.ffc_members where room_id=rid; if n>=30 then raise exception 'full'; end if;
  insert into public.ffc_members(room_id,user_id) values(rid,me);
  insert into public.ffc_msgs(room_id,user_id,body,kind) values(rid,me,'초대 링크로 들어왔어요','sys');
  return rid;
end $$;

revoke all on function public.ffc_link_get(uuid,boolean), public.ffc_link_off(uuid), public.ffc_link_peek(text), public.ffc_link_join(text) from public, anon;
grant execute on function public.ffc_link_get(uuid,boolean), public.ffc_link_off(uuid), public.ffc_link_peek(text), public.ffc_link_join(text) to authenticated;
