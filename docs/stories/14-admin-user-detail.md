# 14. Admin user detail

As the owner, I want one page per user, so I can see what they did and what they pay.

Covers AC-4.

- [x] `/admin/users/[id]` shows profile, plan, usage this month, and their reports (title, verdict, date)
- [x] Stripe customer and subscription status when the user has a customer id; a Stripe error shows as a note, not a crash
- [x] A bad id answers 404
- [x] Rows link from the users list
- [x] Tests: the detail data for a user, and 404 for an unknown id

## QA review

- Checked first: the page sits behind the admin gate, and the user comes from a service-role-only function. An id that isn't a UUID never reaches the database, and an unknown one answers 404 (tested).
- The page reads no card or payment details from Stripe, only each subscription's status, plan and date.
- Found: when Stripe rejected a key, the server log line carried the key text. A test caught it; the log now goes through the same cleaner as the checkout errors, which cuts keys out.
- The reports list asks for the product name only, not the whole report or its paid sections.
- Found: tests couldn't load a page with JSX. `vitest.config.mts` now turns JSX into calls for tests.
