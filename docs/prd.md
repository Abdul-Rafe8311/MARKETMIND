# MarketMind: MVP PRD

Author: John (BMAD Product Manager). Status: final for MVP. Deadline: Sun 13 Dec 2026, 15:08 PKT.
Numbers marked *(assumption)* are planning guesses to replace with real data.

## Problem and users

A seller deciding what to stock spends an evening across Amazon, Google Shopping, Reddit and rival stores, then guesses anyway. A wrong guess costs inventory, ad spend and weeks.

**MarketMind answers one question: should I sell this?** Type a product or paste a link. Four agents research it live and return a verdict with the evidence behind it.

| Who | Job | Fit |
| --- | --- | --- |
| **Primary: the product tester.** Shopify seller or dropshipper testing 2–10 products a month | Kill bad ideas before spending on ads | Pays monthly, because the question comes back every week |
| Secondary: first-time store owner | Pick a first product without getting burned | One free report, some convert |
| Not for: enterprise category managers, agencies needing exports or API access | | Out of scope |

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

## Invariants

- **INV-1 Own data:** The system shall let a user read only their own rows.
- **INV-2 Server-side wall:** The system shall never send locked report content to a free user's browser. CSS blur is presentation, not protection.
- **INV-3 Plan integrity:** Only a signature-verified Stripe webhook shall change a plan or reset credits.
- **INV-4 No invented sales:** The system shall never state competitor sales figures. Review counts are labelled as a demand signal.
- **INV-5 Grounded quotes:** The system shall show a customer quote only if that text exists in a fetched source.
- **INV-6 Fair credits:** IF a report fails, THEN the system shall return the credit.
- **INV-7 Degrade:** IF one source fails, THEN the report shall finish with the rest and say what is missing.

## Paywall placement

The wall sits **after the verdict, at the moment the next question forms**. The free report has to be trustworthy enough that the locked part is worth paying for.

| Section | Free | Pro |
| --- | --- | --- |
| Verdict, score, reason | Yes | Yes |
| Market: price range, competitor count, review volume | Yes | Yes |
| Competitor table | Yes | Yes |
| Customer voice | How many complaints and praises were found | Everything |
| Strategy: price, angle, hooks | Blurred | Everything |

There are two upgrade moments: the blurred sections, and the second research attempt ("You've used your free report"). The second keeps the typed product visible.

## Pricing

| | Free | Pro |
| --- | --- | --- |
| Price | $0 | **$19 a month** |
| Reports | 1, ever | 30 a month |
| Customer voice and strategy | No | Yes |
| Saved reports | The one | All |

- **Why $19:** the comparison is one failed ad test, which usually costs more. It is also below the point where a solo seller needs to think about it.
- **Why 30:** about one a day. Enough never to feel metered, and it caps cost per customer.
- **Why one free report and not a trial:** each report costs real API money, and one complete answer shows the value.
- **Margin check:** cached lookups cost nothing for 7 days. Target under $0.15 a report, so a maxed-out Pro user costs under $4.50 *(assumption: verify against the first week's Apify bill)*.

## First 100 paying users

100 × $19 = **$1,900 MRR**. Working backwards *(all assumptions)*: at 5% free-to-paid, 100 customers needs about 2,000 sign-ups.

| Phase | Do this | Target paid |
| --- | --- | --- |
| **Weeks 1–2: by hand** | Find sellers publicly asking "is this product worth selling?" in communities and X. Run the report for them and reply with the verdict, following each community's promotion rules. Call the first ten customers. | 10 |
| **Weeks 3–5: public teardowns** | Three posts or short videos a week: "We researched [trending product]. Verdict: NO-GO, here's why." The report is the content. NO-GO verdicts travel furthest. | 25 (35 total) |
| **Weeks 6–9: partners** | Ten Shopify educators and small agencies. Free Pro for them, 30% recurring for referrals. Their students are the primary user exactly. | 40 (75 total) |
| **Weeks 8–12: search and launch** | Publish teardowns as "Is [product] worth selling in 2027?" pages. Launch on Product Hunt with the ones that ranked. | 25 (100 total) |

**Stop rule:** if fewer than 3 of the first 100 free users pay, stop acquiring and fix the report. The problem is then the product, not the traffic.

**Watch weekly:** sign-up → report finished → wall seen → checkout started → paid, and month-two retention.

## Non-goals

Now: PDF export, teams, API, ad spy data, supplier sourcing, trend charts, annual plans.
Later, with trigger: shareable report links (when teardowns bring sign-ups), price tracking (when month-two retention is under 70%).
Never: claims about competitors' sales.

## Risks

| Risk | Response |
| --- | --- |
| Scraping is slow and breaks the one-minute promise | Hard time limit per source, partial results shown as they land |
| Free API tiers run out during judging | 7-day cache on every external call |
| An AI verdict that sounds confident and is wrong | Show evidence; derive GO/RISKY/NO-GO from the score in code; show confidence notes when sources were missing |
