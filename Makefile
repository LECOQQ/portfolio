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
# The shell scripts of the starter-kits template keep its format: `make
# template-update` rewrites them, and shfmt here would turn each update into a
# conflict. shellcheck still reads them.
SHFMT_FILES := $(filter-out ./scripts/sast.sh,$(SHELL_FILES))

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

# The gates of check-fast and check, in the order they run. TEMPLATE_GATES is
# defined with the starter-kits targets, at the end of this file.
CHECK_FAST_TARGETS = lint format-check lint-sh typecheck test-changed gates-static
CHECK_TARGETS = lint format-check lint-sh test gates-static $(TEMPLATE_GATES) format-sh-check build

check-fast: ## Fast local gate: lint + format check + shell lint + typecheck + the tests the changes can affect + static gates
	@for target in $(CHECK_FAST_TARGETS); do $(MAKE) $$target; done

# No typecheck here: next build type-checks the same files (tsconfig include).
check: ## Full quality gate: lint + format check + shell lint + the whole test suite + static gates + shell format check + build
	@for target in $(CHECK_TARGETS); do $(MAKE) $$target; done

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
	@shfmt -w $(SHFMT_FLAGS) $(SHFMT_FILES)

format-sh-check: ## Check shell script formatting without modifying files
	@shfmt -d $(SHFMT_FLAGS) $(SHFMT_FILES)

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

# --- Gates of the starter-kits template ---------------------------------------
# The scripts below come from the template (.copier-answers.yml) and follow it
# through `make template-update`. They read Git, and the public export is not a
# repository and carries no .copier-answers.yml: there, `check` skips them.
TEMPLATE_GATES := $(if $(wildcard .copier-answers.yml),check-versions check-docs check-ai check-agents)

.PHONY: check-docs check-ai check-versions vulns sast template-update info check-node-version sync \
	deps-outdated deps-outdated-all deps-update images images-responsive image image-scan agents-init check-agents

check-docs: ## Verify every Markdown link and repository path resolves
	@python3 scripts/check_doc_links.py

check-ai: ## Enforce commit provenance, no generated artefacts, house style
	@python3 scripts/check_ai_hygiene.py

check-versions: ## Verify that workflows and manifests follow the version pins
	@python3 scripts/check_tool_versions.py

# osv-scanner: the local binary when installed, else its official image.
# `scripts/osv_gate.py` turns the report into a verdict: a vulnerability in a
# locked dependency fails. Run by .gitea/workflows/security.yml.
# renovate: datasource=docker depName=ghcr.io/google/osv-scanner
OSV_VERSION := v2.7.0@sha256:4f3b7e2c64b9d38a5febc5a7e4a3dfef1d1362f726dea7a2ef4762b46469fcd0
OSV_IMAGE := ghcr.io/google/osv-scanner:$(OSV_VERSION)
OSV_LOCKFILES := pnpm-lock.yaml
OSV_TMP := .osv

vulns: ## Scan the lockfiles for known vulnerabilities with osv-scanner (needs the network)
	@for lock in $(OSV_LOCKFILES); do \
		test -f "$$lock" || { printf 'ERROR: %s is missing; run `make install` to create it.\n' "$$lock" >&2; exit 1; }; \
	done
	@rm -rf $(OSV_TMP) && mkdir -p $(OSV_TMP)
	@flags=""; for lock in $(OSV_LOCKFILES); do flags="$$flags --lockfile $$lock"; done; \
	if command -v osv-scanner >/dev/null 2>&1; then \
		osv-scanner scan source $$flags --format json --verbosity error > $(OSV_TMP)/lockfiles.json || true; \
	elif command -v docker >/dev/null 2>&1; then \
		docker run --rm -v "$(CURDIR):/src:ro" -w /src $(OSV_IMAGE) \
			scan source $$flags --format json --verbosity error > $(OSV_TMP)/lockfiles.json || true; \
	else \
		printf 'MISSING: osv-scanner. Install it (https://google.github.io/osv-scanner/) or provide Docker.\n' >&2; \
		rm -rf $(OSV_TMP); exit 1; \
	fi; \
	status=0; \
	python3 scripts/osv_gate.py --label lockfiles $(OSV_TMP)/lockfiles.json || status=$$?; \
	rm -rf $(OSV_TMP); exit $$status

# Static analysis, report only: findings are listed and the target succeeds;
# SAST_STRICT=1 makes them fail it. Semgrep CE by default (installed with uv at
# the pinned version), SAST_ENGINE=opengrep for Opengrep; both read the same
# rules, downloaded at the pinned commits into a cache outside the repository.
# renovate: datasource=pypi depName=semgrep
SEMGREP_VERSION := 1.183.0
# renovate: datasource=github-releases depName=opengrep/opengrep
OPENGREP_VERSION := v1.33.1
# renovate: datasource=git-refs depName=https://github.com/semgrep/semgrep-rules branch=develop
SEMGREP_RULES_REF := 16b9e6d45f10649f6a531ec4838ed9924372c3bc
# renovate: datasource=git-refs depName=https://github.com/trailofbits/semgrep-rules branch=main
TRAILOFBITS_RULES_REF := 31390b3a99c04c81522d1b37c8d1900aa2dd4094
SEMGREP_RULES_PATHS := javascript/lang/security javascript/browser/security typescript/lang/security typescript/react/security dockerfile/security dockerfile/correctness
TRAILOFBITS_RULES_PATHS := javascript

