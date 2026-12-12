-- Email reports are part of Pro and Max. Run once, after 0014_report_country.sql.
-- The server already checks the plan before sending. This makes the database say no too, so a Free account
-- can't use up an email slot or send a report even if a check is missed somewhere.
-- Raises 42501 for Free, using the same plan rule as everything else (effective_plan), manual overrides included.

create or replace function public.claim_email_slot(p_user uuid, p_type text, p_report uuid, p_limit integer) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if not exists (select 1 from public.profiles p where p.id = p_user and public.effective_plan(p) in ('pro', 'max')) then
    raise exception 'Email reports are part of Pro' using errcode = '42501';
  end if;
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
