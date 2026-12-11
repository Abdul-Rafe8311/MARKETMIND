# MarketMind: Architecture

Author: Winston (BMAD Architect). Builds on [prd.md](prd.md) (OKR-n, INV-n) and `CLAUDE.md`.

## Shape

One Next.js app on Vercel. No queue, no worker, no second service.

```mermaid
flowchart LR
  B[Browser] -->|POST /api/research| R[Route handler]
  R -->|start_report RPC| DB[(Supabase Postgres)]
  R -.after.-> P[agents/pipeline]
  P --> S1[search] --> S2[competitors] --> S3[reviews] --> S4[strategist]
  S1 -->|in parallel| X[Serper, Amazon, AliExpress, TikTok, Shopify]
  S3 --> Y[Tavily]
  S1 & S2 & S3 & S4 --> G[Groq]
  P -->|report_steps, reports| DB
  DB -->|Realtime| B
  ST[Stripe] -->|signed webhook| W[/api/stripe/webhook/] --> DB
```

## Decisions

**AD-1: Respond first, run after.** `POST /api/research` creates the report, returns its id, then runs the pipeline in Next's `after()` with `maxDuration = 300`. The user is on the report page within a second. *Trade-off:* no retry if the function dies. A report still `running` after 6 minutes is failed and refunded when next opened.

**AD-2: The wall is a table.** Locked content goes in `report_insights`, whose RLS policy requires `plan = 'pro'`. `reports.result` and `report_steps` hold only free content, so nothing locked can leak through REST or Realtime (INV-2). Upgrading unlocks old reports instantly, with no backfill. *This adds one table to the CLAUDE.md schema.*

**AD-3: Browsers never write.** Clients have `select` only. Every write goes through the service role or a `security definer` function that only the service role may execute. A user cannot set their own plan (INV-3).

**AD-4: Credits are spent atomically.** `start_report` locks the profile row, checks the quota, increments it and creates the report with its four steps in one transaction. Two fast clicks cannot spend one credit twice. `fail_report` refunds only on the `running` to `failed` transition, so it refunds once (INV-6). `quota_resets_at` marks the end of the month: the first report after it resets the count inside the same transaction, so no scheduled job is needed. Paying starts a fresh month.

**AD-5: Time limits over completeness.** Every external call has a timeout: Google Shopping 15s, Shopify stores 20s, each Apify source 50s, Groq 60s. Apify returns whatever it has collected when time runs out. Sources run under `Promise.allSettled`; a missing source becomes a note on the report (INV-7).

**AD-9: Sources run in parallel, in the search step.** `agents/sources.ts` starts all five at once under `Promise.allSettled`, each with its own limit. Each result is saved to the search step's `output.scans`, which Realtime pushes to the "Marketplaces scanned" checklist. Saves are queued so an older one can't overwrite a newer one.

**AD-10: Cautious margin.** Profit is the suggested price minus the 75th-percentile AliExpress price. AliExpress fills results with first-order teaser prices ($1.09), so the median flatters the margin. It is shown as "before shipping, ads and fees", and only to Max users, from its own table.

**AD-6: The model judges, code decides.** The model extracts and scores. Code computes price statistics, derives the verdict from the score (70+ GO, 40–69 RISKY, below 40 NO-GO), and drops any quote not found in the fetched text (INV-5).

**AD-7: Groq, two model sizes.** `openai/gpt-oss-20b` for query clean-up and filtering; `openai/gpt-oss-120b` for reviews and strategy. They are Groq's production models with strict schema output. Prompts stay small because the listed base limit is 8K tokens a minute. When Groq says slow down, the call waits 2, 4, 8 then 16 seconds, or as long as Groq asks. Temperature is 0, so the same evidence gives the same verdict more often.

**AD-8: Fetched text is untrusted.** Reviews and web pages enter prompts inside delimiters as data. Models have no tools, and output must match a Zod schema. User links are only opened by Tavily or against a validated public HTTPS Shopify host, with no private addresses (SSRF).

