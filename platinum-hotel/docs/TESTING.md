# Test report

Run on 30 December 2026: Linux, Node 22, PostgreSQL 16.16, Chromium. All data was made up for the tests.

| Suite | Command | Result |
|---|---|---|
| Business rules on PostgreSQL | `npm test` | 28 of 28 |
| Same rules on the preview's database | `npm run test:preview-db` | 28 of 28 |
| Browser tests on the production build | `npm run test:e2e` | 33 of 33 |
| Phone preview file, offline, 390 px | `npm run test:preview` | 11 of 11; 366 page views, none broken or wider than the screen |

| # | Workflow | Where |
|---|---|---|
| 1, 2, 4–9 | reservation, availability, confirm, check in, services, check out, invoice, payment | `stay.spec.ts` "W1–W2, W4–W9" |
| 3 | double booking | `stay.spec.ts` "W1, W3, W4": two visitors race for the last suite, one wins; also `hotel.test.ts` |
| 10 | day visitor | `operations.spec.ts` "W10" |
| 11, 12 | hall and meeting room | `operations.spec.ts` "W11", "W12" |
| 13 | restaurant sales | `operations.spec.ts` "W13, W6" |
| 14 | daily financial report, Excel, PDF, ledger check | `operations.spec.ts` "W14" |
| 15 | permissions for each role | `access.spec.ts` "W15" |
| 16, 17 | Arabic and English, phone | `site.spec.ts`, `preview.spec.ts` |
| 18 | backup and recovery | screen: `access.spec.ts`; recovery by hand: 61 tables compared, equal except the backup's own log lines, ledger intact, non-empty target refused |
| extra | room service ordered by the guest, sign-in refused for a stranger, repair request, charge on the room | `operations.spec.ts` "room service", `hotel.test.ts`, `preview.spec.ts` |

## Found by testing and fixed
Unpaid tickets showed nothing due; check-out did not issue the invoice; a missing VAT number blocked check-out instead of being asked for at tax setup; currency and number order was reversed in Arabic invoice totals, the new-reservation page and the chart tip; dates broke over several lines on phones.

## Not tested
- The Docker image and compose file (no Docker daemon was available).
- Real WhatsApp and email delivery (no credentials). The webhook's signature check was tested with a local key.
- Safari, iPhone and real Android devices. Only Chromium at phone size was used.
- Load with many simultaneous users, and an external security review.
