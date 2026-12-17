SHELL := /bin/bash
.SHELLFLAGS := -o pipefail -c

.PHONY: install check test build up docs-install docs-up docs-down docs-check docs-build docs-test
install:
	devbox run "cd cli && bun install --frozen-lockfile"

check:
	devbox run "cd cli && bun run check"

test:
	devbox run "cd cli && bun test"

build:
	devbox run "cd cli && bun run build"

ifneq ($(filter up,$(MAKECMDGOALS)),)
CLI_ARGS := $(filter-out up,$(MAKECMDGOALS))
%:
	@:
endif

up:
	devbox run --env-file .env "cd cli && bun src/index.ts $(CLI_ARGS) $(ARGS)"

# CLI and docs share the root Devbox environment.
docs-install:
	devbox run "pnpm --dir docs install --frozen-lockfile"

docs-up:
	devbox run "(test -f docs/node_modules/.modules.yaml || pnpm --dir docs install --frozen-lockfile) && pnpm --dir docs run dev"

docs-down:
	devbox run "pnpm --dir docs run dev stop"

docs-check:
	devbox run "pnpm --dir docs run check"

docs-build:
	devbox run "pnpm --dir docs run build"

docs-test:
	devbox run "pnpm --dir docs test"
