# MarketMind design system

The source of truth for how MarketMind looks and moves. Started from ui-ux-pro-max ("data-dense dashboard"), then fitted to our identity: the generated blue palette and Fira fonts were rejected. Screens and wording are in [docs/ux.md](../../docs/ux.md).

## Idea

One answer, said loudly. Condensed price-tag lettering on burgundy and white, trustworthy because every claim sits next to its number. Every page, from the landing page to settings, is built from the same parts.

## Colour

Defined once in `app/tokens.css`. Never write a hex in a component (the PDF is the exception: it can't read CSS).

A **tone** sets every colour for what's inside it, so a component never needs to know its background:

| Tone | Background | Use |
| --- | --- | --- |
| `tone-light` | `#FFFFFF` | Pages, and every card on any background |
| `tone-blush` | `#FBF1F2` | Alternating bands, and the app behind its cards |
| `tone-brand` | `#7A1029` | Burgundy bands and page heroes |
| `tone-deep` | `#3A0714` | Landing hero, footer, the agents at work |

`brand` is the accent: burgundy on light tones, white on dark ones. Verdict colours (`go`, `risky`, `nogo`) are accents only, always with the word, and never a whole block. Text contrast is at least 4.5:1.

## Type

Archivo, at two widths. `type-display` (75% wide, weight 800, uppercase) is the only display face. Everything else is plain Archivo.

| Class | Size | Use |
| --- | --- | --- |
| `type-h1` | 44 to 88px | One per page |
| `type-h2` | 36 to 64px | Each band |
| `type-h3` | 26px | Cards and lists |
| `type-lead` | 18 to 20px | The paragraph under a heading |
| body, `text-sm` | 16px, 14px | Text, captions |

## Components

In `components/ui`. Use these before writing anything new.

| Component | Looks like |
| --- | --- |
| `Section`, `SectionHeader` | A full-width band whose rounded top slides over the one before |
| `PageHero` | The burgundy band a page opens with |
| `Card` | White, 24px corners, one shadow. `CARD_LINK` if it opens something |
| `StatTile` | One number and what it means |
| `Button`, `Badge`, `Tabs`, `Input` | Pills |

The navbar and footer are in the root layout, so every page has them. Content is 1240px wide at most, left-aligned.

## Signature

**The bands:** light and burgundy sections with rounded tops, each sliding over the last. **The price shelf:** competitors' prices hang from one rail as tags. The median is a dashed line. Our suggested price is a solid green line, and only people who paid see it.

## Motion

| Name | Use | Time |
| --- | --- | --- |
| `animate-rise` | New findings and sections arriving | 450ms |
| `animate-appear` | A page fading in | 250ms |
| `animate-pop` | A marketplace or agent finishing | 350ms |
| `animate-scan` | The scanner beam, only while something is really being scanned | 1.6s loop |
| transitions | Hover, focus, press | 150 to 200ms |

| `Reveal` | Landing sections fading and sliding up once, 80ms apart | 600ms |
| `animate-lift` | The landing headline, once | 900ms |
| `animate-drift`, `animate-sweep` | The landing glow, and the scan line over the hero product | 18s, 5s loop |
| `TiltIn` | The sample report rising into place, tied to scroll | scroll |
| `Demo` | The landing demo: four agents work, then the verdict lands | 6.4s, once |

Motion means something happened. The landing page may also move to show how the product works. Landing animation uses framer-motion, loaded after first paint. Animate only transform and opacity (and the score ring's stroke, and the FAQ's row height). Reduced motion shows the end state at once.

## Rules

- One main action per screen.
- Show the plain-language meaning beside every number.
- Never show a locked value, even blurred. Placeholders are empty shapes.
- Every page has loading, empty and error states that say what to do next.
- Icons are Lucide. No emoji.

## Before shipping a screen

- [ ] No sideways scroll at 360px; looks right at 768 and 1280
- [ ] Touch targets at least 44px
- [ ] Works by keyboard, with a visible focus ring
- [ ] Sticky bars don't cover what they link to
- [ ] Anything on hover is also available by tap, focus or plain text
- [ ] Reduced motion checked
