-- Run once in the drawing-intelligence project's Supabase SQL Editor.
-- Existing profile rows and the signup trigger are preserved.
begin;

alter table public.profiles
  add column if not exists avatar_path text
  constraint profiles_own_avatar_path check (
    avatar_path is null or avatar_path = '' or
    avatar_path ~ ('^' || id::text || '/[0-9a-f-]{36}\.jpg$')
  );

comment on column public.profiles.avatar_path is
  'Path in private profile-photos storage. NULL uses an available login provider photo. Empty hides that photo.';

alter table public.profiles enable row level security;
grant select (id, avatar_path) on public.profiles to authenticated;
drop policy if exists "Read own profile for avatar" on public.profiles;
create policy "Read own profile for avatar" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

-- Update just this field without giving the browser write access to email,
-- id, or created_at. A stale tab cannot replace a newer photo.
create or replace function public.set_profile_photo(p_user_id uuid, p_previous text, p_path text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.profiles
     set avatar_path = p_path
   where id = auth.uid() and id = p_user_id
     and avatar_path is not distinct from p_previous;
  return found;
end;
$$;
revoke all on function public.set_profile_photo(uuid, text, text) from public, anon;
grant execute on function public.set_profile_photo(uuid, text, text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-photos', 'profile-photos', false, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

do $$
begin
  if exists (select 1 from storage.buckets where id = 'profile-photos' and public) then
    raise exception 'The profile-photos bucket already exists and is public. Use a private bucket.';
  end if;
end;
$$;

-- Even if a different bucket has an overly broad policy, keep this one private.
drop policy if exists "Isolate profile photos" on storage.objects;
create policy "Isolate profile photos" on storage.objects as restrictive
  for all to public
  using (bucket_id <> 'profile-photos' or (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id <> 'profile-photos' or (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Read own profile photos" on storage.objects;
create policy "Read own profile photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Insert own profile photos" on storage.objects;
create policy "Insert own profile photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'profile-photos' and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}\.jpg$'));

drop policy if exists "Remove own profile photos" on storage.objects;
create policy "Remove own profile photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
