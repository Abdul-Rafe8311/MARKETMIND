# 15. Admin plan override

As the owner, I want to set a user's plan, reset their usage or add reports, so I can fix things by hand.

Covers AC-5. INV-3, INV-9.

- [ ] Columns `plan_override`, `plan_override_until`, `plan_override_note`, `bonus_reports`; `effective_plan()`
- [ ] `start_report`, the paywall rules and Price watch use the effective plan; `requireProfile()` does too
- [ ] The Stripe webhook never writes the override columns
- [ ] Form: plan (Free, Pro, Max), optional end date, required note; "Remove override"
- [ ] "Reset monthly usage" and "Add extra reports" actions
- [ ] A confirmation dialog before each save
- [ ] The cached profile is cleared, so the user sees the change on their next page
- [ ] Tests: effective plan, expiry, limit with bonus, webhook leaves the override, non-admin actions give 404
