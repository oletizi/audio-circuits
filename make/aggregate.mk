# The targets a directory gets because it does NOT hold a perfboard.json.
#
# The repository root and every intermediate directory land here, and they
# get the same two things: `check`, which walks down and checks every
# declared board beneath $(CURDIR), and `boards`, which lists them. There is
# no list of boards anywhere - the tree is the list, so a new board costs
# exactly a perfboard.json and a one-line Makefile, and nothing shared
# changes.
#
# `boards` is a listing: it shells out once to the TypeScript CLI (tools/cli/
# perfboard.ts) with -C $(CURDIR), which already discovers every
# perfboard.json beneath a directory and refuses (exit 1) rather than
# passing when it finds none - a gate that goes green having checked nothing
# is indistinguishable from one whose declarations were all deleted.
#
# `check` is NOT a second call into the CLI's own `check` verb over the whole
# list. That was this file's original shape, and it was a design error: the
# schematic-freshness prerequisite (netlist-agrees, make/board.mk) lives on
# the PER-BOARD `check` target, so calling the CLI once for every board here
# walked straight past it - the aggregate invocation, the one an operator
# reaches for to check everything at once, was the one invocation with no
# freshness guard at all. Instead, `check` here asks the CLI for the
# directory of every discovered board (`boards --paths` - discovery still
# lives in the CLI, never reimplemented as a directory walk in make) and
# recurses into each one's OWN `make -C <dir> check`, the same mechanism
# make/perfboard.mk already names for acting on a board from elsewhere. That
# gives every board its own prerequisites and leaves exactly one enforcement
# path instead of two that can silently disagree.
#
# xargs, not a shell for-loop: it runs `make -C <dir> check` for EVERY board
# even after one fails (never fail-fast, so one stale board never hides the
# next), and its own exit status is non-zero the moment any of those runs
# was - so a sweep that finds failures cannot exit 0. `boards --paths`
# failing outright (most commonly: no board declared anywhere under here) is
# checked separately and refuses before xargs ever runs, so "found nothing"
# still reads as the refusal it always was, not as an empty, silently
# successful sweep.
#
# `check` ALSO RUNS EVERY BOARD SET'S OWN CHECK, because a set directory holds a
# bom-set.json and no perfboard.json, so the board walk above never reaches it
# (make/bom-set.mk). Without this, a catalog change that left a set's BOM.md
# and upload files stale - the files the owner orders from - would go unseen
# while every board's check passed: a skipped check that looks like a passing
# one. Sets are found the same way boards are, by the CLI (`bom --set-paths`,
# keyed on the file bom-set.json and never on a name), and each runs its own
# `make -C <set> check`. The set sweep runs even after a board failed, and a
# failed set fails this target. Finding no set is not a refusal: a subtree with
# boards and no set is ordinary.

# `prune-runs` EXISTS BECAUSE NOTHING PRUNED `build/stripboard/` AND THE GROWTH
# IS NOT COSMETIC. Every `make place` writes one directory per run under
# `build/stripboard/<board>/<stamp>/`, and that directory is never reused and
# never removed. At roughly 4,606 entries in one board's directory, `spawnSync`
# of the pinned VeroRoute fork began returning exit status 0 with EMPTY STDOUT,
# which failed twenty-three tests in nine unrelated files with "--dump-board
# produced no GRID line" - a refusal pointing at the fork, about a fork that was
# fine. Measured both ways: moving `build/` aside fixed it, moving it back broke
# it again. `tests/stripboard/run-scratch.ts` carries the whole measurement and
# is how the test suite stopped contributing to it.
#
# IT IS A DELIBERATE VERB AND NOT A PREREQUISITE OF ANYTHING. A run directory is
# the only record of a run - `run.json`'s canonical block is what the adoption
# gate compares a candidate against - so removing one is throwing evidence away,
# and a `check` that quietly did it would be a gate deleting the provenance it
# exists to read. It prints the count before it removes anything.
#
# IT IS ROOT-SCOPED WHEREVER IT IS RUN, because `build/stripboard/` is one
# directory at the repository root rather than one per board. Running it from a
# subdirectory does the same thing, which is why the help text says so.

# `prune-temp` IS ITS COMPANION, AND ITS ABSENCE IS WHY THE OWNER'S DISK FILLED.
# `prune-runs` above sweeps `build/stripboard/`, which is one of the TWO places
# the fixtures write. Nothing swept the other - `os.tmpdir()` - and on 2026-10-13
# that held over 60,000 scratch directories across eight prefixes, with "zero run
# directories" being reported all the while as a clean bill of health: that
# metric counted the directory already fixed. A SUCCESS METRIC MEASURED THE WRONG
# DIRECTORY. `tests/support/temp-scratch.ts` is why the suite no longer
# contributes and `tests/stripboard/temp-scratch.test.ts` is the standing guard;
# this verb is for what has already accumulated.
#
# Its prefix list is DERIVED FROM THE SOURCES rather than written here, and the
# fork's own `vr-gui-*` (21,362 of them by that date, one per spawn, created by
# the pinned binary and by no fixture) is declared separately so the verb says
# whose they are instead of claiming them. `tools/stripboard/prune-temp.ts`
# carries the reasoning. Like `prune-runs` it is a deliberate verb and a
# prerequisite of nothing, and it names what it will delete and how many first.

