-- Indexes for lookups that had none. Run once, after 0011_admin_list_users_page_first.sql.
-- Nothing here changes data. Each index is skipped if it already exists.

-- The daily job picks the watches checked longest ago.
create index if not exists price_watches_checked_idx on public.price_watches (last_checked_at nulls first);

-- Expired cache rows are deleted by their expiry.
create index if not exists cache_expires_idx on public.cache (expires_at);

-- The admin overview adds up this month's Apify costs, and the users list is sorted by sign-up date.
create index if not exists report_costs_created_idx on public.report_costs (created_at);
create index if not exists profiles_created_idx on public.profiles (created_at desc);

-- Foreign keys don't get an index by themselves. Both are looked up by these columns.
create index if not exists email_log_report_idx on public.email_log (report_id);
create index if not exists admin_audit_log_target_idx on public.admin_audit_log (target_user_id);
