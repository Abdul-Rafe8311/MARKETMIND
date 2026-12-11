-- Admin panel. Run once in the Supabase SQL editor, after 0005_page_indexes.sql.
-- Browsers can only read their own profile, so nobody can make themselves an admin.
-- Every admin function below runs for the service role only, and checks the caller is an admin again.

-- 1. Who is an admin ---------------------------------------------------------

alter table public.profiles add column is_admin boolean not null default false;

update public.profiles p
set is_admin = true
from auth.users u
where u.id = p.id and lower(u.email) = 'abdul.rafe8311@gmail.com';

-- Stops anything but an admin getting past an admin function.
create function public.assert_admin(p_admin uuid) returns void
language plpgsql stable set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where id = p_admin and is_admin) then
    raise exception 'Not an admin' using errcode = '42501';
  end if;
end;
$$;

revoke execute on function public.assert_admin(uuid) from public, anon, authenticated;
grant execute on function public.assert_admin(uuid) to service_role;

-- 2. Plan override and extra reports -----------------------------------------
-- `plan` stays what Stripe says, and only the Stripe webhook writes it. The override sits beside it
-- and wins while it is active, so a Stripe event can never undo it.

alter table public.profiles
  add column plan_override text check (plan_override in ('free', 'pro', 'max')),
  add column plan_override_until timestamptz,
  add column plan_override_note text,
  add column bonus_reports integer not null default 0 check (bonus_reports >= 0);

-- The plan someone gets right now.
create function public.effective_plan(p public.profiles) returns text
language sql stable set search_path = '' as $$
  select case
    when p.plan_override is not null and (p.plan_override_until is null or p.plan_override_until > now()) then p.plan_override
    else p.plan
  end;
$$;

-- Row-level security calls this as the signed-in user.
revoke execute on function public.effective_plan(public.profiles) from public, anon;
grant execute on function public.effective_plan(public.profiles) to authenticated, service_role;

-- 3. Reading: overview and users --------------------------------------------

create function public.admin_overview() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'total_users', (select count(*) from public.profiles),
    'free', (select count(*) from public.profiles p where public.effective_plan(p) = 'free'),
    'pro', (select count(*) from public.profiles p where public.effective_plan(p) = 'pro'),
    'max', (select count(*) from public.profiles p where public.effective_plan(p) = 'max'),
    'reports_this_month', (select count(*) from public.reports where created_at >= date_trunc('month', now())),
    'apify_usd_this_month', coalesce((select sum(apify_usd) from public.report_costs where created_at >= date_trunc('month', now())), 0)
  );
$$;

-- One page of users, searched and sorted here so the page never holds them all. Pass p_user_id for one user.
create function public.admin_list_users(
  p_search text, p_sort text, p_desc boolean, p_limit integer, p_offset integer, p_user_id uuid default null
) returns table (
  id uuid, email text, name text, provider text, plan text, plan_override text, plan_override_until timestamptz,
  plan_override_note text, effective_plan text, reports_used integer, bonus_reports integer, quota_resets_at timestamptz,
  stripe_customer_id text, total_reports bigint, created_at timestamptz, last_sign_in_at timestamptz, is_admin boolean,
  total_count bigint
)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_column text := case p_sort
    when 'email' then 'email'
    when 'plan' then 'effective_plan'
    when 'used' then 'reports_used'
    when 'reports' then 'total_reports'
    when 'active' then 'last_sign_in_at'
    else 'created_at'
  end;
