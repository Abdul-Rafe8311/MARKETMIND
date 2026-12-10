# QA review

Reviewed against [prd.md](prd.md) on 10 Dec 2026, as the BMAD QA role.

**How it was tested:** unit tests, plus the whole app in Chrome at 360px and desktop against a stub imitating Supabase and the research APIs. **Real services have not been tested yet**, because no keys were available.

## Verified against the stub

| Check | Result |
| --- | --- |
| Type a product, watch agents, read verdict, hit the wall, unlock without reloading | Pass |
| Locked content absent from a free user's page (INV-2) | Pass |
| Unsigned and wrongly signed webhooks rejected; signed one accepted (INV-3) | Pass |
| Invented quote from the model dropped (INV-5) | Pass |
| Report fails: credit returned (INV-6) | Pass |
| Google, Amazon or web search down: report still finishes and says what's missing (INV-7) | Pass |
| API: 401 signed out, 400 bad input, 402 no credits | Pass |
| Sign-in can't redirect to another site | Pass |
| No sideways scroll at 360px on any page | Pass |
| Groq schemas fit strict structured output | Pass (offline) |

## Found and fixed

| Issue | Fix |
| --- | --- |
| Long product names pushed the dashboard sideways on mobile | Column can now shrink |
| Pasted links became report titles | Uses the cleaned-up name |
| NO-GO could break across lines on mobile | Smaller, no wrapping |
| Price shelf claimed gaps were prices nobody uses, but plots only ten competitors | Reworded |
| A page left open on a dead report spun forever | Re-checks after 6.5 minutes |
| Review prompt could exceed Groq's 8K tokens a minute | Capped near 3K |

## Needs real keys

- [ ] Run the migration; confirm a second account can't read the first one's rows (RLS and Realtime)
- [ ] `npm test` with `GROQ_API_KEY` set runs the live Groq checks
- [ ] Apify field names and timing against real Amazon data
- [ ] Test-mode checkout, renewal and cancellation
- [ ] Google and email sign-in
- [ ] Five real products, timed against OKR-1

## Accepted risks

- Three free reports a month per account, so someone can make several accounts. Add rate limits if it happens.
- If every source and Groq are slow together, a report can pass Vercel's 300s limit. It is then failed and refunded.
- `generateObject` is deprecated in AI SDK 7 but still works. CLAUDE.md specifies it.
