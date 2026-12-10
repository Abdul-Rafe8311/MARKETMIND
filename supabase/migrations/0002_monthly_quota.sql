-- Monthly report limits: Free 3, Pro 20, Max 50. Run once, after 0001_init.sql.

alter table public.profiles
  add column quota_resets_at timestamptz not null default now() + interval '1 month';

-- Spends one report and creates it. Returns null when none remain this month.
-- A finished month resets here, so no scheduled job is needed.
create or replace function public.start_report(p_user_id uuid, p_query text) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_report_id uuid;
begin
  -- Moves on by whole months, so the reset day stays the same.
  update public.profiles
  set reports_used = 0,
    quota_resets_at = quota_resets_at + make_interval(months => (
      extract(year from age(now(), quota_resets_at)) * 12
      + extract(month from age(now(), quota_resets_at)) + 1
    )::integer)
  where id = p_user_id and quota_resets_at <= now();

  update public.profiles
  set reports_used = reports_used + 1
  where id = p_user_id
    and reports_used < case plan when 'max' then 50 when 'pro' then 20 else 3 end;
  if not found then
    return null;
  end if;

  insert into public.reports (user_id, query) values (p_user_id, p_query)
  returning id into v_report_id;

  insert into public.report_steps (report_id, agent)
  select v_report_id, unnest(array['search', 'competitors', 'reviews', 'strategist']);

  return v_report_id;
end;
$$;
