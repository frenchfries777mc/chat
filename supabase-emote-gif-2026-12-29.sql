-- 이모티콘에 GIF 허용 (움직이는 그림, 100KB 안팎까지). PNG는 그대로예요. 다시 실행해도 안전해요.
alter table public.ffc_emotes drop constraint if exists ffc_emotes_img_check;
alter table public.ffc_emotes add constraint ffc_emotes_img_check
  check (img is null or (char_length(img) <= 40000 and img ~ '^data:image/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$')
                     or (char_length(img) <= 150000 and img ~ '^data:image/gif;base64,R0lGOD[A-Za-z0-9+/=]+$'));

create or replace function public.ffc_emote_create(p_name text, p_img text, p_price int, p_listed boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); nm text := left(btrim(coalesce(p_name, '')), 12); eid uuid;
begin
  if uid is null then raise exception 'login required'; end if;
  if char_length(nm) < 1 then raise exception 'name required'; end if;
  if p_img is null
     or not ((char_length(p_img) <= 40000 and p_img ~ '^data:image/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$')
          or (char_length(p_img) <= 150000 and p_img ~ '^data:image/gif;base64,R0lGOD[A-Za-z0-9+/=]+$')) then raise exception 'bad picture'; end if;
  if coalesce(p_price, 0) < 0 or coalesce(p_price, 0) > 10000 then raise exception 'bad price'; end if;
  if (select count(*) from public.ffc_emotes where owner = uid) >= 40 then raise exception 'too many'; end if;
  insert into public.ffc_emotes (owner, name, img, price, listed)
  values (uid, nm, p_img, coalesce(p_price, 0), coalesce(p_listed, false)) returning id into eid;
  insert into public.ffc_emote_own (user_id, emote_id) values (uid, eid) on conflict do nothing;
  return eid;
end $$;
revoke all on function public.ffc_emote_create(text, text, int, boolean) from public, anon;
grant execute on function public.ffc_emote_create(text, text, int, boolean) to authenticated;