begin
  -- The column comes from the list above, never from the caller.
  return query execute format($q$
    select rows.*, count(*) over () as total_count
    from (
      select p.id, p.email,
        coalesce(u.raw_user_meta_data ->> 'display_name', u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name') as name,
        u.raw_app_meta_data ->> 'provider' as provider,
        p.plan, p.plan_override, p.plan_override_until, p.plan_override_note, public.effective_plan(p) as effective_plan,
        p.reports_used, p.bonus_reports, p.quota_resets_at, p.stripe_customer_id,
        (select count(*) from public.reports r where r.user_id = p.id) as total_reports,
        p.created_at, u.last_sign_in_at, p.is_admin
      from public.profiles p
      join auth.users u on u.id = p.id
      where $1 is null or p.id = $1
    ) rows
    where $2 = '' or position(lower($2) in lower(coalesce(rows.email, '') || ' ' || coalesce(rows.name, ''))) > 0
    order by rows.%I %s nulls last, rows.id
    limit $3 offset $4
  $q$, v_column, case when p_desc then 'desc' else 'asc' end)
  using p_user_id, btrim(coalesce(p_search, '')), p_limit, p_offset;
end;
$$;

revoke execute on function public.admin_overview() from public, anon, authenticated;
revoke execute on function public.admin_list_users(text, text, boolean, integer, integer, uuid) from public, anon, authenticated;
grant execute on function public.admin_overview() to service_role;
grant execute on function public.admin_list_users(text, text, boolean, integer, integer, uuid) to service_role;

-- 4. Changing a plan, usage or credits ---------------------------------------
-- Each function checks the caller is an admin, changes the row and writes the audit row in one go.

create table public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles (id) on delete set null,
  target_user_id uuid references public.profiles (id) on delete set null,
  action text not null check (action in ('plan_override_set', 'plan_override_cleared', 'usage_reset', 'reports_added')),
  before jsonb not null,
  after jsonb not null,
  note text,
  created_at timestamptz not null default now()
);
create index admin_audit_log_created_idx on public.admin_audit_log (created_at desc);

alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from anon, authenticated;
grant all on public.admin_audit_log to service_role;

-- The numbers an admin change can move, for the audit row.
create function public.admin_snapshot(p public.profiles) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'plan', p.plan, 'plan_override', p.plan_override, 'plan_override_until', p.plan_override_until,
    'plan_override_note', p.plan_override_note, 'effective_plan', public.effective_plan(p),
    'reports_used', p.reports_used, 'bonus_reports', p.bonus_reports
  );
$$;

