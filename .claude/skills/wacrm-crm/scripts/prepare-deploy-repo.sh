#!/usr/bin/env bash
# Build a deployable wacrm repo with the Arabic/RTL patch committed, ready to push
# to your own (private) GitHub repo that Hostinger imports.
#   usage: prepare-deploy-repo.sh <target-dir> [git-remote-url]
set -euo pipefail
TARGET="${1:?target dir}"; REMOTE="${2:-}"
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
BASE=183b310aa964088da1bd8acd35d97536b38ba76f
[ -e "$TARGET" ] && { echo "$TARGET already exists"; exit 1; }
git clone https://github.com/ArnasDon/wacrm.git "$TARGET"
cd "$TARGET"
git remote rename origin upstream
git checkout -B main "$BASE"
git apply "$SKILL/patches/arabic-rtl.patch"
git add -A
git -c user.name="${GIT_AUTHOR_NAME:-GSW}" -c user.email="${GIT_AUTHOR_EMAIL:-gsw@localhost}" \
  commit -q -m "GSW: Arabic UI with RTL support (ar locale)"
echo "Ready: $TARGET (branch main, upstream remote = ArnasDon/wacrm)"
if [ -n "$REMOTE" ]; then
  git remote add origin "$REMOTE"
  git push -u origin main
fi
