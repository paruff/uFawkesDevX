# Plan: `make deploy` runs an app on this machine

**Traces to:** milestone M2.7 and the exit criterion in `VISION.md` ("deploy to local stack"), and
step 1 of [uFawkesDojo's path to Module 4](https://github.com/uFawkes/uFawkesDojo/blob/main/docs/ai-sdlc/first-deployment/plan.md).

## Problem

The Score service turns a spec into a Compose file and stops. Nothing runs it, so a
learner can't deploy the app they made from a template.

## Changes

| Step | What |
| --- | --- |
| S1 | `scripts/deploy.sh` and `make deploy`: one commit, one environment, with your own Docker access |
| S2 | `deploy/staging.env` and `deploy/production.env` in the four templates |
| S3 | `scripts/live-deploy.sh` in Live Acceptance: deploy, change, break, recover |

`compose.yaml` and the Score service don't change. The service gets no Docker socket (#182
removed the Plugin Manager's).

## Verification Strategy

| Check | How |
| --- | --- |
| What the script decides: versions, settings, events, refusals | `pytest tests/unit/test_deploy_script.py`, with stubs for `docker` and `curl` |
| It works on the real stack | Live Acceptance on the branch |
| `dora-api` takes its events | By hand against uFawkesObs `v1.0.0`; see the pull request |
| Not covered | macOS |
