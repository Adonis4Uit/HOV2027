-- Applied on 22/12/2026 (session 39, evening): migrations team_reminders and house_requests_offer.
create table public.team_reminders (
  id uuid primary key default gen_random_uuid(),
  body text not null check (char_length(body) between 1 and 500),
  due date not null,
  customer_id uuid references public.profiles(id) on delete cascade,
  done_at timestamptz,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index team_reminders_open on public.team_reminders (due) where done_at is null;
create index team_reminders_customer on public.team_reminders (customer_id);
create index team_reminders_author on public.team_reminders (created_by);
alter table public.team_reminders enable row level security;
revoke all on public.team_reminders from anon;
grant select, insert, update, delete on public.team_reminders to authenticated;
create policy "staff manage reminders" on public.team_reminders for all to authenticated
  using ((select public.has_role(array['admin','shop_manager','moderator']::public.app_role[])))
  with check ((select public.has_role(array['admin','shop_manager','moderator']::public.app_role[])));

alter table public.house_requests drop constraint house_requests_kind_check;
alter table public.house_requests add constraint house_requests_kind_check check (kind = any (array['hunt'::text, 'tradein'::text, 'offer'::text]));