**AD-11: Mock mode.** With `MOCK_MODE=true`, every outside call answers from `/fixtures`, recorded from one real "posture corrector" report (`RECORD_FIXTURES=true` re-records). It is one switch, in `lib/fixtures.ts`, used by `cachedList` and `ask`. It is ignored on the live site, where made-up results would look real. Whatever you type, mock mode researches a posture corrector.

**AD-12: Price watch is one daily job.** Vercel Cron calls `/api/cron/price-watch`, which checks up to 40 products, longest unchecked first, one at a time to stay under Groq's limit. It skips the 7-day cache and costs one Google Shopping search per product. Limits: changes show in the app only (no email), and the AI's filtering of look-alikes can shift the median slightly from day to day.

**AD-13: Samples are files.** The three public reports at `/sample/*` are real reports saved in `samples/`, checked against the same schema as live ones. Viewing them costs nothing.

## Folders

```
app/                    pages and route handlers
  api/research          start a report
  api/stripe/{checkout,portal,webhook}
  api/reports/[id]/{pdf,watch}
  api/cron/price-watch  daily price check
  sample/[slug]         public sample reports
  auth/callback         exchange sign-in code
agents/                 search, sources, competitors, reviews, strategist, pipeline, price-watch
lib/supabase/           browser, server, admin clients and row types
lib/schemas/            Zod: agents.ts, report.ts
lib/{serper,apify,amazon,aliexpress,tiktok,tavily,shopify,ai,cache,stripe,env}.ts
components/             ui/ (shadcn), report/, and shared pieces
fixtures/               saved answers for mock mode
samples/                public sample reports
supabase/migrations/    schema and RLS
```

## Data

Full SQL: `supabase/migrations/`, run in order.

| Table | Purpose | User may read | Who writes |
| --- | --- | --- | --- |
| `profiles` | plan, credits used, Stripe customer | own row | sign-up trigger, webhook |
| `reports` | query, status, verdict, score, free `result` | own rows | service role |
| `report_steps` | live agent progress | steps of own reports | service role |
| `report_insights` | customer voice and strategy | own rows **and plan = pro or max** | service role |
| `report_margins` | profit estimate | own rows **and plan = max** | service role |
| `price_watches`, `price_snapshots` | watched reports and their price history | own rows **and plan = max** | service role |
| `report_costs` | what each report cost on Apify | nothing | service role |
| `cache` | external responses, 7 days | nothing | service role |
| `stripe_events` | processed webhook ids | nothing | service role |

Core policies:

```sql
create policy "own reports" on reports for select
  using (user_id = (select auth.uid()));

create policy "paying users read own insights" on report_insights for select
  using (owns_report_on_plan(report_id, array['pro', 'max']));

create policy "max users read own margins" on report_margins for select
  using (owns_report_on_plan(report_id, array['max']));
```

## Agent contracts

Each agent is `(input) => Promise<Output>` in its own file, with Zod types in `lib/schemas/agents.ts`.

| Agent | In | Does | Out | If it fails |
| --- | --- | --- | --- | --- |
| search | raw query or link | resolve link to a name, then scan every source in parallel | `product`, `listings[]`, `suppliers[]`, `trend`, `scans[]` | unresolved name: use raw text. Failed source: noted |
| competitors | search output | dedupe, filter to true rivals and suppliers, measure the market | `competitors[]`, `market`, `supplierPrices[]` | no competitors at all: report fails |
| reviews | product | Tavily (Reddit, review sites) | `complaints[]`, `praises[]` | empty lists plus a note |
| strategist | everything above | score, reason, price, angle, 3 hooks, margin | `verdict` (free), `strategy` and `margin` (locked) | report fails, credit returned |

## Sources

| Source | Through | Gives | Checklist lines |
| --- | --- | --- | --- |
| Google Shopping | Serper | price, rating, review count; seller name decides the group | Walmart, eBay, Target, Etsy, Other stores |
| Amazon | Apify `alfalfa~amazon-product-scraper`, top 5 | price, rating, review count | Amazon |
| Independent stores | Tavily, then `/meta.json` (dollars only) and `/products.json` | price | Shopify stores |
| AliExpress | Apify `thirdwatch~aliexpress-product-scraper` | supplier price, for Max users only | AliExpress |
| TikTok | Apify `clockworks~tiktok-scraper` | views and dates of the top 5 videos | TikTok |