.PHONY: help perfboard-help check boards prune-runs prune-temp

.DEFAULT_GOAL := help

help: perfboard-help

perfboard-help:
	@echo "$(CURDIR)"
	@echo "This directory declares no board of its own, so it aggregates the"
	@echo "perfboards beneath it. The directory you stand in is the context - no"
	@echo "variables."
	@echo ""
	@echo "  make check           check every declared board beneath here"
	@echo "  make boards          every declared board beneath here"
	@echo "  make prune-runs      remove every stripboard run directory under"
	@echo "                       build/stripboard/ (repository-wide, wherever it is"
	@echo "                       run from). Each run's run.json is its only record,"
	@echo "                       so this throws evidence away deliberately - nothing"
	@echo "                       else runs it."
	@echo "  make prune-temp      remove the scratch directories this repository's tests"
	@echo "                       and tools leave under the system temp directory, and the"
	@echo "                       vr-gui-* ones the pinned fork leaves there itself. Names"
	@echo "                       every prefix and its count before deleting. --dry-run via"
	@echo "                       bun tools/stripboard/prune-temp.ts --dry-run."
	@echo ""
	@echo "One board at a time"
	@echo "  cd <board directory> && make cuts|update|stripboard|edit|check"
	@echo "  make -C <board directory> <target>    the same thing from here"
	@echo ""
	@echo "The toolchain"
	@echo "  make veroroute       acquire and build the pinned VeroRoute fork (a"
	@echo "                       no-op once it is already built)"
	@echo "  make draught-doctor  report every disagreement between the pinned drawing"
	@echo "                       toolchain (draughting/tools.lock.json) and what is"
	@echo "                       actually installed, and exit non-zero naming each one."
	@echo "                       Machine-wide - no variable to set, wherever it is run"
	@echo ""
	@echo "Draw a schematic"
	@echo "  make -C <board directory> draw"
	@echo "                       draft one board's schematic from its committed"
	@echo "                       copperhead intent, verify the intent against the"
	@echo "                       model, re-paper to US Letter, render, and run the"
	@echo "                       measurement suite - everything under"
	@echo "                       build/draw/<board>/, never under drafted/. It is a"
	@echo "                       MECHANICAL draft: it runs no akcli repair, and it"
	@echo "                       never withholds the page over a measurement finding."
	@echo "                       Needs a board directory, so there is no aggregate"
	@echo "                       form - cd into one, or use make -C as above"
	@echo ""
	@echo "A directory becomes a board by gaining a perfboard.json and a Makefile"
	@echo "whose only line includes make/perfboard.mk - the same line this one has."
	@echo ""
	@echo "Environment - nothing here needs setting for the normal, zero-configuration"
	@echo "road above:"
	@echo "  VEROROUTE            override: point at your OWN veroroute-perfboard"
	@echo "                       checkout instead of the one this repository builds"
	@echo "  QMAKE                override: point at your OWN qmake"

check: veroroute
	@boards="$$(bun "$(CLI)" boards -C "$(CURDIR)" --paths)" || exit $$?; \
	sets="$$(bun "$(CLI)" bom --set-paths -C "$(CURDIR)")" || exit $$?; \
	status=0; \
	printf '%s\n' "$$boards" | xargs -I{} $(MAKE) -C {} check || status=1; \
	if [ -n "$$sets" ]; then \
	  printf '%s\n' "$$sets" | xargs -I{} $(MAKE) -C {} check || { \
	    echo "FAIL: a board set's check (make/bom-set.mk) failed; its BOM.md or upload files are stale, or a pick no longer fits. Run make bom in that set's directory, or make select to choose again." >&2; \
	    status=1; }; \
	fi; \
	exit $$status

boards:
	@bun "$(CLI)" boards -C "$(CURDIR)"

prune-runs:
	@runs="$(REPO_ROOT)/build/stripboard"; \
	if [ ! -d "$$runs" ]; then \
	  echo "$$runs does not exist, so there is nothing to prune."; \
	  exit 0; \
	fi; \
	count=$$(find "$$runs" -mindepth 2 -maxdepth 2 -type d | wc -l | tr -d ' '); \
	if [ "$$count" = "0" ]; then \
	  echo "$$runs holds no run directories."; \
	  exit 0; \
	fi; \
	echo "removing $$count run directory(ies) under $$runs"; \
	find "$$runs" -mindepth 2 -maxdepth 2 -type d -exec rm -rf {} +; \
	echo "$$runs now holds $$(find "$$runs" -mindepth 2 -maxdepth 2 -type d | wc -l | tr -d ' ')."

prune-temp:
	@bun "$(REPO_ROOT)/tools/stripboard/prune-temp.ts"
