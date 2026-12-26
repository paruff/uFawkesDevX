# Changelog

All notable changes to uFawkesDevX will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.5.0](https://github.com/uFawkes/uFawkesDevX/compare/v1.4.0...v1.5.0) (2026-12-25)


### Added

* **deploy:** deploy an app to staging and production on this machine ([#196](https://github.com/uFawkes/uFawkesDevX/issues/196)) ([5768828](https://github.com/uFawkes/uFawkesDevX/commit/57688288cb36925d2f058f57aac9f65d73b559c9))


### Fixed

* **deps:** bump same-major fixes for new HIGH Trivy findings ([#179](https://github.com/uFawkes/uFawkesDevX/issues/179)) ([d173983](https://github.com/uFawkes/uFawkesDevX/commit/d173983e1633fbc05d5f7efd89e1ec0cbe1abded))
* **repo-audit:** harden local platform from ponytail-audit findings ([#182](https://github.com/uFawkes/uFawkesDevX/issues/182)) ([372b33a](https://github.com/uFawkes/uFawkesDevX/commit/372b33a5492e0a5c364c6241c70f719451f4e80b))


### Chores

* **ci:** bump uFawkesPipe hooks to v3.1.0 ([#170](https://github.com/uFawkes/uFawkesDevX/issues/170)) ([94f70ce](https://github.com/uFawkes/uFawkesDevX/commit/94f70ce0095084b6268477bd4c0926c976db5fa3))
* **ci:** bump uFawkesPipe reusables to v3.1.0 ([#169](https://github.com/uFawkes/uFawkesDevX/issues/169)) ([ebf6722](https://github.com/uFawkes/uFawkesDevX/commit/ebf6722da4342dab57f60ee41c2d64b15faa72c3))
* **opencode:** update the shift-left plugin to Pipe v3.1.0 ([#171](https://github.com/uFawkes/uFawkesDevX/issues/171)) ([967b0c8](https://github.com/uFawkes/uFawkesDevX/commit/967b0c840008d3bdf5a8cdb985dfbc826dda02f0))

## [1.4.0](https://github.com/paruff/uFawkesDevX/compare/v1.3.0...v1.4.0) (2026-11-17)


### Added

* **score:** call Pipe's pipeline-trigger contract ([#217](https://github.com/paruff/uFawkesDevX/issues/217)) ([#162](https://github.com/paruff/uFawkesDevX/issues/162)) ([3310d41](https://github.com/paruff/uFawkesDevX/commit/3310d4121f5e4384097179a262bb5a9cefbd3eb8))

## [1.3.0](https://github.com/paruff/uFawkesDevX/compare/v1.2.0...v1.3.0) (2026-11-15)


### Added

* **make:** add test-quiet target ([#133](https://github.com/paruff/uFawkesDevX/issues/133)) ([#135](https://github.com/paruff/uFawkesDevX/issues/135)) ([9f6e080](https://github.com/paruff/uFawkesDevX/commit/9f6e080a31ba3ead5575773a23c0a7ef78115dfb))


### Fixed

* **ci:** deploy-marker fails without a commit SHA or pipeline URL (AF-14) ([#158](https://github.com/paruff/uFawkesDevX/issues/158)) ([cfd2432](https://github.com/paruff/uFawkesDevX/commit/cfd2432ad90ab2e5d805d5bf870972475b9c8d95))
* **ci:** refresh workflow refs ([#155](https://github.com/paruff/uFawkesDevX/issues/155)) ([3ddb6f7](https://github.com/paruff/uFawkesDevX/commit/3ddb6f7bdde5fafaa4d2835db0ea651ecf5eb7d2))
* **scripts:** emit-dora-event.sh posts deploy markers to dora-api (AF-15) ([#157](https://github.com/paruff/uFawkesDevX/issues/157)) ([b9ba41f](https://github.com/paruff/uFawkesDevX/commit/b9ba41fee2cee7460edcab8e16f33de5d6d60cbe))


### Docs

* add command-output rules to AGENTS.md ([#133](https://github.com/paruff/uFawkesDevX/issues/133)) ([4fdc969](https://github.com/paruff/uFawkesDevX/commit/4fdc969d63a5be8a0712905e2e66f02a9b02f108))
* **design:** DESIGN.md, REVIEW.md and the Project 7 workflow ([#138](https://github.com/paruff/uFawkesDevX/issues/138)) ([c53f72c](https://github.com/paruff/uFawkesDevX/commit/c53f72c7e3655e40b2d17e456755457aebcc611b))
* **docs:** interfaces, pipeline invariants and make commands ([#148](https://github.com/paruff/uFawkesDevX/issues/148)) ([1938c29](https://github.com/paruff/uFawkesDevX/commit/1938c2906442b6253421a617e900977ea324656d))
* **docs:** specification adds three criteria from the suite audit ([#153](https://github.com/paruff/uFawkesDevX/issues/153)) ([#154](https://github.com/paruff/uFawkesDevX/issues/154)) ([9cb494e](https://github.com/paruff/uFawkesDevX/commit/9cb494e076d4cf3141df7b925840e8135133cf54))
* retire docs/product (spec, discovery draft) ([#145](https://github.com/paruff/uFawkesDevX/issues/145)) ([05a9fcd](https://github.com/paruff/uFawkesDevX/commit/05a9fcd704d8ea8215f3be4be894843803a6ff63))


### Chores

* **devcontainer:** bump fawkes-space to 2.2.0 ([#156](https://github.com/paruff/uFawkesDevX/issues/156)) ([02ff187](https://github.com/paruff/uFawkesDevX/commit/02ff187643d105616a8c4007a60a5a39b2977a24))

## [1.2.0](https://github.com/paruff/uFawkesDevX/compare/v1.1.0...v1.2.0) (2026-10-17)


### Added

* **infra:** type-check the services' JavaScript with tsc ([#101](https://github.com/paruff/uFawkesDevX/issues/101)) ([3d4206f](https://github.com/paruff/uFawkesDevX/commit/3d4206f491d73ef6214a7095b6d99c37de318415))
* run without uFawkesRes, Backstage app source, clean-host verified ([#122](https://github.com/paruff/uFawkesDevX/issues/122)) ([4ca7eb8](https://github.com/paruff/uFawkesDevX/commit/4ca7eb866a3e1489a85cde188643cdccc0e32967))
* **shift-left:** keep this clone's git hooks in step with the hook config ([#105](https://github.com/paruff/uFawkesDevX/issues/105)) ([692dafd](https://github.com/paruff/uFawkesDevX/commit/692dafd94ca370e760888c2be3d30f98fca4cbef))
* SQLite for score-service and Backstage, built-in Postgres for Coder ([#57](https://github.com/paruff/uFawkesDevX/issues/57)) ([#119](https://github.com/paruff/uFawkesDevX/issues/119)) ([630f45c](https://github.com/paruff/uFawkesDevX/commit/630f45c49332e1db6aaa94e4a2fa5bf57e3d3130))
* **types:** add a mypy type check over tests/ ([#99](https://github.com/paruff/uFawkesDevX/issues/99)) ([#120](https://github.com/paruff/uFawkesDevX/issues/120)) ([167d074](https://github.com/paruff/uFawkesDevX/commit/167d074eef7f9466075b99c4114ece70e632ba61))


### Fixed

* **changelog:** restore release history; repair issue-form schema ([#113](https://github.com/paruff/uFawkesDevX/issues/113)) ([3500cab](https://github.com/paruff/uFawkesDevX/commit/3500cabaa7c21f4f59c3b713e5eafa8d0dbb5b88))
* **make:** build Backstage from a clean clone ([#98](https://github.com/paruff/uFawkesDevX/issues/98)) ([#130](https://github.com/paruff/uFawkesDevX/issues/130)) ([bdd4868](https://github.com/paruff/uFawkesDevX/commit/bdd4868d5cffaab5d69af6084afcca8a60ddfef8))
* **make:** wait for healthy services in make up ([#127](https://github.com/paruff/uFawkesDevX/issues/127)) ([b55498a](https://github.com/paruff/uFawkesDevX/commit/b55498a700674b131be06571d4009e98000b3fc5))
* **score-service:** reject plugins that resolve outside the plugins dir ([#125](https://github.com/paruff/uFawkesDevX/issues/125)) ([ed710fd](https://github.com/paruff/uFawkesDevX/commit/ed710fd9818018c37918a0a2848ce68a7475d7d1))
* **templates:** replace unrunnable `npm run verify`; drop dangling labels ([#111](https://github.com/paruff/uFawkesDevX/issues/111)) ([d803baf](https://github.com/paruff/uFawkesDevX/commit/d803baf04265cb3c1e577489d5d2ea2db916a02a))


### Docs

* **changelog:** add Keep a Changelog header and Unreleased section ([#108](https://github.com/paruff/uFawkesDevX/issues/108)) ([f646809](https://github.com/paruff/uFawkesDevX/commit/f646809ff88e776af3f971e62b89059bec8e6913))
* **governance:** add CODE_OF_CONDUCT, expand FUNDING.yml ([#107](https://github.com/paruff/uFawkesDevX/issues/107)) ([e297562](https://github.com/paruff/uFawkesDevX/commit/e297562ac67edbe6b5f5111ee1f24cd17fc8faa3))
* **issue-templates:** add bug_report, feature, security templates ([#110](https://github.com/paruff/uFawkesDevX/issues/110)) ([cd1648b](https://github.com/paruff/uFawkesDevX/commit/cd1648b7a01212b9970e955beb8d2fefd1ad71d5))
* **pr-template:** add standardized PR template ([#109](https://github.com/paruff/uFawkesDevX/issues/109)) ([190e2df](https://github.com/paruff/uFawkesDevX/commit/190e2dfd808f69fc715510f201a1e8230f6d0725))
* **readme:** cite research basis (paruff/uFawkes.dev[#65](https://github.com/paruff/uFawkesDevX/issues/65)) ([#117](https://github.com/paruff/uFawkesDevX/issues/117)) ([e1355c1](https://github.com/paruff/uFawkesDevX/commit/e1355c1e22d3b3eb5db2bb4f459cc86948bbf91d))


### Chores

* **ci:** adopt Pipe v1.15.0-beta.1 and the CI image ([#181](https://github.com/paruff/uFawkesDevX/issues/181)) ([#114](https://github.com/paruff/uFawkesDevX/issues/114)) ([edd0fe5](https://github.com/paruff/uFawkesDevX/commit/edd0fe53af736929e188a42b4b466a857802b8c1))
* **ci:** bump uFawkesPipe reusables to v1.16.0-beta.1 ([#116](https://github.com/paruff/uFawkesDevX/issues/116)) ([4f9e115](https://github.com/paruff/uFawkesDevX/commit/4f9e1152f43f4bde7f5df93157a9e8b19a53bbf7))
* **infra:** adopt the OpenCode shift-left plugin ([#153](https://github.com/paruff/uFawkesDevX/issues/153)) ([#115](https://github.com/paruff/uFawkesDevX/issues/115)) ([7147e2d](https://github.com/paruff/uFawkesDevX/commit/7147e2d6f0a5e49a59d7643c9ae85f8be20cec92))
* **release:** prepare v1.1.1 ([#131](https://github.com/paruff/uFawkesDevX/issues/131)) ([557673f](https://github.com/paruff/uFawkesDevX/commit/557673ffe35e65816e65e4c4af42caf11a943861))

## [Unreleased]

## [1.1.1] - 2026-10-17

### Fixed

- `make build` and `make build-backstage` now bundle the Backstage backend first, so a clean clone builds (#98)
- `make check-gid` reads the GID from inside a container, working on Colima and Docker Desktop

### Added

- CI job that builds and starts all five services from a clean checkout and prints `make status`
- Initial governance baseline (CODE_OF_CONDUCT, expanded FUNDING.yml)
- release-please workflow automation
- Backstage app source (Yarn 4, Node 24) so `make up` builds the Backstage image
- ADR-0001: no separate database service (SQLite for Score and Backstage, Coder's built-in Postgres)

### Changed

- Backstage health check moved to `/.backstage/health/v1/liveness`
- Root `specification.md`, `design.md` and `plan.md` moved to `docs/ai-sdlc/v0.1.0/`
- Removed uFawkesRes from the contracts, catalog and `INTENT.md`

## [1.1.0](https://github.com/paruff/uFawkesDevX/compare/v1.0.1...v1.1.0) (2026-10-07)


### Added

* **shift-left:** adopt uFawkesPipe's shared shift-left hooks (C4) ([#95](https://github.com/paruff/uFawkesDevX/issues/95)) ([69a8635](https://github.com/paruff/uFawkesDevX/commit/69a863556f9db99b5c1491dab1f5978b6700e077))


### Fixed

* **deps:** bump proxy-addr to 2.0.8 to clear CVE-2026-90711 ([#103](https://github.com/paruff/uFawkesDevX/issues/103)) ([c9143cc](https://github.com/paruff/uFawkesDevX/commit/c9143ccc81bd26653be97ce4fde75b4cda34334c))

## [1.0.1](https://github.com/paruff/uFawkesDevX/compare/v1.0.0...v1.0.1) (2026-10-03)


### Chores

* **devcontainer:** declare hostRequirements (2 CPUs, 4 GB) ([#94](https://github.com/paruff/uFawkesDevX/issues/94)) ([41ee9eb](https://github.com/paruff/uFawkesDevX/commit/41ee9ebd2cb86c9636371e7052d21cddb60fe096))
* **devcontainer:** pin fawkes-space 2.0.0-rc.3 ([#92](https://github.com/paruff/uFawkesDevX/issues/92)) ([a8320d4](https://github.com/paruff/uFawkesDevX/commit/a8320d463db448123f0ce1ab5aac0e852784aa33))

## [1.0.0] - 2026-10-03


### Added

* Add Developer Control Plane Docker Compose stack ([adb59a2](https://github.com/paruff/uFawkesDevX/commit/adb59a238bb81e15f78950c12cdd12b67cb8d811))
* add GitOps lifecycle gates to uFawkesDevX ([d6f5b0e](https://github.com/paruff/uFawkesDevX/commit/d6f5b0ee9085998997a35aecc618091e85be303a))
* add GitOps lifecycle gates to uFawkesDevX ([2bd3106](https://github.com/paruff/uFawkesDevX/commit/2bd3106fbcc8663ca10a8dd2f3e65bb9172e8d57))
* Add implementation plan and specification for uFawkesDevX v0.2 ([4352dd5](https://github.com/paruff/uFawkesDevX/commit/4352dd585a294f008eea12e5d47c8696cc672a64))
* **ci:** add opencode GitHub Action, ported from fawkes ([5264837](https://github.com/paruff/uFawkesDevX/commit/5264837c62eecfd858f96d60a39ade61fe360398))
* **ci:** add opencode GitHub Action, ported from fawkes ([eb759a1](https://github.com/paruff/uFawkesDevX/commit/eb759a13cb2cf390cf638389e848a9ffd326087c))
* **ci:** add release-please automated release proposals ([2164bdd](https://github.com/paruff/uFawkesDevX/commit/2164bdd5de21d198b3db1006f7a5326ff8705b10))
* **ci:** add release-please automated release proposals ([45b8e02](https://github.com/paruff/uFawkesDevX/commit/45b8e02491a5d3effb018bb313335f96a28ea531))
* **ci:** unified pre-commit, unit-test suites, terraform/go lint scoping ([#60](https://github.com/paruff/uFawkesDevX/issues/60)) ([e6f1a9f](https://github.com/paruff/uFawkesDevX/commit/e6f1a9f41d67a11da5bca01519646077f4a3b739))
* **devcontainer:** use unified GHCR image ghcr.io/paruff/ufawkesai-devcontainer:latest ([#61](https://github.com/paruff/uFawkesDevX/issues/61)) ([b70df43](https://github.com/paruff/uFawkesDevX/commit/b70df43b7813e7c064695c4bc97b1f2c172023da))
* **devx:** add .woodpecker.yml self-CI (DX-007) ([fcd1e61](https://github.com/paruff/uFawkesDevX/commit/fcd1e6120e72549ced005a16eb0dde9e8d9ab8fa))
* **devx:** add CI pipeline and comprehensive test suite ([94eb0f5](https://github.com/paruff/uFawkesDevX/commit/94eb0f53b1b80bfb1b429937cfd5abed0ee5c99f))
* **devx:** add CI pipeline and comprehensive test suite ([edb1495](https://github.com/paruff/uFawkesDevX/commit/edb149565b45be06c092a1fa9866f10e9937a011))
* **devx:** add Coder devcontainer workspace template (DX-004) ([892faa2](https://github.com/paruff/uFawkesDevX/commit/892faa2f6ba85903952b29703c906cb89f115c47))
* **devx:** add Coder devcontainer workspace template (DX-004) ([996081d](https://github.com/paruff/uFawkesDevX/commit/996081d8be3ff2917eeee8f7dd4b38b403d0188a)), closes [#28](https://github.com/paruff/uFawkesDevX/issues/28)
* **devx:** add Cookiecutter golden path templates (DX-006) ([9186984](https://github.com/paruff/uFawkesDevX/commit/9186984736503f0b545590e387d4397d9b6f7d72))
* **devx:** add Cookiecutter golden path templates (DX-006) ([3638592](https://github.com/paruff/uFawkesDevX/commit/3638592a9ac009ba889b2e79ab189acf85ecef03)), closes [#30](https://github.com/paruff/uFawkesDevX/issues/30)
* **devx:** migrate compose.yaml to v0.2 topology (DX-002) ([0fc7363](https://github.com/paruff/uFawkesDevX/commit/0fc73630353de5ae9693eb7b6e17007353e39480))
* **devx:** migrate compose.yaml to v0.2 topology (DX-002) ([439e45c](https://github.com/paruff/uFawkesDevX/commit/439e45cc28a6e2d84613e1f7580087547df99e37)), closes [#26](https://github.com/paruff/uFawkesDevX/issues/26)
* **devx:** reconcile Backstage catalog with 5 uFawkes planes (DX-005) ([6aeca9c](https://github.com/paruff/uFawkesDevX/commit/6aeca9ce6f568fd433fd9d475f3a2b131068db52))
* **devx:** reconcile Backstage catalog with 5 uFawkes planes (DX-005) ([310eef6](https://github.com/paruff/uFawkesDevX/commit/310eef6187e9101d685a7478e5ed8d13109b7f6d)), closes [#29](https://github.com/paruff/uFawkesDevX/issues/29)
* **score-service:** generate compose via score-compose, trigger pipeline webhook (DX-003) ([51f69d6](https://github.com/paruff/uFawkesDevX/commit/51f69d6b3890d661b675144540e7b9ba5076a0df)), closes [#27](https://github.com/paruff/uFawkesDevX/issues/27)


### Fixed

* **ci:** add .env setup step before Docker Compose in test jobs ([4800579](https://github.com/paruff/uFawkesDevX/commit/48005791a03360abf84169c614fa60b95fc284d7))
* **ci:** bump uFawkesPipe to v1.2.0, disable PR size check ([7498ffd](https://github.com/paruff/uFawkesDevX/commit/7498ffd2f712174ab1a919c630bc1ab1f05841bf))
* **ci:** exclude templates/ from Trivy fs scan ([17ca873](https://github.com/paruff/uFawkesDevX/commit/17ca873ea38ef3417f19fbcb5cbf72609d5cb2e3))
* **ci:** merge main — align with uFawkesPipe, deterministic pre-commit ([e0fb33a](https://github.com/paruff/uFawkesDevX/commit/e0fb33a8e09061417e32deb35564d8792628cfb1))
* **ci:** remove commit-msg hook, add live model resolver ([51349f4](https://github.com/paruff/uFawkesDevX/commit/51349f46c44c9c513afd429219fb6015d424e821))
* **ci:** remove prettier hook, fix pre-commit formatting ([25e082e](https://github.com/paruff/uFawkesDevX/commit/25e082e67cc1cc22c2f61ba889d658bd69fa9109))
* **ci:** remove Terraform/TFLint steps re-added by mistake ([ce5ec41](https://github.com/paruff/uFawkesDevX/commit/ce5ec412be36c61a7d19e174f03a06db465066cb))
* **ci:** resolve CI Pipeline startup_failure and pre-commit failures ([487bc86](https://github.com/paruff/uFawkesDevX/commit/487bc86dd3ffb36c5edcce5cae5031aef9487f76))
* **ci:** resolve merge conflict — accept deletion of reusable-lint.yml ([28aac62](https://github.com/paruff/uFawkesDevX/commit/28aac6232403b86a5d4abf2d67524d41f6cd0b75))
* **ci:** resolve merge conflicts — use uFawkesPipe reusable workflows ([7870b06](https://github.com/paruff/uFawkesDevX/commit/7870b06ece43db35c86f31da81b8856b0135ff25))
* **ci:** resolve merge conflicts with main — align with uFawkesPipe pattern ([0269556](https://github.com/paruff/uFawkesDevX/commit/0269556a4187120e43041124ef7035511cddb695))
* **deps:** bump fast-uri to 3.1.8 to clear CVE-2026-86472 ([#78](https://github.com/paruff/uFawkesDevX/issues/78)) ([8705a11](https://github.com/paruff/uFawkesDevX/commit/8705a111f0e2dd13eccb8b43e84346ea53177583))
* **devx:** add CODER_ACCESS_URL localhost warning, rename compose test file (DX-002) ([40fcbe1](https://github.com/paruff/uFawkesDevX/commit/40fcbe1eaa6c995df1a817c34d95c9393f8cd9df))
* **devx:** warn on localhost CODER_ACCESS_URL, rename compose test ([bd09898](https://github.com/paruff/uFawkesDevX/commit/bd09898dc0b44872d9a253a7d53d96896fe28491))
* **opencode:** translate MCP config to opencode schema (type/command/enabled) ([#62](https://github.com/paruff/uFawkesDevX/issues/62)) ([de2dbea](https://github.com/paruff/uFawkesDevX/commit/de2dbea9883e5d321224babed00de4a88d28b75d))
* Resolve pre-commit hook failures ([131c468](https://github.com/paruff/uFawkesDevX/commit/131c468976acf99190d0b3ec5ae9a2401f233ec5))
* **score-service:** generate compose via score-compose, trigger pipeline webhook (DX-003) ([ff3e1ef](https://github.com/paruff/uFawkesDevX/commit/ff3e1ef7684d2f5fd97f50b449ba5549b257a55d))
* **score-service:** validate name in generateComposeFromSpec (CodeQL) ([9c228c0](https://github.com/paruff/uFawkesDevX/commit/9c228c0b19fc703b0613df9b1584508a8304bb49))
* **security:** use placeholder value for POSTGRES_PASSWORD in .env.example ([dcd2138](https://github.com/paruff/uFawkesDevX/commit/dcd2138ea28dcd8a83f802a93bf7a47481cd6aed))
* **suite:** sync 4 agents, hooks, model routing from uFawkesAI template ([#59](https://github.com/paruff/uFawkesDevX/issues/59)) ([045a534](https://github.com/paruff/uFawkesDevX/commit/045a53431989df0a585590a30dd5e8198e47b5c5))
* **test:** allowlist anomalyco/ for opencode.yml's vendored action ([140101d](https://github.com/paruff/uFawkesDevX/commit/140101dc6b03360baae8fbedd49cec6d15c00efd))
* **test:** allowlist googleapis/ for release-please.yml's vendored action ([38c44d1](https://github.com/paruff/uFawkesDevX/commit/38c44d12af119e31d8c45ab6c43596ed9ccf0dcc))
* **test:** cast yaml.safe_load returns to str for mypy ([8920be5](https://github.com/paruff/uFawkesDevX/commit/8920be5db590ae9baa9fc65747f14cf3727987f3))


### Docs

* add cross-repo stack links ([2a0797f](https://github.com/paruff/uFawkesDevX/commit/2a0797f05d997061f53a0dbe8a48454453d83528))
* add INTENT.md; stop presenting deprecated uFawkesRes as live ([#58](https://github.com/paruff/uFawkesDevX/issues/58)) ([2a4b888](https://github.com/paruff/uFawkesDevX/commit/2a4b88869aa1187a941df965da69814303874d83)), closes [#55](https://github.com/paruff/uFawkesDevX/issues/55) [#56](https://github.com/paruff/uFawkesDevX/issues/56)
* **ci:** add CI fix report and agent logs for PR [#21](https://github.com/paruff/uFawkesDevX/issues/21) ([d1cff68](https://github.com/paruff/uFawkesDevX/commit/d1cff687407e52c42ab73a270bdf980eb727a71e))
* **ci:** update CI diagnosis and fix report for PR [#20](https://github.com/paruff/uFawkesDevX/issues/20) ([7138ff9](https://github.com/paruff/uFawkesDevX/commit/7138ff98011ab0e9768b375206657e161cb6fe62))
* **design:** add design documentation for uFawkesDevX v0.2 ([1ea0331](https://github.com/paruff/uFawkesDevX/commit/1ea03317bd953d9194432b3abc1f46cfa02a8e3c))
* **design:** add design documentation for uFawkesDevX v0.2 including component map, repository structure, and service configurations. ([1ea0331](https://github.com/paruff/uFawkesDevX/commit/1ea03317bd953d9194432b3abc1f46cfa02a8e3c))
* **design:** point to the suite design reference ([#87](https://github.com/paruff/uFawkesDevX/issues/87)) ([1506573](https://github.com/paruff/uFawkesDevX/commit/15065734db9e7d9a5bfa785b49d24e7a3b4f748f))
* **design:** say the primary button is Flame, not Indigo ([#89](https://github.com/paruff/uFawkesDevX/issues/89)) ([d9fc197](https://github.com/paruff/uFawkesDevX/commit/d9fc1977e2d4f46ac47f0cf970b76dff14b8746d))
* **docs:** stop presenting uFawkesRes as the live Postgres provider ([#69](https://github.com/paruff/uFawkesDevX/issues/69)) ([58bfe27](https://github.com/paruff/uFawkesDevX/commit/58bfe27533f08745fe3e011216a94860f0dc82c4))
* document never-swallow-exceptions principle in scripts rules ([4143c63](https://github.com/paruff/uFawkesDevX/commit/4143c632b553983053239b0ffbd1fd8e9198b4fc))
* **plan:** add implementation plan for uFawkesDevX v0.2 ([98cfdd5](https://github.com/paruff/uFawkesDevX/commit/98cfdd545b4ed10d35bc70d051a2bbd204aaa186))
* rewrite README.md and add docs/quickstart.md (DX-008) ([6dc64a7](https://github.com/paruff/uFawkesDevX/commit/6dc64a7ea819e3446bac1bcfd6ef0c1c475c56c3))
* rewrite README.md and add docs/quickstart.md (DX-008) ([750a81e](https://github.com/paruff/uFawkesDevX/commit/750a81eab2551fd39bc8dc248c9b72b8ab9f4908)), closes [#31](https://github.com/paruff/uFawkesDevX/issues/31)
* **spec:** add specification for uFawkesDevX v0.2 ([d5d2aa9](https://github.com/paruff/uFawkesDevX/commit/d5d2aa90c976b704fd2e2ceecdefbfc38a850946))


### Changed

* **ci:** migrate reusable workflows to uFawkesPipe@v1.0.0 ([d984cb3](https://github.com/paruff/uFawkesDevX/commit/d984cb323d283e5defa48b3f6025c329de1d29ed))
* **ci:** migrate reusable workflows to uFawkesPipe@v1.0.0 ([dee568a](https://github.com/paruff/uFawkesDevX/commit/dee568a5cecddd89880ed84cc26a1acaddd71200))


### Chores

* **agents:** use the shared uFawkesAI agents instead of local copies ([#63](https://github.com/paruff/uFawkesDevX/issues/63)) ([75822db](https://github.com/paruff/uFawkesDevX/commit/75822db8bfcb850aed8e148b16168431662d14ba))
* **ci:** add .woodpecker.yml self-CI (DX-007) ([f21cd89](https://github.com/paruff/uFawkesDevX/commit/f21cd89963af228278728aea4aeafde869f1e3bd)), closes [#37](https://github.com/paruff/uFawkesDevX/issues/37)
* clean up git workspace ignores ([7350654](https://github.com/paruff/uFawkesDevX/commit/7350654979fb4a7e9f77fee37d9ff0e25369e657))
* **deps:** bump actions/cache from 5 to 6 ([3dcdee4](https://github.com/paruff/uFawkesDevX/commit/3dcdee4fa1ae713c598ab33cdf88973ae87f30f5))
* **deps:** bump actions/cache from 5 to 6 ([af4c8a1](https://github.com/paruff/uFawkesDevX/commit/af4c8a1f72d923810fec4195bec6726ad98afc2b))
* **deps:** bump actions/checkout from 6 to 7 ([669f3cc](https://github.com/paruff/uFawkesDevX/commit/669f3cc384b7eba329f63af2515f1608531ebf9a))
* **deps:** bump actions/checkout from 6 to 7 ([140c3dc](https://github.com/paruff/uFawkesDevX/commit/140c3dc8b8510744b7692fb6d01256234f5ee811))
* **deps:** bump actions/dependency-review-action from 4 to 5 ([b1fd481](https://github.com/paruff/uFawkesDevX/commit/b1fd48176498fb98fa2b4aeff70aa4b5aeb74c02))
* **deps:** bump actions/dependency-review-action from 4 to 5 ([4cb3728](https://github.com/paruff/uFawkesDevX/commit/4cb37286f73fff07de6ceb25790c2bda61473842))
* **deps:** bump actions/setup-go from 6 to 7 ([f87859c](https://github.com/paruff/uFawkesDevX/commit/f87859c64150322819ab4bd27faf6cc52541d989))
* **deps:** bump actions/setup-node from 6 to 7 ([9bb838b](https://github.com/paruff/uFawkesDevX/commit/9bb838b7161e2288daf521eb1fa2e76dfe3e4aa4))
* **deps:** bump actions/setup-python from 6 to 7 ([0519aff](https://github.com/paruff/uFawkesDevX/commit/0519aff8295b78cc67e597ee369e3dd669fe03ed))
* **deps:** bump actions/upload-artifact from 4 to 7 ([c99caa9](https://github.com/paruff/uFawkesDevX/commit/c99caa9cd52cd477453d9b4202f70430e55030a7))
* **deps:** bump actions/upload-artifact from 4 to 7 ([1874f64](https://github.com/paruff/uFawkesDevX/commit/1874f648fa9719609e0dc6f7f7dcbe1609a16343))
* **deps:** bump anomalyco/opencode/github from 1.18.18 to 1.18.23 ([ecb9f4e](https://github.com/paruff/uFawkesDevX/commit/ecb9f4ea7f9a65bfcde49c14c1881a4b4f27363f))
* **deps:** bump anomalyco/opencode/github from 1.18.23 to 1.18.29 ([d537ab4](https://github.com/paruff/uFawkesDevX/commit/d537ab400fe668d3a72bc8b390422849884a3d41))
* **deps:** bump anomalyco/opencode/github from 1.18.29 to 2.0.14 ([#54](https://github.com/paruff/uFawkesDevX/issues/54)) ([41084e6](https://github.com/paruff/uFawkesDevX/commit/41084e6fdf6012f9653b2f45e3a39fb40484eff7))
* **deps:** bump anomalyco/opencode/github from 2.0.14 to 2.0.20 ([#66](https://github.com/paruff/uFawkesDevX/issues/66)) ([5ef718e](https://github.com/paruff/uFawkesDevX/commit/5ef718ed0e0b100ce81e0d29310ad8037a1ba40a))
* **deps:** bump flask ([875dcbb](https://github.com/paruff/uFawkesDevX/commit/875dcbb54ecab5a0f9b5c690f09266ad7591d94b))
* **deps:** bump flask from 3.0.3 to 3.1.3 in /templates/python-flask-app/{{cookiecutter.project_slug}} in the pip group across 1 directory ([cf7f693](https://github.com/paruff/uFawkesDevX/commit/cf7f69319d79387807081d4de2e2d0ee1da622de))
* **deps:** bump googleapis/release-please-action from 4.4.1 to 5.0.0 ([17530dc](https://github.com/paruff/uFawkesDevX/commit/17530dc09412788aa6bf72b521fb3202a8053aaa))
* **deps:** bump paruff/ufawkespipe/.github/workflows/reusable-build.yml ([#68](https://github.com/paruff/uFawkesDevX/issues/68)) ([b089397](https://github.com/paruff/uFawkesDevX/commit/b089397e835d1e105700c94bc9f00d695754997a))
* **deps:** bump paruff/ufawkespipe/.github/workflows/reusable-lint.yml ([#64](https://github.com/paruff/uFawkesDevX/issues/64)) ([eb121c2](https://github.com/paruff/uFawkesDevX/commit/eb121c246583a2bd75fcff26edde7f5ec546d671))
* **deps:** bump paruff/ufawkespipe/.github/workflows/reusable-security-scanning.yml ([#65](https://github.com/paruff/uFawkesDevX/issues/65)) ([7eee2d6](https://github.com/paruff/uFawkesDevX/commit/7eee2d6c49960e722489f4b31a99eb1ac2d15a52))
* **deps:** bump paruff/ufawkespipe/.github/workflows/reusable-tests.yml ([#67](https://github.com/paruff/uFawkesDevX/issues/67)) ([6334269](https://github.com/paruff/uFawkesDevX/commit/63342693178419a6dcc14647887347bfd051c18e))
* **deps:** bump the npm_and_yarn group across 1 directory with 2 updates ([5c12cd5](https://github.com/paruff/uFawkesDevX/commit/5c12cd5862724ae66240dda492433f6587e4ac0c))
* **deps:** bump the npm_and_yarn group across 1 directory with 2 updates ([6a027e1](https://github.com/paruff/uFawkesDevX/commit/6a027e1e08f096e29e0f10e2dca3a1a9280b1d9e))
* **deps:** bump the npm_and_yarn group across 1 directory with 2 updates ([c588a3b](https://github.com/paruff/uFawkesDevX/commit/c588a3bed80b8d50dae333db008a4318dc8482ec))
* **deps:** bump uFawkesPipe from [@v1](https://github.com/v1).0.0 to [@v1](https://github.com/v1).1.0 ([691121d](https://github.com/paruff/uFawkesDevX/commit/691121dbd36173c6de1fb01636acfbcca684d5bc))
* **devcontainer:** use the shared fawkes-space CDE (2.0.0-rc.1) ([#91](https://github.com/paruff/uFawkesDevX/issues/91)) ([ab0fafc](https://github.com/paruff/uFawkesDevX/commit/ab0fafcd618cfe6de0acbb5a02458ef8596c57c4))
* **gitops:** add .secrets.baseline for detect-secrets ([3c5a6cc](https://github.com/paruff/uFawkesDevX/commit/3c5a6cc91243533cb330f5f8302c933c06e68438))
* **gitops:** initialize GitOps standards ([b161b19](https://github.com/paruff/uFawkesDevX/commit/b161b19c79f26bde561a44aedf08e501f6d5a776))
