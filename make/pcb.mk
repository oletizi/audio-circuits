# The PCB targets: schematic-parity, DRC, update, mounting holes, resolve, grade.
#
# THE DIRECTORY YOU ARE STANDING IN IS THE BOARD, the same way make/board.mk
# treats $(CURDIR). A board directory holds a pcb-board.json (see
# tools/pcb/board-config.ts) and a one-line Makefile:
#
#     include $(shell git rev-parse --show-toplevel)/make/pcb.mk
#
#     cd circuits/pt2399-core && make pcb-parity
#     make -C circuits/pt2399-core pcb-parity       the same, from outside
#
# There is no BOARD=<name> variable and no environment variable: two ways to say
# which board is two places for one fact to be wrong, and the owner (G308) hates
# environment variables. Every recipe shells out to a TypeScript CLI and reads
# the board's files through tools/pcb/board-config-cli.ts, so this file never
# parses JSON and never names a board's files.
#
# The pt2399-core targets further down (parity-pt2399-core and the rest) are
# thin aliases: each is `make -C circuits/pt2399-core pcb-<verb>` and nothing
# more, kept because the documentation and the tests name them.
#
# Both check targets fail closed: a refusal (exit 2) means the check could not
# establish that it ran, which is not the same as the board failing (exit 1).
# The board sits beside its schematic in the board directory (same basename,
# which DRC needs). boards/<name>/ is the built perfboard and is never a target.

ifndef PCB_MK
PCB_MK := 1

PCB_REPO_ROOT := $(abspath $(dir $(lastword $(MAKEFILE_LIST)))..)
PT2399_DIR := $(PCB_REPO_ROOT)/circuits/pt2399-core

# One field of THIS directory's pcb-board.json. Used inside a recipe under
# `set -e`, so a board that does not declare what the verb needs stops the
# recipe with the CLI's own message instead of running on with an empty path.
PCB_FIELD = bun "$(PCB_REPO_ROOT)/tools/pcb/board-config-cli.ts" "$(CURDIR)" --field

.PHONY: pcb-update pcb-model-check pcb-model-partition pcb-geometry pcb-parity pcb-drc pcb-drc-unrouted pcb-holes pcb-resolve pcb-grade
.PHONY: pcb-run pcb-select pcb-render pcb-fab
.PHONY: parity-pt2399-core drc-pt2399-core drc-unrouted-pt2399-core update-pt2399-core
.PHONY: geometry-pt2399-core resolve-pt2399-core grade-pt2399-core
.PHONY: build-guide-pt2399-core check-build-guide-pt2399-core

# The headless Tools > Update PCB from Schematic (tools/pcb/update-from-schematic.ts):
# puts every schematic component on the board, with its fields, its schematic
# link and its nets. IN PLACE, and it refuses a board that already holds
# footprints - it does not do incremental updates, so the board it updates must
# be an empty one and placement is regenerated from the schematic every run.
# Nobody clicks that menu item in this repository.
#
# THIS TARGET WILL REFUSE AS THINGS STAND, AND THAT IS NOT A FAULT.
# circuits/pt2399-core/pt2399-core.kicad_pcb HAS BEEN POPULATED - it carries its schematic's footprints,
# committed - so the tool refuses it at board-not-empty. Re-placing from the
# schematic means putting an empty board back first:
#
#     cp tests/fixtures/pcb/pt2399-core-empty/pt2399-core.kicad_pcb \
#        circuits/pt2399-core/pt2399-core.kicad_pcb
#
# That fixture is the board's own bytes before it was populated;
# tests/pcb/empty-board-fixture.test.ts is the authority on its provenance and
# on whether it has drifted from the committed board. A later task that needs to
# re-place reads this comment, so the sentence lives here rather than only in a
# plan: the refusal names the rule but no route back to an empty board.
pcb-update:
	@set -e; board=$$($(PCB_FIELD) board); sch=$$($(PCB_FIELD) schematic); \
	    bun "$(PCB_REPO_ROOT)/tools/pcb/update-cli.ts" "$$board" "$$sch"

update-pt2399-core:
	@$(MAKE) --no-print-directory -C "$(PT2399_DIR)" pcb-update

# THE MODEL CHECK (tools/pcb/model-check-cli.ts), for a board whose pcb-board.json
# names a model module and its partition key (`model`, `modelBoard`): the board
# against the canonical model, pad by pad and by connectivity, as a second check
# beside KiCad's schematic parity; then the committed model-partition.json held
# equal to a regeneration. `pcb-model-partition` rewrites that file, after the
# board passes. (The model ROUTE that once populated a board from the model,
# pcb-populate, is deleted: plan 2 Task 6d populates from the schematic.)
pcb-model-check:
	@bun "$(PCB_REPO_ROOT)/tools/pcb/model-check-cli.ts" "$(CURDIR)"

