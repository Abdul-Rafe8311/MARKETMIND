# MarketMind: UX

Author: Sally (BMAD UX Designer). Builds on [prd.md](prd.md).

## Idea

Sellers think in shelves and price tickets, so the product looks like a shop shelf edge rather than another dashboard. Bright ticket yellow, deep indigo ink, and heavy condensed numerals like the ones on a supermarket price label.

**The signature is the price shelf:** one thick rail with every competitor's price hanging from it as a ticket, at its true position. Gaps in the market are literally gaps on the shelf. It appears on the landing page and in every report. Everything around it stays quiet.

## Tokens

| Token | Value | Use |
| --- | --- | --- |
| `ticket` | `#FFD21F` | Landing hero, selected states. Never text on white |
| `ink` | `#17153B` | Text, primary buttons, the rail |
| `paper` | `#FFFFFF` | Page and tickets |
| `shelf` | `#F1F1F6` | Recessed areas |
| `line` | `#D9D8E5` | Borders |
| `muted` | `#5C5A78` | Secondary text (6.4:1 on white) |
| `amber` | `#F79A1C` | RISKY fill, with ink text |
| `go` / `risky` / `nogo` | `#0A7A48` / `#A84B00` / `#C0192F` | Verdicts only, always with the word |

**Type:** Archivo variable, one family, using its width axis. Headlines and numerals at 75% width, weight 800. Body at normal width, 16px, weight 400. Scale: 14, 16, 20, 28, 44, 72.

**Layout:** left-aligned, 1080px max. Tickets have square corners with one clipped corner. Inputs and buttons use 8px. Headings and space divide sections, not identical cards.

**Motion:** something moves when something happens: an agent finishing, findings arriving, the score filling in. Reduced motion is respected. Full rules: [MASTER.md](../design-system/marketmind/MASTER.md).

## The first minute

| Second | User sees |
| --- | --- |
| 0 | "Should you sell it?", one input, and a sample verdict already filled in |
| 5 | Typed a product, pressed **Research it** |
| 15 | One click on Google, back with the product still filled in |
| 18 | Report page open, first agent already working |
| 25 | "Found 24 listings on Google Shopping" |
| 40 | Price shelf and competitor table appear |
| 60 | Verdict |

## Screens

**Landing `/`**
```
( [MarketMind]   How it works  Sample report  FAQ  Pricing  Sign in  [Start free] )   floats
Know Before                         dithered tumbler, scanned,
You Stock.                          with four findings pinned
[ Product name or link ][Analyze Product]
[Explore Sample Report]
---- demo: four agents work, then GO 82 (example data) ----
Google Shopping | Amazon | TikTok | Reddit and reviews
01 / 02 / 03, each sliding over the last
Four agent cards, each with its own picture
---- a whole sample report in a window, tilts in ----
Hunch versus MarketMind
Free / Pro (recommended) / Max, then FAQ
#### electric blue: Analyze Your First Product ####
```

**Login `/login`:** pitch over a dithered product on the left, form on the right. On a phone, the form with a strip of the picture above it. Google button, then email. After sending: "Check your inbox" with the address and a way to change it. If a product was typed, it says "Sign in to research *ice roller*".

**Signed-in pages** share a sidebar in three groups: Research, Track and Account. On a phone it's a menu that slides in. Cards are navy with a thin blue border (`card` and `edge`).

- **Overview `/dashboard`:** the product box, total reports, reports left, the split of verdicts, recent research and saved products. With no reports left, the box becomes an upgrade card and keeps the typed product. A new user sees "Research your first product".
- **New product research `/new`:** just the product box.
- **Research history `/reports`:** every report as a card, with search, a verdict filter and sorting.
- **Saved products `/saved`:** competitors saved from reports. Pro and Max.
- **Market trends `/trends`:** the user's own reports compared on TikTok views, reviews, listings and price. Never invented market data.
- **Price watch `/watch`:** watched products. Max.
- **Subscription `/subscription`, Settings `/settings`, Profile `/profile`:** plan and upgrades; CSV download, billing and privacy; email and sign out. `/account` redirects to Profile.

**Report `/report/[id]`:** top to bottom
1. Product name and verdict ticket. While running, the ticket area holds the agent timeline.
2. While running: four agent cards (Google Shopping, Amazon, TikTok, Review Intelligence) feeding one verdict. Every state comes from what the server has saved; `lib/agent-progress.ts` holds the rules. When done: a section bar that stays at the top.
3. Market: three numbers and the price shelf.
4. Competitors: a price and reviews chart, then cards.
5. Customer voice (Pro and Max)
6. Strategy (Pro and Max), with the profit estimate (Max)

**Paywall:** inside the report at sections 5 and 6. The heading and the true count stay readable ("5 complaints found"), and placeholder bars are blurred behind one button: **Unlock with Pro, $10/mo**. Returning from Stripe shows "Unlocking your report" until the webhook lands.

**Pricing `/pricing`:** three columns, Free, Pro and Max, and what a cancelled plan keeps.

**Privacy `/privacy` and Terms `/terms`:** plain text, linked from the footer on every page.

## States

| Screen | Empty | Loading | Error |
| --- | --- | --- | --- |
| Dashboard | "Your reports will appear here." with three sample reports | Skeleton rows | "Couldn't load your reports. Reload to try again." |
| Start research | Button disabled until 2 characters | "Starting" | Reason, and the text stays |
| Report | n/a | Agent timeline | "This research didn't finish. Your credit is back." with **Try again** |
| Competitors | "No competitors found for this exact product." | Skeleton | Note naming the source that didn't respond |
| Customer voice | "Not enough public reviews to summarise." | Skeleton | Same |
| Checkout | n/a | "Opening Stripe" | "Checkout didn't open. Try again." |
| Login | n/a | "Sending" | Expired link: "That link has expired. Send a new one." |

## Floor

Usable at 360px with no sideways scroll. Visible focus ring. Every input labelled. Progress announced with `aria-live="polite"`. Verdicts are never colour alone. Touch targets at least 44px.
