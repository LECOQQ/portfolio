SHELL := /bin/bash
.SHELLFLAGS := -eo pipefail -c
.ONESHELL:

DEV_PORT ?= 3008
E2E_PORT ?= 3012
DEPLOY_PORT ?= 3009
BIND_ADDRESS ?= 127.0.0.1
NEXT_TELEMETRY_DISABLED ?= 1
COMPOSE_FILE := infra/docker-compose.yml
DOCKERFILE := infra/Dockerfile
PORTFOLIO_IMAGE ?= portfolio:local
SHFMT_FLAGS := -i 2 -bn -ci -sr
# find, not `git ls-files`: this Makefile also runs inside the curated public
# export (publication/generate_public_repository.py), which is deliberately
# not a Git repository.
SHELL_FILES := $(shell find . -name '*.sh' -not -path '*/node_modules/*' -not -path './.git/*' -not -path './build/*' -not -path './out/*')

# Put the node of .nvmrc first on PATH when nvm has it installed and the node on
# PATH is another one, so pnpm and every recipe run it. Without nvm (CI, the
# image, a reader of the public repository), or when the version is not
# installed, nothing changes. Sub-makes find the right node already: PATH does
# not grow.
NVM_NODE_BIN := $(shell v=$$(tr -d 'v[:space:]' 2>/dev/null < .nvmrc); bin="$${NVM_DIR:-$$HOME/.nvm}/versions/node/v$$v/bin"; [ -n "$$v" ] && [ "$$(node --version 2>/dev/null)" != "v$$v" ] && [ -x "$$bin/node" ] && echo "$$bin")
ifneq ($(NVM_NODE_BIN),)
export PATH := $(NVM_NODE_BIN):$(PATH)
endif

export NEXT_TELEMETRY_DISABLED

.DEFAULT_GOAL := help

-include publication/Makefile

.PHONY: install hooks-install run dev activity-sync format lint lint-sh typecheck test test-changed gates-static check-fast check ci doctor help build format-check format-sh format-sh-check guardrails deps-audit docker-build docker-up docker-down e2e look article project nginx-check

install: doctor ## Install dependencies, and the Git hooks when pre-commit is installed
	@pnpm install
	@# A clone without .pre-commit-config.yaml (the public export) has no hooks to install.
	@$(if $(wildcard .pre-commit-config.yaml),if command -v pre-commit >/dev/null 2>&1; then $(MAKE) --no-print-directory hooks-install; else echo "pre-commit not found: Git hooks not installed (make hooks-install once it is)"; fi,true)

hooks-install: ## Install the Git hooks of .pre-commit-config.yaml, when there is one
	@$(if $(wildcard .pre-commit-config.yaml),pre-commit install,echo "no .pre-commit-config.yaml: no Git hooks to install")

run: dev ## Start the development server

dev: ## Start the development server
	@echo "Starting development server on port $(DEV_PORT)"
	@pnpm run dev -p $(DEV_PORT)

activity-sync: ## Discover public activity and preserve it in local history
	@node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/sync-activity.mts

format: ## Format source files
	@pnpm run format
	@$(MAKE) format-sh

lint: ## Lint source files
	@pnpm run lint

lint-sh: ## Lint shell scripts with ShellCheck
	@shellcheck $(SHELL_FILES)

typecheck: ## Type-check with TypeScript
	@pnpm run typecheck

test: ## Run unit and integration tests
	@pnpm run test

test-changed: ## Run the tests the changes since origin/main can affect (the whole suite when unsure)
	@node scripts/test-changed.mjs

gates-static: ## Image metadata + guardrails + public boundary
	@$(MAKE) images-metadata
	@$(MAKE) guardrails
	@# The public export carries neither publication/ nor this check.
	@$(if $(wildcard publication/Makefile),$(MAKE) public-check,true)

check-fast: ## Fast local gate: lint + format check + shell lint + typecheck + the tests the changes can affect + static gates
	@$(MAKE) lint
	@$(MAKE) format-check
	@$(MAKE) lint-sh
	@$(MAKE) typecheck
	@$(MAKE) test-changed
	@$(MAKE) gates-static