pcb-model-partition:
	@bun "$(PCB_REPO_ROOT)/tools/pcb/model-check-cli.ts" "$(CURDIR)" --write-partition

# A FIXED GEOMETRY, WRITTEN FROM THE LAYOUT DATA (tools/pcb/pcb-geometry-cli.ts),
# for a board whose pcb-board.json names a geometry module and its board in it
# (`geometry`, `geometryBoard`): footprint Edge.Cuts stripped, the anchors placed
# and locked, every other footprint parked off the board unlocked, the outline
# polygon, the keep-outs as rule areas and the holes. In place, and idempotent:
# a second run writes the same bytes. It never runs the placer or the router.
pcb-geometry:
	@bun "$(PCB_REPO_ROOT)/tools/pcb/pcb-geometry-cli.ts" "$(CURDIR)"

# THERE IS NO CUSTOM-DESIGN-RULE PREREQUISITE ON THESE TARGETS, AND THE OWNER
# IS WHY. Until 2026-11-21 all three depended on a `courtyard-rule-pt2399-core`
# target that refused unless circuits/pt2399-core's .kicad_dru was exactly what
# circuits/pt2399-core/placement-rules.json's 2 mm figure generates. He emptied that file on the board he
# hand-laid and sent to fabrication:
#
#     "I removed the courtyard rule because I don't need it for hand layout.
#      I can make those judgements myself."
#
# docs/known-gaps.md G316 records the declination, and what it does and does not
# withdraw from G315's directive. The FIGURE is untouched and still binds the
# placer; what he withdrew is the KiCad rule on a board he placed himself.
#
# SO THE PREREQUISITE WAS NOT A LOOSENED CHECK - IT WAS THREE CHECKS THAT
# STOPPED RUNNING. Emptying the .kicad_dru made `make parity-pt2399-core`,
# `make drc-pt2399-core` and `make drc-unrouted-pt2399-core` all exit non-zero
# before reaching KiCad, naming a drift he had authored. The gate was built to
# catch an agent or a tool quietly loosening the rule, which is a real failure
# and the one tools/pcb/fab-standard.ts exists to catch in the .kicad_pro, and
# it could not tell that case from the owner withdrawing his own criterion.
#
# WHERE THE 2 mm RULE IS CHECKED NOW, since removing a gate without saying what
# replaced it is how a skipped check comes to look like a passing one:
# integration/pcb/courtyard-rule.test.ts, against the COMMITTED PLACEMENT FIXTURE at
# tests/fixtures/pcb/pt2399-core-placed/ rather than against his live board.
# That is the dividing line tests/pcb/placed-board.ts states - a check on the
# TOOLING takes a fixture, a check on the DELIVERABLE takes his file - and the
# 2 mm rule is a check on the tooling, because it exists for a placement no
# person looked at. The target itself is DELETED rather than left as a stub
# that always fails; tools/pcb/courtyard-rule.ts still generates and verifies a
# .kicad_dru for a board that declares one, and is run by hand:
#
#     bun tools/pcb/courtyard-rule.ts <board.kicad_pcb> circuits/pt2399-core/placement-rules.json
pcb-parity:
	@set -e; board=$$($(PCB_FIELD) board); sch=$$($(PCB_FIELD) schematic); \
	    bun "$(PCB_REPO_ROOT)/tools/pcb/drc-cli.ts" "$$board" "$$sch" parity

# An unrouted candidate: unconnected items are counted, not failed.
pcb-drc-unrouted:
	@set -e; board=$$($(PCB_FIELD) board); sch=$$($(PCB_FIELD) schematic); \
	    bun "$(PCB_REPO_ROOT)/tools/pcb/drc-cli.ts" "$$board" "$$sch" drc --unrouted

# A board declared fully routed: any unconnected item fails.
pcb-drc:
	@set -e; board=$$($(PCB_FIELD) board); sch=$$($(PCB_FIELD) schematic); \
	    bun "$(PCB_REPO_ROOT)/tools/pcb/drc-cli.ts" "$$board" "$$sch" drc --routed

parity-pt2399-core:
	@$(MAKE) --no-print-directory -C "$(PT2399_DIR)" pcb-parity

