# 15. Admin plan override

As the owner, I want to set a user's plan, reset their usage or add reports, so I can fix things by hand.

Covers AC-5. INV-3, INV-9.

- [x] The audit table and the three functions that write it are in the migration here (story 16 adds the page and the read function)
- [x] Columns `plan_override`, `plan_override_until`, `plan_override_note`, `bonus_reports`; `effective_plan()`
- [x] `start_report`, the paywall rules and Price watch use the effective plan; `requireProfile()` does too
- [x] The Stripe webhook never writes the override columns
- [x] Form: plan (Free, Pro, Max), optional end date, required note; "Remove override"
- [x] "Reset monthly usage" and "Add extra reports" actions
- [x] A confirmation dialog before each save
- [x] The cached profile is cleared, so the user sees the change on their next page
- [x] Tests: effective plan, expiry, limit with bonus, webhook leaves the override, non-admin actions give 404

## QA review

- Checked first, as a normal user: all three actions answer 404 before reading anything, and the database functions refuse a non-admin too (`Not an admin`), so a leaked service key alone still needs an admin's id. Browsers can't run the functions at all. All tested.
- The webhook only ever writes `plan`, never an override, extra reports or `is_admin` (tested on all three events).
- Every plan rule the database applies now reads `effective_plan()`: the report limit, the paid-section and Price watch rules, and the daily Price watch job. Tested through row-level security as the user.
- The cached profile is dropped after each change, and an end date is checked on every read, so the plan shows at once and ends on time.
- Found: the Subscription page showed "$30 a month" for a plan set by hand, and offered "Manage billing" to someone with no Stripe customer. It now says "Set by MarketMind" and hides billing.
- Found: the dashboard, new-research page and out-of-reports message used the plan's fixed limit, so added reports wouldn't show. They use the month's real limit.
- Only the database's own plain messages reach the screen; any other error is logged and shown as "That didn't save."