# No typecheck here: next build type-checks the same files (tsconfig include).
check: ## Full quality gate: lint + format check + shell lint + the whole test suite + static gates + shell format check + build
	@$(MAKE) lint
	@$(MAKE) format-check
	@$(MAKE) lint-sh
	@$(MAKE) test
	@$(MAKE) gates-static
	@$(MAKE) format-sh-check
	@$(MAKE) build

ci: ## CI pipeline: install + check
	@$(MAKE) install
	@$(MAKE) check

doctor: ## Check required tools
	@command -v node >/dev/null 2>&1 || { echo "node not found"; exit 1; }
	@command -v pnpm >/dev/null 2>&1 || { echo "pnpm not found"; exit 1; }
	@command -v shellcheck >/dev/null 2>&1 || { echo "shellcheck not found"; exit 1; }
	@command -v shfmt >/dev/null 2>&1 || { echo "shfmt not found"; exit 1; }
	@echo "OK: node $$(node --version), pnpm $$(pnpm --version), shellcheck $$(shellcheck --version | awk '/^version:/{print $$2}'), shfmt $$(shfmt --version)"

help: ## Show available commands
	@grep -hE '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) \
		| awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

e2e: ## Replay the main journeys in a browser and check their accessibility tree
	@E2E_PORT=$(E2E_PORT) pnpm exec playwright test

look: ## Print the accessibility tree of a page for an agent (PAGE=/blog/, LOOK_ARGS=--mobile)
	@E2E_PORT=$(E2E_PORT) node scripts/look.mjs $(LOOK_ARGS) $(or $(PAGE),/)

article: ## Create an article in every locale, with its image folder (SLUG=my-article)
	@node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/new-content.mts article "$(SLUG)"

project: ## Create a project page, with its image folder (SLUG=my-project)
	@node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/new-content.mts project "$(SLUG)"

build: ## Build for production (BUILD_ENV=<file>: with the public values of that file, as the image build)
	@public_args=()
	if [[ -n "$(BUILD_ENV)" ]]; then
		public_args_text="$$(scripts/public-build-args.sh "$(BUILD_ENV)")"
		mapfile -t public_args <<<"$$public_args_text"
	fi
	env "$${public_args[@]}" pnpm run build

format-check: ## Check formatting without modifying files
	@pnpm run format:check

format-sh: ## Format shell scripts
	@shfmt -w $(SHFMT_FLAGS) $(SHELL_FILES)

format-sh-check: ## Check shell script formatting without modifying files
	@shfmt -d $(SHFMT_FLAGS) $(SHELL_FILES)

.PHONY: images-metadata images-strip

images-metadata: ## Refuse images of public/ that carry EXIF, XMP or PNG text chunks
	@pnpm run images:metadata

images-strip: ## Remove EXIF, XMP and PNG text chunks from the images of public/
	@pnpm run images:strip

guardrails: ## Run architecture boundary guardrails
	@pnpm run guardrails

deps-audit: ## Check production dependencies against known vulnerabilities
	@pnpm audit --prod

nginx-check: ## Run nginx -t on the rendered nginx templates, in the image's nginx (needs Docker)
	@scripts/check-nginx.sh

docker-build: ## Build the production container image
	@SITEMAP_LASTMOD_JSON="$$(bash scripts/generate-sitemap-lastmod.sh)"
	# The public build values come from infra/build.env when the checkout has one.
	build_args=()
	if [[ -f infra/build.env ]]; then
		public_args_text="$$(scripts/public-build-args.sh)"
		mapfile -t public_args <<<"$$public_args_text"
		for public_arg in "$${public_args[@]}"; do
			build_args+=(--build-arg "$$public_arg")
		done
	fi
	docker build \
		--file $(DOCKERFILE) \
		"$${build_args[@]}" \
		--build-arg SITEMAP_LASTMOD_JSON="$$SITEMAP_LASTMOD_JSON" \
		--tag $(PORTFOLIO_IMAGE) \
		.

docker-up: docker-build ## Build and start the production container on DEPLOY_PORT
	@DEPLOY_PORT=$(DEPLOY_PORT) BIND_ADDRESS=$(BIND_ADDRESS) PORTFOLIO_IMAGE=$(PORTFOLIO_IMAGE) docker compose -f $(COMPOSE_FILE) up --detach

docker-down: ## Stop the production container
	@docker compose -f $(COMPOSE_FILE) down
