.PHONY: test-quiet help start stop restart logs build clean health status install test test-unit test-js test-integration test-smoke test-acceptance validate pre-commit-setup pre-commit-run network check-gid up down coder-push-template deploy doctor backstage-bundle dev backup

help: ## Show this help message
	@echo 'Usage: make [target]'
	@echo ''
	@echo 'Available targets:'
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  %-15s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

install: ## Install and setup the platform
	@echo "Setting up Developer Control Plane..."
	@cp -n .env.example .env || true
	@echo "Configuration file created. Edit .env if needed."
	@echo "Run 'make start' to start the platform"

network: ## Create the external fawkes-net Docker network (shared with other uFawkes planes)
	docker network inspect fawkes-net >/dev/null 2>&1 || docker network create fawkes-net

check-gid: ## Print the docker.sock group GID the containers see, for DOCKER_GID in .env
	@docker run --rm -v /var/run/docker.sock:/var/run/docker.sock alpine stat -c %g /var/run/docker.sock

backstage-bundle: ## Build the Backstage backend bundle on the host (needs Node 22 or 24; skipped if present)
	@test -f backstage/packages/backend/dist/bundle.tar.gz || ( cd backstage && node .yarn/releases/yarn-4.13.0.cjs install --immutable && node .yarn/releases/yarn-4.13.0.cjs tsc && node .yarn/releases/yarn-4.13.0.cjs build:backend )

start: network backstage-bundle ## Start all services
	@echo "Starting Developer Control Plane..."
	@grep -q localhost .env 2>/dev/null && echo "WARNING: CODER_ACCESS_URL must not be localhost" || true
	docker compose -f compose.yaml up -d --wait --wait-timeout 300
	@echo "Services healthy. Use 'make status' to check them"
	@echo "Access the platform at http://localhost:8000"

dev: network backstage-bundle ## Start with compose.override.yaml (source mounts; needs `npm install` in score-service and plugin-manager)
	docker compose up -d

up: start ## Alias for 'start' (matches compose.yaml usage docs)

stop: ## Stop all services
	@echo "Stopping Developer Control Plane..."
	docker compose stop

restart: ## Restart all services
	@echo "Restarting Developer Control Plane..."
	docker compose restart

logs: ## Show logs from all services
	docker compose logs -f

logs-%: ## Show logs from specific service (e.g., make logs-score-service)
	docker compose logs -f $*

build: backstage-bundle ## Build all custom services (builds the Backstage bundle on the host first)
	@echo "Building services..."
	docker compose build

build-backstage: backstage-bundle ## Build the Backstage image
	docker compose build backstage

build-%: ## Build specific service (e.g., make build-score-service)
	docker compose build $*

status: ## Show status of all services
	docker compose ps

health: ## Check health of all services
	@echo "Checking service health..."
	@curl -s http://localhost:8000/health && echo "✓ Gateway: Healthy" || echo "✗ Gateway: Unhealthy"
	@curl -s http://localhost:8081/health && echo "✓ Score API: Healthy" || echo "✗ Score API: Unhealthy"
	@curl -s http://localhost:8082/health && echo "✓ Score Webhooks: Healthy" || echo "✗ Score Webhooks: Unhealthy"
	@curl -s http://localhost:8083/health && echo "✓ Plugin Manager: Healthy" || echo "✗ Plugin Manager: Unhealthy"

clean: ## Stop services and remove containers (keeps volumes)
	@echo "Cleaning up containers..."
	docker compose down

down: clean ## Alias for 'clean' (matches compose.yaml usage docs)

clean-all: ## Stop services and remove everything including volumes (WARNING: deletes data)
	@echo "WARNING: This will delete all data!"
	@read -p "Are you sure? [y/N] " -n 1 -r; \
	echo; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		docker compose down -v; \
		echo "All data removed"; \
	fi

shell-%: ## Open shell in service container (e.g., make shell-score-service)
	docker compose exec $* sh

api-test: ## Test Score API endpoints
	@echo "Testing Score API..."
	@curl -s http://localhost:8081/api/v1/specs | jq .
	@echo ""
	@echo "Testing Plugin Manager..."
	@curl -s http://localhost:8083/api/v1/plugins | jq .

# ============================================================================
# Test Commands
# ============================================================================

test: test-unit ## Run all tests
	@echo "All tests passed"

test-unit: ## Run unit tests
	pytest tests/unit/ -v --tb=short

test-quiet: ## Run unit tests, printing failures only
	pytest tests/unit/ -q --tb=short

test-js: ## Run JavaScript tests (score-service and plugin-manager)
	cd score-service && npm ci --no-audit --no-fund && npm test
	cd plugin-manager && npm ci --no-audit --no-fund && npm test

backup: ## Archive the Backstage and Score SQLite volumes into backups/
	@mkdir -p backups
	@ts=$$(date -u +%Y%m%dT%H%M%SZ); \
	for spec in "developerd-backstage-data:backstage" "developerd-score-data:score"; do \
		vol=$${spec%%:*}; name=$${spec##*:}; \
		docker run --rm -v "$$vol:/data:ro" -v "$(CURDIR)/backups:/backup" alpine:3.20 tar czf "/backup/$${name}-$$ts.tar.gz" -C /data . && \
		echo "backups/$${name}-$$ts.tar.gz"; \
	done

test-integration: ## Run integration tests (requires Docker)
	pytest tests/integration/ -v --tb=short

test-smoke: ## Run smoke tests (requires running stack)
	pytest tests/smoke/ -v --tb=short

test-acceptance: ## Run acceptance tests (requires running stack)
	pytest tests/acceptance/ -v --tb=short

test-coverage: ## Run tests with coverage report
	pytest tests/unit/ -v --tb=short --cov=tests/unit --cov-report=term-missing

# ============================================================================
# Validation Commands
# ============================================================================

validate: ## Run all validations
	@echo "Running validations..."
	pre-commit run --all-files

# ============================================================================
# Pre-commit Commands
# ============================================================================

pre-commit-setup: ## Install pre-commit hooks
	pip install pre-commit
	pre-commit install

pre-commit-run: ## Run pre-commit hooks on all files
	pre-commit run --all-files

# ============================================================================
# App Commands
# ============================================================================

deploy: ## Deploy a commit of an app here: make deploy APP=my-app ENV=staging [VERSION=<commit>]
	@scripts/deploy.sh "$(APP)" "$(ENV)" "$(VERSION)"

# ============================================================================
# Coder Commands
# ============================================================================

coder-push-template: ## Push the devcontainer workspace template to Coder (requires Coder running)
	cd coder/templates/devcontainer-docker && coder templates push devcontainer-docker

doctor: ## Are this clone's checks actually running? (hooks installed, tools, stamps, CI parity)
	@bash scripts/shift-left.sh doctor