drc-unrouted-pt2399-core:
	@$(MAKE) --no-print-directory -C "$(PT2399_DIR)" pcb-drc-unrouted

drc-pt2399-core:
	@$(MAKE) --no-print-directory -C "$(PT2399_DIR)" pcb-drc

# THE GEOMETRY, WRITTEN FROM THE APPROVED CRITERIA AND NOT FROM A MEASUREMENT.
# The board is 150 x 100 mm because the owner said so - "increase the board size
# to 150mm x 100mm" - and floorplan-intent.json's `envelope.size_mm` records it,
# so the outline is WRITTEN from that key rather than shrunk to the parts. The
# four M3 holes follow from the outline's corners and
# placement-rules.json's anchors.mounting_holes. Both steps are idempotent by
# replacement: re-running after the size changes moves the edge and the holes
# together, which is the one failure mode that matters here.
#
# The origin (10, 10) is not a criterion and nothing checks it: where the
# rectangle sits on the sheet is explicitly not part of the owner's ruling, and
# floorplan-intent.json says why it declares a SIZE and not a rect. The resolver
# compares the size and ignores the origin.
#
# GRADING IS A TARGET: `grade-pt2399-core` below, and it is the one to use.
# SEEDING ALONE is not; it is the first step of `pcb-run` (further down, plan 2
# Task 8), which makes a whole candidate - seed, grade, pour, route, refill,
# checks - against an approved APPROVAL.md. The hand route below is how
# pt2399-core's adopted placement was made, kept as that board's history.
#
# THIS COMMENT SAID "SEEDING AND GRADING ARE NOT TARGETS HERE ... a later task's
# to wire up" WHILE grade-pt2399-core WAS ALREADY DEFINED BELOW IT, added in
# the same change that wrote the sentence. The stale half is not the problem;
# where it sent the reader is. It handed them a raw `check_floorplan.py --intent
# <resolved>` line, which BYPASSES the board binding - so after the outline
# changed, someone following this file's own documentation would grade the new
# board against whatever resolved intent was sitting in
# build/pcb/pt2399-core/, which is exactly where both resolve-pt2399-core and
# grade-cli.ts write one. The old zone rect and the old keepout circles would
# then grade the new board and could report a pass. The guard that makes that
# unreachable was already here and this comment denied it existed.
#
# (This sentence carried a line count - "fifty lines below" - which was
# already wrong by about forty when it was written, as was the review that
# first said "forty". A line number in prose rots exactly as the
# <pre-placement commit> placeholder below did, so it names the target
# instead of where the target sits.)
#
# THE STEP ORDER, which the rest of this block left to be inferred:
#
#   1. geometry-pt2399-core        the outline, then the four holes
#   2. resolve-pt2399-core         the rects, the edge and the keepouts, from
#                                  that outline, stamped with the board's sha256
#   3. place_seed.py               the placement, against that resolved intent
#   4. grade-pt2399-core           re-resolves and grades (do NOT skip to the
#                                  raw grader: see above)
#
# Step 3 is the only one without a target, run from .tools/krt with
# PYTHONHOME/PYTHONPATH unset (build/krt/invocations.json records the shapes):
#
#   .venv/bin/python py_placer/place_seed.py <in> <out> --intent <resolved> \
#       --force --clearance 2.0 --seed 1
#
# AND ITS INPUT MUST BE A BOARD WITH NO PLACEMENT LOCKS, which the committed
# board is not. The seeder STAMPS `(locked yes)` on the intent's must_lock refs,
# so the committed board carries a lock on J1 (plus the four holes, which the
# geometry step writes locked on purpose) - and `seed_from_intent` treats a
# file-locked ref as ALREADY PLACED, so re-seeding from the committed board
# leaves J1 wherever it is instead of seating it on its edge and the whole
# packing comes out different. Measured: from the committed board, hpwl 525.433
# and a decap_distance failure; from the pre-placement board, the committed hpwl
# 532.594 and a clean grade. The pinned engine does not converge on its own
# output, and that is its property rather than something this repository can fix.
#
# THE STARTING BOARD IS b926f69's, and that sha is pinned here rather than left
# as `<pre-placement commit>`:
#
#   git show b926f69:circuits/pt2399-core/pt2399-core.kicad_pcb > circuits/pt2399-core/pt2399-core.kicad_pcb
#
# It is the last commit before the placement was settled, it carries 0 locks
# against the committed board's 5 (measured), and both this task's reviewers
# regenerated the delivered board from it byte-identically modulo uuids. The
# placeholder was the whole defect: b926f69 appeared NOWHERE in the repository -
# its only copy was in gitignored .superpowers/, which this project's own rule
# says is "destroyed by `git clean -fdx`" - so the documented route named a
# commit nobody could find.
#
# `make update-pt2399-core` on the empty fixture ALSO produces a board with no
# locks, and it is NOT offered as equivalent, because nothing here establishes
# that it reproduces the board the adopted seed was computed from.
# tests/pcb/empty-board-fixture.test.ts is the authority on that fixture's
# provenance and says nothing about re-running the update. Use it if you want a
# fresh board; use the sha if you want THIS one.
#
# geometry-pt2399-core above is NOT affected by any of this: it rewrites only the
# outline and the holes, is byte-idempotent against the committed board, and
# integration/pcb/mounting-hole-placement.test.ts pins that.
#
# place_seed USED TO EXIT 4 on this board while the board was correct: the
# unpatched engine took `margin = max(clearance, board_edge_clearance)`, so
# --clearance 2.0 also became a 2.0 mm board-edge margin, and the four
# mounting-hole courtyards sit 0.5 mm from the edge BY THE APPROVED RULE. The
# committed patch tools/krt/patches/place-edge-margin.patch (krt.pin,
# CR-BENCH-ENGINE-EDGE-MARGIN) makes the edge margin the board's own edge
# clearance; tests/pcb/settled-geometry.test.ts asserts the engine's side.
#
# THERE IS NO GENERIC OUTLINE TARGET, and that is deliberate: writing the outline
# needs an origin and a uuid, and pcb-board.json declares neither, so the two
# pt2399-core literals below are that board's and stay in its alias. The holes
# are generic (pcb-holes): the board, rules and library come from the directory.
pcb-holes:
	@bun "$(PCB_REPO_ROOT)/tools/pcb/place-mounting-holes.ts" "$(CURDIR)" --write

