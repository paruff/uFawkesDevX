"""Unit tests for scripts/deploy.sh (`make deploy`).

`docker` and `curl` are stubs, so these check what the script decides, not that a
container starts. scripts/live-deploy.sh checks that on a real stack.
"""

import json
import os
import shutil
import subprocess
from pathlib import Path

import pytest
import yaml

REPO_ROOT = Path(__file__).parent.parent.parent
TEMPLATES = sorted((REPO_ROOT / "templates").glob("*/{{cookiecutter.project_slug}}"))

DOCKER_STUB = """#!/usr/bin/env bash
echo "docker $*" >> "$STUB/calls"
case "$*" in
  "inspect -f"*) [ ! -e "$STUB/score-down" ] && echo true ;;
  "image inspect"*) grep -qxF "$3" "$STUB/images" 2>/dev/null ;;
  "build "*) cat > /dev/null; echo "$4" >> "$STUB/images" ;;
  "exec -i developerd-score node"*) cat > /dev/null; echo "demo 8080" ;;
  "exec -i developerd-score sh"*)
    [ -e "$STUB/bad-spec" ] && { cat > /dev/null; echo "bad spec" >&2; exit 1; }
    cat > /dev/null; printf 'services:\\n  demo-web:\\n    image: x\\n' ;;
  *"config --services") echo demo-web ;;
  *"ps -q --status running") [ ! -e "$STUB/crashes" ] && echo abc ;;
esac
"""

CURL_STUB = """#!/usr/bin/env bash
case "$*" in
  *"/health"*) [ ! -e "$STUB/crashes" ] ;;
  *"/event"*) while [ $# -gt 0 ]; do [ "$1" = -d ] && echo "$2" >> "$STUB/events"; shift; done ;;
esac
"""


class Sandbox:
    def __init__(self, tmp_path: Path) -> None:
        self.stub = tmp_path / "stub"
        self.app = tmp_path / "demo"
        self.state = tmp_path / "state"
        (tmp_path / "bin").mkdir()
        self.stub.mkdir()
        for name, body in (("docker", DOCKER_STUB), ("curl", CURL_STUB)):
            path = tmp_path / "bin" / name
            path.write_text(body)
            path.chmod(0o755)
        self.env = {
            **os.environ,
            "PATH": f"{tmp_path / 'bin'}:{os.environ['PATH']}",
            "STUB": str(self.stub),
            "DEPLOY_STATE_DIR": str(self.state),
            "DORA_INGESTION_URL": "http://dora.example",
            "GIT_CONFIG_GLOBAL": "/dev/null",
        }
        (self.app / "deploy").mkdir(parents=True)
        (self.app / "score.yaml").write_text("metadata:\n  name: demo\n")
        for env, port in (("staging", 8091), ("production", 8092)):
            (self.app / "deploy" / f"{env}.env").write_text(f"HOST_PORT={port}\n")

    def git(self, *args: str) -> str:
        cmd = ["git", "-c", "user.name=t", "-c", "user.email=t@example.com", *args]
        out = subprocess.run(
            cmd, cwd=self.app, env=self.env, check=True, capture_output=True, text=True
        )
        return out.stdout.strip()

    def commit(self, text: str) -> str:
        if not (self.app / ".git").exists():
            self.git("init", "-q")
        (self.app / "app.txt").write_text(text)
        self.git("add", "-A")
        self.git("commit", "-qm", text)
        return self.git("rev-parse", "HEAD")

    def deploy(self, *args: str) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            [str(REPO_ROOT / "scripts" / "deploy.sh"), str(self.app), *args],
            env=self.env,
            capture_output=True,
            text=True,
        )

    def read(self, name: str) -> str:
        path = self.stub / name
        return path.read_text() if path.exists() else ""

    def events(self) -> list[dict]:
        return [json.loads(line) for line in self.read("events").splitlines()]


@pytest.fixture
def box(tmp_path: Path) -> Sandbox:
    return Sandbox(tmp_path)


