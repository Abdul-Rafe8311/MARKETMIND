-- Indexes for the lists the account pages read. Run once, after 0004_saved_competitors.sql.
-- Nothing here changes data. Each index is skipped if it already exists.

-- Reports a user has finished, or is running: the overview, history, trends and researching pages filter by status too.
create index if not exists reports_user_status_created_idx on public.reports (user_id, status, created_at desc);

-- Steps of a report. A foreign key doesn't get an index by itself, and the row-level security rule and the
-- researching page both look steps up by report.
create index if not exists report_steps_report_idx on public.report_steps (report_id);

-- When each report finished: the newest finished strategist steps, which the history and overview pages read.
create index if not exists report_steps_finished_idx on public.report_steps (updated_at desc)
  where agent = 'strategist' and status = 'done';

-- Saved products, newest first.
create index if not exists saved_competitors_user_created_idx on public.saved_competitors (user_id, created_at desc);
