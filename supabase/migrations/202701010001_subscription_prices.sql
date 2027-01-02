-- Run in the Supabase SQL Editor after 202612290002_admin_label.sql.
-- Each plan has two USD prices in cents. Rerunning preserves saved prices.
begin;

create table if not exists public.subscription_prices (
  plan text primary key check (plan in ('crayon', 'launcher')),
  monthly_cents integer not null check (monthly_cents between 0 and 99999999),
  yearly_cents integer not null check (yearly_cents between 0 and 99999999)
);

insert into public.subscription_prices (plan, monthly_cents, yearly_cents)
values ('crayon', 500, 2500), ('launcher', 1500, 7500)
on conflict (plan) do nothing;

alter table public.subscription_prices enable row level security;
revoke all on public.subscription_prices from public, anon, authenticated;
grant select on public.subscription_prices to anon, authenticated;
grant update (monthly_cents, yearly_cents) on public.subscription_prices to authenticated;

drop policy if exists "Read subscription prices" on public.subscription_prices;
create policy "Read subscription prices" on public.subscription_prices
  for select to anon, authenticated using (true);

drop policy if exists "Admin updates subscription prices" on public.subscription_prices;
create policy "Admin updates subscription prices" on public.subscription_prices
  for update to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

notify pgrst, 'reload schema';
commit;

select plan, monthly_cents, yearly_cents from public.subscription_prices order by plan;
