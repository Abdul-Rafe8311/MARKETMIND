# MarketMind

**Know if it'll sell before you stock it.**

![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3FCF8E?logo=supabase&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-test%20mode-635BFF?logo=stripe&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-deployed-000000?logo=vercel&logoColor=white)

**Live demo:** https://marketmind.abdulrafe.tech

| | |
| --- | --- |
| ![Home page](docs/screenshots/home.png) | ![Login page](docs/screenshots/login.png) |
| Home | Sign in with Google or email and password (or sign up by magic link) |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Agents researching a product](docs/screenshots/researching.png) |
| Dashboard | The four agents at work, live |
| ![A report's verdict](docs/screenshots/report.png) | ![Plans and pricing](docs/screenshots/plans.png) |
| A report's verdict | Plans |

## What it does

Type a product name or paste a link. Four AI agents search the web, compare competitors, read customer reviews and weigh it all up. In about a minute you get a GO, RISKY or NO-GO verdict with a score, the price range, what customers complain about and a plan to beat the competition.

It is for people who are about to spend real money on stock: Shopify and other online sellers, dropshippers and anyone testing a product idea.

## Features

- **Verdict:** GO, RISKY or NO-GO, a score out of 100 and a one-line reason
- **Competitors:** the top rivals with price, rating, reviews and links
- **Price range:** lowest, median and highest price, and the review volume as a sign of demand
- **Customer voice:** top complaints and praises from real reviews
- **Strategy:** a suggested price, an angle to beat rivals and marketing hooks
- **Profit margin:** an estimate from typical supplier cost (Max)
- **Price watch:** a daily check on a product's prices, with an email when they move (Max)
- **PDF export:** the full report as a PDF (Max)
- **Email reports:** send a report to your inbox, or get every new one automatically (Pro and Max)
- **Admin panel:** users, plan overrides, usage resets, extra reports and an audit log, for the owner only

## Plans

| Plan | Price | Reports a month | Includes |
| --- | --- | --- | --- |
| Free | $0 | 3 | Verdict, market and competitors. Complaints and strategy are locked |
| Pro | $10 a month | 20 | Full reports with complaints and strategy, deep search, Amazon and AliExpress data, email report, saved reports and competitors |
| Max | $30 a month | 50 | Everything in Pro, plus deeper search, profit margin, TikTok trends, price watch and PDF export |

Every plan's reports reset monthly. Payments run through Stripe in test mode.

## Try Pro and Max (test mode, no real money)

1. Sign in at https://marketmind.abdulrafe.tech
2. Open Pricing and choose Pro or Max.
3. At Stripe checkout use this test card:
   - Card: `4242 4242 4242 4242`
   - Expiry: any future date (for example 12/30)
   - CVC: any 3 digits (for example 123)
   - Name and ZIP: anything
4. After payment you are on the plan and can run the full reports.

Payments are in Stripe test mode, so nothing is charged.

## How it works

`POST /api/research` takes one report credit, returns a report ID and runs the agents in the background. Each agent saves its progress, and the page follows along live through Supabase Realtime.

```mermaid
flowchart LR
  A[Product name or link] --> S[search]
  S --> C[competitors]
  C --> R[reviews]
  R --> T[strategist]
  T --> V[Verdict, score and plan]
```

| Agent | Job |
| --- | --- |
| `search` | Names the product and finds who sells it (Google Shopping) |
| `competitors` | Compares prices and listings on Amazon, Shopify stores and more |
| `reviews` | Reads Reddit and review sites for complaints and praise |
| `strategist` | Weighs everything and gives the verdict, price and angle |

A source that fails is skipped, so one bad source never fails the whole report. Every outside call is cached for seven days. Paid content sits in its own tables, which the database only lets paying users read, so the paywall can't be bypassed in the browser.

## Tech stack

- Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
- Supabase: Postgres, Auth (Google, email and password, magic link), Realtime, row-level security
- Groq through the Vercel AI SDK, with Zod schemas for every agent
- Serper, Tavily and Apify for search, reviews and marketplace data
- Stripe Checkout and webhooks (test mode)
- Resend for email, `@react-pdf/renderer` for PDFs
- Vitest, with an in-memory Postgres for the database tests
- Deployed on Vercel

## Run it locally

1. `git clone https://github.com/Abdul-Rafe8311/MARKETMIND.git && cd MARKETMIND`
2. `npm install`
3. `cp .env.example .env` and fill it in. Each key has a comment saying where to get it.
4. In the Supabase SQL editor, run every file in `supabase/migrations/` once, in order (`0001` to `0015`).
5. In Supabase, add `http://localhost:3000/**` to the redirect URLs. Keep the Email provider and "Confirm email" turned on. Google needs an OAuth client. On the live site, add `https://<your-domain>/auth/callback**` to the redirect URLs too.
6. `npm run dev` and open http://localhost:3000

For payments, create Pro ($10) and Max ($30) prices in Stripe test mode and add a webhook to `/api/stripe/webhook` for `checkout.session.completed`, `customer.subscription.updated` and `customer.subscription.deleted`. Test card: `4242 4242 4242 4242`.

**`MOCK_MODE=true`** answers from the saved results in `fixtures/`, so nothing is spent on paid services. It is ignored on the live site.

### Environment variables

Names only. Put the values in `.env`, which is never committed.

| Name | What it is for |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project and public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase key |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google sign-in (optional) |
| `GROQ_API_KEY` | The AI models |
| `SERPER_API_KEY` | Google Shopping search |
| `TAVILY_API_KEY` | Review and forum search |
| `APIFY_TOKEN` | Amazon and marketplace data |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe test mode |
| `NEXT_PUBLIC_STRIPE_PRICE_PRO`, `NEXT_PUBLIC_STRIPE_PRICE_MAX` | Stripe price IDs |
| `CRON_SECRET` | Protects the daily price-watch job |
| `RESEND_API_KEY`, `EMAIL_FROM` | Sending email |
| `NEXT_PUBLIC_APP_URL` | The site's address, used for links in emails |
| `MOCK_MODE` | `true` to use saved results |

### Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start locally |
| `npm run build` | Production build |
| `npm start` | Run the production build |
| `npm run lint` | Lint |
| `npm run typecheck` | Type check |
| `npm test` | Run the tests. `LIVE_TESTS=true npm test` also calls Groq |

## Project structure

```
agents/       the four research agents, the pipeline and the price-watch job
app/          pages and API routes (Next.js App Router)
components/   UI pieces: landing, report, researching, admin
lib/          integrations (Serper, Tavily, Apify, Stripe), plans, email, schemas
supabase/     database migrations, with row-level security
tests/        unit and database tests
fixtures/     saved API responses for MOCK_MODE
samples/      the sample reports shown on the site
docs/         product, architecture and QA notes, and the README screenshots
fonts/        the font used in PDF exports
public/       images and videos
```

## An honest note

MarketMind never claims exact competitor sales numbers, because stores don't publish them. Review counts are shown as a sign of demand, and every figure is an estimate from public data. Check the numbers before you buy stock.

