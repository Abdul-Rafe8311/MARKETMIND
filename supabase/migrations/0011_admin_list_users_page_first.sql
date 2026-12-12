-- The admin users list counts each person's reports only for the page on screen. Run once, after 0010_fail_stale_reports.sql.
-- Before, the count ran for every account before the page was cut, so the list slowed down as accounts grew.
-- It is still worked out for every account when the list is sorted by it, because the sort needs it. Same columns, same results.
create or replace function public.admin_list_users(
  p_search text, p_sort text, p_desc boolean, p_limit integer, p_offset integer, p_user_id uuid default null
) returns table (
  id uuid, email text, name text, phone text, provider text, plan text, plan_override text, plan_override_until timestamptz,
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
  -- Only sorting by the count needs it for everyone.
  v_count text := case when p_sort = 'reports'
    then '(select count(*) from public.reports r where r.user_id = p.id)'
    else 'null::bigint' end;
begin
  -- The column comes from the list above, never from the caller.
  return query execute format($q$
    with page as (
      select rows.*, count(*) over () as total_count
      from (
        select p.id, p.email,
          coalesce(p.full_name, u.raw_user_meta_data ->> 'display_name', u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name') as name,
          p.phone,
          u.raw_app_meta_data ->> 'provider' as provider,
          p.plan, p.plan_override, p.plan_override_until, p.plan_override_note, public.effective_plan(p) as effective_plan,
          p.reports_used, p.bonus_reports, p.quota_resets_at, p.stripe_customer_id,
          %1$s as total_reports,
          p.created_at, u.last_sign_in_at, p.is_admin
        from public.profiles p
        join auth.users u on u.id = p.id
        where $1 is null or p.id = $1
      ) rows
      where $2 = '' or position(lower($2) in lower(coalesce(rows.email, '') || ' ' || coalesce(rows.name, '') || ' ' || coalesce(rows.phone, ''))) > 0
      order by rows.%2$I %3$s nulls last, rows.id
      limit $3 offset $4
    )
    select page.id, page.email, page.name, page.phone, page.provider, page.plan, page.plan_override, page.plan_override_until,
      page.plan_override_note, page.effective_plan, page.reports_used, page.bonus_reports, page.quota_resets_at,
      page.stripe_customer_id,
      coalesce(page.total_reports, (select count(*) from public.reports r where r.user_id = page.id)) as total_reports,
      page.created_at, page.last_sign_in_at, page.is_admin, page.total_count
    from page
    order by page.%2$I %3$s nulls last, page.id
  $q$, v_count, v_column, case when p_desc then 'desc' else 'asc' end)
  using p_user_id, btrim(coalesce(p_search, '')), p_limit, p_offset;
end;
$$;