geometry-pt2399-core:
	@bun "$(PCB_REPO_ROOT)/tools/pcb/board-outline.ts" "$(PT2399_DIR)/pt2399-core.kicad_pcb" --write-declared \
	    "$(PT2399_DIR)/floorplan-intent.json" 10 10 "7a110000-0000-4000-8000-00000000ed9e"
	@$(MAKE) --no-print-directory -C "$(PT2399_DIR)" pcb-holes

# GRADE THE BOARD. This is the documented grading path, and it RESOLVES FIRST
# rather than trusting whatever resolved intent is on disk.
#
# The engine's grader takes the board and the resolved intent as two separate
# arguments and never re-derives the outline to check that they belong together,
# so a resolved file from before an outline change grades the OLD zone rect and
# the OLD keepout circles against the NEW board - and can report a pass. The
# engine is pinned and not ours to change, so the binding is on this side: every
# resolved file carries a sha256 of the board it came from, and this target
# re-resolves and verifies before grading. tools/pcb/grade-cli.ts states what
# remains unguarded (a hand-run of check_floorplan.py against a file nobody
# re-resolved) rather than implying it cannot happen.
pcb-grade:
	@set -e; board=$$($(PCB_FIELD) board); intent=$$($(PCB_FIELD) intent); \
	    rules=$$($(PCB_FIELD) rules); out=$$($(PCB_FIELD) buildDir); \
	    bun "$(PCB_REPO_ROOT)/tools/pcb/grade-cli.ts" "$$board" "$$intent" "$$rules" "$$out"

grade-pt2399-core:
	@$(MAKE) --no-print-directory -C "$(PT2399_DIR)" pcb-grade

# The resolved intent is a DERIVED artifact and is not committed: the approved
# floorplan-intent.json declares fractions and no coordinates, and the rects,
# the compass edge and the mounting-hole keepouts are computed from the board's
# own outline every run. `grade-pt2399-core` above is the path that uses it;
# this target is for looking at it.
pcb-resolve:
	@set -e; board=$$($(PCB_FIELD) board); intent=$$($(PCB_FIELD) intent); \
	    rules=$$($(PCB_FIELD) rules); out=$$($(PCB_FIELD) buildDir); \
	    bun "$(PCB_REPO_ROOT)/tools/pcb/resolved-intent.ts" "$$board" "$$intent" \
	        "$$out/resolved-intent.json" "$$rules"

resolve-pt2399-core:
	@$(MAKE) --no-print-directory -C "$(PT2399_DIR)" pcb-resolve

