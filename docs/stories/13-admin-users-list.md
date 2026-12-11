# 13. Admin users list

As the owner, I want to see every user and the numbers that matter, so I know who uses MarketMind.

Covers AC-2, AC-3.

- [x] `admin_list_users`, `admin_overview` in the migration, service role only. The same migration section adds the override and extra-report columns and `effective_plan()`, because the table shows the plan someone gets (used by story 15)
- [x] Overview cards: total users, users by plan, reports this month, Apify cost this month
- [x] Table: email, name, sign-in method, plan, used this month and limit, total reports, joined, last active
- [x] Search by email or name, sort by column, 25 per page, with page links
- [x] Loading skeleton; table scrolls sideways on a phone
- [x] Tests: list, search, sort and paging run against the real migration

## QA review

- Checked first: both functions run for the service role only (a test proves a signed-in browser is refused), and the page that calls them sits behind the admin gate.
- Search is plain text (`position`), so `%`, `_` and quote tricks match nothing special. The sort name is picked from a fixed list inside the function, so a made-up sort falls back to "joined" instead of reaching the query. Both have tests.
- Names and emails are printed by React, which escapes them.
- Found: past the last page the table said "No users yet". It now says "Nothing on this page."
- Found: Postgres returns some counts as `bigint`; the test compared them wrongly. Fixed in the test; the page reads plain numbers.