def test_same_image_goes_to_both_environments_and_is_built_once(box):
    sha = box.commit("one")
    for env in ("staging", "production"):
        result = box.deploy(env)
        assert result.returncode == 0, result.stderr
        assert sha[:12] in result.stdout
    assert box.read("images").split() == [f"demo:{sha[:12]}"]


def test_only_production_sends_an_event_with_the_first_undeployed_commit(box):
    box.commit("one")
    box.deploy("staging")
    assert box.events() == []
    box.deploy("production")
    second = box.commit("two")
    box.git("commit", "-q", "--allow-empty", "-m", "three", "--date=2030-01-01")
    box.deploy("production")
    first, latest = box.events()
    assert first["status"] == latest["status"] == "success"
    assert latest["environment"] == "production"
    assert latest["commit_sha"] == box.git("rev-parse", "HEAD")
    expected = box.git("log", "-1", "--format=%ct", second)
    actual = subprocess.run(
        ["date", "-u", "-d", latest["first_commit_at"], "+%s"],
        capture_output=True,
        text=True,
    ).stdout.strip()
    assert actual == expected


def test_failed_release_exits_1_reports_it_and_names_the_way_back(box):
    good = box.commit("one")
    box.deploy("production")
    bad = box.commit("two")
    (box.stub / "crashes").touch()
    result = box.deploy("production")
    assert result.returncode == 1
    assert f"VERSION={good[:12]}" in result.stderr
    assert box.events()[-1]["status"] == "failed"
    assert box.events()[-1]["commit_sha"] == bad

    (box.stub / "crashes").unlink()
    result = box.deploy("production", good[:12])
    assert result.returncode == 0, result.stderr
    back = box.events()[-1]
    assert (back["status"], back["commit_sha"]) == ("success", good)
    assert "first_commit_at" not in back, "going back is not a new change"


def test_way_back_is_not_a_commit_of_an_app_since_made_again(box):
    box.commit("one")
    box.deploy("production")
    shutil.rmtree(box.app / ".git")
    box.commit("another app, same name")
    (box.stub / "crashes").touch()
    result = box.deploy("production")
    assert result.returncode == 1
    assert "VERSION=" not in result.stderr


def test_settings_come_from_the_commit_not_the_working_tree(box):
    old = box.commit("one")
    (box.app / "deploy" / "staging.env").write_text("HOST_PORT=9999\n")
    result = box.deploy("staging", old)
    assert "http://localhost:8091" in result.stdout
    assert "uncommitted changes" in result.stderr


def test_bad_spec_stops_before_anything_changes(box):
    box.commit("one")
    (box.stub / "bad-spec").touch()
    result = box.deploy("production")
    assert result.returncode == 2
    assert "bad spec" in result.stderr
    assert " up " not in box.read("calls")
    assert box.events() == []


def test_app_without_its_own_git_repository_is_refused(box):
    outer = box.app.parent
    subprocess.run(["git", "init", "-q"], cwd=outer, env=box.env, check=True)
    result = box.deploy("staging")
    assert result.returncode == 2
    assert "git init" in result.stderr


@pytest.mark.parametrize("args", [("staging", "nope"), ("nowhere",), ("../x",)])
def test_unknown_version_or_environment_is_refused(box, args):
    box.commit("one")
    assert box.deploy(*args).returncode == 2
    assert box.read("images") == ""


def test_stopped_score_service_is_named(box):
    box.commit("one")
    (box.stub / "score-down").touch()
    result = box.deploy("staging")
    assert result.returncode == 2
    assert "make up" in result.stderr


def test_every_template_has_settings_with_different_ports():
    assert len(TEMPLATES) == 4
    for template in TEMPLATES:
        ports = [
            (template / "deploy" / f"{env}.env").read_text().split("HOST_PORT=")[1]
            for env in ("staging", "production")
        ]
        assert ports[0] != ports[1], template


def test_score_service_gets_no_docker_socket():
    compose = yaml.safe_load((REPO_ROOT / "compose.yaml").read_text())
    volumes = compose["services"]["score-service"]["volumes"]
    assert not [v for v in volumes if "docker.sock" in str(v)]
