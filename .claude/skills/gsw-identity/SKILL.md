---
name: gsw-identity
description: The GLOBAL SNOW WING (GSW, الجناح الثلجي العالمية) brand identity - navy and gold colors, Playfair Display / Inter / Tajawal / Amiri type, logo rules, components and an A4 document template. Use for any GSW visual - proposals, quotations, company profile, presentations, letterheads, social posts, videos, signage or web pages - and whenever the user mentions GSW colors, fonts, logo or branding.
---

# GSW identity

This is the proposal style approved in November 2026, now the single GSW identity. It replaces the older social palette (`#182E45`, `#BE9A4F`, Cinzel, Noto Kufi Arabic, IBM Plex Sans Arabic). Pieces already produced under `yellowblue/` stay as they are; new work uses this skill.

Tokens: `assets/tokens.css`. Character: refined engineering, trustworthy, formal. Generous spacing, strict grid, thin gold rules, formal Arabic, no emoji.

## Colors

| Role | Hex | Use |
|---|---|---|
| Navy | `#14254A` | Primary: backgrounds, headings, table headers |
| Navy deep / mid | `#0B1631` / `#22386A` | Gradients, secondary bars |
| Gold | `#C9A24A` | Accents, rules, text on navy |
| Gold light | `#E3C27A` | Highlights on navy |
| Gold dark | `#7D5F1C` | Small gold text on white or cream (added for legibility) |
| Charcoal | `#3B3F46` | Secondary |
| Text / muted | `#2A2F3A` / `#6B7180` | Body / captions |
| Rules / cream | `#ECEFF4` / `#F4EFE2` | Lines / section bands |

## Contrast

White on navy 15.1, navy on cream 13.1, text on white 13.4, gold light on navy 8.8, gold on navy 6.3, gold dark on white 6.0 and on cream 5.2, muted on white 4.9.

- Gold on white is only 2.4. Use it there for rules, badges and the Arabic half of a large bilingual section title, never for information that appears nowhere else.
- Muted on cream is 4.3: use text color on cream bands.

## Type

All free: `npm i @fontsource/playfair-display @fontsource/inter @fontsource/tajawal @fontsource/amiri`

| Use | Font |
|---|---|
| Latin headings, large numbers | Playfair Display 600/700 |
| Latin body | Inter 400/600 |
| Arabic headings, body, labels | Tajawal 400/700/800 |
| Arabic cover title | Amiri 700 |

- Never letter-space Arabic. Letter-spacing is for Latin kickers only.
- Numbers in tables are tabular and right-aligned.

## Logo

- Primary logo: `assets/gsw-logo.png` (transparent, 700x404): G navy, S charcoal, W gold, with gold English and Arabic wordmarks.
- Put it on white or cream. On navy or a photo, place it on a white rounded plate, because the G and S disappear on dark.
- At 700 px it is sharp up to about 6 cm wide in 300 dpi print. For signage or large print, ask the user for a vector file.
- Do not recolor, stretch, redraw or regenerate it with an image model.
- `yellowblue/set*/assets/gsw-logo.jpg` (gold skyline on a dark texture) is an older alternative. Do not use it in new work unless the user asks.
- Tagline: "We Build Your Vision".

## Components

- **Cover:** full-bleed navy radial gradient, white logo plate, thin gold flowing lines suggesting a wing, letter-spaced gold kicker, Playfair title with its second line in gold, Arabic title in Amiri, 2x2 info grid with a gold edge.
- **Inner page:** small logo and page number, 2px navy rule with a short gold accent, navy footer bar with a gold top border.
- **Section title:** Playfair navy, then the Arabic title in gold Tajawal.
- **KPI tiles:** navy gradient, large gold Playfair number, English and Arabic labels, gold bottom border.
- **Tables:** navy header, cream section rows with a gold edge, Arabic line under the English description, Grand Total row navy with gold text.
- **Scope cards:** navy top border, gold circular letter badge.
- **Social posts and video:** the same colors, fonts and logo plate. One idea per frame, large Tajawal 800 headline, a thin gold rule, navy or cream background.

## Documents

`assets/template.html` has a cover and an inner page with these components. Copy it, fill it in, then export:

```bash
npm i --no-save @fontsource/playfair-display @fontsource/inter @fontsource/tajawal @fontsource/amiri
node <skill>/scripts/pdf.cjs my-doc.html my-doc.pdf   # run where the fonts were installed; needs Playwright
```

Keep `tokens.css` and `gsw-logo.png` beside the copied HTML. `pdf.cjs` warns when a page overflows.

- `[____]` marks missing information. Never invent prices, quantities, registration or tax numbers, or contact details. List what is still missing when delivering.
- Company data, proposal structure, pricing rules and the audit checklist come from the `gsw-proposals-contracts` skill when available. This repository is public, so do not copy client names, prices or contract terms into it.

## Before delivering

1. Only the colors and fonts above are used.
2. The logo is the real file, on a light surface.
3. Arabic is right-to-left, joined, and not letter-spaced.
4. No small gold text on white or cream.
5. No page overflows, and every `[____]` is filled or reported.
