#!/usr/bin/env bash
# Live check for `make deploy`, with the stack up: the Python template goes to staging
# and production, changes, breaks in production only, and recovers.
set -euo pipefail
cd "$(dirname "$0")/.."

app=live-deploy-app
image() { docker inspect -f '{{.Config.Image}}' "$(docker compose -p "$app-$1" ps -aq)"; }
says() { curl -fsS "http://localhost:8092/" | grep -q "$1" || fail "production doesn't say '$1'"; }
fail() {
  echo "FAIL $*" >&2
  exit 1
}
commit() {
  git -C "$app" add -A
  git -C "$app" -c user.name=live -c user.email=live@example.com commit -qm "$1"
  git -C "$app" rev-parse HEAD
}
clean_up() {
  docker compose -p "$app-staging" down > /dev/null 2>&1 || true
  docker compose -p "$app-production" down > /dev/null 2>&1 || true
  rm -rf "$app" ".deployments/$app"
}
[ ! -e "$app" ] || fail "$app exists already; move it away first"
trap clean_up EXIT

pipx run --spec cookiecutter==2.7.1 cookiecutter templates/python-flask-app --no-input \
  project_name="Live Deploy App" project_slug="$app" registry_namespace=live
git -C "$app" init -q
commit one > /dev/null

echo "== deploy"
make deploy APP="$app" ENV=staging
make deploy APP="$app" ENV=production
says "is running"
[ "$(image staging)" = "$(image production)" ] || fail "staging and production run different images"

echo "== change"
sed -i 's/ is running"/ is version two"/' "$app/src/app.py"
good=$(commit two)
make deploy APP="$app" ENV=staging
make deploy APP="$app" ENV=production
says "is version two"

echo "== break: this version needs a setting that only staging has"
sed -i 's/^app = Flask.*/&\nGREETING = os.environ["GREETING"]/' "$app/src/app.py"
echo "GREETING=hello" >> "$app/deploy/staging.env"
commit three > /dev/null
make deploy APP="$app" ENV=staging
if make deploy APP="$app" ENV=production; then fail "a release that can't start was called healthy"; fi
if curl -fsS -o /dev/null http://localhost:8092/health; then fail "production still answers"; fi

echo "== recover"
make deploy APP="$app" ENV=production VERSION="$good"
says "is version two"
echo "PASS deploy, change, break, recover"
