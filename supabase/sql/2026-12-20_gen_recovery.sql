-- AI jobs that get stuck: automatic retries, a step-by-step log («terminal»), alerts and refunds (session 33).
alter table public.gen_orders
  add column if not exists next_at timestamptz,
  add column if not exists rounds int not null default 0,
  add column if not exists chain_pos int not null default 0,
  add column if not exists cur_model text,
  add column if not exists warned_at timestamptz,
  add column if not exists alerted_at timestamptz,
  add column if not exists refund_due boolean not null default false,
  add column if not exists refunded_at timestamptz,
  add column if not exists resolved_at timestamptz;

create index if not exists gen_orders_due on public.gen_orders (status, next_at) where status in ('retry', 'generating', 'paid');

-- The log of every AI job: reports (job gen:<product>, order_id set) and deep readings (job deep:<kind>).
create table if not exists public.gen_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  order_id uuid references public.gen_orders(id) on delete cascade,
  job text not null,
  level text not null default 'info' check (level in ('info', 'ok', 'warn', 'error')),
  step text not null,
  model text,
  ms int,
  msg text,
  detail jsonb
);
create index if not exists gen_events_order on public.gen_events (order_id, at);
create index if not exists gen_events_at on public.gen_events (at desc);
alter table public.gen_events enable row level security;
drop policy if exists gen_events_staff on public.gen_events;
create policy gen_events_staff on public.gen_events for select to authenticated using (public.is_staff());

-- Who gets the alerts when Admin sets no e-mails: every admin. Service only.
create or replace function public.gen_admin_targets()
returns table (user_id uuid, email text)
language sql security definer set search_path = public, pg_temp as $$
  select p.id, u.email::text from profiles p join auth.users u on u.id = p.id where p.role = 'admin' and u.email is not null
$$;
revoke all on function public.gen_admin_targets() from public, anon, authenticated;
grant execute on function public.gen_admin_targets() to service_role;

-- Refund of a report: Venus Point go back at once; money is marked «to refund» for the house (bank transfer, BLIK).
create or replace function public.gen_refund(p_id uuid, p_auto boolean default false)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare o gen_orders; bal int;
begin
  if p_auto then
    if coalesce(auth.role(), '') <> 'service_role' then raise exception 'forbidden'; end if;
  elsif not public.is_staff() then raise exception 'forbidden'; end if;
  select * into o from gen_orders where id = p_id for update;
  if not found then raise exception 'order'; end if;
  if o.status = 'refunded' then return jsonb_build_object('ok', true, 'kind', 'already'); end if;
  if o.method = 'credits' and o.credits > 0 and o.user_id is not null then
    update app_profiles set credits = credits + o.credits, updated_at = now() where id = o.user_id returning credits into bal;
    if bal is not null then insert into app_ledger (user_id, delta, balance, reason, ref) values (o.user_id, o.credits, bal, 'refund', 'gen:' || o.id || ':refund'); end if;
    update gen_orders set status = 'refunded', refund_due = false, refunded_at = now(), updated_at = now() where id = p_id;
    return jsonb_build_object('ok', true, 'kind', 'credits', 'credits', o.credits);
  elsif o.method in ('transfer', 'blik') and o.price > 0 then
    if p_auto then
      update gen_orders set refund_due = true, updated_at = now() where id = p_id;
      return jsonb_build_object('ok', true, 'kind', 'money_due');
    end if;
    update gen_orders set status = 'refunded', refund_due = false, refunded_at = now(), updated_at = now() where id = p_id;
    return jsonb_build_object('ok', true, 'kind', 'money');
  end if;
  update gen_orders set status = 'refunded', refund_due = false, refunded_at = now(), updated_at = now() where id = p_id;
  return jsonb_build_object('ok', true, 'kind', 'none');
end $$;
revoke all on function public.gen_refund(uuid, boolean) from public, anon;
grant execute on function public.gen_refund(uuid, boolean) to authenticated, service_role;

-- The staff status switch knows «retry» and refunds through gen_refund.
create or replace function public.gen_set_status(p_id uuid, p_status text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_staff() then raise exception 'forbidden'; end if;
  if p_status not in ('pending', 'paid', 'cancelled', 'refunded', 'failed', 'retry') then raise exception 'status'; end if;
  if p_status = 'refunded' then return public.gen_refund(p_id, false); end if;
  update gen_orders set status = p_status,
    paid_at = case when p_status = 'paid' then coalesce(paid_at, now()) else paid_at end,
    next_at = case when p_status = 'retry' then now() else next_at end,
    rounds = case when p_status = 'retry' then 0 else rounds end,
    resolved_at = case when p_status in ('cancelled', 'failed') then coalesce(resolved_at, now()) else resolved_at end,
    updated_at = now() where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

-- Every minute the database wakes the writer when something is due (retries, stopped writers, paid but never started).
select cron.unschedule('hov-gen-sweep') where exists (select 1 from cron.job where jobname = 'hov-gen-sweep');
select cron.schedule('hov-gen-sweep', '* * * * *', $cron$
  select net.http_post(url := 'https://kwtphyuywrnlxulanqsd.supabase.co/functions/v1/hov-gen',
    headers := jsonb_build_object('Content-Type','application/json','x-hov-key', public.mail_secret('hov_mail_key')),
    body := '{"op":"sweep"}'::jsonb, timeout_milliseconds := 20000)
  where exists (select 1 from public.gen_orders where (status = 'retry' and coalesce(next_at, now()) <= now())
    or (status = 'generating' and updated_at < now() - interval '4 minutes')
    or (status = 'paid' and coalesce(paid_at, created_at) < now() - interval '2 minutes'))
$cron$);

-- The status «retry» (applied as migration gen_status_retry).
alter table public.gen_orders drop constraint if exists gen_orders_status_check;
alter table public.gen_orders add constraint gen_orders_status_check check (status in ('pending', 'paid', 'generating', 'retry', 'ready', 'failed', 'cancelled', 'refunded'));
