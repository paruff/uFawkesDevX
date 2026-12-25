"""Backstage runs from the published image and signs people in through a local Dex."""

import re
from pathlib import Path

import yaml

REPO_ROOT = Path(__file__).parent.parent.parent
BACKSTAGE = REPO_ROOT / "backstage"


def _compose() -> dict:
    return yaml.safe_load((REPO_ROOT / "compose.yaml").read_text())["services"]


def _dex() -> dict:
    # The Dex image renders this template, comments included, before it reads the file.
    text = (BACKSTAGE / "dex.yaml").read_text()
    text = text.replace("{{ .Env.DEX_PORT }}", "5556")
    text = text.replace("{{ .Env.BACKEND_BASE_URL }}", "http://localhost:7007")
    text = text.replace("{{ .Env.DEX_CLIENT_SECRET }}", "x")
    text = text.replace("{{ crypto.Bcrypt 10 .Env.BACKSTAGE_PASSWORD }}", "x")
    assert "{{" not in text, "a template value this test does not know"
    return yaml.safe_load(text)


def test_backstage_is_a_pinned_image_and_not_built_here():
    backstage = _compose()["backstage"]
    assert "build" not in backstage
    assert re.fullmatch(
        r"ghcr\.io/paruff/fawkes-backstage:\d+\.\d+\.\d+-\d+(@sha256:[0-9a-f]{64})?",
        backstage["image"],
    )
    for gone in ("package.json", "yarn.lock", "Dockerfile", "packages"):
        assert not (BACKSTAGE / gone).exists(), f"backstage/{gone} is still here"


def test_backstage_and_dex_share_one_localhost():
    """The issuer URL must work from the browser and from Backstage alike."""
    services = _compose()
    assert services["backstage"]["network_mode"] == "service:dex"
    # Backstage asks Dex for its settings once, at start, and never retries.
    assert services["backstage"]["depends_on"]["dex"]["condition"] == "service_healthy"
    # The gateway still finds Backstage by its old name.
    assert "backstage" in services["dex"]["networks"]["fawkes-net"]["aliases"]


def test_the_test_login_is_a_user_in_the_catalog():
    """The image admits only people who have a User entity, matched by username."""
    users = {
        doc["metadata"]["name"]
        for doc in yaml.safe_load_all(
            (BACKSTAGE / "catalog" / "users.yaml").read_text()
        )
        if doc["kind"] == "User"
    }
    logins = {p["preferredUsername"] for p in _dex()["staticPasswords"]}
    assert logins and logins <= users
    all_yaml = yaml.safe_load((BACKSTAGE / "catalog" / "all.yaml").read_text())
    assert "./users.yaml" in all_yaml["spec"]["targets"]


def test_dex_sends_people_back_to_backstage():
    client = _dex()["staticClients"][0]
    env = dict(e.split("=", 1) for e in _compose()["backstage"]["environment"])
    assert client["id"] == env["AUTH_DEX_CLIENT_ID"]
    assert client["redirectURIs"] == [
        "http://localhost:7007/api/auth/oidc/handler/frame"
    ]
    # One variable feeds both sides, so they cannot drift apart.
    dex_env = dict(e.split("=", 1) for e in _compose()["dex"]["environment"])
    assert dex_env["DEX_CLIENT_SECRET"] == env["AUTH_DEX_CLIENT_SECRET"]


def test_there_is_no_guest_login():
    config = yaml.safe_load((BACKSTAGE / "app-config.yaml").read_text())
    assert "auth" not in config, "the image's own config sets up sign-in"
