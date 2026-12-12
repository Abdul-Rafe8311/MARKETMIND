-- Which country a report was researched for. Run once, after 0013_profile_write_lock.sql.
-- Nullable, and worldwide when missing. The site works without this column: until it is added, a report keeps
-- its country inside its saved result, and only the new column is skipped. Nothing else changes.

alter table public.reports add column if not exists country text default 'WW';
