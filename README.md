# MarketMind

Should you sell it? Type a product or paste a link. Four AI agents check competitors, prices and customer complaints, then answer GO, RISKY or NO-GO.

Next.js 15, Supabase, Groq, Serper, Tavily, Apify and Stripe. Design docs are in [docs/](docs/).

## Set up

1. `npm install`
2. `cp .env.example .env` and fill it in. Each key has a comment saying where to get it.
3. **Database:** paste `supabase/migrations/0001_init.sql` into the Supabase SQL editor and run it once.
4. **Sign-in:** in Supabase, Authentication:
   - URL Configuration: add `http://localhost:3000/**` (and your live URL) to Redirect URLs.
   - Providers: turn on Google with a Google Cloud OAuth client. Email works without setup.
5. **Stripe (test mode):**
   - Create Pro at $10 a month and Max at $30 a month, and copy both price IDs.
   - In Customer Portal settings, turn on "Customers can switch plans", add both products, and save. "Manage billing" and Pro to Max need this.
   - Add a webhook to `<your URL>/api/stripe/webhook` with `checkout.session.completed`, `invoice.paid`, `customer.subscription.updated` and `customer.subscription.deleted`.
6. `npm run dev`. With `MOCK_MODE=true` it uses saved results and spends no credits; remove it for real research.

To test payment, use card `4242 4242 4242 4242` with any future date.

## Commands

| | |
| --- | --- |
| `npm run dev` | Start locally |
| `npm run build` | Production build |
| `npm run lint` | Lint |
| `npm test` | Tests, free to run. `LIVE_TESTS=true npm test` also calls Groq |

## How it works

`POST /api/research` spends a credit, returns a report ID, then runs `agents/pipeline.ts` in the background:

1. **search** names the product and finds sellers
2. **competitors** compares Amazon, Google Shopping and Shopify prices
3. **reviews** reads what customers say
4. **strategist** gives the verdict and the plan

Progress streams to the page through Supabase Realtime. Paid content sits in its own table, which the database only lets paying users read, so the paywall can't be bypassed in the browser.
