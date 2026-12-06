-- dnd_autopilot_used refuses a fight record with no fight tag (or none at
-- all). In 0040 a missing tag made the check null, so it let the record
-- through instead of refusing it. Otherwise as in 0040. Changes only dnd_
-- objects. Safe to re-run.

create or replace function public.dnd_autopilot_used(p_code text, p_screen text, p_used jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  r public.dnd_rooms := public.dnd_host_room(p_code);
  me text := 'screen:' || left(coalesce(p_screen, ''), 40);
begin
  if coalesce(p_screen, '') !~ '^[a-z0-9]{6,40}$' then
    raise exception 'Invalid screen.' using errcode = '22023';
  end if;
  if coalesce(jsonb_typeof(p_used), '') <> 'object' or coalesce(jsonb_typeof(p_used->'fight'), '') <> 'string' or length(p_used::text) > 12000 then
    raise exception 'Invalid fight record.' using errcode = '22023';
  end if;
  insert into public.dnd_autopilot (code) values (r.code) on conflict (code) do nothing;
  update public.dnd_autopilot set memory = coalesce(memory, '{}'::jsonb) || jsonb_build_object('used', p_used), updated_at = now()
    where code = r.code and ((lease_by = me and lease_until > now()) or lease_by is null or lease_until is null or lease_until < now());
  return jsonb_build_object('saved', found);
end $$;
revoke all on function public.dnd_autopilot_used(text, text, jsonb) from public, anon;
grant execute on function public.dnd_autopilot_used(text, text, jsonb) to authenticated;
