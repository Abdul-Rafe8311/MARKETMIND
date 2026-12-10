# MarketMind — Project Spec

8x Play Engineer assignment (72h). Judged on: (1) polished UX, value in first minute without instructions; (2) clear path to money, built into the product. Also: code quality, product judgement, how much gets done. Fewer features done well > many done badly.

## Product
Shopify / e-commerce sellers type a product name or paste a product link. 4 AI agents research it live and return a report:
- **Verdict:** GO / RISKY / NO-GO + score (0–100) + one-line reason
- **Market:** number of competitors, price range (min/median/max), review volume (demand signal)
- **Competitors:** top ~10 (name, store, price, rating, review count, link)
- **Customer voice:** top complaints + top praises from reviews
- **Strategy:** suggested price, "how to beat them" angle, 3 marketing hooks

Never claim exact competitor sales numbers — they aren't public.

## Money
- Free: 3 reports/month; complaints + strategy blurred behind paywall
- Pro: $10/month — 20 reports/month, full reports, saved reports
- Max: $30/month — 50 reports/month + profit margin, price watch, PDF export
- Every plan's reports reset monthly
- Stripe Checkout in TEST mode + webhook that sets plan/credits

## Stack
- Next.js 15 (App Router) + TypeScript (strict) + Tailwind + shadcn/ui
- Supabase: Auth (Google + email magic link), Postgres, Realtime
- Vercel AI SDK + Groq (`@ai-sdk/groq`) with Zod `generateObject` for every agent
- Serper (Google Shopping), Tavily (search + extract), Apify (Amazon products, TikTok, AliExpress for Max; capped at $7/month), Shopify `/products.json`
- Stripe (test mode), Recharts, deploy on Vercel

## Agent pipeline
`POST /api/research` creates a `reports` row (status `running`), runs the agents in order, writes each agent's status/output to `report_steps`. The report page subscribes via Supabase Realtime to show live progress. Use `export const maxDuration = 300`.

1. `agents/search.ts` — normalise query, Serper Google Shopping → candidate products/sellers
2. `agents/competitors.ts` — Apify Amazon search + Shopify `/products.json` for found stores → competitor list + price stats
3. `agents/reviews.ts` — Tavily (Reddit, review sites); no Apify, to save cost → complaints/praises
4. `agents/strategist.ts` — Groq → verdict, score, price, angle, hooks

Each agent: typed input/output (Zod in `lib/schemas/`), one responsibility, errors caught so one failing source degrades gracefully instead of failing the report. Cache every external API call in `cache` table (query hash + source, 7-day expiry) to save free-tier credits.

## Database (Supabase, with RLS: users see only their own rows)
- `profiles` (id = auth.users.id, email, plan 'free'|'pro'|'max', reports_used, quota_resets_at, stripe_customer_id, created_at)
- `reports` (id, user_id, query, status 'running'|'done'|'failed', verdict, score, result jsonb, created_at)
- `report_steps` (id, report_id, agent, status 'pending'|'running'|'done'|'failed', summary, output jsonb, updated_at)
- `cache` (key text pk, source, data jsonb, expires_at)

## Pages
- `/` landing — headline, input box, sample report preview, pricing teaser
- `/login` — Google + email
- `/dashboard` — "Research a product" box, past reports, plan/credits
- `/report/[id]` — live agent timeline → full report (verdict card, price chart, competitor table, complaints, strategy); paywall blur for free users
- `/pricing` — Free vs Pro, Stripe checkout button
- `api/research`, `api/stripe/checkout`, `api/stripe/webhook`

## Folder structure
```
app/            pages + api routes
agents/         search.ts, competitors.ts, reviews.ts, strategist.ts, pipeline.ts
lib/            supabase/, stripe.ts, serper.ts, tavily.ts, apify.ts, cache.ts
lib/schemas/    zod schemas
components/     ui pieces
supabase/       migrations SQL
```

## Rules
- Clean, small, typed functions. No `any`. No dead code.
- All secrets in `.env.local`; add `.env.example` with every key name.
- Mobile-friendly UI; loading, empty and error states everywhere.
- Commit after each working step with clear messages.

## Env keys
NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, GROQ_API_KEY, SERPER_API_KEY, TAVILY_API_KEY, APIFY_TOKEN, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, NEXT_PUBLIC_STRIPE_PRICE_PRO, NEXT_PUBLIC_STRIPE_PRICE_MAX, CRON_SECRET, MOCK_MODE, NEXT_PUBLIC_APP_URL

## Build order (do all, in order)
1. Scaffold + Tailwind + shadcn + Supabase clients
2. Migrations + RLS + auth + login page
3. Zod schemas + 4 agents + pipeline + `/api/research`
4. Dashboard
5. Report page with realtime progress + charts
6. Paywall + Stripe checkout + webhook
7. Landing + pricing polish
8. Deploy to Vercel, test on 5 real products
