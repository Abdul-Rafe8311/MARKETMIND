-- MarketMind schema. Run once in the Supabase SQL editor.
-- Browsers may only read. Every write goes through the service role.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  plan text not null default 'free' check (plan in ('free', 'pro', 'max')),
  reports_used integer not null default 0 check (reports_used >= 0),
  stripe_customer_id text unique,
  created_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  query text not null check (char_length(query) between 2 and 500),
  status text not null default 'running' check (status in ('running', 'done', 'failed')),
  verdict text check (verdict in ('GO', 'RISKY', 'NO-GO')),
  score integer check (score between 0 and 100),
  result jsonb,
  created_at timestamptz not null default now()
);
create index reports_user_created_idx on public.reports (user_id, created_at desc);

create table public.report_steps (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  agent text not null check (agent in ('search', 'competitors', 'reviews', 'strategist')),
  status text not null default 'pending' check (status in ('pending', 'running', 'done', 'failed')),
  summary text,
  output jsonb,
  updated_at timestamptz not null default now(),
  unique (report_id, agent)
);

-- Paid content lives apart from reports so row-level security can be the paywall.
create table public.report_insights (
  report_id uuid primary key references public.reports (id) on delete cascade,
  content jsonb not null
);

create table public.report_margins (
  report_id uuid primary key references public.reports (id) on delete cascade,
  content jsonb not null
);

-- Reports whose market price is checked every day, for Max users.
create table public.price_watches (
  report_id uuid primary key references public.reports (id) on delete cascade,
  product text not null,
  last_checked_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.price_snapshots (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  min_price numeric not null,
  median_price numeric not null,
  max_price numeric not null,
  listing_count integer not null,
  checked_at timestamptz not null default now()
);
create index price_snapshots_report_idx on public.price_snapshots (report_id, checked_at);

create table public.cache (
  key text primary key,
  source text not null,
  data jsonb not null,
  expires_at timestamptz not null
);

create table public.stripe_events (
  id text primary key,
  created_at timestamptz not null default now()
);

-- Row-level security ---------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.reports enable row level security;
alter table public.report_steps enable row level security;
alter table public.report_insights enable row level security;
alter table public.report_margins enable row level security;
alter table public.price_watches enable row level security;
alter table public.price_snapshots enable row level security;
alter table public.cache enable row level security;
alter table public.stripe_events enable row level security;

create policy "Users read their own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

create policy "Users read their own reports" on public.reports
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Users read steps of their own reports" on public.report_steps
  for select to authenticated using (
    exists (
      select 1 from public.reports r
      where r.id = report_id and r.user_id = (select auth.uid())
    )
  );

-- True when the signed-in user owns the report and is on one of these plans.
create function public.owns_report_on_plan(p_report_id uuid, p_plans text[]) returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1
    from public.reports r
    join public.profiles p on p.id = r.user_id
    where r.id = p_report_id and r.user_id = (select auth.uid()) and p.plan = any (p_plans)
  );
$$;

create policy "Paying users read insights of their own reports" on public.report_insights
  for select to authenticated using (public.owns_report_on_plan(report_id, array['pro', 'max']));

create policy "Max users read margins of their own reports" on public.report_margins
  for select to authenticated using (public.owns_report_on_plan(report_id, array['max']));

create policy "Max users read their own price watches" on public.price_watches
  for select to authenticated using (public.owns_report_on_plan(report_id, array['max']));

create policy "Max users read their own price history" on public.price_snapshots
  for select to authenticated using (public.owns_report_on_plan(report_id, array['max']));

-- Explicit grants, so the result does not depend on project defaults.
revoke all on public.profiles, public.reports, public.report_steps, public.report_insights,
  public.report_margins, public.price_watches, public.price_snapshots, public.cache,
  public.stripe_events from anon, authenticated;
grant select on public.profiles, public.reports, public.report_steps, public.report_insights,
  public.report_margins, public.price_watches, public.price_snapshots to authenticated;
grant all on public.profiles, public.reports, public.report_steps, public.report_insights,
  public.report_margins, public.price_watches, public.price_snapshots, public.cache,
  public.stripe_events to service_role;

-- New accounts get a free profile --------------------------------------------

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Accounts that existed before this migration.
insert into public.profiles (id, email) select id, email from auth.users
on conflict (id) do nothing;

-- Report lifecycle -----------------------------------------------------------

-- Spends one credit and creates the report. Returns null when no credits remain.
create function public.start_report(p_user_id uuid, p_query text) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_report_id uuid;
begin
  update public.profiles
  set reports_used = reports_used + 1
  where id = p_user_id
    and reports_used < case plan when 'max' then 100 when 'pro' then 20 else 1 end;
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

-- Saves a finished report. Does nothing unless it is still running.
create function public.complete_report(
  p_report_id uuid, p_verdict text, p_score integer, p_result jsonb, p_insights jsonb, p_margin jsonb
) returns void
language plpgsql set search_path = '' as $$
begin
  update public.reports
  set status = 'done', verdict = p_verdict, score = p_score, result = p_result
  where id = p_report_id and status = 'running';
  if found then
    insert into public.report_insights (report_id, content) values (p_report_id, p_insights);
    if p_margin is not null then
      insert into public.report_margins (report_id, content) values (p_report_id, p_margin);
    end if;
  end if;
end;
$$;

-- Fails a running report and returns its credit, at most once.
create function public.fail_report(p_report_id uuid) returns void
language plpgsql set search_path = '' as $$
declare
  v_user_id uuid;
begin
  update public.reports set status = 'failed'
  where id = p_report_id and status = 'running'
  returning user_id into v_user_id;
  if not found then
    return;
  end if;

  update public.profiles set reports_used = greatest(reports_used - 1, 0) where id = v_user_id;
  update public.report_steps set status = 'failed', updated_at = now()
  where report_id = p_report_id and status in ('pending', 'running');
end;
$$;

-- Watches that still belong to a Max user, longest unchecked first.
create function public.due_price_watches(p_limit integer) returns setof public.price_watches
language sql stable set search_path = '' as $$
  select w.*
  from public.price_watches w
  join public.reports r on r.id = w.report_id
  join public.profiles p on p.id = r.user_id
  where p.plan = 'max'
  order by w.last_checked_at nulls first
  limit p_limit;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.start_report(uuid, text) from public, anon, authenticated;
revoke execute on function public.complete_report(uuid, text, integer, jsonb, jsonb, jsonb) from public, anon, authenticated;
revoke execute on function public.fail_report(uuid) from public, anon, authenticated;
revoke execute on function public.due_price_watches(integer) from public, anon, authenticated;
grant execute on function public.due_price_watches(integer) to service_role;
grant execute on function public.start_report(uuid, text) to service_role;
grant execute on function public.complete_report(uuid, text, integer, jsonb, jsonb, jsonb) to service_role;
grant execute on function public.fail_report(uuid) to service_role;

-- Live progress --------------------------------------------------------------

alter publication supabase_realtime add table public.reports, public.report_steps;
