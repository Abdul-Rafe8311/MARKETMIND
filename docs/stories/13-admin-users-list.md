# 13. Admin users list

As the owner, I want to see every user and the numbers that matter, so I know who uses MarketMind.

Covers AC-2, AC-3.

- [ ] `admin_list_users`, `admin_overview` in the migration, service role only
- [ ] Overview cards: total users, users by plan, reports this month, Apify cost this month
- [ ] Table: email, name, sign-in method, plan, used this month and limit, total reports, joined, last active
- [ ] Search by email or name, sort by column, 25 per page, with page links
- [ ] Loading skeleton; table scrolls sideways on a phone
- [ ] Tests: list, search, sort and paging run against the real migration
