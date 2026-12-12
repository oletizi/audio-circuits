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
# The three tools are resolved through tools/cli/resolved-default.ts with the same
# ifeq ($(origin X),undefined) shape as make/board.mk: an explicitly set variable
# (environment or `make KICAD_CLI=...`) wins outright, and only an UNSET one shells
# out. PDF_MERGE is the qpdf binary.
#
# THEY ARE RECURSIVE VARIABLES (=) AND ARE NOT EXPORTED. make/board.mk is reached
# only in a directory holding a perfboard.json, but this file is included at the
# root, so a simple assignment (:=) or an `export` of a recursive variable would
# spawn three bun processes for every root target, `make help` and `make
# typecheck` included. A recursive variable expands only where it is used, so the
# recipe below passes the three values to the CLI explicitly and nothing else pays.
# The CLI refuses when one is missing rather than guessing.
#
# WHAT IT WRITES: build/packet/bench-packet.pdf, which is git-ignored, and a
# per-run scratch directory beside it that is removed when the run ends. An older
# bench-packet.pdf is removed at the start, so a run that fails leaves none.

ifeq ($(origin KICAD_CLI),undefined)
KICAD_CLI = $(shell bun "$(REPO_ROOT)/tools/cli/resolved-default.ts" kicad-cli)
endif

ifeq ($(origin HTML_TO_PDF),undefined)
HTML_TO_PDF = $(shell bun "$(REPO_ROOT)/tools/cli/resolved-default.ts" html-to-pdf)
endif

ifeq ($(origin PDF_MERGE),undefined)
PDF_MERGE = $(shell bun "$(REPO_ROOT)/tools/cli/resolved-default.ts" pdf-merge)
endif

.PHONY: bench-packet

bench-packet:
	@KICAD_CLI="$(KICAD_CLI)" HTML_TO_PDF="$(HTML_TO_PDF)" PDF_MERGE="$(PDF_MERGE)" bun "$(REPO_ROOT)/tools/bench-packet/packet-cli.ts"
