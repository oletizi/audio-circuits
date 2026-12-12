# The bench packet: one printable PDF carrying the cover, the hookup between the
# three boards, and for each of the CMOS chaos LFO and the VCO current drive its
# parts, build stages, bench procedure and committed schematic page.
#
# INCLUDED ONLY BY THE ROOT Makefile, and at the root because these are not
# boards: make/board.mk's verbs resolve a board from $(CURDIR) and require a
# perfboard.json, and neither circuit has one. There is no CIRCUIT= variable;
# the target builds both, and tools/bench-packet/packet-circuits.ts is where the
# two are declared.
#
# The three tools are resolved the way make/board.mk resolves them, with the same
# shape: an explicitly set variable (environment or `make KICAD_CLI=...`) wins
# outright, and only an UNSET one shells out to tools/cli/resolved-default.ts.
# PDF_MERGE is the qpdf binary. All three are exported so the CLI reads them, and
# the CLI refuses when one is missing rather than guessing.
#
# WHAT IT WRITES: build/packet/bench-packet.pdf, which is git-ignored, and a
# per-run scratch directory beside it that is removed when the run ends. An older
# bench-packet.pdf is removed at the start, so a run that fails leaves none.

ifeq ($(origin KICAD_CLI),undefined)
KICAD_CLI := $(shell bun "$(REPO_ROOT)/tools/cli/resolved-default.ts" kicad-cli)
endif
export KICAD_CLI

ifeq ($(origin HTML_TO_PDF),undefined)
HTML_TO_PDF := $(shell bun "$(REPO_ROOT)/tools/cli/resolved-default.ts" html-to-pdf)
endif
export HTML_TO_PDF

ifeq ($(origin PDF_MERGE),undefined)
PDF_MERGE := $(shell bun "$(REPO_ROOT)/tools/cli/resolved-default.ts" pdf-merge)
endif
export PDF_MERGE

.PHONY: bench-packet

bench-packet:
	@bun "$(REPO_ROOT)/tools/bench-packet/packet-cli.ts"
