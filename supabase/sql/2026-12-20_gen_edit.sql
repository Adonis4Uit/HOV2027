-- Reports edited by the house (Admin › HOV reports › Orders › Preview and edit). Applied as migration gen_edit.
alter table public.gen_orders
  add column if not exists layout jsonb,
  add column if not exists body_ai text,
  add column if not exists edited_at timestamptz,
  add column if not exists edited_by uuid;

create or replace function public.gen_edit(p_id uuid, p_title text, p_body text, p_layout jsonb, p_restore boolean default false)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare o gen_orders;
begin
  if not public.is_staff() then raise exception 'forbidden'; end if;
  select * into o from gen_orders where id = p_id for update;
  if not found then raise exception 'order'; end if;
  if p_restore then
    if o.body_ai is null then return jsonb_build_object('ok', true, 'kind', 'nothing'); end if;
    update gen_orders set body = o.body_ai, body_ai = null, layout = null, edited_at = null, edited_by = null, updated_at = now() where id = p_id;
    return jsonb_build_object('ok', true, 'kind', 'restored');
  end if;
  if length(coalesce(p_body, '')) > 200000 then raise exception 'too long'; end if;
  update gen_orders set
    body_ai = coalesce(o.body_ai, case when p_body is distinct from o.body then o.body end),
    body = coalesce(p_body, o.body),
    title = coalesce(nullif(trim(p_title), ''), o.title),
    layout = coalesce(p_layout, o.layout),
    edited_at = now(), edited_by = auth.uid(), updated_at = now()
  where id = p_id;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.gen_edit(uuid, text, text, jsonb, boolean) from public, anon;
grant execute on function public.gen_edit(uuid, text, text, jsonb, boolean) to authenticated;
