# Clockroach site theme — logo palette

The website now uses the same ink / paper / brown / green palette as the logo
instead of the old navy + indigo + neon-green theme. The logo itself is unchanged.

## Tokens

| Token | Hex | Use |
|---|---|---|
| Ink | `#0B1512` | Page background, button text on green |
| Surface | `#131C17` | Cards, mockup chrome |
| Raised | `#1A2620` | Inputs, raised panels |
| Paper | `#F4F0E8` | Headings, primary text |
| Cream | `#EFE3D0` | Secondary headings, clock hands |
| Brown | `#6E3A24` | Logo/roach, warm borders |
| Copper | `#B4532A` | Problem/warning accent, stop button |
| Amber | `#D9A066` | Setup accent, numbers, secondary highlights |
| Green | `#17B26A` | Primary CTA, links, active navigation |
| Green soft | `#4FD08A` | Hero highlight, timer digits |
| Muted | `#9AA8A0` | Body copy |
| Muted 2 | `#7E8C83` | Captions and footer copy |

## What changed

- `global.css` now defines the tokens and remaps the existing Tailwind indigo,
  violet, cyan, blue, rose, emerald and slate utilities to the logo palette.
  Existing component class names keep working without a page-by-page rewrite.
- All inline hex and rgba colours in the Astro/React pages were mapped to the
  palette: clock face, extension mockup, section accents, glows, borders,
  particles, buttons and cards.
- Green buttons use ink text (`#0B1512`) instead of white so the contrast is
  **6.74:1** instead of 2.43:1.
- The stop button uses the darker copper gradient so paper text passes contrast.
- Emoji icons in the homepage feature cards, About cards and Contact cards were
  replaced with decorative inline SVG icons in green/amber/copper.
- `og-image.png`, `docs/homepage.png` and `docs/pricing-page.png` were regenerated with the new palette.

## Interaction

- Standard browser cursor restored. The custom cockroach pointer, its tracking code and `cursor: none` rules were removed.
- The rolling page clock was verified after a clean dev restart: its rotation and active section update on scroll.

## Accessibility

- Body text: paper/muted on ink = 7.5:1 or better.
- Green links/CTAs: 6.7:1 against ink.
- Active nav and hero highlight: 9.9:1.
- Footer/caption text: 5.3:1.
- No colour alone is used to convey state; labels remain present.
- Icons are `aria-hidden="true"` and decorative.
- Focus-visible rings use signal green; reduced-motion disables nonessential animation.

## Files

- `Clockroach website/src/styles/global.css` — tokens and Tailwind remap
- `Clockroach website/src/components/ClockroachSite.tsx` — homepage theme + icons
- `Clockroach website/src/components/Header.astro`, `Footer.astro`
- `Clockroach website/src/pages/*.astro`
- `Clockroach website/public/og-image.png`
