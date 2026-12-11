# MarketMind: MVP PRD

Author: John (BMAD Product Manager). Status: final for MVP. Deadline: Sun 13 Dec 2026, 15:08 PKT.
Numbers marked *(assumption)* are planning guesses to replace with real data.

## Problem and users

A seller deciding what to stock spends an evening across Amazon, Google Shopping, Reddit and rival stores, then guesses anyway. A wrong guess costs inventory, ad spend and weeks.

**MarketMind answers one question: should I sell this?** Type a product or paste a link. Four agents research it live and return a verdict with the evidence behind it.

| Who | Job | Fit |
| --- | --- | --- |
| **Primary: the product tester.** Shopify seller or dropshipper testing 2–10 products a month | Kill bad ideas before spending on ads | Pays monthly, because the question comes back every week |
| Secondary: first-time store owner | Pick a first product without getting burned | Three free reports a month, some convert |
| Not for: enterprise category managers, agencies needing API access | | Out of scope |

## Objectives

| ID | Measure | Passable | Good | Great |
| --- | --- | --- | --- | --- |
| OKR-1 | Time from submitting a product to a verdict (median) | 90 s | 60 s | 40 s |
| OKR-2 | Time from submitting to the first real finding on screen | 20 s | 10 s | 6 s |
| OKR-3 | Reports that finish with a verdict | 90% | 97% | 99% |
| OKR-4 | Free users who start checkout after a report *(assumption)* | 3% | 6% | 10% |

## Core journey

1. **Land.** The page shows a sample report, so the value is visible before signing up.
2. **Enter a product** on the landing page. The text survives sign-in.
3. **Sign in** with Google or an email link. No password, no onboarding form.
4. **Run.** The dashboard opens with the product filled in; one click starts it.
5. **Watch.** Four agents tick through, each posting what it found. Competitors and prices appear before the verdict does.
6. **Verdict.** GO, RISKY or NO-GO, a score and one sentence saying why.
7. **Wall.** The report is useful but stops at "what is wrong with competitors" and "how do I win".
8. **Upgrade** through Stripe Checkout and land back on the same report, now unlocked.

## Capabilities

| ID | Capability | Moves |
| --- | --- | --- |
| CAP-1 | Sign in with Google or email link | OKR-2 |
| CAP-2 | Research a product by name or link | OKR-1, 3 |
| CAP-3 | Show agents working live | OKR-2 |
| CAP-4 | Report: verdict, market, competitors, customer voice, strategy | OKR-3 |
| CAP-5 | Paywall and subscription | OKR-4 |
| CAP-6 | Saved reports and credit balance | OKR-4 |
| CAP-7 | Max extras: profit margin, price watch, PDF export | OKR-4 |

## Invariants

- **INV-1 Own data:** The system shall let a user read only their own rows.
- **INV-2 Server-side wall:** The system shall never send locked report content to the browser of a user whose plan doesn't include it. CSS blur is presentation, not protection.
- **INV-3 Plan integrity:** Only a signature-verified Stripe webhook or an audit-logged admin action shall change a plan, and only the database shall reset the monthly count (an admin may also reset it, and is logged).
- **INV-4 No invented sales:** The system shall never state competitor sales figures. Review counts are labelled as a demand signal.
- **INV-5 Grounded quotes:** The system shall show a customer quote only if that text exists in a fetched source.
- **INV-6 Fair credits:** IF a report fails, THEN the system shall return the credit.
- **INV-7 Degrade:** IF one source fails, THEN the report shall finish with the rest and say what is missing.

- **INV-8 Admin on the server:** The system shall decide who is an admin only from the database, on the server, for every admin page and action. Everyone else gets a 404.
- **INV-9 Override wins:** A manual plan override shall take priority over the Stripe plan until it is removed or expires, and a Stripe event shall never change it.

## Epic: Admin panel

The owner needs to see who uses MarketMind and to fix a plan by hand (a refund, a gift, a demo) without touching the database.

| ID | Capability | Moves |
| --- | --- | --- |
| ADM-1 | Admin access: one admin, checked on the server | INV-8 |
| ADM-2 | Users list with overview cards | OKR-4 |
| ADM-3 | User detail: profile, usage, reports, Stripe status | OKR-4 |
| ADM-4 | Plan override, usage reset, extra reports | INV-3, INV-9 |
| ADM-5 | Audit log of every admin change | INV-3 |

Acceptance criteria:

