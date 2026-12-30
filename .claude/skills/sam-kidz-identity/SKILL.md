---
name: sam-kidz-identity
description: The SAM KIDZ (سام كيدز) brand identity - colors, Cairo type, Arabic title style, logo and character color rules. Use for any Sam Kidz visual - episode titles, thumbnails, Shorts, captions, end cards, channel art, posters, web pages or merchandise - and whenever the user mentions Sam Kidz colors, fonts or branding.
---

# SAM KIDZ identity

Taken from the published look (logo, Shorts, approved character art), not invented. Keep new work consistent with it. Tokens: `assets/tokens.css`.

## Colors

| Role | Hex | Use |
|---|---|---|
| Navy | `#10286E` | Title outline, dark backgrounds, body text |
| Yellow | `#FFD600` | Title fill |
| Cream | `#FFF8E1` | Light backgrounds |
| Maroon | `#8B1F2B` | Sami, Omani accents |

Logo accents: sky `#39A5E8` (K), teal `#36CCA6` (i), pink `#F14E78` (d), green `#57CD26` (z).
Character colors: Sami `#8B1F2B` (massar), Sarah `#F352AF` (hoodie), Birro and Bony `#0A7FF3` (cap, backpacks), Safsoof `#F1D11A` (feathers).

Accents and character colors were sampled from compressed frames, so they are approximate. Replace them when the original logo file is available.

## Contrast

| Pair | Ratio |
|---|---|
| White on navy | 13.5 |
| Navy on cream | 12.7 |
| Yellow on navy | 9.6 |
| White on maroon | 9.0 |

- Small text uses only these pairs.
- Logo accents and the other character colors are for shapes and large elements. White on Birro blue is 3.9: large text only.
- Never put yellow text on a light background or a photo without the navy outline.

## Type

One family, Cairo (free, npm `@fontsource/cairo`), for Arabic and Latin.
- Titles: Cairo 900, yellow fill, thick navy outline with round joins (about 20% of font size as total stroke width).
- Text and captions: Cairo 600, navy on light or white on navy.
- The rounded lettering of "Sam Kidz" belongs to the logo artwork. Do not imitate it with a font.

## Titles

Draw Arabic with a real font, never with an image or video model. The script writes a transparent PNG, or composites onto a scene:

```bash
npm i --no-save @fontsource/cairo   # any folder; run the script from there
node <skill>/scripts/title.cjs "سرّ قلعة نزوى" title.png --size 1920x1080
node <skill>/scripts/title.cjs "مَن كسرها؟" thumb.png --size 1280x720 --bg scene.png --pos top
```

- Options: `--pos top|bottom` (default bottom), `--font-size N` (default: largest up to 14% of the frame width that fits). It needs Playwright.
- Use at most 3-4 words. Pick the position that covers no face, and look at the result before delivering it.
- For CSS or Remotion, use SVG `<text>` with `stroke-linejoin: round; paint-order: stroke`. `-webkit-text-stroke` leaves spikes on Arabic letters.
- Video overlay: `ffmpeg -i in.mp4 -i title.png -filter_complex "overlay=enable='between(t,0,3)'" -c:a copy out.mp4`

## Logo

- Colorful "Sam / Kidz" with navy and white outline and a star. Small, bottom-left, in episodes.
- No original file is in this project. Ask the user for the transparent PNG or SVG. Do not redraw it, regenerate it, or crop it from video for final work.

## Characters

- Sami is always the lead, in every episode and key visual. Supporting cast: Sarah, Birro, Bony, Safsoof. Loli Kids is retired; do not use it.
- Sami wears a deep maroon wrapped massar and a white dishdasha. The red cap in the vector clips under `samkidz/` is not the approved design.
- Match approved reference images; do not redesign characters. For voices, references and episode workflow use the `sam-kidz-production` skill when available.

## Before delivering

1. Colors come from the tables above.
2. Titles are Cairo 900 with a clean navy outline, and every Arabic letter joins correctly.
3. No text covers a face.
4. Small text uses an approved contrast pair.
5. Sami is present and matches the approved design.
