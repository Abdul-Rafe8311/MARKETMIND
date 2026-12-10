-- Competitors a user has saved. Run once, after 0003_report_costs.sql.
-- Like every other table, browsers may only read. The server writes, after checking the plan.

create table public.saved_competitors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- Kept when its report goes, so a saved list never empties itself.
  report_id uuid references public.reports (id) on delete set null,
  link text not null,
  competitor jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, link)
);

alter table public.saved_competitors enable row level security;

create policy "Users read their own saved competitors" on public.saved_competitors
  for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.saved_competitors from anon, authenticated;
grant select on public.saved_competitors to authenticated;
grant all on public.saved_competitors to service_role;
