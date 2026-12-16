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
Recommended: NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_APP_LOCALE (en/ko/pt/es — no Arabic catalogue upstream; add `messages/ar.json` + RTL to localise). Optional: META_APP_ID (image-header templates), AUTOMATION_CRON_SECRET (Wait steps), META_API_VERSION, WHATSAPP_TEMPLATES_DRY_RUN=true for dev.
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
