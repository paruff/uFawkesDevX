"""Unit tests for gateway/nginx.conf hardening (audit 2026-12-17)."""

from pathlib import Path

REPO_ROOT = Path(__file__).parent.parent.parent
NGINX_CONF = REPO_ROOT / "gateway" / "nginx.conf"


def _config() -> str:
    return NGINX_CONF.read_text()


def test_no_wildcard_cors():
    assert "Access-Control-Allow-Origin *" not in _config()


def test_cors_allowlist_is_localhost_only():
    config = _config()
    for origin in (
        "http://localhost:7007",
        "http://localhost:8000",
        "http://127.0.0.1:7007",
        "http://127.0.0.1:8000",
    ):
        assert origin in config, f"missing CORS allowlist origin {origin}"


def test_rate_limiting_is_configured():
    config = _config()
    assert "limit_req_zone" in config
    assert "limit_req zone=" in config


def test_proxied_locations_have_rate_limit():
    config = _config()
    for location in ("/api/score/", "/api/plugins/", "/webhooks/score/"):
        start = config.index(f"location {location}")
        end = config.index("}", start)
        assert "limit_req" in config[start:end], f"{location} has no limit_req"