**Learned from real runs:** the TikTok actor rejects a spending limit under $0.50 a run.

**Cost and speed, measured 10 Dec 2026:** before the cuts, about 34 seconds and $0.22 of Apify credit per new product. **Expected now, from the actors' prices:** about $0.02, or $0.05 for Max; repeats within 7 days are free. Apify's free plan ($5 a month) runs 5 jobs at once, and a report uses two (three for Max).

## Realtime progress

The page renders current state on the server, then subscribes to `report_steps` and `reports` filtered by report id. It refetches after subscribing, to close the gap, and polls every 5 seconds while running in case the socket is blocked.

## Caching and credits

Limits per report: 5 Amazon products, 5 TikTok videos, and 10 suppliers for Max. Over $7 of Apify a month, read from Apify's own bill before each run, Apify is skipped and the report says "Amazon data unavailable". Each report's cost goes to the server log and the `report_costs` table. `npm test` spends nothing; `LIVE_TESTS=true npm test` also calls Groq.

`cached(source, input, fetcher)` keys on `source + sha256(JSON input)`. Apify searches ignore case, spacing and punctuation. Successful, non-empty responses live 7 days. A cache error never fails a request.

## Stripe

1. `POST /api/stripe/checkout`: signed-in user, subscription mode, `client_reference_id` = user id, takes `plan: pro | max`, returns to the report they came from. Pro to Max opens a Stripe page that changes the existing subscription; a second checkout would charge for both. The app creates its own billing portal settings the first time, so nothing needs setting up in Stripe's dashboard.
2. `POST /api/stripe/webhook`: verify the signature on the **raw** body, skip ids already in `stripe_events`, then:

| Event | Effect |
| --- | --- |
| `checkout.session.completed` (paid) | plan from the price paid, store customer, fresh month of reports |
| `customer.subscription.updated`, `customer.subscription.deleted` | plan from the customer's live subscriptions (active, trialing or past_due); otherwise free |

A processing error releases the event id and returns 500, so Stripe retries.

## Environment

See `.env.example`. Server-only: `SUPABASE_SERVICE_ROLE_KEY`, `GROQ_API_KEY`, `SERPER_API_KEY`, `TAVILY_API_KEY`, `APIFY_TOKEN`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `CRON_SECRET`. Public: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_STRIPE_PRICE_PRO`, `NEXT_PUBLIC_STRIPE_PRICE_MAX`.

## Admin panel

- **Who:** `profiles.is_admin`, set for one email in `0006_admin.sql`. Browsers can only read their own profile, so nobody can grant it to themselves.
- **Checks, all on the server:** `requireAdmin()` reads `is_admin` from the database with the service role for every admin page and server action, and answers `notFound()` otherwise. Middleware does the same for `/admin` with the user's own session, as a first gate. No client component imports the service role.
- **Database does the sensitive work.** Every admin write is a Postgres function (`admin_set_plan`, `admin_reset_usage`, `admin_add_reports`) that re-checks the caller is an admin, changes the row and writes the audit row in one transaction. They run for `service_role` only. Reads use `admin_list_users`, `admin_overview` and `admin_audit`.
- **Plan override:** `plan_override`, `plan_override_until`, `plan_override_note` sit beside `plan`. `plan` stays what Stripe says, so the webhook never touches the override. `effective_plan(profile)` returns the override while it is active, else `plan`. The database uses it for `start_report`, the paywall rules and Price watch; `requireProfile()` uses the same rule in TypeScript, so every page sees one plan.
- **Extra reports:** `bonus_reports` adds to the monthly limit and resets with the month.
- **Audit:** `admin_audit_log` (admin, target, action, before, after, note, time), written inside the same functions. Only the service role can read it.
- **Cost card:** the sum of `report_costs.apify_usd` for reports this month. Only Apify is priced, so the card says "Apify cost".

## Deferred

Job queue (when reports exceed 300s or need retries). Rate limiting beyond credits (when abuse appears; three free reports a month per account is the current limit).
