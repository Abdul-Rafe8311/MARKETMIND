# Deploy to Vercel

Do these in order. Steps 1 to 3 need the account owner.

1. **Sign-in, or nobody can get in.** Supabase's built-in email only reaches members of the Supabase team, and a few an hour. Do at least one:
   - **Google:** make a Google Cloud OAuth web client with redirect `https://<project>.supabase.co/auth/v1/callback`, then turn on Google in Supabase, Authentication, Providers. The button appears by itself.
   - **Email:** add your own SMTP server in Supabase, Authentication, Emails.
2. **Replace the Supabase and Groq keys** (see [progress.md](progress.md)) and update `.env`.
3. **Log in and create the project:**
   ```sh
   npx vercel login
   npx vercel link
   ```
4. **Add the keys.** In Vercel, Settings, Environment Variables, Production, add every key from `.env` except:
   - `MOCK_MODE`: leave it out
   - `NEXT_PUBLIC_APP_URL`: the live address, no trailing slash
   - `STRIPE_WEBHOOK_SECRET`: from step 6

   `NEXT_PUBLIC_` keys are fixed at build time, so redeploy after changing one.
5. **Deploy:** `npx vercel --prod`. Use the production address it prints in the steps below.
6. **Stripe webhook** (test mode): endpoint `<live address>/api/stripe/webhook` with `checkout.session.completed`, `customer.subscription.updated` and `customer.subscription.deleted`. Put its signing secret in Vercel.
7. **Supabase, Authentication, URL Configuration:** set Site URL to the live address and add `<live address>/**` to Redirect URLs.
8. **Redeploy:** `npx vercel --prod`.

## Check it

- Sign in from a private window, with an account that isn't in the Supabase team.
- Research five products, one at a time (about $0.15 of Apify each).
- Pay with `4242 4242 4242 4242`: Free to Pro, then Pro to Max. The report should unlock by itself.
- Vercel, Settings, Cron Jobs lists `/api/cron/price-watch`.
