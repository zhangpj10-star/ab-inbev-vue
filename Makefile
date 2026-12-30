# ab-inbev-vue shortcuts (same style as ../java01-vue/Makefile and ../wework-vue/Makefile).
#
# pnpm comes from PATH (this machine: ~/.local/share/pnpm/bin/pnpm).
# To pin a binary: `make PNPM=/path/to/pnpm <target>`.
PNPM ?= pnpm

.PHONY: help install dev dev-abinbev dev-philips dev-rolex dev-starbucks-ci build build-abinbev build-philips build-rolex build-starbucks-ci \
        dev-rolexsn build-rolexsn dev-dove build-dove dev-uganda build-uganda dev-doverwd build-doverwd \
        dev-dovevn build-dovevn \
        preview test format format-check verify pending-assets clean zip

# Default target: show help when `make` is called without arguments.
help: ## Show all available commands
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-18s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies (pnpm install)
	$(PNPM) install

dev: ## Start the dev server (abinbev, port 5682)
	$(PNPM) dev

dev-abinbev: ## Dev server: Bangladesh · AB InBev · bn
	$(PNPM) dev:bangladesh:abinbev

dev-philips: ## Dev server: Bangladesh · Philips · bn
	$(PNPM) dev:bangladesh:philips

dev-rolex: ## Dev server: Philippines · Rolex · en
	$(PNPM) dev:philippines:rolex

dev-starbucks-ci: ## Dev server: Côte d'Ivoire · Starbucks · fr
	$(PNPM) dev:cotedivoire:starbucks

build: ## Build the production bundle (abinbev)
	$(PNPM) build:prod

build-abinbev: ## Build: Bangladesh · AB InBev · bn
	$(PNPM) build:prod:bangladesh:abinbev

build-philips: ## Build: Bangladesh · Philips · bn
	$(PNPM) build:prod:bangladesh:philips

build-rolex: ## Build: Philippines · Rolex · en
	$(PNPM) build:prod:philippines:rolex

build-starbucks-ci: ## Build: Côte d'Ivoire · Starbucks · fr
	$(PNPM) build:prod:cotedivoire:starbucks

preview: ## Preview the built bundle (run build first)
	$(PNPM) preview

test: ## Run contract tests (node --test: mappings/guards/assets)
	$(PNPM) test

format: ## Format src/ with prettier
	$(PNPM) format

format-check: ## Check formatting without writing (CI / verify)
	$(PNPM) exec prettier --check "src/**/*.{js,vue,scss}"

verify: format-check test build-starbucks-ci build-rolex build-philips build-abinbev ## Pre-commit verification: format + tests + all builds (default abinbev lands in dist)
	@echo "✅ verify passed: format / tests / abinbev + philips + rolex + starbucksci builds"

pending-assets: ## List pending asset markers (TODO-ASSET, see doc/assets-pending.md)
	grep -rn "TODO-ASSET" src/ || true

clean: ## Remove build output (dist/, dist.zip)
	rm -rf dist dist.zip

zip: ## Pack dist into dist.zip for release
	cd dist && zip -r ../dist.zip . && cd ../

dev-rolexsn: ## Dev server: senegal · Rolex · fr
	$(PNPM) dev:senegal:rolexsn

build-rolexsn: ## Build: senegal · Rolex
	$(PNPM) build:prod:senegal:rolexsn

dev-dove: ## Dev server: senegal · Dove · fr
	$(PNPM) dev:senegal:dove

build-dove: ## Build: senegal · Dove
	$(PNPM) build:prod:senegal:dove

dev-uganda: ## Dev server: uganda.payaiu.com · Dove · en
	$(PNPM) dev:uganda:uganda

build-uganda: ## Build: uganda.payaiu.com · Dove
	$(PNPM) build:prod:uganda:uganda

dev-doverwd: ## Dev server: dove.finance-rwd.com · Dove · en
	$(PNPM) dev:rwanda:doverwd

build-doverwd: ## Build: dove.finance-rwd.com · Dove
	$(PNPM) build:prod:rwanda:doverwd

dev-dovevn: ## Dev server: dove.finance-vn.com · Dove · vi
	$(PNPM) dev:vietnam:dovevn

build-dovevn: ## Build: dove.finance-vn.com · Dove · vi
	$(PNPM) build:prod:vietnam:dovevn
