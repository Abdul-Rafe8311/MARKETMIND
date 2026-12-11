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
