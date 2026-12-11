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
