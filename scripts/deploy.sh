#!/usr/bin/env bash
# scripts/deploy.sh — deploy one commit of an app to a local environment.
#
#   scripts/deploy.sh <app folder> <environment> [commit]      (or: make deploy)
#
# The image, the Score spec and the settings (deploy/<environment>.env) all come from
# the commit, so any commit can be deployed again. The Score service turns the spec into
# a Compose file; this script runs it with your own Docker access, because the service
# has no Docker socket and must not get one. See docs/local-deploy.md.
#
# Exit 0: healthy. Exit 1: deployed, but not healthy. Exit 2: nothing was changed.
set -euo pipefail

SCORE_CONTAINER=developerd-score
HEALTH_TIMEOUT="${HEALTH_TIMEOUT:-60}"

stop() {
  echo "Not deployed: $*" >&2
  exit 2
}

[ $# -ge 2 ] || stop "usage: scripts/deploy.sh <app folder> <environment> [commit]"
env="$2" version="${3:-HEAD}"
[[ "$env" =~ ^[a-z0-9-]+$ ]] || stop "'$env' is not an environment name."
root="$(cd "$(dirname "$0")/.." && pwd -P)"
app="$(cd "$1" 2> /dev/null && pwd -P)" || stop "there is no folder '$1'."

# An app scaffolded in this checkout sits inside this repository, so check it has its own.
[ "$(git -C "$app" rev-parse --show-toplevel 2> /dev/null)" = "$app" ] \
  || stop "$1 is not a Git repository yet. In that folder: git init && git add . && git commit -m 'First version'"
sha="$(git -C "$app" rev-parse --verify --quiet "$version^{commit}")" || stop "there is no commit '$version' in $1."
settings="$(git -C "$app" show "$sha:deploy/$env.env" 2> /dev/null)" || stop "commit ${sha:0:12} has no deploy/$env.env."
port="$(sed -n 's/^HOST_PORT=//p' <<< "$settings")"
[[ "$port" =~ ^[0-9]+$ ]] || stop "deploy/$env.env needs a line like HOST_PORT=8091."
spec="$(git -C "$app" show "$sha:score.yaml" 2> /dev/null)" || stop "commit ${sha:0:12} has no score.yaml."
[ -z "$(git -C "$app" status --porcelain)" ] || echo "Note: uncommitted changes in $1 are not deployed." >&2

[ "$(docker inspect -f '{{.State.Running}}' "$SCORE_CONTAINER" 2> /dev/null)" = true ] \
  || stop "the Score service isn't running. Start the stack with: make up"
# shellcheck disable=SC2016
read -r name app_port < <(docker exec -i "$SCORE_CONTAINER" node -e '
  const s = require("yaml").parse(require("fs").readFileSync(0, "utf8"));
  const p = Object.values(s.service?.ports ?? {})[0] ?? {};
  console.log(s.metadata.name, p.targetPort ?? p.port ?? "");' <<< "$spec") || true
[[ "${name:-}" =~ ^[a-z0-9-]+$ && "${app_port:-}" =~ ^[0-9]+$ ]] || stop "score.yaml needs a metadata.name and a service port."

tag="${sha:0:12}" image="$name:${sha:0:12}" project="$name-$env"
state="${DEPLOY_STATE_DIR:-$root/.deployments}/$name/$env"
umask 077
mkdir -p "$state"
# Empty when nothing was healthy yet, or when the app was made again from the template.
last_healthy="$(cat "$state/healthy" 2> /dev/null || true)"
git -C "$app" cat-file -e "${last_healthy:-none}^{commit}" 2> /dev/null || last_healthy=""

if ! docker image inspect "$image" > /dev/null 2>&1; then
  echo "Building $image"
  git -C "$app" archive "$sha" | docker build -q -t "$image" - > /dev/null || stop "the image didn't build."
fi

# The Score service translates. Its own work folder is removed again.
# shellcheck disable=SC2016
docker exec -i "$SCORE_CONTAINER" sh -c '
  d=$(mktemp -d) && cd "$d" && cat > score.yaml &&
  score-compose init --no-sample >&2 && score-compose generate score.yaml --image "$1" >&2 && cat compose.yaml
  rc=$?; rm -rf "$d"; exit $rc' sh "$image" <<< "$spec" > "$state/compose.yaml" 2> "$state/render.log" || {
  tail -n 5 "$state/render.log" >&2
  stop "the Score service refused score.yaml."
}
printf '%s\n' "$settings" > "$state/settings.env"
service="$(docker compose -f "$state/compose.yaml" config --services | sed -n 1p)"
# init: Python and Node ignore the stop signal as a container's first process, which
# would add ten seconds to every deploy.
cat > "$state/override.yaml" << EOF
services:
  $service:
    init: true
    env_file: ["$state/settings.env"]
    ports: ["127.0.0.1:$port:$app_port"]
EOF

send_event() { # <success|failed> — only production counts, and only when an address is set
  [ "$env" = production ] && [ -n "${DORA_INGESTION_URL:-}" ] || return 0
  local first="" range="$sha"
  [ -z "$last_healthy" ] || range="$last_healthy..$sha"
  first="$(TZ=UTC git -C "$app" log --reverse --date=format-local:%Y-%m-%dT%H:%M:%SZ --format=%cd "$range" 2> /dev/null | sed -n 1p)" || true
  curl -fsS --max-time 10 -o /dev/null -X POST -H "Content-Type: application/json" \
    ${DORA_API_KEY:+-H "Authorization: Bearer ${DORA_API_KEY}"} \
    -d "{\"schema_version\":\"1.0\",\"event_type\":\"deployment\",\"repo\":\"local/$name\",\"service\":\"$name\",\"environment\":\"$env\",\"commit_sha\":\"$sha\",\"deployed_at\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\",\"status\":\"$1\",\"pipeline_url\":\"http://localhost:$port/\"${first:+,\"first_commit_at\":\"$first\"}}" \
    "${DORA_INGESTION_URL%/}/event" || echo "Warning: ${DORA_INGESTION_URL} didn't take the event, so this deployment isn't in the DORA metrics." >&2
}

echo "Deploying $image to $env"
started=$SECONDS healthy=no
compose=(docker compose -p "$project" -f "$state/compose.yaml" -f "$state/override.yaml")
if "${compose[@]}" up -d --remove-orphans > "$state/up.log" 2>&1; then
  while [ $((SECONDS - started)) -lt "$HEALTH_TIMEOUT" ]; do
    if curl -fsS --max-time 2 -o /dev/null "http://localhost:$port/health" 2> /dev/null; then
      healthy=yes
      break
    fi
    [ -n "$("${compose[@]}" ps -q --status running)" ] || break
    sleep 1
  done
fi

if [ "$healthy" = yes ]; then
  send_event success
  echo "$sha" > "$state/healthy"
  echo "$env is healthy: $name $tag at http://localhost:$port ($((SECONDS - started))s)"
  exit 0
fi

send_event failed
{
  echo "$env is NOT healthy: $name $tag"
  tail -n 3 "$state/up.log"
  "${compose[@]}" logs --no-log-prefix --tail 5 2> /dev/null || true
  [ -z "$last_healthy" ] || echo "To go back: make deploy APP=$1 ENV=$env VERSION=${last_healthy:0:12}"
} >&2
exit 1
