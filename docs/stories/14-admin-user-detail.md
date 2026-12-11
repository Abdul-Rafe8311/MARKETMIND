# 14. Admin user detail

As the owner, I want one page per user, so I can see what they did and what they pay.

Covers AC-4.

- [ ] `/admin/users/[id]` shows profile, plan, usage this month, and their reports (title, verdict, date)
- [ ] Stripe customer and subscription status when the user has a customer id; a Stripe error shows as a note, not a crash
- [ ] A bad id answers 404
- [ ] Rows link from the users list
- [ ] Tests: the detail data for a user, and 404 for an unknown id
