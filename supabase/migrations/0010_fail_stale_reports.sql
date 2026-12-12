-- Fails research that died without finishing, and gives its credit back. Run once, after 0009_research_limits.sql.
-- A report is only failed today when someone opens it, so one nobody reopens keeps its credit and stays "running".
-- The daily job calls this. Returns how many reports it failed.
create function public.fail_stale_reports(p_minutes integer default 10) returns integer
language plpgsql set search_path = '' as $$
declare
  v_id uuid;
  v_count integer := 0;
begin
  for v_id in
    select id from public.reports
    where status = 'running' and created_at < now() - make_interval(mins => p_minutes)
    order by created_at
    limit 500
  loop
    perform public.fail_report(v_id);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

revoke execute on function public.fail_stale_reports(integer) from public, anon, authenticated;
grant execute on function public.fail_stale_reports(integer) to service_role;