# PLACE, ROUTE AND CHECK, ONE CANDIDATE PER SEED (tools/pcb/run-layout.ts, plan 2 Task 8): the committed, anchored
# board staged with its owner-placed parts locked and its side-declaring blocks' parts on their side, seeded, graded
# (an early report), poured, routed with the fab floor, refilled and checked, each candidate under runs/<seed>/
# (gitignored) with a run.json manifest. It refuses before writing anything when the engine is not built (make krt),
# the invocation record is from another engine (make krt-preflight), or APPROVAL.md does not match the criteria files.
# A seed whose run.json exists is skipped, so a relaunch continues a batch; run a long one detached with nohup.
#
#     make -C <board-dir> pcb-run SEEDS="1 2 3 4"
#     make -C <board-dir> pcb-render SEEDS="1 2"     the five views and the box view of each candidate
#
# SEEDS names the candidates and is required: there is no default batch, because which seeds were run is part of the
# record.
pcb-run:
	@test -n "$(SEEDS)" || { echo 'pcb-run needs SEEDS, e.g. make pcb-run SEEDS="1 2 3 4"' >&2; exit 2; }
	@bun "$(PCB_REPO_ROOT)/tools/pcb/run-layout-cli.ts" "$(CURDIR)" $(SEEDS)

# G371: which passing run is shown to the owner - the fewest vias, the tie as the approved policy's candidate_selection
# says (tools/pcb/select-candidate.ts). Reads runs/*/run.json, prints the choice with every passing seed's via count and
# the others' verdicts, writes runs/selection.json; refuses (exit 2) with no passing run, a passing run with no via
# count, or no tie-break in the policy. It judges nothing: the verdict is the owner's.
#
#     make -C <board-dir> pcb-select
pcb-select:
	@bun "$(PCB_REPO_ROOT)/tools/pcb/select-candidate.ts" "$(CURDIR)"

pcb-render:
	@test -n "$(SEEDS)" || { echo 'pcb-render needs SEEDS, the runs to render, e.g. make pcb-render SEEDS="1 2"' >&2; exit 2; }
	@bun "$(PCB_REPO_ROOT)/tools/pcb/render-board.ts" "$(CURDIR)" $(SEEDS)

# THE BUILD GUIDE FOR THE FABRICATED BOARD: docs/pt2399-core/BUILD.md, written
# from circuits/pt2399-core/pt2399-core.kicad_pcb and the circuit model on every
# run. The document IS committed because it is what a person reads away from a
# checkout; the check target below is what keeps it honest, and
# tests/pcb/build-guide.test.ts runs the same comparison in the suite.
#
# AND THE PRINTABLE PACKET, which is the thing a person actually carries to the
# bench: build/pcb/pt2399-core/guide.pdf, one document with the board drawing
# and a tickable checklist in it, printed the way the stripboard packets are.
# The owner, on those: "merge them. I want a single printable document".
#
# NONE OF THE PACKET IS COMMITTED, and that is why it is one target writing two
# destinations. kicad-cli and the HTML-to-PDF converter both stamp a creation
# date into what they write, so a committed PDF would come back modified on
# every regeneration - the same trap make/board.mk records for the netlist
# export - and the whole packet regenerates in seconds from a committed board.
# It lands in the git-ignored build/ beside the stripboard build packets.
build-guide-pt2399-core:
	@bun "$(PCB_REPO_ROOT)/tools/pcb/build-guide-cli.ts" \
	    --packet "$(PCB_REPO_ROOT)/build/pcb/pt2399-core"

# Exits 3 when the committed guide is no longer what the board says - a hand
# edit to the document, or a board edit nobody regenerated behind.
check-build-guide-pt2399-core:
	@bun "$(PCB_REPO_ROOT)/tools/pcb/build-guide-cli.ts" --check

# THE FABRICATION PACKAGE OF THE LAYOUT THE OWNER APPROVED (tools/pcb/fab-export.ts, h7 Seed bench board plan Task 11):
# the board LAYOUT-APPROVAL.md's kicad-pcb row names - not the seed board beside it - exported only after every row of
# that record verifies and every check of the board's profile passes on it, to fab/<basename>-fab.zip with
# fab/MANIFEST.txt. Gerbers (every copper layer, both masks, both silkscreens, Edge.Cuts), separate PTH and NPTH
# Excellon drill files and the IPC-D-356 netlist; bare boards, so no paste layer, position file or BOM. A refusal
# exits 2 and writes nothing.
#
#     make -C <board-dir> pcb-fab
pcb-fab:
	@bun "$(PCB_REPO_ROOT)/tools/pcb/fab-export-cli.ts" "$(CURDIR)"

endif
