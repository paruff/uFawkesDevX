"""Unit tests for repository audit hardening (2026-12-17)."""

from pathlib import Path

import yaml

REPO_ROOT = Path(__file__).parent.parent.parent


def test_backstage_guest_auth_not_allowed_outside_development():
    config = yaml.safe_load((REPO_ROOT / "backstage" / "app-config.yaml").read_text())
    guest = config["auth"]["providers"]["guest"] or {}
    assert "dangerouslyAllowOutsideDevelopment" not in guest


def test_score_service_ships_no_example_plugin():
    plugins_dir = REPO_ROOT / "score-service" / "plugins"
    assert not (plugins_dir / "example-plugin.js").exists()
    assert (REPO_ROOT / "docs" / "examples" / "example-plugin.js").exists()


def test_score_service_dockerignore_excludes_plugins_and_tests():
    content = (REPO_ROOT / "score-service" / ".dockerignore").read_text()
    lines = {line.strip() for line in content.splitlines()}
    assert "plugins/" in lines
    assert "*.test.js" in lines


def test_stale_service_config_is_removed():
    assert not (REPO_ROOT / "score-service" / "config" / "service.yaml").exists()
