.PHONY: help install test lint format run frontend-install frontend-check frontend-test frontend-build frontend-dev frontend-test-e2e up-build down ps logs db-upgrade db-current e2e check-all

help:
	@echo "Backend: install test lint format run"
	@echo "Frontend: frontend-install frontend-check frontend-test frontend-build frontend-dev"
	@echo "Docker: up-build down ps logs db-upgrade db-current"
	@echo "Validacao: e2e check-all"

install:
	cd backend && poetry install

test:
	cd backend && poetry run pytest

lint:
	cd backend && poetry run ruff check . && poetry run ruff format --check .

format:
	cd backend && poetry run ruff check --fix . && poetry run ruff format .

run:
	cd backend && poetry run uvicorn app.main:app --reload

frontend-install:
	npm --prefix frontend ci

frontend-check:
	npm --prefix frontend run check

frontend-test:
	npm --prefix frontend test

frontend-build:
	npm --prefix frontend run build

frontend-dev:
	npm --prefix frontend run dev

frontend-test-e2e:
	npm --prefix frontend run test:e2e

up-build:
	docker compose up --build -d --wait

down:
	docker compose down

ps:
	docker compose ps

logs:
	docker compose logs --tail 100

db-upgrade:
	docker compose exec api alembic upgrade head

db-current:
	docker compose exec api alembic current

e2e:
	node scripts/e2e.mjs

check-all: lint test frontend-check frontend-test frontend-build e2e