- **AC-1** WHEN someone who isn't an admin opens any `/admin` page or calls any admin action, THEN the system shall answer 404, with no hint the panel exists.
- **AC-2** The admin shall see total users, users by plan, reports this month and the estimated API cost this month.
- **AC-3** The admin shall search users by email or name, sort the columns, and page through 25 at a time.
- **AC-4** The admin shall open a user and see their plan, usage, reports and Stripe status.
- **AC-5** WHEN the admin sets a plan with a note (and optional end date), THEN that user's limits, locked sections and Price watch change at once, and a Stripe event leaves it alone.
- **AC-6** Every plan change, usage reset and credit change shall write one audit row, shown newest first on `/admin/audit`.
- **AC-7** Admin pages shall be `noindex`, and no secret, token or card detail shall be shown or logged.

## Paywall placement

The wall sits **after the verdict, at the moment the next question forms**. The free report has to be trustworthy enough that the locked part is worth paying for.

| Section | Free | Pro | Max |
| --- | --- | --- | --- |
| Verdict, score, reason | Yes | Yes | Yes |
| Market: price range, competitor count, review volume | Yes | Yes | Yes |
| Competitor table | Yes | Yes | Yes |
| Customer voice | How many complaints and praises were found | Everything | Everything |
| Strategy: price, angle, hooks | Blurred | Everything | Everything |
| Profit margin, price watch, PDF export | No | Offered at the end of the report | Yes |

Upgrade moments: the blurred sections, running out of reports ("You've used this month's 3 free reports", which keeps the typed product visible), and for Pro users the Max offer once they have read a full report.

## Pricing

| | Free | Pro | Max |
| --- | --- | --- | --- |
| Price | $0 | **$10 a month** | **$30 a month** |
| Reports | 3 a month | 20 a month | 50 a month |
| Customer voice and strategy | Blurred | Yes | Yes |
| Profit margin, price watch, PDF export | No | No | Yes |

- **Why $10:** an easy yes for someone testing a few products. One failed ad test usually costs more.
- **Why 20:** covers the primary user's 2–10 products a month with room to compare.
- **Why Max:** sellers testing daily need volume, and want to know what they'd earn and when rivals move. Those three features only matter once you are serious about a product.
- **Why three free a month and not a trial:** enough to compare a few ideas and come back next month, while the plan to win stays locked.
- **How resets work:** every plan resets a month after sign-up or after paying, on the same day each month. Unused reports don't carry over.
- **Margin check:** about $0.02 of Apify cost per new product ($0.05 on Max), from the actors' prices; repeats within 7 days are free. A maxed-out Pro costs about $0.40 of $10, and a maxed-out Max about $2.50 of $30. Spending stops at $7 a month. Daily price checks add about one Google Shopping search per watched product.

## First 100 paying users

At 80 Pro and 20 Max, 100 customers is **$1,400 MRR** (80 × $10 + 20 × $30). Working backwards *(all assumptions)*: at 5% free-to-paid, 100 customers needs about 2,000 sign-ups.

| Phase | Do this | Target paid |
| --- | --- | --- |
| **Weeks 1–2: by hand** | Find sellers publicly asking "is this product worth selling?" in communities and X. Run the report for them and reply with the verdict, following each community's promotion rules. Call the first ten customers. | 10 |
| **Weeks 3–5: public teardowns** | Three posts or short videos a week: "We researched [trending product]. Verdict: NO-GO, here's why." The report is the content. NO-GO verdicts travel furthest. | 25 (35 total) |
| **Weeks 6–9: partners** | Ten Shopify educators and small agencies. Free Pro for them, 30% recurring for referrals. Their students are the primary user exactly. | 40 (75 total) |
| **Weeks 8–12: search and launch** | Publish teardowns as "Is [product] worth selling in 2027?" pages. Launch on Product Hunt with the ones that ranked. | 25 (100 total) |

**Stop rule:** if fewer than 3 of the first 100 free users pay, stop acquiring and fix the report. The problem is then the product, not the traffic.

**Watch weekly:** sign-up → report finished → wall seen → checkout started → paid, and month-two retention.

## Non-goals

Now: teams, API, ad spy data, supplier sourcing, trend charts, annual plans.
Later, with trigger: shareable report links (when teardowns bring sign-ups), price alerts by email (when watched prices bring people back).
Never: claims about competitors' sales.

## Risks

| Risk | Response |
| --- | --- |
| Scraping is slow and breaks the one-minute promise | Hard time limit per source, partial results shown as they land |
| Free API tiers run out during judging | 7-day cache on every external call, mock mode while building, and pre-run samples that cost nothing to view |
| An AI verdict that sounds confident and is wrong | Show evidence; derive GO/RISKY/NO-GO from the score in code; show confidence notes when sources were missing |
