# Plan: harden the local platform from the repo audit

**Traces to:** ponytail-audit of uFawkesDevX (2026-12-17) | **Status:** In progress

The audit verified 18 findings and added 4. This PR resolves the ones that are
small and local; larger items (Backstage multi-stage build, API auth beyond
loopback, plugin signatures, Coder socket proxy, JS tests in CI) are tracked in
issues.

| Step | What |
| ---- | ---- |
| S1   | `plugin-manager`: validate plugin names before `mkdir`, keep paths inside `PLUGIN_DIR`, remove the unused Docker socket mount, `docker-cli` and `exec` import, and move to Node 24 |
| S2   | `compose.yaml`: bind gateway/backstage/score/plugin ports to `127.0.0.1`, add `plugin-manager` to gateway `depends_on`, drop the stale config mount |
| S3   | `gateway/nginx.conf`: replace wildcard CORS with an origin allowlist and add basic rate limiting |
| S4   | `backstage/app-config.yaml`: drop `dangerouslyAllowOutsideDevelopment` |
| S5   | `score-service`: remove the shipped example plugin (move it to `docs/examples`), write the spec file before the DB row, restore on failure, serialize `score-compose` per workload, set SQLite `busy_timeout`, redact secrets from metadata/logs, replace the fake 5s completion with a status callback |
| S6   | Remove duplicate service-level CORS; add `make backup` and `make test-js`; update `KNOWN_LIMITATIONS.md` and `docs/score-integration.md` |
| S7   | Tests for plugin-manager traversal, score-service file/DB consistency, metadata redaction, status callback, compose loopback binds, gateway CORS/rate limit |

## Verification Strategy

| Check | How |
| ----- | --- |
| Plugin install rejects traversal | `node --test` in `plugin-manager/`: `../../evil` returns 400 and no directory is created |
| Default stack accepts the scaffolder spec | `node --test` in `score-service/`: no default plugin rejects a template-shaped spec; fresh container POST returns 201 |
| Failed spec write leaves no DB row | `node --test` in `score-service/`: read-only `SPECS_DIR` returns 500 and `GET /api/v1/specs` is empty |
| Pipeline status is real | `node --test` in `score-service/`: trigger returns `running`; callback sets `completed`; no timer |
| Secrets do not leak | `node --test` in `score-service/`: secret-like metadata keys are redacted/rejected; webhook log omits payload |
| Compose binds loopback | `pytest tests/unit/`: gateway/backstage/score/plugin ports start with `127.0.0.1:`; plugin-manager has no docker socket; gateway depends on plugin-manager |
| Gateway has no wildcard CORS | `pytest tests/unit/`: nginx config has no `Access-Control-Allow-Origin *`, has `limit_req`; `docker run nginx -t` passes |
| Node 24 plugin-manager | `docker build` and `/health` respond |
| Backup works | `make backup` writes two timestamped archives and lists their contents |
| CI gates | pre-commit (including shellcheck, yamllint, actionlint, tsc, mypy), unit tests, clean-clone build, artifact chain pass on the PR |
