SHELL := /bin/bash
ENV_FILE := .local-db.env
DB_NAME := trapthemouse
PROJECT_DIR := $(CURDIR)

# Exports the variables from .env (Clerk issuer for the backend) and .local-db.env (database).
# Spring Boot does not read .env by itself, so without this the Clerk token is never validated
# and every player is treated as a guest.
define LOAD_ENV
	set -a && { [ ! -f ".env" ] || . "./.env"; } && [ -f "$(ENV_FILE)" ] && . "./$(ENV_FILE)" && set +a
endef

.PHONY: help db-init db-up db-down db-reset db-status kill-vite run stop restart test test-quick format check docker-build docker-run

help:
	@echo "Targets:"
	@echo "  make db-init     - Create .local-db.env once if missing"
	@echo "  make db-up       - Start PostgreSQL container and wait until ready"
	@echo "  make db-down     - Stop PostgreSQL container (keep volume)"
	@echo "  make db-reset    - Stop PostgreSQL and remove its Docker volume (fresh V1)"
	@echo "  make db-status   - Show Flyway schema history"
	@echo "  make kill-vite   - Stop stray Vite dev server processes for this project"
	@echo "  make run         - Start DB, clean Vite lock, and run Spring Boot"
	@echo "  make stop        - Stop the app listening on port 8080 (and stray Vite processes)"
	@echo "  make restart     - Stop the app, then start it again (make run)"
	@echo "  make docker-build - Build the production Docker image (trapthemouse:local)"
	@echo "  make docker-run   - Run that image against the local database on port 8080"
	@echo "  make test        - Run Maven test suite with clean (Testcontainers)"
	@echo "  make test-quick  - Run tests without clean (safe while the app is running)"
	@echo "  make format      - Apply Spotless formatting"
	@echo "  make check       - Same checks as CI: spotless:check + tests (no clean)"

db-init:
	@if [ ! -f "$(ENV_FILE)" ]; then \
		PW=$$(python3 -c 'import secrets; print(secrets.token_hex(24))'); \
		printf "SPRING_DATASOURCE_URL=jdbc:postgresql://127.0.0.1:5433/%s\nSPRING_DATASOURCE_USERNAME=%s\nSPRING_DATASOURCE_PASSWORD=%s\n" "$(DB_NAME)" "$(DB_NAME)" "$$PW" > "$(ENV_FILE)"; \
		chmod 600 "$(ENV_FILE)"; \
		echo "Created $(ENV_FILE) (keep it out of git)."; \
	fi

db-up: db-init
	@$(LOAD_ENV) && docker compose up -d --wait postgres

db-down:
	@$(LOAD_ENV) && docker compose down

db-reset: db-init
	@$(LOAD_ENV) && docker compose down -v

db-status: db-init
	@$(LOAD_ENV) && docker compose exec -T postgres psql -U "$$SPRING_DATASOURCE_USERNAME" -d "$(DB_NAME)" \
		-c "SELECT version, description, success, installed_on FROM flyway_schema_history ORDER BY installed_rank;"

kill-vite:
	@pids=$$(pgrep -f "$(PROJECT_DIR)/node_modules/.bin/vite|vite.*$(PROJECT_DIR)" 2>/dev/null || true); \
	if [ -n "$$pids" ]; then \
		echo "Stopping Vite process(es): $$pids"; \
		kill $$pids 2>/dev/null || true; \
		sleep 1; \
		still=$$(pgrep -f "$(PROJECT_DIR)/node_modules/.bin/vite|vite.*$(PROJECT_DIR)" 2>/dev/null || true); \
		if [ -n "$$still" ]; then \
			echo "Force-killing Vite process(es): $$still"; \
			kill -9 $$still 2>/dev/null || true; \
		fi; \
	else \
		echo "No stray Vite process found."; \
	fi

run: db-up kill-vite
	@$(LOAD_ENV) && mvn spring-boot:run

test:
	mvn clean test

test-quick:
	mvn test

format:
	mvn spotless:apply

check:
	mvn spotless:check test

# Stops whatever listens on PORT (default 8080), asks politely first, then forces it.
PORT ?= 8080
stop: kill-vite
	@pids=$$(lsof -ti tcp:$(PORT) -sTCP:LISTEN 2>/dev/null || true); \
	if [ -n "$$pids" ]; then \
		echo "Stopping app on port $(PORT) (pid $$pids)"; \
		kill $$pids 2>/dev/null || true; \
		for i in 1 2 3 4 5 6 7 8 9 10; do \
			sleep 1; \
			still=$$(lsof -ti tcp:$(PORT) -sTCP:LISTEN 2>/dev/null || true); \
			[ -z "$$still" ] && break; \
		done; \
		still=$$(lsof -ti tcp:$(PORT) -sTCP:LISTEN 2>/dev/null || true); \
		if [ -n "$$still" ]; then echo "Force-killing $$still"; kill -9 $$still 2>/dev/null || true; fi; \
	else \
		echo "Nothing is listening on port $(PORT)."; \
	fi

restart: stop
	@$(MAKE) run

IMAGE ?= trapthemouse:local

docker-build:
	@KEY=$$(grep -E '^VITE_CLERK_PUBLISHABLE_KEY=' .env 2>/dev/null | cut -d= -f2-); \
	if [ -z "$$KEY" ]; then echo "WARNING: VITE_CLERK_PUBLISHABLE_KEY not found in .env; sign-in will be disabled in the image"; fi; \
	docker build --build-arg VITE_CLERK_PUBLISHABLE_KEY="$$KEY" -t $(IMAGE) .

# Runs the production image. The database is the one from `make db-up`, reached through the host.
docker-run: db-up
	@$(MAKE) stop
	@$(LOAD_ENV) && docker run --rm -p 8080:8080 \
		-e SPRING_DATASOURCE_URL=jdbc:postgresql://host.docker.internal:5433/$(DB_NAME) \
		-e SPRING_DATASOURCE_USERNAME -e SPRING_DATASOURCE_PASSWORD -e CLERK_ISSUER_URI \
		$(IMAGE)