sast: ## Scan the code with Semgrep CE (SAST_ENGINE=opengrep for Opengrep, SAST_STRICT=1 fails on findings; needs uv and the network once)
	@SEMGREP_VERSION=$(SEMGREP_VERSION) OPENGREP_VERSION=$(OPENGREP_VERSION) \
		SEMGREP_RULES_REF=$(SEMGREP_RULES_REF) TRAILOFBITS_RULES_REF=$(TRAILOFBITS_RULES_REF) \
		SEMGREP_RULES_PATHS="$(SEMGREP_RULES_PATHS)" TRAILOFBITS_RULES_PATHS="$(TRAILOFBITS_RULES_PATHS)" \
		scripts/sast.sh

# An adopted project takes a newer template through the `adopt-update` of a clone
# of the template, which spares the files this repository holds (`host_owned`):
# a plain `copier update` here would merge or delete them.
TEMPLATE_DIR ?=

template-update: ## Apply a newer version of the project template (TEMPLATE_DIR=<its clone>, VCS_REF=<tag>; clean tree required)
	@test -n "$(TEMPLATE_DIR)" \
		|| { echo "error: set TEMPLATE_DIR to a clone of the project template (_src_path of .copier-answers.yml)." >&2; exit 1; }
	$(MAKE) -C "$(TEMPLATE_DIR)" adopt-update DEST="$(CURDIR)" $(if $(VCS_REF),VCS_REF=$(VCS_REF))

# --- Target names shared with the starter-kits template ------------------------
# Same name, same meaning in every project; an alias when this Makefile already
# had the target under its own name.

info: ## Show project and environment information
	@printf 'Project: portfolio\nStack: nextjs-app\n'
	@printf 'Branch: %s\n' "$$(git branch --show-current 2>/dev/null || true)"

check-node-version: ## Verify that the running Node.js is the one pinned by .nvmrc
	@expected="$$(tr -d 'v[:space:]' < .nvmrc)"; \
	actual="$$(node --version)"; \
	if [ "$${actual#v}" != "$$expected" ]; then \
		printf '[MISMATCH] node: .nvmrc pins %s, running %s (run `nvm use`)\n' "$$expected" "$$actual" >&2; \
		exit 1; \
	fi

sync: check-node-version ## Install or refresh the dependencies, without the Git hooks
	@pnpm install

deps-outdated: ## List updates allowed by the declared ranges
	@status=0; \
	pnpm outdated --compatible || status=$$?; \
	if [ "$$status" -gt 1 ]; then exit "$$status"; fi

deps-outdated-all: ## List every update, including major versions
	@status=0; \
	pnpm outdated || status=$$?; \
	if [ "$$status" -gt 1 ]; then exit "$$status"; fi

deps-update: ## Update within the declared ranges, then run every check
	@pnpm update
	@$(MAKE) check

images: ## Generate the responsive image variants (alias of pnpm run images:generate)
	@pnpm run images:generate

images-responsive: images ## Generate the responsive image variants (alias of images)

image: docker-build ## Build the production container image (alias of docker-build)

# Trivy reports the operating-system and library vulnerabilities of the built
# image and never fails: the base image moves with Renovate. The archive goes
# through the standard input, never a mounted path, so a CI runner's Docker
# daemon can read it.
# renovate: datasource=docker depName=aquasec/trivy
TRIVY_VERSION := 0.76.1@sha256:790fd66d1697395d8693d1acaa1ea702406a20f109b6fc7bac8db623eca6c06c
TRIVY_IMAGE := aquasec/trivy:$(TRIVY_VERSION)

image-scan: ## Report HIGH and CRITICAL vulnerabilities of the built image with Trivy (needs Docker, never fails)
	@if command -v trivy >/dev/null 2>&1; then \
		trivy image --severity HIGH,CRITICAL --exit-code 0 $(PORTFOLIO_IMAGE); \
	else \
		docker save $(PORTFOLIO_IMAGE) | docker run --rm -i --entrypoint sh $(TRIVY_IMAGE) -c \
			'cat > /tmp/image.tar && exec trivy image --input /tmp/image.tar --severity HIGH,CRITICAL --exit-code 0'; \
	fi

agents-init: ## Link this checkout to the local agent harness (memory and rules stay untracked)
	@command -v ai-hygiene >/dev/null 2>&1 || { \
		printf 'MISSING: ai-hygiene. Install it, then run `make agents-init` again.\n' >&2; \
		exit 1; \
	}
	@ai-hygiene init "$(CURDIR)"

check-agents: ## Run the agent harness invariants (no-op without .agents or ai-hygiene)
	@if [ ! -e .agents ]; then \
		printf 'SKIP: no .agents in this checkout.\n'; \
	elif ! command -v ai-hygiene >/dev/null 2>&1; then \
		printf 'SKIP: ai-hygiene is not installed; .agents is not checked.\n'; \
	else \
		ai-hygiene check; \
	fi
