-- Change log of the dashboard, with undo, and the health of the site (22/12/2026). Additive: no existing table or row is changed.
create table public.admin_changes (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid default auth.uid() references public.profiles(id) on delete set null,
  tbl text not null,
  row_key text not null,
  op text not null check (op in ('insert','update','delete')),
  before jsonb,
  after jsonb,
  undone_at timestamptz
);
create index admin_changes_at on public.admin_changes (at desc);
create index admin_changes_user on public.admin_changes (user_id);
alter table public.admin_changes enable row level security;
create policy "changes: admins read" on public.admin_changes for select to authenticated using ((select public.is_admin()));
revoke all on public.admin_changes from anon, authenticated;
grant select on public.admin_changes to authenticated;

-- Writes one line for every change made by the team. It keeps only the columns that changed and it can never stop a save.
create or replace function public.log_admin_change() returns trigger language plpgsql security definer set search_path to '' as $$
declare
  o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  r jsonb := coalesce(n, o);
  k text; col text;
begin
  begin
    if auth.uid() is null or not public.is_staff() then return null; end if;
    select string_agg(r->>x, ' · ' order by ord) into k from unnest(tg_argv) with ordinality a(x, ord);
    if tg_op = 'UPDATE' then
      for col in select jsonb_object_keys(n) loop
        if (o->col) is not distinct from (n->col) or col = 'updated_at' then o := o - col; n := n - col; end if;
      end loop;
      if n = '{}'::jsonb then return null; end if;
    end if;
    insert into public.admin_changes (user_id, tbl, row_key, op, before, after) values (auth.uid(), tg_table_name, coalesce(k, '?'), lower(tg_op), o, n);
  exception when others then
    raise warning 'admin change not logged: %', sqlerrm;
  end;
  return null;
end $$;
revoke all on function public.log_admin_change() from public, anon, authenticated;

create trigger zz_log_changes after insert or update or delete on public.site_settings for each row execute function public.log_admin_change('key');
create trigger zz_log_changes after insert or update or delete on public.site_content for each row execute function public.log_admin_change('key');
create trigger zz_log_changes after insert or update or delete on public.site_media for each row execute function public.log_admin_change('key');
create trigger zz_log_changes after insert or update or delete on public.site_messages for each row execute function public.log_admin_change('locale', 'key');
create trigger zz_log_changes after insert or update or delete on public.site_pages for each row execute function public.log_admin_change('slug');
create trigger zz_log_changes after insert or update or delete on public.product_categories for each row execute function public.log_admin_change('slug');
create trigger zz_log_changes after insert or update or delete on public.tarot_decks for each row execute function public.log_admin_change('slug');
create trigger zz_log_changes after insert or update or delete on public.articles for each row execute function public.log_admin_change('id');
create trigger zz_log_changes after insert or update or delete on public.products for each row execute function public.log_admin_change('id');

-- Puts back what a change had replaced: only the columns of that change, only for admins. It answers 'changed' when somebody has
-- touched the same thing since (unless p_force). The state of a piece (available, reserved, sold) is never put back: orders decide it.
create or replace function public.admin_undo_change(p_id bigint, p_force boolean default false) returns text language plpgsql security definer set search_path to '' as $$
declare
  c public.admin_changes; keys text[]; vals text[]; w text; cols text; cur jsonb; b jsonb; a jsonb; col text; hit int;
