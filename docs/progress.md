# Progress

Updated Thu 10 Dec 2026. **Deadline: Sun 13 Dec 2026, 15:08 PKT.**

## Do these next, in order

1. **Make sign-in work for strangers.** Google is off, and Supabase's built-in email only reaches its own team members. Without this, judges can't get in. See [deploy.md](deploy.md), step 1.
2. **Deploy to Vercel**, following [deploy.md](deploy.md). Needs a Vercel login.
3. **Pay once in the browser** with card 4242 4242 4242 4242: Free to Pro, then Pro to Max.
4. **Research 5 real products on the live site** and fix what breaks (story 8).

## Done

| Area | State |
| --- | --- |
| Agents, pipeline, live progress | Built. Run on real Serper, Apify, Tavily and Groq data |
| 9 sources in parallel, "Marketplaces scanned" checklist | Built |
| Plans: Free 3, Pro $10 = 20, Max $30 = 50 reports a month | Built |
| Paywall, Stripe checkout, upgrade, cancel | Built. Webhooks tested in Stripe test mode; both plans open in US dollars; card not yet entered |
| Max: profit margin, PDF export, daily price watch | Built |
| Landing page with 3 real sample reports, pricing, dashboard | Built. Checked at phone width |
| UI polish: design system, live scan, score ring, chart tooltips, section bar, paywall, dashboard cards, error and loading states | Built. Checked at 1280px and 360px against a stand-in database |
| Mock mode and fixtures | Built. No credits spent while developing |
| First real report | Done: portable blender, 51 seconds, all 9 sources. Realtime, paywall, access rules, limits and PDF checked on the live database |
| Database | 0001, 0002 and 0004 applied. Both migrations and the access rules pass on an in-memory Postgres |
| Admin panel (epic, five stories 12 to 16) | Built and tested, local only. Users list, user detail, plan override, reset usage, extra reports, audit log. Admin checked on the server and in middleware; non-admins get a 404. Checked in a browser at 1280px and 390px against a stand-in database |
| Sign-up details | Login asks for full name, email and phone (country picker, Pakistan +92 by default). Saved from the sign-up details by the new-user trigger. Google users give no phone: asked once after sign-in, skippable. Shown in the admin list and user page. Contact info only, no SMS |
| Email reports | Report page button, a Profile switch for every new report, and price-alert emails (median moves 5% or more). Resend, server-side only. Plan rules apply: free emails have no complaints, suggested price or margin. 20 a day per person, logged in `email_log`, count on the admin user page |
| Checks | Build and lint clean, 200 tests pass, 2 live Groq tests skipped unless `LIVE_TESTS=true` |

## Still open

- **Run `supabase/migrations/0008_email.sql`** after 0007, and add `RESEND_API_KEY`, `EMAIL_FROM` and `NEXT_PUBLIC_APP_URL` in Vercel. Without the keys the Email button says email isn't set up. Nothing crashes.
- **Run `supabase/migrations/0007_profile_contact.sql`** in the Supabase SQL editor, after 0006. It adds name and phone to profiles and fills them for existing accounts. Until then the login form still works, but nothing is saved and the admin list errors.
- **Run `supabase/migrations/0006_admin.sql`** in the Supabase SQL editor, after 0005. It makes `abdul.rafe8311@gmail.com` the only admin. If that account doesn't exist yet when it runs, sign up first and run the `update public.profiles set is_admin = true ...` line again.
- **Only three sample reports exist**, so three of the six "Trending checks" tiles have no verdict. Three more entries in `lib/samples.ts` fill them.
- **Run `supabase/migrations/0003_report_costs.sql`** in the Supabase SQL editor. Until then report costs only reach the server log.
- **The new Amazon scraper hasn't run for real.** Check Amazon listings on the next live report.
- **Google sign-in is off** in Supabase. The button stays hidden until it is turned on.
- **Two test accounts** to remove in Supabase, Authentication: `mm-test-a@example.com` and `mm-test-b@example.com`.
- **Replace the Supabase and Groq keys** before deploying, to be safe. An early local commit held them. It was never pushed, and a scan of the whole git history finds no keys.
- **Verdicts can vary.** The AI picks the score; the same product once scored 78, 75 and 65. Temperature is now 0, which helps. A fixed formula would settle it.
- **Margins look high** (often near 90%), because AliExpress shows teaser prices and shipping isn't included. The report says so.
- **The AI may hint at a locked complaint** in the free one-line reason. The prompt forbids it; nothing enforces it.

## Good to know

- **The GitHub repository is public.** Pushing publishes.
- **Credits:** about $0.02 of Apify per new product ($0.05 on Max), and nothing past $7 a month. Repeats within 7 days are free. Each report's cost is in the server log and the `report_costs` table.
- **`MOCK_MODE=true`** is set in `.env`: every search returns a posture corrector. The live site ignores it.
- **Hosted Supabase only.** No Docker, no local Supabase.
- **The disk is nearly full.** It ran out once; deleting `.next` frees about 650 MB.
- **`api.apify.com` doesn't resolve on the current home network's DNS.** Real reports run locally lose Amazon, AliExpress and TikTok unless the Mac uses 8.8.8.8. Vercel isn't affected.
- **Never commit `.env`.** Check staged changes for keys first.
