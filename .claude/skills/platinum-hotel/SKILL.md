---
name: platinum-hotel
description: Rules and commands for the Platinum Hotel (Al Khuwair, Muscat) management platform in platinum-hotel/. Use for any change to its website, booking, finance, WhatsApp, admin pages, tests or the single-file phone preview.
---
# Platinum Hotel
Next.js 16 app in `platinum-hotel/`. Read `README.md`, then the file you change.

## Facts
- Operating company: Funun Hospitality and Project Management LLC (FHG). It manages the hotel; do not call it the investor.
- Booking and contact number: +968 72450894. Not confirmed as a WhatsApp number.
- Welcome message is signed by سارة بنت بلقاسم شرطاني, chief executive of Funun. The wording and the English spelling of the name await approval.
- Hotel photographs live in `demo/photos` (git-ignored) with their source in `demo/main.tsx`; rights are not confirmed.
- Not confirmed: star rating (show no stars), room count and types, prices, tax rates, address wording, photo rights. Show unconfirmed facts only as suggestions with a source. Never invent them.

- Logo: the hotel has none yet; the earlier Platinum artwork was rejected. Use the Funun logo as the main mark (`public/brand/funun.png`, `funun-mark.png`, `public/icons/*`) and write "Platinum Hotel" as plain text. Never draw a hotel logo; replace these files when the original arrives.

## Rules
- Money is integer baisa. Dates follow Asia/Muscat; accounting uses `properties.business_date`.
- Never edit or delete ledger rows; add a reversal with a reason.
- A staff action is an entry in `src/server/ops.ts` calling a service; the service checks the permission again. Inside a transaction use the passed `t`, never the global `db`.
- Never show a message as sent unless the provider returned an id.
- Every text has Arabic and English. Put Arabic amounts with a currency in `tabular-nums`, not `.num`.
- No default passwords, no secrets in the repo (it is public), sample data only in databases ending `_demo` or `_e2e` and in the preview.

## Before saying done
`npm run typecheck && npm test && npm run build && npm run test:e2e`, then `npm run build:preview && npm run test:preview`. Update `docs/TESTING.md` with the real result, including what was not tested.
