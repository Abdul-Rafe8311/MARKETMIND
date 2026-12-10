# MarketMind design system

The source of truth for how MarketMind looks and moves. Started from ui-ux-pro-max ("data-dense dashboard"), then fitted to our identity: the generated blue palette and Fira fonts were rejected. A file in `pages/` overrides this one for that page. Screens and wording are in [docs/ux.md](../../docs/ux.md).

## Idea

A shop's shelf edge, not another dashboard. Bold like a price tag, trustworthy because every claim sits next to its number, data-driven because the numbers are the biggest thing on the page.

## Colour

Defined once per theme in `app/themes.css`. `lib/theme.ts` picks the theme for the whole site. Text on a fill uses that fill's `on-` colour (`bg-panel text-on-panel`, `bg-ticket text-on-ticket`). Never write a hex in a component (the PDF is the exception: it can't read CSS).

The site uses the `dark` theme: near-black, white and electric blue. The table lists `current`, the original yellow and navy; see `themes.css` for the rest.

| Token | `current` value | Use |
| --- | --- | --- |
| `ticket` | `#FFD21F` | Hero, price tickets, the one main upgrade button. Never text on white |
| `ink` | `#17153B` | Text, main buttons, the rail |
| `paper` / `shelf` / `line` | `#FFFFFF` / `#F1F1F6` / `#D9D8E5` | Page / recessed areas / borders |
| `muted` | `#5C5A78` | Secondary text |
| `go` / `risky` / `nogo` | `#0A7A48` / `#A84B00` / `#C0192F` | Verdict text |
| `go-fill` / `risky-fill` / `nogo-fill` | `#0A7A48` / `#F79A1C` / `#C0192F` | Verdict as a filled tag |
| `panel` | `#17153B` | Dark sections, the live panel, the footer |

Verdict colour always comes with the word. Text contrast is at least 4.5:1.

The marketing pages sit in a `.night` wrapper, which deepens the theme to navy and electric blue. The app and login are outside it.

## Type

Archivo variable, one family. Headings and numerals use `label-type`: 75% width, weight 800. Body is 16px, normal width, never under 14px.

Landing headlines use `display-type` instead: the wide end of the same family.

## Shape and space

The landing page is wider (1240px), with 24px corners on its large panels. Everywhere else:

Square corners, with one clipped corner on tickets (`ticket-shape`). Buttons and inputs use 8px. The floating bar, sample frame and demo panel use 16px. Content is 1080px wide at most, left-aligned. Space and headings divide a page. Cards are only for things you can open.

## Signature

**The price shelf:** competitors' prices hang from one rail as yellow tickets. The median is a dashed line. Our suggested price is a solid green line, and only people who paid see it.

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