-- Sets the plan someone gets, whatever Stripe says. A null plan removes the override.
create function public.admin_set_plan(p_admin uuid, p_user uuid, p_plan text, p_until timestamptz, p_note text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.profiles;
  v_before jsonb;
begin
  perform public.assert_admin(p_admin);
  if p_plan is not null and p_plan not in ('free', 'pro', 'max') then
    raise exception 'Choose Free, Pro or Max.' using errcode = '22023';
  end if;
  if p_plan is not null and btrim(coalesce(p_note, '')) = '' then
    raise exception 'Add a note saying why.' using errcode = '22023';
  end if;
  if p_plan is not null and p_until is not null and p_until <= now() then
    raise exception 'The end date must be in the future.' using errcode = '22023';
  end if;

  select * into v_row from public.profiles where id = p_user for update;
  if not found then
    raise exception 'No such user.' using errcode = 'P0002';
  end if;
  v_before := public.admin_snapshot(v_row);

  update public.profiles
  set plan_override = p_plan,
    plan_override_until = case when p_plan is null then null else p_until end,
    plan_override_note = case when p_plan is null then null else btrim(p_note) end
  where id = p_user
  returning * into v_row;

  insert into public.admin_audit_log (admin_id, target_user_id, action, before, after, note)
  values (p_admin, p_user, case when p_plan is null then 'plan_override_cleared' else 'plan_override_set' end,
    v_before, public.admin_snapshot(v_row), nullif(btrim(coalesce(p_note, '')), ''));
  return public.admin_snapshot(v_row);
end;
$$;

-- Starts this month's count again from zero.
create function public.admin_reset_usage(p_admin uuid, p_user uuid, p_note text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.profiles;
  v_before jsonb;
begin
  perform public.assert_admin(p_admin);
  select * into v_row from public.profiles where id = p_user for update;
  if not found then
    raise exception 'No such user.' using errcode = 'P0002';
  end if;
  v_before := public.admin_snapshot(v_row);

  update public.profiles set reports_used = 0 where id = p_user returning * into v_row;

  insert into public.admin_audit_log (admin_id, target_user_id, action, before, after, note)
  values (p_admin, p_user, 'usage_reset', v_before, public.admin_snapshot(v_row), nullif(btrim(coalesce(p_note, '')), ''));
  return public.admin_snapshot(v_row);
end;
$$;

-- Adds reports for the rest of this month. They end with the month, like the count.
create function public.admin_add_reports(p_admin uuid, p_user uuid, p_count integer, p_note text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.profiles;
  v_before jsonb;
begin
  perform public.assert_admin(p_admin);
  if p_count is null or p_count < 1 or p_count > 500 then
    raise exception 'Choose between 1 and 500 reports.' using errcode = '22023';
  end if;
  select * into v_row from public.profiles where id = p_user for update;
  if not found then
    raise exception 'No such user.' using errcode = 'P0002';
  end if;
  v_before := public.admin_snapshot(v_row);

  update public.profiles set bonus_reports = bonus_reports + p_count where id = p_user returning * into v_row;

  insert into public.admin_audit_log (admin_id, target_user_id, action, before, after, note)
  values (p_admin, p_user, 'reports_added', v_before, public.admin_snapshot(v_row), nullif(btrim(coalesce(p_note, '')), ''));
  return public.admin_snapshot(v_row);
end;
$$;

revoke execute on function public.admin_snapshot(public.profiles) from public, anon, authenticated;
revoke execute on function public.admin_set_plan(uuid, uuid, text, timestamptz, text) from public, anon, authenticated;
revoke execute on function public.admin_reset_usage(uuid, uuid, text) from public, anon, authenticated;
revoke execute on function public.admin_add_reports(uuid, uuid, integer, text) from public, anon, authenticated;
grant execute on function public.admin_snapshot(public.profiles) to service_role;
grant execute on function public.admin_set_plan(uuid, uuid, text, timestamptz, text) to service_role;
grant execute on function public.admin_reset_usage(uuid, uuid, text) to service_role;
grant execute on function public.admin_add_reports(uuid, uuid, integer, text) to service_role;

-- 5. The plan someone gets, everywhere the database decides ------------------

-- The paywall rules. Row-level security calls this as the signed-in user.
create or replace function public.owns_report_on_plan(p_report_id uuid, p_plans text[]) returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1
    from public.reports r
    join public.profiles p on p.id = r.user_id
    where r.id = p_report_id and r.user_id = (select auth.uid()) and public.effective_plan(p) = any (p_plans)
  );
$$;

-- Price watch checks run for Max users, however they got Max.
create or replace function public.due_price_watches(p_limit integer) returns setof public.price_watches
language sql stable set search_path = '' as $$
  select w.*
  from public.price_watches w
  join public.reports r on r.id = w.report_id
  join public.profiles p on p.id = r.user_id
  where public.effective_plan(p) = 'max'
  order by w.last_checked_at nulls first
  limit p_limit;
$$;

-- Spends one report and creates it. The limit is the plan's plus any reports an admin added this month.
create or replace function public.start_report(p_user_id uuid, p_query text) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_report_id uuid;
begin
  -- Moves on by whole months, so the reset day stays the same. Added reports end with the month.
  update public.profiles
  set reports_used = 0,
    bonus_reports = 0,
    quota_resets_at = quota_resets_at + make_interval(months => (
      extract(year from age(now(), quota_resets_at)) * 12
      + extract(month from age(now(), quota_resets_at)) + 1
    )::integer)
  where id = p_user_id and quota_resets_at <= now();

  update public.profiles p
  set reports_used = p.reports_used + 1
  where p.id = p_user_id
    and p.reports_used < case public.effective_plan(p) when 'max' then 50 when 'pro' then 20 else 3 end + p.bonus_reports;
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

-- 6. Reading the audit log ---------------------------------------------------

create function public.admin_audit(p_limit integer) returns table (
  id uuid, admin_email text, target_user_id uuid, target_email text, action text, before jsonb, after jsonb, note text, created_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select a.id, ap.email, a.target_user_id, tp.email, a.action, a.before, a.after, a.note, a.created_at
  from public.admin_audit_log a
  left join public.profiles ap on ap.id = a.admin_id
  left join public.profiles tp on tp.id = a.target_user_id
  order by a.created_at desc, a.id
  limit least(greatest(p_limit, 1), 200);
$$;

revoke execute on function public.admin_audit(integer) from public, anon, authenticated;
grant execute on function public.admin_audit(integer) to service_role;
