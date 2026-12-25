# Plan: run our own Backstage image instead of building a second one

**Traces to:** KL-17's planned fix ("publish an image") and KL-16 (accepted advisories).

## Problem

This repo builds its own Backstage 1.55.0. Learners need Node on their machine to do it, and its
lockfile brings most of the advisories the security scan reports. uFawkes already has a newer
Backstage app, [fawkes-backstage](https://github.com/uFawkes/fawkes-backstage), with the same home
page and sidebar.

## Changes

| Step | What |
| --- | --- |
| S1 | `compose.yaml` runs `ghcr.io/paruff/fawkes-backstage`, with `backstage/app-config.yaml` layered on top |
| S2 | A local Dex with one test login, because that image has no guest login ([ADR-047](https://github.com/uFawkes/fawkes/blob/main/docs/adr/ADR-047-backstage-sign-in-and-app-repo.md)) |
| S3 | `scripts/live-sign-in.sh` in Live Acceptance: the test login gets in and sees the catalog |
| S4 | The Backstage source, its lockfile and the advisories accepted only for it are gone |

Backstage shares Dex's network, so `http://localhost:5556` is Dex for both the browser and
Backstage. Backstage reads Dex's settings once, at start, so it waits for Dex to be healthy.

An existing `developerd-backstage-data` volume keeps working at its new path. Backstage upgrades
the database when it starts, and there is no way back, so run `make backup` first.

## Verification Strategy

| Check | How |
| --- | --- |
| The files agree: image pinned, one user in Dex and the catalog, one network | `pytest tests/unit/test_backstage_sign_in.py` |
| Sign-in works on the real stack | Live Acceptance on the branch, once the image is published |
| The advisories are gone | CI's Security Scanning on the pull request |
| Not covered | macOS; upgrading a volume that Backstage 1.55.0 filled |
