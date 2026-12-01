.PHONY: help install test lint format

.DEFAULT_GOAL := help

help: ## Show available targets
	@printf '%s\n' \
		'install  Install dependencies (npm ci, or npm install if there is no lockfile)' \
		'test     Run the unit tests' \
		'lint     ESLint, Prettier check, and tsc --noEmit' \
		'format   Rewrite sources with Prettier'

install: ## Install dependencies
	@if [ -f package-lock.json ]; then npm ci; else npm install; fi

test: ## Run the unit tests
	npm test

lint: ## ESLint, Prettier, and the TypeScript check
	npm run lint

format: ## Rewrite sources with Prettier
	npm run format
