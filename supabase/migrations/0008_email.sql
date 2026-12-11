-- Emailing reports. Run once in the Supabase SQL editor, after 0007_profile_contact.sql.
-- Every email is logged here before it's sent, which is also how the daily limit is counted.

alter table public.profiles add column email_reports boolean not null default false;

create table public.email_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('manual', 'auto', 'price_alert')),
  report_id uuid references public.reports (id) on delete set null,
  created_at timestamptz not null default now()
);
create index email_log_user_created_idx on public.email_log (user_id, created_at desc);

-- A finished report is emailed automatically once, however many times anything retries.
create unique index email_log_auto_once_idx on public.email_log (report_id) where type = 'auto';

alter table public.email_log enable row level security;
revoke all on public.email_log from anon, authenticated;
grant all on public.email_log to service_role;

-- Takes one of a user's emails for the last 24 hours and returns the log row's id, so a failed send can give it back.
-- Returns null when this report was already emailed automatically. Raises 54000 when the limit is reached.
create function public.claim_email_slot(p_user uuid, p_type text, p_report uuid, p_limit integer) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  -- One claim at a time per user, so two at once can't both take the last one.
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  if (select count(*) from public.email_log where user_id = p_user and created_at > now() - interval '24 hours') >= p_limit then
    raise exception 'Email limit reached' using errcode = '54000';
  end if;
  insert into public.email_log (user_id, type, report_id) values (p_user, p_type, p_report)
  on conflict (report_id) where type = 'auto' do nothing
  returning id into v_id;
  return v_id;
end;
$$;

revoke execute on function public.claim_email_slot(uuid, text, uuid, integer) from public, anon, authenticated;
grant execute on function public.claim_email_slot(uuid, text, uuid, integer) to service_role;
