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
  S1 & S2 & S3 --> X[SerpApi, Apify, Tavily, Shopify]
  S1 & S2 & S3 & S4 --> G[Groq]
  P -->|report_steps, reports| DB
  DB -->|Realtime| B
  ST[Stripe] -->|signed webhook| W[/api/stripe/webhook/] --> DB
```

## Decisions

**AD-1: Respond first, run after.** `POST /api/research` creates the report, returns its id, then runs the pipeline in Next's `after()` with `maxDuration = 300`. The user is on the report page within a second. *Trade-off:* no retry if the function dies. A report still `running` after 6 minutes is failed and refunded when next opened.

**AD-2: The wall is a table.** Locked content goes in `report_insights`, whose RLS policy requires `plan = 'pro'`. `reports.result` and `report_steps` hold only free content, so nothing locked can leak through REST or Realtime (INV-2). Upgrading unlocks old reports instantly, with no backfill. *This adds one table to the CLAUDE.md schema.*

**AD-3: Browsers never write.** Clients have `select` only. Every write goes through the service role or a `security definer` function that only the service role may execute. A user cannot set their own plan (INV-3).

**AD-4: Credits are spent atomically.** `start_report` locks the profile row, checks the quota, increments it and creates the report with its four steps in one transaction. Two fast clicks cannot spend one credit twice. `fail_report` refunds only on the `running` to `failed` transition, so it refunds once (INV-6).

**AD-5: Time limits over completeness.** Every external call has a timeout: SerpApi 15s, Tavily 12s, Shopify 6s, Apify 40s, Groq 60s. Apify returns whatever it has collected when time runs out. Sources run under `Promise.allSettled`; a missing source becomes a note on the report (INV-7).

**AD-6: The model judges, code decides.** The model extracts and scores. Code computes price statistics, derives the verdict from the score (70+ GO, 40–69 RISKY, below 40 NO-GO), and drops any quote not found in the fetched text (INV-5).

**AD-7: Groq, two model sizes.** `openai/gpt-oss-20b` for query clean-up and filtering; `openai/gpt-oss-120b` for reviews and strategy. They are Groq's production models with strict schema output. Prompts stay small because the listed base limit is 8K tokens a minute.

**AD-8: Fetched text is untrusted.** Reviews and web pages enter prompts inside delimiters as data. Models have no tools, and output must match a Zod schema. User links are only opened by Tavily or against a validated public HTTPS Shopify host, with no private addresses (SSRF).

## Folders

```
app/                    pages and route handlers
  api/research          start a report
  api/stripe/{checkout,portal,webhook}
  auth/callback         exchange sign-in code
agents/                 search, competitors, reviews, strategist, pipeline
lib/supabase/           browser, server, admin clients and row types
lib/schemas/            Zod: agents.ts, report.ts
lib/{serpapi,tavily,apify,shopify,ai,cache,stripe,env}.ts
components/             ui/ (shadcn), report/, and shared pieces
supabase/migrations/    schema and RLS
```

## Data

Full SQL: `supabase/migrations/0001_init.sql`.

| Table | Purpose | User may read | Who writes |
| --- | --- | --- | --- |
| `profiles` | plan, credits used, Stripe customer | own row | sign-up trigger, webhook |
| `reports` | query, status, verdict, score, free `result` | own rows | service role |
| `report_steps` | live agent progress | steps of own reports | service role |
| `report_insights` | customer voice and strategy | own rows **and plan = pro** | service role |
| `cache` | external responses, 7 days | nothing | service role |
| `stripe_events` | processed webhook ids | nothing | service role |

Core policies:

```sql
create policy "own reports" on reports for select
  using (user_id = (select auth.uid()));

create policy "pro reads own insights" on report_insights for select using (
  exists (select 1 from reports r join profiles p on p.id = r.user_id
          where r.id = report_id and r.user_id = (select auth.uid()) and p.plan = 'pro'));
```

## Agent contracts

Each agent is `(input) => Promise<Output>` in its own file, with Zod types in `lib/schemas/agents.ts`.

| Agent | In | Does | Out | If it fails |
| --- | --- | --- | --- | --- |
| search | raw query or link | resolve link to a name, normalise, SerpApi Shopping, Tavily store discovery | `product`, `listings[]`, `storeHosts[]` | unresolved name: use raw text. No listings: continue |
| competitors | search output | Apify Amazon + Shopify products, dedupe, filter to true rivals | `competitors[]`, `market` | no competitors at all: report fails |
| reviews | product + Amazon links | Apify reviews + Tavily (Reddit, review sites) | `complaints[]`, `praises[]` | empty lists plus a note |
| strategist | everything above | score, reason, price, angle, 3 hooks | `verdict` (free), `strategy` (locked) | report fails, credit returned |

## Realtime progress

The page renders current state on the server, then subscribes to `report_steps` and `reports` filtered by report id. It refetches after subscribing, to close the gap, and polls every 5 seconds while running in case the socket is blocked.

## Caching

`cached(source, input, fetcher)` keys on `source + sha256(JSON input)`. Successful, non-empty responses live 7 days. A cache error never fails a request.

## Stripe

1. `POST /api/stripe/checkout`: signed-in user, subscription mode, `client_reference_id` = user id, returns to the report they came from. Already Pro returns the billing portal.
2. `POST /api/stripe/webhook`: verify the signature on the **raw** body, skip ids already in `stripe_events`, then:

| Event | Effect |
| --- | --- |
| `checkout.session.completed` (paid) | plan = pro, store customer, credits reset |
| `invoice.paid` with `subscription_cycle` | credits reset |
| `customer.subscription.updated` | pro if active, trialing or past_due; otherwise free |
| `customer.subscription.deleted` | plan = free |

A processing error releases the event id and returns 500, so Stripe retries.

## Environment

See `.env.example`. Server-only: `SUPABASE_SERVICE_ROLE_KEY`, `GROQ_API_KEY`, `SERPAPI_KEY`, `TAVILY_API_KEY`, `APIFY_TOKEN`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`. Public: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_STRIPE_PRICE_ID`, `NEXT_PUBLIC_APP_URL`.

## Deferred

Job queue (when reports exceed 300s or need retries). Rate limiting beyond credits (when abuse appears; one free report per account is the current limit).
