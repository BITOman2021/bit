# Platinum Hotel, Al Khuwair

Hotel management platform: public website (Arabic and English), reservations, front desk, day visitors, events and meetings, restaurant and other departments, accounts, WhatsApp, staff permissions and audit log.
Next.js 16, TypeScript, PostgreSQL 16, Drizzle, Tailwind. No hotel data is built in: rooms, prices and taxes are entered in the setup wizard.

- [دليل التشغيل والاستخدام](docs/GUIDE.ar.md)
- [Deployment and operations](docs/DEPLOY.md)
- [Test report](docs/TESTING.md)

## Local start
```sh
cp .env.example .env            # set DATABASE_URL, APP_URL=http://localhost:3000
npm ci && npm run db:migrate && npm run admin:create
npm run build && npm start      # website: /ar  management: /admin
```

## Layout
| Path | What it holds |
|---|---|
| `src/db/schema.ts`, `drizzle/` | tables, migrations, overlap and ledger rules enforced by the database |
| `src/server/services/` | business rules; every change to data goes through here |
| `src/server/ops.ts` | the list of staff operations: fields, permission, action |
| `src/app/[locale]`, `src/app/admin` | website and management pages |
| `demo/` | builds `dist/platinum-hotel-preview.html`, the same application in one file with sample data (`npm run build:preview`) |