begin
  if not public.is_admin() then return 'forbidden'; end if;
  select * into c from public.admin_changes where id = p_id for update;
  if not found then return 'missing'; end if;
  if c.undone_at is not null then return 'done'; end if;
  if c.op = 'insert' then return 'insert'; end if;
  keys := case c.tbl when 'site_settings' then array['key'] when 'site_content' then array['key'] when 'site_media' then array['key'] when 'site_messages' then array['locale','key']
    when 'site_pages' then array['slug'] when 'product_categories' then array['slug'] when 'tarot_decks' then array['slug'] when 'articles' then array['id'] when 'products' then array['id'] end;
  if keys is null then return 'table'; end if;
  vals := string_to_array(c.row_key, ' · ');
  if array_length(keys, 1) = 2 then vals := array[vals[1], substr(c.row_key, length(vals[1]) + 4)]; else vals := array[c.row_key]; end if;
  select string_agg(format('t.%I::text = %L', keys[i], vals[i]), ' and ') into w from generate_subscripts(keys, 1) i;
  execute format('select to_jsonb(t) from public.%I t where %s', c.tbl, w) into cur;
  if c.op = 'delete' then
    if cur is not null then return 'changed'; end if;
    execute format('insert into public.%I select (jsonb_populate_record(null::public.%I, $1)).*', c.tbl, c.tbl) using c.before;
  else
    if cur is null then return 'gone'; end if;
    b := c.before; a := c.after;
    if c.tbl = 'products' then b := b - 'status'; a := a - 'status'; end if;
    if b = '{}'::jsonb then return 'state'; end if;
    if not p_force then
      for col in select jsonb_object_keys(b) loop if (cur->col) is distinct from (a->col) then return 'changed'; end if; end loop;
    end if;
    select string_agg(format('%I = r.%I', x, x), ', ') into cols from jsonb_object_keys(b) x;
    execute format('update public.%I t set %s from jsonb_populate_record(null::public.%I, $1) r where %s', c.tbl, cols, c.tbl, w) using b;
    get diagnostics hit = row_count;
    if hit = 0 then return 'gone'; end if;
  end if;
  update public.admin_changes set undone_at = now() where id = p_id;
  return 'ok';
end $$;
revoke all on function public.admin_undo_change(bigint, boolean) from public, anon;
grant execute on function public.admin_undo_change(bigint, boolean) to authenticated;

-- The numbers of «Health of the site», only for admins.
create or replace function public.admin_health() returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  if not public.is_admin() then return null; end if;
  return jsonb_build_object(
    'db', pg_database_size(current_database()),
    'storage', (select coalesce(jsonb_object_agg(bucket_id, s), '{}') from (select bucket_id, jsonb_build_object('n', count(*), 'bytes', coalesce(sum((metadata->>'size')::bigint), 0)) s from storage.objects group by bucket_id) x),
    'errors_day', (select count(*) from public.client_errors where at > now() - interval '1 day'),
    'errors_week', (select count(*) from public.client_errors where at > now() - interval '7 days'),
    'errors_top', (select coalesce(jsonb_agg(x order by x.last desc), '[]') from (select path, left(message, 160) message, count(*) n, max(at) last from public.client_errors where at > now() - interval '7 days' group by path, left(message, 160) order by max(at) desc limit 8) x),
    'mail_sent', (select count(*) from public.email_log where created_at > now() - interval '7 days' and status <> 'error'),
    'mail_failed', (select count(*) from public.email_log where created_at > now() - interval '7 days' and status = 'error'),
    'mail_last', (select left(error, 200) from public.email_log where status = 'error' and created_at > now() - interval '7 days' order by created_at desc limit 1),
    'reports_wait', (select count(*) from public.gen_orders where status in ('paid', 'generating', 'retry') and created_at < now() - interval '30 minutes'),
    'reports_failed', (select count(*) from public.gen_orders where status in ('failed', 'error') and created_at > now() - interval '7 days'),
    'fx_at', (select updated_at from public.site_settings where key = 'fx'),
    'jobs', (select coalesce(jsonb_agg(jsonb_build_object('name', j.jobname, 'schedule', j.schedule, 'active', j.active, 'last', d.start_time, 'status', d.status, 'failed', coalesce(f.n, 0)) order by j.jobname), '[]')
      from cron.job j
      left join lateral (select start_time, status from cron.job_run_details r where r.jobid = j.jobid order by r.runid desc limit 1) d on true
      left join lateral (select count(*) n from cron.job_run_details r where r.jobid = j.jobid and r.status = 'failed' and r.start_time > now() - interval '1 day') f on true)
  );
end $$;
revoke all on function public.admin_health() from public, anon;
grant execute on function public.admin_health() to authenticated;

-- The log keeps four months.
select cron.schedule('hov-changes-clean', '41 3 * * *', $$delete from public.admin_changes where at < now() - interval '120 days'$$);
