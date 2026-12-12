-- Limits on how fast one person can start research, and on free refunds. Run once, after 0008_email.sql.
-- A failed run gives its credit back, but the searches it made were already paid for. Without limits,
-- a loop of searches that find nothing would cost us money and the person nothing.

alter table public.reports add column refunded_at timestamptz;
create index reports_refunded_idx on public.reports (user_id, refunded_at) where refunded_at is not null;

-- Starts a report if the person is within the limits. Returns {"report_id": uuid|null} or {"blocked": "running"|"hourly"}.
-- A null report_id means no reports are left this month, as with start_report.
-- Limits: one report running at a time, ten starts an hour. A run older than 10 minutes counts as dead.
create function public.begin_report(p_user_id uuid, p_query text) returns jsonb
language plpgsql set search_path = '' as $$
begin
  -- One start at a time per person, so two requests at once can't both pass the checks.
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 1));

  if exists (
    select 1 from public.reports
    where user_id = p_user_id and status = 'running' and created_at > now() - interval '10 minutes'
  ) then
    return jsonb_build_object('blocked', 'running');
  end if;
  if (select count(*) from public.reports where user_id = p_user_id and created_at > now() - interval '1 hour') >= 10 then
    return jsonb_build_object('blocked', 'hourly');
  end if;

  return jsonb_build_object('report_id', public.start_report(p_user_id, p_query));
end;
$$;

-- Fails a running report and returns its credit, at most once. With p_capped, the credit is only returned
-- while the person has had fewer than three refunds in the last 24 hours. Used for searches that found nothing.
drop function public.fail_report(uuid);
create function public.fail_report(p_report_id uuid, p_capped boolean default false) returns void
language plpgsql set search_path = '' as $$
declare
  v_user_id uuid;
  v_refund boolean := true;
begin
  update public.reports set status = 'failed'
  where id = p_report_id and status = 'running'
  returning user_id into v_user_id;
  if not found then
    return;
  end if;

  if p_capped then
    perform pg_advisory_xact_lock(hashtextextended(v_user_id::text, 2));
    v_refund := (
      select count(*) from public.reports where user_id = v_user_id and refunded_at > now() - interval '24 hours'
    ) < 3;
  end if;
  if v_refund then
    update public.profiles set reports_used = greatest(reports_used - 1, 0) where id = v_user_id;
    update public.reports set refunded_at = now() where id = p_report_id;
  end if;

  update public.report_steps set status = 'failed', updated_at = now()
  where report_id = p_report_id and status in ('pending', 'running');
end;
$$;

revoke execute on function public.begin_report(uuid, text) from public, anon, authenticated;
revoke execute on function public.fail_report(uuid, boolean) from public, anon, authenticated;
grant execute on function public.begin_report(uuid, text) to service_role;
grant execute on function public.fail_report(uuid, boolean) to service_role;
