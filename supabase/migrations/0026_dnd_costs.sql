-- The host's cost card: what this table's Claude calls and natural-voice
-- clips have used, from the logs the edge functions keep (dnd_ai_tokens,
-- dnd_voice_usage, both service-role only). Only the table's host can read
-- it (dnd_host_room), and only sums for this table: by mode and model for
-- Claude, and clips and characters for the voice. The app turns them into
-- an estimate in dollars.
-- Additive; safe to re-run.

create or replace function public.dnd_costs(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_host_room(p_code);
begin
  return jsonb_build_object(
    'claude', coalesce((
      select jsonb_agg(jsonb_build_object('mode', mode, 'model', model, 'calls', calls, 'input', input, 'output', output, 'cacheRead', cache_read, 'cacheWrite', cache_write))
      from (
        select mode, model, count(*) as calls, sum(input_tokens) as input, sum(output_tokens) as output,
          sum(cache_read) as cache_read, sum(cache_write) as cache_write
        from public.dnd_ai_tokens where code = r.code group by mode, model
      ) t
    ), '[]'::jsonb),
    'voice', (
      select jsonb_build_object('clips', count(*), 'chars', coalesce(sum(chars), 0))
      from public.dnd_voice_usage where code = r.code
    )
  );
end $$;

revoke all on function public.dnd_costs(text) from public, anon;
grant execute on function public.dnd_costs(text) to authenticated;
