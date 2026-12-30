-- Install the lookup without assigning a new admin. Keep personal email
-- addresses out of the website. The last query should show one assigned user.
begin;

create schema if not exists private;
create table if not exists private.site_admin (
  slot integer primary key default 1 check (slot = 1),
  user_id uuid not null references auth.users(id) on delete cascade
);
alter table private.site_admin enable row level security;
revoke all on private.site_admin from public, anon, authenticated;

-- Only the signed-in user's own status is available to the header.
create or replace function private.is_site_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from private.site_admin where user_id = auth.uid()
  );
$$;

-- Bind the private function at creation time. API callers don't need
-- schema access or permission to read the admin table.
create or replace function public.is_site_admin()
returns boolean
language sql stable security invoker set search_path = ''
return private.is_site_admin();

revoke all on function private.is_site_admin(), public.is_site_admin() from public, anon;
grant execute on function private.is_site_admin(), public.is_site_admin() to authenticated;

notify pgrst, 'reload schema';
commit;

select count(*) as assigned_admins,
       has_function_privilege('authenticated', 'public.is_site_admin()', 'execute') as lookup_ready
from private.site_admin;
