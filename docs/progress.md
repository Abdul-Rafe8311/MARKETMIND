# Progress

Updated Thu 10 Dec 2026. **Deadline: Sun 13 Dec 2026, 15:08 PKT.**

## Do these next, in order

1. **Run `supabase/migrations/0002_monthly_quota.sql`** in the Supabase SQL editor (owner). `0001_init.sql` is already done. Until 0002 runs, the database still allows 1 / 20 / 100 reports, and paying fails because the webhook writes a column 0002 adds.
2. **One real report on the live database.** Set `MOCK_MODE=false` in `.env`, sign in, research one product. This has never been done: every test so far used a stand-in database.
3. **Pay once in the browser** with card 4242 4242 4242 4242: Free to Pro, then Pro to Max. Run `stripe listen --forward-to localhost:3000/api/stripe/webhook` alongside.
4. **Deploy to Vercel.** Needs a Vercel login, then:
   - every key from `.env` except `MOCK_MODE`, with `NEXT_PUBLIC_APP_URL` set to the live address
   - a Stripe webhook to `/api/stripe/webhook` (`checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`) and its own signing secret
   - the live address in Supabase, Authentication, URL Configuration
5. **Research 5 real products on the live site** and fix what breaks (story 8).

## Done

| Area | State |
| --- | --- |
| Agents, pipeline, live progress | Built. Run on real Serper, Apify, Tavily and Groq data |
| 9 sources in parallel, "Marketplaces scanned" checklist | Built |
| Plans: Free 3, Pro $10 = 20, Max $30 = 50 reports a month | Built; needs migration 0002 |
| Paywall, Stripe checkout, upgrade, cancel | Built. Webhooks tested in Stripe test mode; card page not yet used |
| Max: profit margin, PDF export, daily price watch | Built |
| Landing page with 3 real sample reports, pricing, dashboard | Built. Checked at phone width |
| Mock mode and fixtures | Built. No credits spent while developing |
| Database | 0001 applied; all 9 tables answer. Both migrations and the access rules pass on an in-memory Postgres |
| Checks | Build and lint clean, 68 tests pass, 2 live Groq tests skipped unless `LIVE_TESTS=true` |

## Still open

- **Google sign-in is off** in Supabase. Email links work. Turn it on, or hide the button.
- **Not pushed.** GitHub is set as `origin`, but every commit is local.
- **Old keys in local history:** an early commit, never pushed and since replaced, held real Supabase and Groq keys. Safest to replace those keys before deploying.
- **Verdicts can vary.** The AI picks the score; the same product once scored 78, 75 and 65. Temperature is now 0, which helps. A fixed formula would settle it.
- **Margins look high** (often near 90%), because AliExpress shows teaser prices and shipping isn't included. The report says so.
- **The AI may hint at a locked complaint** in the free one-line reason. The prompt forbids it; nothing enforces it.

## Good to know

- **Credits:** about $0.15 of Apify per new product, $5 free a month ($1.18 used on 10 Dec). Repeats within 7 days are free. Run one report at a time, or a source may drop out.
- **`MOCK_MODE=true`** is set in `.env`: every search returns a posture corrector. The live site ignores it.
- **Hosted Supabase only.** No Docker, no local Supabase.
- **The disk is nearly full.** It ran out once; deleting `.next` frees about 650 MB.
- **Never commit `.env`.** Check staged changes for keys first.
