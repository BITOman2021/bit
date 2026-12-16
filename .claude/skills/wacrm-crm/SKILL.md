---
name: wacrm-crm
description: Install, run, configure and operate wacrm (open-source MIT WhatsApp CRM on Next.js 16 + Supabase + Meta Cloud API) for GSW or clients - local dev stack, Supabase/Meta env vars, Hostinger deploy, public REST API keys, and the wacrm-mcp server for driving the CRM from Claude. Use when the user mentions wacrm, a WhatsApp CRM, shared WhatsApp inbox, WhatsApp broadcasts/automations, or wacrm-mcp.
---

# wacrm — WhatsApp CRM (self-hosted)

Upstream: https://github.com/ArnasDon/wacrm (MIT) · docs: wacrm.tech/docs. Stack: Next.js 16, React 19, Tailwind v4, Supabase (Postgres+Auth+Storage+RLS), Meta WhatsApp Cloud API. Node >= 22.12.

## 1. Run locally (tested)
`bash .claude/skills/wacrm-crm/scripts/setup-local.sh` — clones to `~/wacrm`, `npm ci`, builds `mcp-server`, starts local Supabase in Docker (applies all `supabase/migrations/*`), writes `.env.local`, runs `npm run dev` on :3000.
Then sign up at http://localhost:3000/signup (local Supabase has no email confirmation).
Cloud sessions: Supabase images from `pkg-containers.githubusercontent.com` are blocked, the CLI falls back to public.ecr.aws/Docker Hub automatically.

## 2. Required env vars (production)
| Var | Source |
|---|---|
| NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY | Supabase → Project Settings → API |
| SUPABASE_SERVICE_ROLE_KEY | same page, server-only secret |
| ENCRYPTION_KEY | `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` (AES-256-GCM, 64 hex) |
| META_APP_SECRET | Meta for Developers → App → Basic (webhook HMAC); comma-list for several apps |
Recommended: NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_APP_LOCALE (en/ko/pt/es upstream; `ar` added by `patches/arabic-rtl.patch` — see "Arabic UI (RTL)" below). Optional: META_APP_ID (image-header templates), AUTOMATION_CRON_SECRET (Wait steps), META_API_VERSION, WHATSAPP_TEMPLATES_DRY_RUN=true for dev.
Migrations on hosted Supabase: `npx supabase link --project-ref <ref> && npx supabase db push`.

## 3. Deploy
Hostinger hPanel → Websites → Create site → Web App → import fork (Node 22), paste env vars, Deploy. Also runs on Vercel/Railway/VPS or Docker (`docs/docker.md`). HTTPS is mandatory for the Meta webhook.

## 4. Public API + MCP server
1. Dashboard → Settings → API keys (or `POST /api/account/api-keys` with `{name, scopes}` while logged in). Scopes: `contacts:read|write`, `conversations:read`, `messages:read`, plus send/broadcast scopes — grant the minimum.
2. Register the MCP server in Claude Code:
```bash
claude mcp add wacrm -e WACRM_BASE_URL=https://crm.example.com -e WACRM_API_KEY=wacrm_live_xxx -- npx -y wacrm-mcp
# or a local build: -- node ~/wacrm/mcp-server/dist/index.js
```
Read-only by default. `WACRM_ENABLE_WRITES=true` enables send_message/create_contact/update_contact; `WACRM_ENABLE_BROADCASTS=true` enables broadcasts (needs explicit confirm). Tools: whoami, list_contacts, get_contact, list_conversations, get_conversation, list_messages, get_broadcast (+ writes).
Never commit API keys; never enable broadcasts without the user's explicit approval (real WhatsApp sends cost money and affect number quality rating).

## 5. Go-live checklist (WhatsApp)
Meta Business verified → WABA + phone number → permanent System User token → in wacrm Settings → WhatsApp: Phone Number ID, WABA ID, token → set webhook URL `https://<domain>/api/whatsapp/webhook` + verify token in Meta App → subscribe `messages` field → submit templates (Marketing/Utility) for approval. Troubleshooting: upstream `docs/whatsapp-connection-troubleshooting.md`.

## Arabic UI (RTL)

`patches/arabic-rtl.patch` (against upstream `183b310`) adds:
- `messages/ar.json`: all 2,568 strings in Modern Standard Arabic, with key/ICU parity enforced by `src/i18n/messages.test.ts`. Examples are adapted to Oman (+968 numbers, Sun–Thu hours, a GSW sample AI prompt).
- `ar` registered in `next.config.ts`, `src/i18n/request.ts`, `src/lib/i18n/translate.ts` and `format-locale.ts`. The date/number locale is `ar-OM-u-nu-latn`, so digits stay Latin (0-9), which suits phone numbers and amounts.
- `<html dir="rtl">` via `src/lib/i18n/direction.ts`, with the IBM Plex Sans Arabic font (next/font, `--font-arabic`).
- Physical Tailwind classes converted to logical ones (ms/me/ps/pe/start/end/border-s/e/rounded-s/e/text-start/end) in 73 files, plus `rtl:` fixes for the switch, the mobile sidebar slide, the tremor bar-chart spacing and directional arrow/chevron icons.

Apply it with `WACRM_LOCALE=ar scripts/setup-local.sh` (the default), or by hand: `git apply patches/arabic-rtl.patch`, then set `NEXT_PUBLIC_APP_LOCALE=ar` and restart `npm run dev` or rebuild. The locale is inlined at build time.
Verify with `npx vitest run src/i18n/messages.test.ts` (13/13) and `npx tsc --noEmit`.
Known gaps:
- The theme mode label ("Dark") in the settings nav still comes from code.
- The upstream currency list has no OMR.
- Sheets keep `side="right"`.

Arabic step-by-step Meta Business + WhatsApp Cloud API setup: `docs/meta-whatsapp-setup-ar.md`.
Hostinger production deploy (Arabic, step by step): `docs/deploy-hostinger-ar.md`; build the deploy repo with `scripts/prepare-deploy-repo.sh`.
