-- What each report cost on Apify. Run once, after 0002_monthly_quota.sql.
-- Only the owner sees this, in the Supabase table editor.

create table public.report_costs (
  report_id uuid primary key references public.reports (id) on delete cascade,
  apify_usd numeric not null,
  runs jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.report_costs enable row level security;
revoke all on public.report_costs from anon, authenticated;
grant all on public.report_costs to service_role;
