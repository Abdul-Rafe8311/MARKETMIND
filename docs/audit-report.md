# MarketMind audit: security and code quality

Phase 1, read-only. Nothing in the code was changed, nothing was pushed, and no paid API was called. Findings come from reading the code, three parallel reviewers (database/RLS, frontend/performance, dependencies/secrets/gates) and the local gates run with `MOCK_MODE=true`.

**Status labels.** CONFIRMED means the code path was traced end to end. SUSPECTED means it depends on something I could not see, such as a dashboard setting or a runtime condition.

**Not covered.** Accessibility at 390px, form labels and focus order were not reviewed. Supabase dashboard settings (magic-link rate limits, CAPTCHA, redirect allow-list) and Vercel settings cannot be seen from the repo. I wrote no new tests in Phase 1: the proofs are reasoning traces (below). Phase 2 adds a test before each fix.

## 1. Entry points

| Entry point | File | Method | Who may call | Cost to us |
|---|---|---|---|---|
| Start research | `app/api/research/route.ts` | POST | user | Serper, Tavily, Apify, Groq, DB. 1 credit, refunded on failure |
| Stripe checkout | `app/api/stripe/checkout/route.ts` | POST | user | Stripe API call |
| Stripe portal | `app/api/stripe/portal/route.ts` | POST | user | Stripe API call |
| Stripe webhook | `app/api/stripe/webhook/route.ts` | POST | Stripe (signature) | DB |
| Price-watch cron | `app/api/cron/price-watch/route.ts` | GET | cron (`CRON_SECRET`) | up to 40 Serper + 40 Groq per day, email |
| Watch toggle | `app/api/reports/[id]/watch/route.ts` | POST | Max | 1 Serper + 1 Groq on every "on" |
| Email report | `app/api/reports/[id]/email/route.ts` | POST | user (owner) | Resend, 20/day/user |
| PDF | `app/api/reports/[id]/pdf/route.tsx` | GET | Max (owner) | CPU, up to 60s |
| CSV export | `app/api/reports/export/route.ts` | GET | user | DB, up to 1000 rows |
| Saved competitors | `app/api/saved/route.ts` | POST | Pro+ | DB |
| Auth callback | `app/auth/callback/route.ts` | GET | anyone | Supabase |
| Sign out | `app/auth/signout/route.ts` | POST | anyone | none |
| Middleware | `middleware.ts` | all except static and webhook | anyone | session refresh per request. Gates `/admin` |
| Admin server actions | `app/(app)/admin/actions.ts` | server action | admin | DB. Writes an audit row |
| Contact and email actions | `app/(app)/contact-actions.ts`, `email-actions.ts` | server action | user | DB |
| Admin pages | `app/(app)/admin/**` | GET | admin (middleware plus `requireAdmin`) | DB |
| SECURITY DEFINER SQL | `start_report`, `complete_report`, `fail_report`, `due_price_watches`, `claim_email_slot`, `admin_*`, `handle_new_user` | RPC | `service_role` only (EXECUTE revoked from public, anon and authenticated) | DB |
| Realtime | `reports`, `report_steps` | subscribe | owner (RLS) | none |

## 2. Summary table

