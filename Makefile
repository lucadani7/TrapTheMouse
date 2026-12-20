SHELL := /bin/bash
ENV_FILE := .local-db.env
DB_NAME := trapthemouse
PROJECT_DIR := $(CURDIR)

define LOAD_ENV
	set -a && [ -f "$(ENV_FILE)" ] && . "./$(ENV_FILE)" && set +a
endef

.PHONY: help db-init db-up db-down db-reset db-status kill-vite run test test-quick format check

help:
	@echo "Targets:"
	@echo "  make db-init     - Create .local-db.env once if missing"
	@echo "  make db-up       - Start PostgreSQL container and wait until ready"
	@echo "  make db-down     - Stop PostgreSQL container (keep volume)"
	@echo "  make db-reset    - Stop PostgreSQL and remove its Docker volume (fresh V1)"
	@echo "  make db-status   - Show Flyway schema history"
	@echo "  make kill-vite   - Stop stray Vite dev server processes for this project"
	@echo "  make run         - Start DB, clean Vite lock, and run Spring Boot"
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
