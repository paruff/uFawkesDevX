#!/usr/bin/env bash
# Live check: with the stack up, the local test login gets into Backstage and sees the catalog.
# Walks the same pages a browser does: Backstage, Dex's login form, and back.
# Retries, because the catalog fills a little after Backstage reports healthy; the last failure exits 1.
set -euo pipefail

backstage=${BACKEND_BASE_URL:-http://localhost:7007}
email=learner@example.com
# Ask the running Dex, so a password changed in .env works here too
password=$(docker compose exec -T dex printenv BACKSTAGE_PASSWORD)

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
fetch() { curl -fsSL --max-time 20 -b "$work/cookies" -c "$work/cookies" "$@"; }

cat > "$work/token.py" << 'PY'
# The last page hands the browser a URL-encoded JSON answer, with a token or an error in it.
import re
import sys
from urllib.parse import unquote

page = unquote(open(sys.argv[1]).read())
found = re.search(r'"backstageIdentity":\{.*?"token":"([^"]+)"', page)
if not found:
    error = re.search(r'"message":"([^"]+)"', page)
    sys.exit(error.group(1) if error else "Dex refused the login")
print(found.group(1))
PY

attempt() {
  local form token systems
  rm -f "$work/cookies"
  form=$(fetch -o /dev/null -w '%{url_effective}' \
    "$backstage/api/auth/oidc/start?env=production&flow=popup&scope=openid%20profile%20email&origin=$backstage") || return 1
  fetch -o "$work/result.html" --data-urlencode "login=$email" --data-urlencode "password=$password" "$form" || return 1
  token=$(python3 "$work/token.py" "$work/result.html") || return 1
  systems=$(fetch -H "Authorization: Bearer $token" "$backstage/api/catalog/entities?filter=kind=system" \
    | python3 -c 'import json, sys; print(len(json.load(sys.stdin)))') || return 1
  if [ "$systems" -lt 1 ]; then
    echo "signed in, but the catalog has no systems yet" >&2
    return 1
  fi
  echo "PASS $email signed in and sees $systems systems in the catalog"
}

anonymous=$(curl -sS -o /dev/null -w '%{http_code}' "$backstage/api/catalog/entities")
if [ "$anonymous" != 401 ]; then
  echo "FAIL the catalog answers HTTP $anonymous without signing in, expected 401"
  exit 1
fi

for _ in {1..12}; do
  if attempt; then exit 0; fi
  sleep 5
done
echo "FAIL $email could not sign in to $backstage"
exit 1
