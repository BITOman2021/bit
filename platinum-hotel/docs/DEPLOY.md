# Deployment and operations

Needs: a Linux server (2 CPU, 4 GB RAM is a sensible start; watch the load and adjust), a domain pointing to it, Docker with Compose.

1. `cp .env.example .env`, then set `POSTGRES_PASSWORD` (letters and digits only, it is part of an address), `DOMAIN`, `APP_URL=https://<domain>`, and `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` (`openssl rand -base64 32`).
2. `docker compose up -d --build`. The database is created and migrated at start; Caddy obtains the HTTPS certificate.
3. `docker compose exec app npm run admin:create`. There is no default account or password.
4. Sign in at `/admin` and finish the setup wizard. Online booking stays closed until it is complete.

Without Docker: Node 22, PostgreSQL 16 with `btree_gist` and `pgcrypto`, `pg_dump` 16, and `npx playwright install --with-deps chromium` for PDFs. Then the steps in the README behind an HTTPS reverse proxy that adds `X-Forwarded-For`.

**Backups.** "System and backups" or `npm run backup` writes the database, uploaded files and checksums to `BACKUP_DIR` and keeps the last `BACKUP_KEEP`. Run it nightly: `0 3 * * * cd /srv/platinum-hotel && docker compose exec -T app npm run backup`. Copy the folder to another place; a backup on the same server does not survive losing the server.

**Recovery.** Create an empty database, then `RESTORE_DATABASE_URL=postgres://… npm run restore -- <file>.dump --files <empty folder>`. It checks the checksums and the ledger, and refuses a database that is not empty. Point `DATABASE_URL` and `STORAGE_DIR` at the restored copies.

**Updates.** Back up, `git pull`, `docker compose up -d --build`. Migrations run at start.

**Health.** `GET /api/health` returns 200 when the database answers.

## Needs an account or subscription
| Feature | What to provide | Until then |
|---|---|---|
| WhatsApp messages | Meta Business account, verified number, permanent token, app secret, approved templates; webhook `https://<domain>/api/whatsapp/webhook` | messages are stored as "Not sent: channel not connected" |
| Email | `SMTP_URL`, `SMTP_FROM` | same |
| Online card payment | a contract with a payment gateway, then development | not included; card payments are recorded by staff with the terminal's reference |
| Booking.com and other OTAs | a channel manager contract, then development | OTA bookings are entered by staff with that source |
| App Store / Google Play | developer accounts and a packaged app | the website installs from the browser as an app (PWA) |