| ID | Type | Severity | Location | Impact | Effort | Break risk | Status |
|---|---|---|---|---|---|---|---|
| S-01 | Security | **Critical** | `app/api/research/route.ts:20-41`, `agents/competitors.ts:19`, `fail_report` in `0001_init.sql` | Failed runs get their credit back after the paid calls were made. A loop of junk queries spends Serper, Tavily, Apify and Groq credits for free | M | low | CONFIRMED |
| S-02 | Security | **High** | `app/api/research/route.ts`, `lib/apify.ts:38` | No per-user, per-IP or concurrent-run limit. No global daily cap except Apify. Unlimited free signups each get 3 reports | M | low | CONFIRMED (signup limits SUSPECTED) |
| S-03 | Security | Medium | `app/api/reports/[id]/watch/route.ts:26-29` | A Max user can toggle watch on and off to trigger Serper and Groq calls with no credit and no limit. The 10-watch check is racy | S | low | CONFIRMED |
| S-04 | Security | Medium | `lib/apify.ts:38`, `agents/sources.ts` | Apify cap check is read-then-spend, so concurrent runs all pass. `withTimeout` does not cancel an actor that is already running | M | low | CONFIRMED |
| S-05 | Security | Medium | `next.config.ts`, `middleware.ts`, `vercel.json` | No CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy or Permissions-Policy | S | med (CSP) | CONFIRMED |
| S-06 | Security | Medium | `lib/tasks.ts:23`, `agents/pipeline.ts` | A run killed at 300s stays `running` and keeps its credit until someone opens the report. No reaper | M | low | CONFIRMED |
| S-07 | Security | Medium | `lib/cache.ts`, `0001_init.sql` | `cache` rows are never deleted. Storage grows with every distinct query | S | low | CONFIRMED |
| S-08 | Security | Medium | `0006_admin.sql:52-105,296-306` | `admin_overview`, `admin_list_users` and `admin_audit` have no in-database admin check, despite the file header. Only the service-role key protects them | S | low | CONFIRMED |
| S-09 | Security | Low | `lib/shopify.ts`, `lib/http.ts` | A public hostname that resolves to a private IP is not blocked. No response-size cap on a user-chosen store host | S | low | SUSPECTED |
| S-10 | Security | Low | `lib/ai.ts:39`, `lib/schemas/agents.ts` | The `</data>` strip is bypassable (`</da</data>ta>`, `</DATA>`). The product name is placed in instruction text. No `maxOutputTokens`. No string length caps in schemas | S | low | CONFIRMED (impact limited) |
| S-11 | Security | Low | `lib/request-origin.ts:6` | Stripe return URLs and email links are built from `x-forwarded-host` or `Origin`. `NEXT_PUBLIC_APP_URL` is safer | S | low | SUSPECTED |
| S-12 | Security | Low | `0001_init.sql` whole-row `grant select` on `profiles` | The owner can read `plan_override_note` (an admin's internal reason) and `stripe_customer_id` through PostgREST | S | med | CONFIRMED |
| S-13 | Security | Low | `fail_report` | A stale failure after a monthly reset refunds a credit into the new month | S | low | CONFIRMED |
| S-14 | Security | Low | `app/api/stripe/webhook/route.ts:63` | Every `checkout.session.completed` sets `reports_used` to 0. Cancel then re-subscribe resets usage mid-month | S | low | SUSPECTED |
| S-15 | Security | Low | `lib/fixtures.ts:7`, `lib/email/transport.ts:10` | Mock mode is blocked only when `VERCEL_ENV` is `production`. A non-Vercel production host would honour `MOCK_MODE=true` | S | low | CONFIRMED |
| S-16 | Security | Low | `app/api/saved/route.ts:12`, PDF route | `link` has no max length. PDF has no rate limit (Max only, owner only) | S | low | CONFIRMED |
| S-17 | Security | Low | `0006_admin.sql:9-12` | A personal admin email is hard-coded in a migration. A fresh deploy makes whoever holds it an admin | S | low | CONFIRMED |
| S-18 | Security | Low | `package.json` (next 15.5.29, nested postcss) | `npm audit`: 1 high, 1 moderate, both postcss. Build-time only, so not exploitable here | S | med | CONFIRMED (not applicable) |
| P-01 | Performance | Medium | `admin_list_users`, `0007_profile_contact.sql:65-84` | Counts and plan are computed for every profile before `limit`. Linear in user count | S | low | CONFIRMED |
| P-02 | Performance | Medium | `use-live-task.ts:30-39`, `report/[id]/page.tsx:145`, `lib/profile.ts:29`, `lib/tasks.ts:62`, checkout route:22 | `select("*")` pulls full jsonb. The progress hook polls every 4s on top of Realtime, so each update causes duplicate fetches | S | low | CONFIRMED |
| P-03 | Performance | Low | `agents/competitors.ts:82-83` | `varied.includes(rival)` inside `filter` is O(n·v), about 2.5k comparisons at n=50 | S | low | CONFIRMED |
| P-04 | Performance | Low | First Load JS | `/report/[id]` 273 kB, `/sample/[slug]` 262 kB, `/trends` 252 kB, `/researching` 233 kB, `/login` 199 kB (shared 103 kB). Recharts and framer-motion are candidates for `next/dynamic` | M | med | CONFIRMED |
| P-05 | Performance | Low | migrations | Missing indexes: `cache(expires_at)`, `profiles(created_at desc)`, `price_watches(last_checked_at)`, `report_costs(created_at)`, `email_log(report_id)`, `admin_audit_log(target_user_id)` | S | low | CONFIRMED |
| Q-01 | Quality | Low | `watch/route.ts`, `saved/route.ts`, `pdf/route.tsx` | Same sign-in, profile and plan check repeated in 4 routes. `refuse()` is defined twice. There is no single API error shape (`{ error }` is consistent, but not shared) | M | low | CONFIRMED |
| Q-02 | Quality | Low | `agents/sources.ts`, `agents/reviews.ts` | `valueOr` and `valueOrEmpty` are the same helper written twice | S | low | CONFIRMED |
| Q-03 | Quality | Low | `lib/env.ts` | Env is checked lazily, where each key is first used. A missing key fails at the first request that needs it, not at startup | M | med | CONFIRMED |
| Q-04 | Quality | Low | `lib/plans.ts` and `start_report` | Plan limits (3/20/50) are duplicated in TypeScript and SQL. The comment admits it. Drift risk | S | low | CONFIRMED |
| Q-05 | Quality | Low | `dither-shader.tsx` (462 lines), `tour-screens.tsx` (329), `app-demo.tsx` (271) | Over the 250-line guide. All cosmetic landing code | M | low | CONFIRMED |
| Q-06 | Quality | Low | `user-controls.tsx:34,39` | Two unsafe `as Plan` casts. `price-watch.tsx:13` has a magic `.limit(365)` | S | low | CONFIRMED |
| Q-07 | Quality | Low | `tests/apify.test.ts` | 9 tests fail if `MOCK_MODE=true` is set in the shell. CI depends on the environment | S | low | CONFIRMED |
| Q-08 | Quality | Medium | `tests/` | Credit spending, paywall at route level, cron auth, webhook signature, research limits and route ownership are untested. See section 5 | M | low | CONFIRMED |

Counts: 1 Critical, 1 High, 7 Medium (S-03 to S-08, plus P-01, P-02, Q-08), the rest Low.

## 3. Critical and High findings

### S-01 Critical: failed runs are refunded after the paid calls were made (CONFIRMED)

**What is wrong.** `/api/research` spends one credit with `start_report`, then runs the pipeline in `after()`. The search step calls Serper, Tavily, Apify (Amazon and TikTok) and Groq. If the competitors step then finds nothing, it throws (`agents/competitors.ts:19`). The pipeline catches that and calls `fail_report`, which returns the credit. The paid calls are not refunded.

**Reasoning trace.**
1. A signed-in user posts `{"query":"xqzvk jjwtp"}`. The route passes validation (2 to 500 characters).
2. `start_report` takes a credit. The pipeline runs `runSearch` and `scanMarketplaces`, which fire Serper, Apify, Tavily and Groq in parallel.
3. No listings survive `keepRelevant`. `runCompetitors` throws. `runStep` marks the step failed and rethrows.
4. `runPipeline` calls `fail_report`: status becomes `failed`, `reports_used` goes down by 1.
5. The user posts again. Nothing limits how often.

**Impact.** Every loop iteration costs us roughly one Serper search, 2 to 3 Tavily calls, 2 Apify runs (each capped at `maxCostUsd`) and 2 Groq calls, and costs the user nothing. Apify stops at $7 a month. Serper, Tavily and Groq have no cap, so the free tiers run out and then paid usage starts. Any free account can do this.

**Smallest safe fix.**
1. Add a per-user limit on starting research (for example 10 starts per hour, 3 running at once), checked in the route before `start_report`. Use a small DB table and function, as a new migration, so no new library is needed. Return 429.
2. Count a refunded failure against the limit too. Keep the refund itself: users should not pay for our outages.
3. Optionally refund only when the failure came from a provider error, not "no competitors found". That is a behaviour change, so decide first.

### S-02 High: no rate limits and no global spend cap (CONFIRMED; signup abuse SUSPECTED)

**What is wrong.**
- `/api/research` has no per-user, per-IP or concurrency limit. A paid user can start 50 reports at once; each takes up to 300s.
- The only cap is Apify's $7, checked per call, and it is racy (S-04). There is no daily cap on Serper, Tavily or Groq.
- Sign-up is a free magic link or Google login. Each new account gets 3 free reports. Unless Supabase has CAPTCHA and email rate limits on, one person can make unlimited accounts.

**Impact.** Cost grows with the number of accounts and parallel requests. This is the main way the credit budget could be drained.

**Smallest safe fix.**
1. A `usage_events` counter in the database with a daily global cap per provider (for example stop starting new reports when today's count passes a limit you choose). Return a friendly 503 "busy, try again soon".
2. The per-user limit from S-01.
3. In the Supabase dashboard: turn on CAPTCHA for sign-up, and check the email rate limit. Not verifiable from the repo.

## 4. Other findings, in brief

**S-03.** `startWatching` runs `recordPrices` (Serper plus Groq) on every "on" request, with no credit. `countWatches` then `upsert` is not atomic, so parallel requests pass the limit of 10. Each extra watch adds a daily check (the cron stops at 40). Fix: skip the first check if one ran in the last hour; do the count and insert in one SQL function.

**S-04.** `checkCap` reads usage, then the run starts. Ten concurrent reports can all read "under the cap". `withTimeout` rejects the promise but the Apify actor keeps running to its own `seconds` limit. Each run is bounded by `maxTotalChargeUsd`, so exposure is bounded but real. Fix: track Apify spend in your own table and reserve the maximum before starting.

**S-05.** Add `headers()` to `next.config.ts`: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Strict-Transport-Security`. Start CSP as `Content-Security-Policy-Report-Only`, because Stripe, Supabase and Google sign-in need allow-listing. Do not enforce CSP before testing sign-in, checkout and the video. Break risk is medium for CSP only.

**S-06.** Reports are only failed when someone views them (`failIfStale`). If the function dies at 300s and the user never returns, the report stays `running` and the credit stays spent. Fix: a `fail_stale_reports()` function (running longer than about 6 minutes) called from the existing cron.

**S-07.** Add `cache(expires_at)` and delete expired rows from the daily cron.

**S-08.** The three read functions are service-role only today, so this is defence in depth. Add `assert_admin(p_admin)` and clamp `p_limit`.

**S-09.** Page reads go through Tavily extract, so the server never opens a user's link. Direct fetches happen only for Shopify stores (`isPublicHost`, HTTPS, `redirect: "error"`, 6s timeout). Remaining gaps: no DNS check, no body-size cap. HTTPS certificate validation makes reaching an internal service unlikely, and Vercel has no useful internal targets. Fix: cap the body at about 2 MB.

**S-10.** Output is schema-bound, there are no tools, and the result only appears in the requester's own report, so the damage is limited to a distorted report. Fix: strip `</data>` in a loop and case-insensitively, keep `product` out of instruction text, set `maxOutputTokens`, add `.max()` on schema strings.

**S-12.** The 0009 migration should replace the whole-row grant with a column list that leaves out `plan_override_note` and `stripe_customer_id`. First check no user-client query reads them (`createServerSupabase().from("profiles")`). Medium break risk until that is checked.

**S-11, S-13 to S-18.** See the table. All are small and none is urgent.

## 5. Ten most valuable missing tests

1. `/api/research`: 401 without a session, 400 for 1 and 501 characters, 402 when no credits, no credit spent on invalid input.
2. Two parallel `start_report` calls at quota minus 1 give one report (pglite).
3. Monthly rollover resets usage; limits are 3, 20 and 50.
4. A free user's page and API response do not contain complaints, strategy or margin; Pro and free get 403 on PDF and watch.
5. Webhook: bad or missing signature gives 400 and changes nothing; replay does nothing; `subscription.deleted` downgrades.
6. Cron: 401 for missing, wrong and same-length-wrong bearer; fails closed when `CRON_SECRET` is unset or empty.
7. Email: the 21st send in a day is refused, and the allowance returns after 24 hours.
8. The new research rate limit and daily cap (after S-01 and S-02).
9. Routes return 404 for another user's report (`pdf`, `email`, `watch`).
10. Middleware: non-admin gets 404 on `/admin/*`; signed-out visitors are redirected with `no-store`.

## 6. Looks good (checked and safe)

- **Credit spending is atomic.** `start_report` is one conditional `UPDATE`, so parallel calls serialise on the row lock. `fail_report` and `complete_report` only act on `running` reports, so a refund happens once.
- **The client cannot choose the plan, limits, model or counts.** The route reads only `query`. Plan comes from the database. Models and result counts are constants.
- **No privilege escalation.** `authenticated` has `SELECT` only on user tables, with no insert or update grant or policy. Plan, `reports_used`, `is_admin`, `plan_override`, `bonus_reports` and `quota_resets_at` cannot be set from the browser. Tested in `isolation.test.ts`.
- **Paywall is enforced by RLS, not CSS.** Complaints, praises and strategy live in `report_insights` (Pro and Max). Margin is in `report_margins` (Max). Realtime publishes only `reports` and `report_steps`, which hold counts, market data and a reason written to avoid paid content.
- **Every SQL function sets `search_path = ''`** and has EXECUTE revoked from `public`, `anon` and `authenticated`. RLS is on every table; a test asserts it.
- **Stripe webhook:** signature checked on the raw body, 5-minute tolerance from the SDK, event ids claimed in `stripe_events` (idempotent, released on failure), plan set only from verified events and server-side price ids, never from the client.
- **Checkout:** plan is an enum, price ids come from server config, `client_reference_id` is the signed-in user.
- **Cron:** constant-time comparison; a missing or empty secret throws, so nothing matches.
- **Email:** recipient is always the owner's own profile address; the body is never read; the 20 per day limit is taken under a per-user advisory lock; a unique index prevents duplicate auto emails. No header injection path (no user text in headers).
- **Auth redirects:** `safeNextPath` rejects `//evil.com`, `/\evil.com` and absolute URLs. The callback clears the session on failure.
- **Admin:** gated in middleware (404) and again in every page and action through `requireAdmin`; changes write an audit row in the same transaction with row locks.
- **IDOR:** `loadFullReport` filters by `user_id` and relies on RLS; the PDF, watch and email routes use it or filter by owner. Report ids are UUID-validated.
- **MOCK_MODE** cannot be changed from a request; it is read from the server environment and disabled when `VERCEL_ENV=production`.
- **Secrets:** `.env` is gitignored and was never committed; `.env.example` has names only; no key patterns in the tree or history other than fake test values; all `NEXT_PUBLIC_` variables are public-safe; no client file imports a server-only module; no source maps in the build.
- **Frontend:** no `dangerouslySetInnerHTML`; scraped links pass an http/https-only schema; `_blank` links carry `rel="noopener noreferrer nofollow"`; Realtime channel, interval and timers are cleaned up on unmount; `prefers-reduced-motion` is handled; video uses `preload="metadata"` with a poster.
- **Gates (with `MOCK_MODE=true`):** lint clean, `tsc --noEmit` clean, build succeeds (34 pages), 246 tests pass, 9 fail only because of Q-07. No `any`, no TODOs, 2 `console.log`, 2 non-null assertions.

## 7. Fix order for the next 20 hours

**Do now (safe, small, test first):**
1. S-01 and S-02: per-user start limit, concurrent-run cap and daily global cap, in migration 0009 plus a check in the route. Highest priority.
2. S-05: add the simple headers (nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy, HSTS). CSP in report-only mode.
3. S-03: skip the first price check if one ran recently; make the watch-count insert atomic.
4. S-06: `fail_stale_reports()` in the existing cron.
5. S-07 and P-05: cache purge plus indexes in the same migration.
6. Q-07: stub `MOCK_MODE` at file level in `tests/apify.test.ts`.
7. Supabase dashboard: CAPTCHA and email rate limit for sign-up (no code).
8. Add the top missing tests (1, 2, 4, 5, 6) alongside the fixes.

**Do only if time:**
- S-04 Apify spend reservation. S-08 admin in-DB asserts. S-10 prompt-delimiter hardening and `maxOutputTokens`. S-09 body-size cap. S-11 use `NEXT_PUBLIC_APP_URL` for return URLs. S-13 refund window. P-01 `admin_list_users`. P-02 select only needed columns and debounce the live refresh. S-12 column grants, after checking no query reads those columns.

**Later:**
- P-04 dynamic imports for charts. Q-01 shared route helper. Q-03 one env validation module. Q-02, Q-04 to Q-06 cleanups. Q-05 split large landing files. S-14 to S-18.

Anything that changes the database goes in `supabase/migrations/0009_*.sql` for you to run in Supabase yourself. Nothing is applied automatically.
