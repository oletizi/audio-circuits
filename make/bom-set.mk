# The targets a directory gets because it holds a bom-set.json: a set of boards
# bought as one order (tools/bom/set.ts).
#
# A set directory sits beside its boards and holds no perfboard.json, so it does
# NOT include make/perfboard.mk - that would make it an aggregate, whose `check`
# walks down for boards that are not beneath it. It opts in with exactly one
# line instead:
#
#     include $(shell git rev-parse --show-toplevel)/make/bom-set.mk
#
# It gives `bom`, `select`, `availability` and `check`. `bom` evaluates every member board as that board's
# own `make bom` does, sums the same catalog part across them before the bulk
# rule runs, and writes the set's BOM.md and its supplier upload files
# (tools/bom/upload.ts) here. It never writes a member's BOM.md, a bom.json or
# the parts/ catalog, and it exits 1 until every member's own list is complete.
#
# `select` is the networked step: it chooses the whole set's parts as one order,
# checks stock live, and writes every member's bom.json picks, the set's
# bom-set.json liveCheck, and the BOM.md and upload files (tools/bom/select.ts).
# It writes nothing on a refusal.
#
# `availability` is the occasional check that every member's approved picks are still on sale at the
# set's combined buy quantities (tools/bom/availability.ts, G394). It writes nothing, and nothing
# depends on it.
#
# `check` writes nothing: it fails when the committed BOM.md or an upload file
# differs from a fresh rendering, the same rule a board's check applies to its
# own (tools/bom/run-set.ts checkBomSet).
#
# $(CURDIR) is the whole of its context, as for every board target: there is
# deliberately no SET=<name> variable. Act on a set from elsewhere with make's
# own flag: `make -C boards/<set> bom`.

BOM_SET_REPO_ROOT := $(abspath $(dir $(lastword $(MAKEFILE_LIST)))..)
BOM_SET_CLI       := $(BOM_SET_REPO_ROOT)/tools/cli/perfboard.ts

.PHONY: bom select availability check
.DEFAULT_GOAL := bom

bom:
	@bun "$(BOM_SET_CLI)" bom -C "$(CURDIR)"

select:
	@bun "$(BOM_SET_CLI)" select -C "$(CURDIR)"

availability:
	@bun "$(BOM_SET_CLI)" availability -C "$(CURDIR)"

check:
	@bun "$(BOM_SET_CLI)" bom --check -C "$(CURDIR)"
