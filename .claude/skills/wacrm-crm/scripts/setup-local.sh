#!/usr/bin/env bash
# Clone wacrm, start local Supabase (Docker), write .env.local, run Next.js dev on :3000.
set -euo pipefail
DIR="${WACRM_DIR:-$HOME/wacrm}"
[ -d "$DIR" ] || git clone --depth 1 https://github.com/ArnasDon/wacrm.git "$DIR"
cd "$DIR"
npm ci --no-audit --no-fund
(cd mcp-server && npm ci --no-audit --no-fund && npm run build)
docker info >/dev/null 2>&1 || { (dockerd >/tmp/dockerd.log 2>&1 &); sleep 8; }
export SUPABASE_TELEMETRY_DISABLED=1 DO_NOT_TRACK=1
npx -y supabase@latest start -x studio,imgproxy,vector,logflare,edge-runtime,realtime,mailpit,pooler
ST=$(npx -y supabase@latest status -o env)
ANON=$(echo "$ST" | sed -n 's/^ANON_KEY="\(.*\)"/\1/p')
SRV=$(echo "$ST" | sed -n 's/^SERVICE_ROLE_KEY="\(.*\)"/\1/p')
if [ ! -f .env.local ]; then
cat > .env.local <<ENV
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=$ANON
SUPABASE_SERVICE_ROLE_KEY=$SRV
ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
META_APP_SECRET=local-dev-placeholder
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_APP_LOCALE=en
WHATSAPP_TEMPLATES_DRY_RUN=true
ENV
fi
nohup npm run dev >/tmp/wacrm-next.log 2>&1 &
echo "wacrm dev server starting on http://localhost:3000 (log: /tmp/wacrm-next.log)"
