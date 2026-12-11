-- Name and phone for every account. Run once in the Supabase SQL editor, after 0006_admin.sql.
-- The phone is contact info only: nothing is sent to it and it isn't checked, so it isn't unique.

alter table public.profiles
  add column full_name text,
  add column phone text,
  add column phone_prompt_skipped boolean not null default false;

-- Reads a name and phone from the sign-up details. Anything that doesn't look right is dropped, never stored.
create or replace function public.profile_contact(p_meta jsonb, out o_name text, out o_phone text)
language plpgsql immutable set search_path = '' as $$
begin
  o_name := nullif(left(btrim(coalesce(p_meta ->> 'full_name', p_meta ->> 'name', p_meta ->> 'display_name', '')), 80), '');
  o_phone := btrim(coalesce(p_meta ->> 'phone', ''));
  if o_phone !~ '^\+[0-9]{7,15}$' then
    o_phone := null;
  end if;
end;
$$;

revoke execute on function public.profile_contact(jsonb) from public, anon, authenticated;

-- New accounts get a free profile, with the name and phone they gave. Google supplies the name.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_contact record;
begin
  select * into v_contact from public.profile_contact(coalesce(new.raw_user_meta_data, '{}'));
  insert into public.profiles (id, email, full_name, phone) values (new.id, new.email, v_contact.o_name, v_contact.o_phone)
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Accounts that already exist: fill the gaps from what they signed up with.
update public.profiles p
set full_name = coalesce(p.full_name, c.o_name), phone = coalesce(p.phone, c.o_phone)
from auth.users u, lateral public.profile_contact(coalesce(u.raw_user_meta_data, '{}')) c
where u.id = p.id and (p.full_name is null or p.phone is null);

-- The users list now shows the phone, and the name people gave us before the one their sign-in provider has.
drop function public.admin_list_users(text, text, boolean, integer, integer, uuid);

create function public.admin_list_users(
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
begin
  -- The column comes from the list above, never from the caller.
  return query execute format($q$
    select rows.*, count(*) over () as total_count
    from (
      select p.id, p.email,
        coalesce(p.full_name, u.raw_user_meta_data ->> 'display_name', u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name') as name,
        p.phone,
        u.raw_app_meta_data ->> 'provider' as provider,
        p.plan, p.plan_override, p.plan_override_until, p.plan_override_note, public.effective_plan(p) as effective_plan,
        p.reports_used, p.bonus_reports, p.quota_resets_at, p.stripe_customer_id,
        (select count(*) from public.reports r where r.user_id = p.id) as total_reports,
        p.created_at, u.last_sign_in_at, p.is_admin
      from public.profiles p
      join auth.users u on u.id = p.id
      where $1 is null or p.id = $1
    ) rows
    where $2 = '' or position(lower($2) in lower(coalesce(rows.email, '') || ' ' || coalesce(rows.name, '') || ' ' || coalesce(rows.phone, ''))) > 0
    order by rows.%I %s nulls last, rows.id
    limit $3 offset $4
  $q$, v_column, case when p_desc then 'desc' else 'asc' end)
  using p_user_id, btrim(coalesce(p_search, '')), p_limit, p_offset;
end;
$$;

revoke execute on function public.admin_list_users(text, text, boolean, integer, integer, uuid) from public, anon, authenticated;
grant execute on function public.admin_list_users(text, text, boolean, integer, integer, uuid) to service_role;
