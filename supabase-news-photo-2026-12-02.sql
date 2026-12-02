-- 업데이트 소식에 사진 붙이기 (최대 4장). 글 없이 사진만 보내도 돼요.
-- 기존 ff_news_post(msg) 는 그대로 두고, 사진을 받는 새 버전(msg, imgs)을 더해요.
-- 사진 주소는 ff-images 저장소 것만 받아요 (다른 주소는 조용히 버려요).
create or replace function public.ff_news_post(msg text, imgs text[]) returns int
language plpgsql security definer set search_path=public as $$
declare r record; n int := 0; u text; ok text[] := '{}'; b text := btrim(coalesce(msg,''));
begin
  if not (public.ff_is_admin() or public.ff_is_dev()) then raise exception 'forbidden'; end if;
  foreach u in array coalesce(imgs,'{}'::text[]) loop
    if u ~ '^https://kebsbuvuutilitwlvxzv\.supabase\.co/storage/v1/object/public/ff-images/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,80}$' then ok := ok || u; end if;
  end loop;
  ok := ok[1:4];
  if b = '' and coalesce(cardinality(ok),0) = 0 then raise exception 'empty'; end if;
  if b = '' then b := '(사진'||case when cardinality(ok) > 1 then ' '||cardinality(ok)||'장' else '' end||')'; end if;
  for r in select id from public.ffc_rooms where dm_key like 'news\_%' loop
    insert into public.ffc_msgs(room_id,user_id,kind,body,meta)
      values (r.id, public.ff_news_bot(), 'text', left(b,2000), case when coalesce(cardinality(ok),0) > 0 then jsonb_build_object('u', to_jsonb(ok)) else null end);
    n := n+1;
  end loop;
  return n;
end $$;
revoke all on function public.ff_news_post(text, text[]) from public, anon;
grant execute on function public.ff_news_post(text, text[]) to authenticated;
notify pgrst, 'reload schema';
