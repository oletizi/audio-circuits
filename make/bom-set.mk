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
# It gives `bom` and nothing else. `bom` evaluates every member board as that
# board's own `make bom` does, sums the same catalog part across them before the
# bulk rule runs, and writes the set's BOM.md here. It never writes a member's
# BOM.md, a bom.json or the parts/ catalog, and it exits 1 until every member's
# own list is complete.
#
# $(CURDIR) is the whole of its context, as for every board target: there is
# deliberately no SET=<name> variable. Act on a set from elsewhere with make's
# own flag: `make -C boards/<set> bom`.

BOM_SET_REPO_ROOT := $(abspath $(dir $(lastword $(MAKEFILE_LIST)))..)
BOM_SET_CLI       := $(BOM_SET_REPO_ROOT)/tools/cli/perfboard.ts

.PHONY: bom
.DEFAULT_GOAL := bom

bom:
	@bun "$(BOM_SET_CLI)" bom -C "$(CURDIR)"
