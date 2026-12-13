Survey: the through-hole PCB place-and-route tooling on origin/feature/pt2399-core
===================================================================================

Surveyed 2026-12-02. Tooling branch tip `8e921177`; our branch tip `a796c430`;
merge base `05f4a2a4`. Line numbers below are on the tooling branch unless a
path is marked OURS. Read through a detached scratch worktree at that tip
(removed afterwards). Nothing in the main worktree was edited, committed or
pushed.

Headline facts a plan has to start from
---------------------------------------

1. **Only Phase 1 exists.** The spec has two phases. Phase 1 (the probe) was
   executed. Phase 2 (the facility: the verbs `check-intent`, `place`, `route`,
   `route-all`, `adopt`, run manifests, the approval record, and the **gated fab
   target**) has **no plan and no code**. The Phase 1 plan says so in its
   self-review (`docs/superpowers/plans/2026-11-12-agent-pcb-place-and-route-phase-1.md:737`):
   *"Not covered, deliberately: everything under the spec's Phase 2 - the five
   verbs, run provenance, `adopt`'s predicate, the approval record and the gated
   fab target"*. `placement-policy.json` key `what_this_policy_does_not_do`:
   *"Nothing here is enforced by code yet. The spec puts the refusing wrapper in
   Phase 2"*.
2. **The engine drove placement and routing through throwaway Python scripts**
   committed as evidence under
   `docs/superpowers/plans/2026-11-12-agent-pcb-place-and-route-phase-1-execution/task-10-probe/scripts/`
   (`run-probe.py` 483 lines, `seed-candidate.sh`, `stage.sh`, `render.sh`,
   `mutate.py`, `dead-copper-control.py`, `assemble.py`). There is **no make
   target and no TypeScript wrapper for seeding, routing, pour creation or
   rendering.** `make/pcb.mk:132-136` documents the seeding argv by hand.
3. **No gerber/drill export tool exists.** `grep -i gerber` over `tools/`,
   `make/` and `Makefile` finds nothing. The fab package that went to PCBWay,
   `circuits/pt2399-core/pt2399-core.kicad_pcb.zip` (15 files: 9 Gerbers incl.
   Edge_Cuts and User_Comments, `PTH.drl`, `NPTH.drl`, `PCBWay_bom.csv`,
   `PCBWay_netlist.ipc`, `PCBWay_positions.csv`), was **exported by the owner in
   the KiCad GUI** and committed in `e035e155` as the as-sent bytes.
4. **The fabricated pt2399-core board is the owner's hand layout, not an engine
   output.** History: probe routed 14 candidates (`74e283de`, 2026-11-14); the
   owner looked at the two passing distinct placements and said *"some of the
   layout choices are a little odd, so I want to start with one of them and make
   manual edits"*; the agent committed candidate `adopted` (`f46c57ea`,
   2026-11-17); the owner hand-laid it to a **45 x 100 mm** board (the approved
   intent declares 150 x 100), removed the mounting-hole Rule Areas and emptied
   the `.kicad_dru`, and sent it to PCBWay (`e035e155`, 2026-11-21). The
   tooling's tests were then moved off his board onto a committed fixture of the
   agent placement (`4d05e5fb`, `8e921177`).
5. **Every tooling module is pt2399-core-shaped**: one board, one rectangle,
   through-hole only, one ground pour, M3 corner holes as the only fixed parts.
   Paths and refs are hardcoded in several places (see section 4).

---

1. Inventory
------------

`git diff --stat 05f4a2a4 origin/feature/pt2399-core`: 392 files,
+138,185 / -34. About 250 of them are the Phase 1 probe evidence directory.

### 1a. Engine acquisition and pin (third-party router/placer)

| File | Lines | Role |
| --- | --- | --- |
| `krt.pin` | 10 | KiCadRoutingTools (MIT), `url https://github.com/drandyhaas/KiCadRoutingTools.git`, `tag v0.21.3`, `commit 749cfa8333765288a807f825064b68015fd10ea9` (dereferenced tag target is the authority) |
| `tools/krt/acquire.ts` | 302 | clone to `.tools/krt/` (gitignored), checkout pin, `python3 -m venv`, `pip install -r requirements.txt` (line 263), `cargo` build of the Rust grid router, build stamp written last (`.built-commit`). Strips `PYTHONHOME`/`PYTHONPATH` (lines 27-36, 125) |
| `tools/krt/preflight.ts`, `tools/krt/preflight-fixture.ts` | 417, 61 | run the engine's operations (seeding, placement, grading, routing, zone-refill) on a throwaway fixture; write `build/krt/invocations.json` |
| `build/krt/invocations.json` | 270 | committed (only build artifact un-ignored, `.gitignore` diff): the argv that worked for each operation, `engineCommit`, `allSucceeded: true` |
| `make/krt.mk` | 24 | targets `krt` (acquire, no-op when stamp matches) and `krt-preflight` |

### 1b. Board population (schematic to board)

| File | Lines | Role |
| --- | --- | --- |
| `tools/pcb/update-from-schematic.ts` (+ `update-cli.ts`, `update-io.ts`, `update-instructions.ts`, `update-preconditions.ts`, `update-refusal.ts`) | 298 + 49 + 145 + 176 + 92 + 80 | headless "Update PCB from Schematic": exports the schematic netlist with `kicad-cli`, resolves footprint libraries, writes a JSON instruction file, runs `update-from-schematic.py` in KiCad's bundled Python, re-reads the written board to verify. Refuses a board already holding footprints (`update-preconditions.ts:78`, guard `board-not-empty`). Parts land on a mechanical grid `PLACEMENT = { originMm: 20, pitchMm: 15, perRow: 6 }` (`update-instructions.ts:30`) |
| `tools/pcb/update-from-schematic.py` | 79 | `pcbnew` calls only. Net assignment uses `footprint.FindPadByNumber(member["pin"])` (line 68), which returns ONE pad |
| `tools/pcb/fp-lib-table.ts` | 150 | resolves a footprint nickname by reading `fp-lib-table` files with KiCad's precedence: project-local first, then user table, then system |
| `tools/pcb/board-survey.ts` | 75 | independent re-read of footprint/pad/net counts off the saved bytes |
| `lib/kicad/install.ts` (+48), `lib/kicad/netlist.ts` (+75/-) | | derives KiCad's bundled Python; netlist parse carries each component's schematic link path and fields |

### 1c. Outline, mounting holes, intent resolution, grading (placement side)

| File | Lines | Role |
| --- | --- | --- |
| `tools/pcb/board-outline.ts` | 388 | writes a rectangular Edge.Cuts `gr_rect` either `--write-declared` (from `floorplan-intent.json` `envelope.size_mm`) or `--write-derived` (courtyard bbox grown by the 0.5 mm edge clearance). `outlineRectForm` line 270, `derivedOutline` line 265 |
| `tools/pcb/board-forms.ts` | 161 | text-level editing of top-level `.kicad_pcb` forms (the s-expression parser does not serialise) |
| `tools/pcb/mounting-hardware.ts` | 377 | derives four corner M3 holes from `placement-rules.json` `anchors.mounting_holes` (3.2 mm NPTH, 7.0 mm washer envelope, 4.0 mm inset). `PROJECT_LIBRARY = "pt2399-core"` (line 44) |
| `tools/pcb/mounting-hardware-forms.ts` | 219 | emits the Rule Area (copper-only keepout) and footprint instance per hole |
| `tools/pcb/place-mounting-holes.ts` | 321 | writes the four holes and Rule Areas onto the board; footprint dir hardcoded `../../circuits/pt2399-core/pt2399-core.pretty` (line 303) |
| `tools/pcb/footprint-instance.ts` | 201 | turns a `.kicad_mod` into a board footprint instance from the library bytes |
| `tools/pcb/footprint-accounting.ts` | 175 | `after === (before - removed) + added`, by uuid, around any board edit |
| `tools/pcb/washer-clearance.ts` | 157 | measures track/via/zone copper under a washer from the hole centres (added `8e921177` after the owner removed the Rule Areas) |
| `tools/pcb/mounting-envelope-fixtures.ts` | 344 | generates the three DRC envelope fixtures (paths hardcoded to `circuits/pt2399-core/`, lines 58-61) |
| `tools/pcb/resolve-intent-zones.ts` | 376 | turns `floorplan-intent.json` fractions into the rects and compass edge the engine reads; `outlineBounds` (line 80) reads Edge.Cuts as a bounding box; `declaredEnvelopeSize` (line 151) REFUSES `envelope.rect` (lines 159-166); `requireDeclaredSize` (line 211) refuses a board whose outline size differs from the declared size |
| `tools/pcb/resolved-intent.ts` | 251 | writes the resolved intent stamped with the board's sha256; `verifyResolvedIntent` refuses a stale one |
| `tools/pcb/grade-cli.ts` | 129 | re-resolves then runs the engine's `check_floorplan.py` |
| `tools/pcb/courtyard-rule.ts` | 159 | generates and verifies a `.kicad_dru` `courtyard_clearance` rule from `placement-rules.json` (owner's 2 mm) |

### 1d. Routing-side checks and pour measurement (no routing code; the engine routes)

| File | Lines | Role |
| --- | --- | --- |
| `circuits/pt2399-core/route-fab-floor.txt` | 52 | the router's `--fab-overrides`: clearance 0.25, track 0.25, via 0.8/0.4, annular 0.2, hole-to-hole 0.5, board_edge 0.5 |
| `tools/pcb/routed-survey.ts` | 324 | copper geometry, `partPoses` / `movedParts` (line 188): "no part moved by the route run" |
| `tools/pcb/pour*.ts` (11 files: `pour.ts`, `pour-cli.ts`, `pour-bridge.ts`, `pour-connectivity.ts`, `pour-continuity.ts`, `pour-geometry.ts`, `pour-joins.ts`, `pour-pads.ts`, `pour-read.ts`, `pour-read-pads.ts`, `pour-refusal.ts`, `pour-sample.ts`, `pour-types.ts`) | ~1,900 total | measures the saved post-refill ground pour; numbers only, gates nothing (owner declined thresholds, G313). Subject is parameterised: `PT2399_CORE = { groundNet: "GND", supplyNet: "+5V", icReference: "U1" }` (`pour-types.ts:42`) |
| `tools/pcb/netclass-survey.ts`, `netclass-survey.py` | 175, 70 | which net class each net actually resolves to, via KiCad |
| `tools/pcb/silkscreen-survey.ts` | 175 | silkscreen graphic stroke widths (a disclosure, never red) |

### 1e. DRC, parity, fab standard

| File | Lines | Role |
| --- | --- | --- |
| `tools/pcb/drc.ts` | 208 | `runDrc`: `kicad-cli pcb drc --schematic-parity --format json --severity-all --refill-zones` (line 168), never `--save-board`; leg 1 exports the schematic netlist and requires >= 1 component (lines 110-134); leg 2 refuses the parity-fetch diagnostic (176-183); `requirePaired` (143-153) demands board and schematic share directory and basename; refuses a report not written by KiCad `10.0.5` (190-197); calls `verifyFabStandard` on the `.kicad_pro` first (161) |
| `tools/pcb/drc-report.ts` | 195 | parses the JSON report, fail-closed on absent/non-array keys, closed severity set, `REQUIRED_ACTIVE_CHECKS` (`items_not_allowed`, `courtyards_overlap`, `missing_courtyard`) |
| `tools/pcb/drc-policy.ts` | 120 | three policies: parity zero at any severity; violations zero at error; unconnected zero on routed, counted on unrouted |
| `tools/pcb/drc-cli.ts`, `drc-refusal.ts` | 44, 29 | CLI `parity` / `drc --routed` / `drc --unrouted`; exit 1 fail, exit 2 refusal |
| `tools/pcb/fab-standard.ts` | 216 | the standard's values; checks the `.kicad_pro` still carries them (the engine rewrites it). Lines 19-38: does NOT check a `.kicad_dru` (*"A SECOND BOARD GAINING A `.kicad_dru` GETS NO CHECK AT ALL"*) |
| `docs/standards/pcbway-fab-rules.md` | 188 | the standard: vendor column, adopted floor, project value |

### 1f. Intent / rules / policy files (the engine's own formats, per spec decision table)

`circuits/pt2399-core/floorplan-intent.json` (120 lines: `envelope.size_mm`
`[150,100]`, nine `blocks`, empty `keepouts`, `edge_connectors` J1 with
`max_setback_mm` 2.5, `decaps.max_distance_mm` 10, `must_lock: ["J1"]`,
`legality_budget`, per-rule `severity`, and `context.outline_derivation` with
zones as FRACTIONS of the outline: `delay_ic: [0.1,0.1,0.9,0.9]`);
`placement-rules.json` (111 lines: separation, ordering, proximity, anchors
incl. `anchors.mounting_holes`); `placement-policy.json` (205 lines: allowed
overrides per operation, exit codes, post-conditions; enforced by nothing);
`route-fab-floor.txt`; `pt2399-core.kicad_dru` (now empty, owner's edit).

### 1g. Board inputs and outputs for pt2399-core

`circuits/pt2399-core/`: `pt2399-core.kicad_pro` (360), `pt2399-core.kicad_pcb`
(11,157, the owner's hand layout), `pt2399-core.kicad_pcb.zip` (the as-sent fab
package), `pt2399-core.kicad_dru` (1 line, emptied), `fp-lib-table` +
`pt2399-core.pretty/MountingHole_3.2mm_M3_Washer7.0mm.kicad_mod` (project-local
7.0 mm courtyard). The existing `pt2399-core.kicad_sch` and `pt2399-core.ts` are
unchanged. Also `boards/pt2399-core/BOM.md`, `bom.json`; `parts/ic-pt2399-dip16.json`,
`parts/socket-dip16-open-frame-tin-7.62mm.json`,
`parts/screw-m3-pan-head-6mm-steel-zinc.json`,
`parts/washer-m3-flat-din125a-7mm-steel-zinc.json`.

### 1h. BOM rule for kind `ic` (independent of PCB)

`tools/bom/{catalog,fit,footprints,needs-text,needs,types}.ts` (small edits: a
`dip` physical arm and an `ic` rule); tests `tests/bom/{fit,footprints,needs-text,needs}.test.ts`.

### 1i. Tests and fixtures

`tests/pcb/` 30 test files + helpers (`placed-board.ts`, `settled-board.ts`,
`pour-fixtures.ts`, `pour-helpers.ts`); `tests/krt/acquire.test.ts`,
`tests/krt/preflight.test.ts`; `tests/kicad/install.test.ts`,
`tests/kicad/netlist.test.ts`, `tests/kicad/footprint-sweep.ts` (registers the
project-local footprint); `tests/support/pcb-update.ts`;
`tests/fixtures/pcb/` (`good/`, `wrong-net/`, `empty-schematic/`,
`mounting-envelope-{clean,component,copper}/`, `pt2399-core-empty/`,
`pt2399-core-placed/` = the agent placement as `f3b295b` wrote it, 9,948 lines).
Also `tests/schgen-trial/comparator-controls.test.ts`,
`tests/stripboard/temp-scratch.test.ts` (scratch-leak fixes).

### 1j. Docs and records

Spec `docs/superpowers/specs/2026-11-12-agent-pcb-place-and-route-design.md`
(458); plan `docs/superpowers/plans/2026-11-12-agent-pcb-place-and-route-phase-1.md`
(760); execution record
`docs/superpowers/plans/2026-11-12-agent-pcb-place-and-route-phase-1-execution/README.md`
(33) and `task-10-probe/` (README 100 lines, `results.jsonl`,
`results-pass1-ungated.jsonl`, `candidates/<name>/` logs and `result.json`,
`boards/{adopted,b-seed-1,b-seed-4}/`, `render/{adopted,b-seed-4}/` five views
each, scripts); `docs/known-gaps.md` +330 (G311-G315); `docs/parts/sourcing-notes.md` +1.

### 1k. Makefile

`Makefile` +2: `include make/krt.mk`, `include make/pcb.mk`. `make/pcb.mk`
(209) targets: `update-pt2399-core`, `parity-pt2399-core`,
`drc-unrouted-pt2399-core`, `drc-pt2399-core`, `geometry-pt2399-core`,
`grade-pt2399-core`, `resolve-pt2399-core`. Every target is hardwired to
`PT2399_BOARD`/`PT2399_SCH`/`PT2399_INTENT`/`PT2399_RULES` (lines 13-16). No
`place`, `route`, `pour`, `render`, `adopt` or `fab` target.

### 1l. Third-party dependencies, pinning, and this machine

| Dependency | Pinned how | On this machine (measured 2026-12-02) |
| --- | --- | --- |
| KiCadRoutingTools | `krt.pin` commit `749cfa83` (v0.21.3) | not under this worktree; a built copy exists at `/Users/orion/work/audio-circuits-work/pt2399-core/.tools/krt` with `.built-commit` = `749cfa83...` and `git rev-parse HEAD` = same |
| engine Python deps (numpy, scipy, shapely) | **NOT pinned**: engine's `requirements.txt` says `numpy>=1.21.0`, `scipy>=1.7.0`, `shapely>=1.8.0`; `acquire.ts:263` runs `pip install -r requirements.txt`, so versions float | the existing venv holds numpy 2.5.4, scipy 1.18.1, shapely 2.2.0 |
| Rust toolchain (`cargo`) | not pinned | `/opt/homebrew/bin/cargo`, cargo 1.91.0 (Homebrew) |
| `python3` (venv base) | not pinned | `/opt/homebrew/bin/python3`, Python 3.14.6 |
| `kicad-cli` | `PINNED_KICAD_VERSION = "10.0.5"` checked from the DRC report (`drc.ts:137,190`) | `/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli`, `10.0.5`; NOT on PATH (`which` reports not found; `lib/kicad/install.ts` resolves it by path) |
| KiCad bundled Python (`pcbnew`) | derived from the KiCad install (`lib/kicad/install.ts`) | present with KiCad 10.0.5 (the update tests ran) |
| Freerouting | **not used** | not installed (`which freerouting`: not found) |
| bun | | 1.3.8 |

---

2. The pipeline end to end for pt2399-core
-------------------------------------------

**Inputs a board supplies:** the canonical model (`circuits/pt2399-core/pt2399-core.ts`,
untouched); a KiCad schematic beside the board with the SAME BASENAME
(`pt2399-core.kicad_sch`, required by `drc.ts:143-153` and by KiCad's parity
lookup); `pt2399-core.kicad_pro` carrying the fab standard's Board Setup and net
classes (`Default` 0.3, `Power` 0.5 for GND and +5V); an empty
`pt2399-core.kicad_pcb`; `fp-lib-table` and a `.pretty` for the project-local
mounting footprint; `floorplan-intent.json`, `placement-rules.json`,
`placement-policy.json`, `route-fab-floor.txt`, optional `.kicad_dru`. The
intent/rules/policy files are drafted by the agent, independently reviewed, and
**approved by the owner** before they bind (Task 7).

**Sequence actually run** (plan Tasks 4-10; `make/pcb.mk:123-136`;
`task-10-probe/README.md`):

1. `make krt` / `make krt-preflight` - acquire engine, record argv.
2. `make update-pt2399-core` - populate the empty board from the schematic (15 mm grid).
3. `make geometry-pt2399-core` - `board-outline.ts --write-declared` (150 x 100 at origin 10,10) then `place-mounting-holes.ts --write` (four locked MH, Rule Areas).
4. `make resolve-pt2399-core` - fractions to rects, sha256-bound.
5. **by hand / probe script**: `.venv/bin/python py_placer/place_seed.py <in> <out> --intent <resolved> --force [--clearance 2.0] --seed N`, from a lock-free board (`b926f69`'s bytes, `make/pcb.mk:138-160`).
6. `make grade-pt2399-core` - re-resolve and `check_floorplan.py --require-rules 1`.
7. **probe script**: `route_planes.py --nets GND --plane-layers B.Cu` (pour), `route.py --output ... --fab-overrides circuits/pt2399-core/route-fab-floor.txt --nets "*"`, then `kicad-cli pcb drc --refill-zones --save-board` (refill).
8. Checks on each candidate: engine `check_connected.py` and `check_drc.py`; `drc-cli.ts parity`, `drc --unrouted`, `drc --routed`; `courtyard-rule.ts`; `fab-standard.ts` against the engine-written `.kicad_pro` (failed on every run: the engine demotes `courtyards_overlap` to warning and writes track width 0.2998, README lines 83-100); `routed-survey.ts` (no part moved); `pour-cli.ts`; dead-copper control.
9. `render.sh` - five views per candidate (both coppers SVG, front copper SVG, back copper pour SVG mirrored, 3D top and bottom PNG).

**Artifacts and where committed:** probe evidence under
`docs/superpowers/plans/2026-11-12-agent-pcb-place-and-route-phase-1-execution/task-10-probe/`
(per-candidate `result.json`, logs, resolved intent, DRC report, pour
measurements; routed `.kicad_pcb/.kicad_pro/.kicad_dru` only for candidates
whose board checks passed: `adopted`, `b-seed-1`, `b-seed-4`; renders for
`adopted` and `b-seed-4`). The board itself at `circuits/pt2399-core/pt2399-core.kicad_pcb`
(now the owner's hand layout). Gerbers/drill/IPC/positions/BOM only inside
`pt2399-core.kicad_pcb.zip`, exported by the owner.

**Probe result** (commit `74e283de` message): engine routed every placement it
was given (six placements, 19/19 nets, zero unconnected); three candidates
passed every board check. Two approved files disagreed on `--clearance` for
`place_seed`, so both arms ran: without it 33-35 `courtyards_overlap`; with 2.0
none. 8 of 10 seeds at 2.0 failed `decap_distance`.

**What the owner reviewed:** the renders of the two distinct passing
candidates. His words, as recorded in `f46c57ea` and G315: both acceptable,
*"some of the layout choices are a little odd, so I want to start with one of
them and make manual edits"*. He left the choice to the agent, which picked
`adopted` on measured grounds. **There is no verdict record for the PCB
renders**: the execution README lines 30-33 say *"The owner has not ruled on
anything in here"*; there is no PCB entry in `docs/schematic/verdicts.md` or
`stripboard/render-approvals.json` (the spec's Phase 2 reuse of that file was
never built). The spec's `adopt`-requires-approval mechanism does not exist.

**Verification on the as-sent board** (`e035e155` message, not asserted by a
committed test): `drc-cli.ts parity` and `drc --routed` exit 0, parity 0,
0 errors, 0 warnings, 0 unconnected on KiCad 10.0.5, run by calling the tool
directly because the make prerequisite (since removed) failed.

---

3. What the tooling's spec says it does NOT do (verbatim)
--------------------------------------------------------

Spec `docs/superpowers/specs/2026-11-12-agent-pcb-place-and-route-design.md`,
"What this is not", lines 37-51:

> - **Not SMD.** No surface-mount footprint library, no footprint-substitution
>   derivation layer, no turnkey assembly BOM, no DNP handling. Those exist in the
>   proven flow and are deliberately out of scope: the owner wants to prototype by
>   hand first.
> - **Not a circuit change.** ...
> - **Not an enclosure.** No panel-part anchors, no hole positions, no mechanical
>   fit check, no 3D or STEP models.
> - **Not a replacement for the perfboard.** ...
> - **Not a routing algorithm.** Nothing here computes a path. The engine is
>   third-party, pinned, and acquired; this repository contributes the intent, the
>   checks, the provenance and the gates.

Per topic:

- **Panel anchors / fixed positions:** "No panel-part anchors, no hole
  positions" (line 45-46). The only fixed parts the code knows are J1
  (`must_lock`, edge-seated by the engine) and the four derived corner holes.
- **Fixed board outline:** decision table line 79: *"The outline is a
  rectangle sized to the parts, with four M3 mounting holes inset from the
  corners and `J1` on one long edge"* and *"there is no enclosure for the
  outline to answer to"*. Superseded in practice by the owner's 150 x 100 size
  (G314), carried as `envelope.size_mm`, explicitly a SIZE not a rect
  (`floorplan-intent.json:9`), and a declared `envelope.rect` is refused
  (`resolve-intent-zones.ts:159-166`).
- **SMD footprints:** "Not SMD" (line 37). `docs/standards/pcbway-fab-rules.md`
  scope: *"Through-hole parts, no assembly."*
- **DNP / not-fitted:** "no DNP handling" (line 38-39).
- **Multiple boards in one project:** not addressed anywhere in the spec. Every
  make target and fixture is single-board, and `drc.ts:143-153` requires the
  board and schematic to share a basename. Open question 3 (line 448) names "a
  second PCB" only as the precondition for unifying the stripboard and PCB
  vocabularies.
- **Height checks:** not addressed; "no mechanical fit check, no 3D or STEP
  models" (line 46). The only height note is G312: *"If anything is ever mounted
  over it, clearance is measured to the socketed height rather than the bare
  IC's."* Silkscreen "height" figures are text height, unrelated.
- **Also excluded, relevant to a plan:** Phase 2 (the five verbs, approval
  record, gated fab target, lines 253-372) is specified but unbuilt.

---

4. Where each extension our board needs would go, and what prevents it now
--------------------------------------------------------------------------

Context checked on OUR branch: the h7-seed-prototype schematic is one
hierarchical project at `drafted/h7-seed-prototype/h7-seed-prototype/`
(root `h7-seed-prototype.kicad_sch` + 13 pages). `FSW1` and `FSW2` are on
`panel.kicad_sch` in that same project. **Every symbol on every page carries
`(dnp no)`**, so not-fitted status is not encoded in the schematic today.
Our spec (`docs/superpowers/specs/2026-12-01-h7-seed-tht-prototype-design.md:294-322`)
asks for: anchors at layout B, outline fixed by the box, two hung footswitch
boards as separate boards, SMD codec footprints not fitted but placed and
routed, a height check, renders then a gerber package.

**(a) Anchored parts the engine must not move.**
Engine side already supports it: `place_seed.py` treats a footprint
`(locked yes)` in the file as already placed and seeds only unlocked parts
(`.tools/krt/py_placer/place_seed.py:345-390`; `make/pcb.mk:138-147` records
that this is why seeding from a locked board leaves J1 where it is);
`must_lock` in the intent is graded at error. Repo side: there is no tool that
writes a footprint at a given position/rotation/side and locks it; the update
tool drops every part on the 15 mm grid (`update-instructions.ts:30,135-136`).
The natural home is a sibling of `place-mounting-holes.ts` (which already
writes locked footprints from data and accounts for them with
`footprint-accounting.ts`), reading an anchors file, plus a check that the
anchors survive placement and routing - `routed-survey.ts` `movedParts`
(line 188) already compares poses and could take an anchors list as the
reference. Blocker to note: `place-mounting-holes.ts` deletes-and-replaces
holes by identity (`isOurMountingHole`, `mounting-hardware.ts:259`), and the
corner-hole derivation (`mountingHoles`, line 150) assumes four corners of a
rectangle; our box's lid-screw/mounting geometry is not that rule.

**(b) A fixed outline given as data.**
`board-outline.ts` writes only an axis-aligned `gr_rect` from a size
(`outlineRectForm`, line 270); `resolve-intent-zones.ts` reads Edge.Cuts as a
bounding box (`outlineBounds`, line 80) and refuses `envelope.rect`
(lines 159-166) and any size mismatch (`requireDeclaredSize`, line 211). A
non-rectangular outline (notches, cut corners for box bosses) would be read as
its bbox by the resolver and the zone fractions would resolve against that
bbox. What has to change: an outline source that writes arbitrary Edge.Cuts
geometry from data (polygon or line/arc list), a resolver that accepts it, and
the engine's own `envelope.rect` / board-outline reading (the engine reads the
outline from the board and never writes it, `check_floorplan.py:19`). Whether
the engine's legality/oob checks use the true outline or its bbox is NOT
measured here.

**(c) SMD pads placed, routed and kept clear.**
Engine: SMD is first-class (spec line 125-131 says the proven flow was SMD;
`py_placer/placement/` has SMD handling in `fanout_clearance.py`, `escape.py`,
`part_class.py`). Repo side blockers:
- `update-from-schematic.py:68` `FindPadByNumber` assigns the net to ONE pad
  per pin number. Any footprint with several pads sharing a number (exposed or
  thermal pads, split pads, some SMD packages and connectors) gets nets on only
  the first. Not measured on our footprints.
- `route-fab-floor.txt` and `fab-standard.ts` carry no SMD values (pad-to-pad,
  solder mask expansion/web, paste); `docs/standards/pcbway-fab-rules.md`
  (tooling version) scope is "Through-hole parts, no assembly".
- `pour-*.ts` reads "through-hole ground pad" spokes; `pour-types.ts` already
  returns an absent `Reading<T>` rather than throwing when no through-hole
  ground pad exists (header comment names "a surface-mount build"), so it
  degrades rather than refuses.
- `board-outline.ts` courtyard reader ignores pad types and is fine.
- Our branch already has `lib/kicad/footprint-pads.ts` classifying `tht` /
  `npth` / `smd` pads (refuses unknown pad types, commit `a0c17842`).

**(d) Not-fitted parts placed and routed in full.**
The tooling has no DNP concept, which for "placed and routed in full" mostly
means nothing filters them out: the update tool places every netlist
component (no `dnp` / `exclude_from_board` read anywhere in `tools/pcb/update-*`).
The engine parses a `dnp` attr (`py_router/kicad_parser.py:353,2421`) and uses
it only to stop a no-pop 2-pad part counting as a bridge between nets
(`py_router/net_queries.py:1009`, `diff_xnet.py:84`); whether `route.py` routes
pads of a DNP-flagged footprint was NOT measured. Since our schematic marks
nothing `dnp`, the not-fitted parts reach the board as ordinary parts. What
the spec's required test needs ("the routed board keeps every unfitted part's
pads, its routing and its space"): a list of not-fitted refs as data, and a
check over the routed board that each has its footprint, every pad netted, and
connected copper - `board-survey.ts` + `routed-survey.ts` are the natural home.
Whether KiCad's kicadxml netlist export drops `exclude_from_board` symbols was
not measured.

**(e) Layout-netlist-vs-model check including every pad.**
What exists is board-vs-KiCad-schematic parity through `kicad-cli pcb drc
--schematic-parity` (`drc.ts:168`) plus leg 1's component count. Nothing
compares the board to the canonical `Network` model. Parity is per footprint
and per pad-net assignment as KiCad defines it; that it catches a wrong
pad-to-net is shown by `tests/fixtures/pcb/wrong-net/`. A model-level check
would sit beside `drc.ts`, reading pads with the parser `pour-read-pads.ts` /
`board-survey.ts` already use, and the model's own export (our branch's
`lib/kicad/from-network.ts`, `lib/kicad/sheet-agreement.ts`,
`tests/circuits/drafted-kicad-round-trip.test.ts` already compare drafted
pages to the model). Multi-board consequence: parity runs board vs the WHOLE
schematic found by basename, so a main board without FSW1/FSW2 (and each
footswitch board with only them) would report the absent footprints as parity
findings, which `drc-policy.ts` tolerates at zero. Not measured; would need
either one schematic project per board or a parity scope.

**(f) DRC on the whole board.**
`runDrc` already runs whole-board DRC at `--severity-all` with refilled zones
and a fail-closed parser. Blockers for our board: it is hardwired to one
`.kicad_pro` that must equal the fab standard (`drc.ts:161`); it refuses
unless KiCad is exactly `10.0.5` (`drc.ts:190`); `REQUIRED_ACTIVE_CHECKS`
(`items_not_allowed`, `courtyards_overlap`, `missing_courtyard`) must be
enabled in the project; `fab-standard.ts` does not check a `.kicad_dru`
(lines 25-38). SMD-specific DRC classes (e.g. solder mask bridge) are not in
the policy because the board never had them. `make/pcb.mk` targets name only
pt2399-core (lines 13-16).

**(g) Gerber/drill export.**
Nothing exists. The spec's gated fab target (lines 328-357: compare the
adoption record's digests BEFORE creating anything, refuse on mismatch, then
export Gerbers, Excellon, position file, IPC-D-356 netlist and BOM) depends on
the unbuilt `adopt` verb and approval record. `kicad-cli pcb export gerbers` /
`drill` / `pos` / `ipc2581`-or-`ipcd356` would be the commands; none is
invoked anywhere in the tooling. The owner's as-sent zip is the only reference
for what a package contained.

**Board-specific hardcoding to lift for a second board** (none is a blocker
on its own; each is a place the plan touches): `make/pcb.mk:13-16` and every
target; `mounting-hardware.ts:44` `PROJECT_LIBRARY = "pt2399-core"`;
`place-mounting-holes.ts:303` footprint dir; `mounting-envelope-fixtures.ts:58-61,129,291,321`;
`pour-types.ts:42` (already parameterised by subject); messages in
`board-outline.ts:183,336`, `resolved-intent.ts:140-178`,
`update-preconditions.ts:84` naming pt2399 make targets.

**Two footswitch boards as separate boards.** Nothing in the tooling handles
more than one board per schematic. KiCad itself is one `.kicad_pcb` per
`.kicad_pro`; parity and `requirePaired` assume one board per schematic
basename. The options a plan has to choose between (not evaluated here): a
separate schematic project per footswitch board (a schematic change, governed
by the drawing rules), or a parity filter that scopes a board to a ref set
(a change to the gate, which the spec's anti-goal 2 protects).

**Height check.** No code anywhere. The engine is not known to read component
heights; KiCad footprints carry 3D model references, not a height field. This
is new work with no home in the tooling.

---

5. Integration risk
-------------------

Files changed on both sides since `05f4a2a4` (intersection of
`git diff --name-only 05f4a2a4 origin/feature/pt2399-core` (392) and
`git diff --name-only 05f4a2a4 HEAD` (1,380)): **four**.

| File | Ours | Theirs | Nature |
| --- | --- | --- | --- |
| `docs/known-gaps.md` | +G311 *"OWNER DIRECTION, 2026-11-10: on the h7 platform, drawings come first..."* appended after G310 | +G311..G315 appended after G310 | **textual conflict at the same append point, and a NUMBER COLLISION**: both branches have a different G311. Theirs G311-G315 must be renumbered (e.g. G312-G316) or ours moved, and every citation of them on the tooling branch rewritten (they are cited in `placement-rules.json`, `floorplan-intent.json`, `make/pcb.mk`, spec, plan, tools/tests comments) |
| `docs/standards/pcbway-fab-rules.md` | added (89 lines, h7-platform port Task 11, commits `7ec4a9ce`, `40682f5a`, `ca5f6a0e`): "PCBWay standard spec", *"Ported from"* a pinned file in `github.com/oletizi/pedals`, says this repository's enforcement *"is set in phase 4 with its own tooling"*, includes a plated-slot row for the h7 DC jack | added (188 lines): three-column standard (vendor / adopted floor / project value), NPTH mounting row, component-hole annular ring, read by `fab-standard.ts` and `route-fab-floor.txt` | **add/add conflict, two different documents at one path.** Project values agree on the shared rows (0.3/0.5/0.25 track, 0.25 clearance, 0.4 via drill, 0.2 ring, 0.5 hole-to-hole, 0.5 edge, 0.15/0.8 silk). Ours has the slot row theirs lacks; theirs has NPTH and component-ring rows ours lacks. Separately: the tooling spec's "port constraint" (spec lines 382-395) forbids any reference to the private project the discipline was ported from; our file links a pinned file in a named repository. Whether that is the same project cannot be established from this repository, because the spec deliberately does not name it |
| `tests/bom/needs.test.ts` | `boardCircuitFrom({ blocks: [], components, ports })` (commit `740a6798`, Network gained `blocks`) | adds three tests calling `boardCircuitFrom({ components, ports })` | auto-merges textually; **fails typecheck**: 3 errors TS2345 at `tests/bom/needs.test.ts(186,36)`, `(198,36)`, `(205,5)` - missing `blocks` |
| `tests/kicad/footprint-sweep.ts` | project-library nicknames via `PROJECT_FOOTPRINT_LIBRARIES` (h7-seed-prototype) | registers pt2399-core project-local footprint and synthetic names | auto-merges cleanly; sweep behaviour after merge covered by the trial test run below |

Semantic overlaps that do not show as file conflicts:

- **Footprint resolution has two policies.** Ours: `lib/kicad/footprint-pads.ts`
  `footprintFilePath` resolves a nickname from exactly one place (project map OR
  installed root) and throws if both exist - *"no search order is assumed"*.
  Theirs: `tools/pcb/fp-lib-table.ts` uses KiCad's search order (project
  `fp-lib-table` first, then user, then system). Our project footprints live in
  `circuits/h7-seed-prototype/footprints.pretty` via a TS map, not an
  `fp-lib-table`, so the update tool will not find them until a project
  `fp-lib-table` exists beside the board.
- **Board kind `pcb` already exists on our branch** (`make/board.mk:390-420`,
  commits `474dd8ff`, `7bbb75fc`, `430c14a5`): a pcb board's `make check` runs
  `netlist-agrees`, `pcb-circuit`, `pcb-test`. No target-name collision with
  `make/pcb.mk` / `make/krt.mk`.
- **`docs/known-gaps.md` is frozen** on our side (CLAUDE.md: only owner
  decisions may be added). The tooling's G311-G315 are owner decisions and
  declinations, so they qualify, but they arrive renumbered.

**Trial merge** (throwaway worktree `HEAD --detach`, `git merge --no-commit
--no-ff origin/feature/pt2399-core`, then removed): exit 1. Unmerged paths:
`docs/known-gaps.md` (1 hunk, UU) and `docs/standards/pcbway-fab-rules.md`
(1 hunk, AA). Everything else applied: 369 added, 21 modified. With both
conflicts resolved to ours for the purpose of the check, `tsc --noEmit` gave
exactly the 3 `tests/bom/needs.test.ts` errors above.
On that merged tree (conflicts resolved to ours, `.tools/krt` symlinked to the
existing pinned build), `bun test tests/pcb tests/krt
tests/kicad/install.test.ts tests/kicad/netlist.test.ts tests/bom` gave **523
pass, 0 fail** (bun does not typecheck, so the 3 TS errors do not show), and
`bun test tests/kicad` (includes the merged footprint-name sweep) gave **310
pass, 0 fail**. The full suite and `make check` were NOT run on the merged
tree.

**Feasibility.**
- *Merge* is mechanically feasible: two documentary conflicts plus one
  three-line test fix. Its cost is what it brings: ~250 files of probe evidence
  (renders, logs, three 11-12k-line boards), the owner's fabricated
  pt2399-core board and zip, BOM/parts changes, and the tooling's full history
  (83 commits) including governance prose about pt2399-core.
- *Path-limited checkout* (`git checkout origin/feature/pt2399-core -- tools/pcb tools/krt make/krt.mk make/pcb.mk krt.pin tests/pcb tests/krt tests/fixtures/pcb tests/support/pcb-update.ts lib/kicad/install.ts lib/kicad/netlist.ts tests/kicad/install.test.ts tests/kicad/netlist.test.ts build/krt/invocations.json` + `.gitignore` hunk + Makefile includes) is feasible but **not self-contained**: the tests read `circuits/pt2399-core/*` (the board, `.kicad_pro`, intent/rules/policy, `fp-lib-table`, `.pretty`), and `tools/pcb/fab-standard.ts` cites `docs/standards/pcbway-fab-rules.md`'s three-column layout; omitting them breaks tests, including them means taking the pt2399-core board data anyway. It also loses history and the probe evidence the plan and spec cite by path.
- *Port* (rewrite against our branch): the most work, and the tooling's own
  spec forbids nothing about it; it lets the pt2399 hardcoding be lifted as
  the code arrives. It forfeits the tests passing unmodified as the
  provenance that the code is the same code.

---

6. Does the tooling's test suite run on this machine?
-----------------------------------------------------

In a detached worktree at `origin/feature/pt2399-core` (`8e921177`), with
`node_modules` symlinked from our worktree and `.tools/krt` symlinked to the
existing pinned build at `/Users/orion/work/audio-circuits-work/pt2399-core/.tools/krt`
(stamp `749cfa83`; nothing was installed or built), `PYTHONHOME`/`PYTHONPATH`
unset:

`bun test tests/pcb tests/krt tests/kicad/install.test.ts tests/kicad/netlist.test.ts tests/bom`
-> **523 pass, 0 fail, 2,064 expect() calls, 48 files, 78.83 s, exit 0.** No
skip reported. No missing tool. The engine-integration tests ran (grader output
visible in the log: *"exit 0; 6 rule(s) ran, 0 violation(s)"*; *"at
--clearance 2: exit 4, oob_count 4, oob_amount 12"*).

Caveat: a fresh worktree has no `.tools/krt`; `make krt` would clone, `pip
install` unpinned numpy/scipy/shapely and `cargo build`. Whether tests that
need the engine fail loudly or skip without it was not measured here.

Logs: `/private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/pt2399-tests.log`.

---

7. Owner rules for PCB layout, and the review/verdict discipline
----------------------------------------------------------------

Owner quotes the tooling branch records (verbatim):

- Scope, 2026-11-12 (spec lines 15-22): *"I want tht to be the first board we
  build with the new discipline. I don't want to lay out the tht board by hand
  if I don't have to. I want to do a tht board layout first because that's
  easier for me to prototype than smd boards."* and *"pt2399-core is the
  circuit we will use as our first test drive of the discipline..."*
- Engine version, 2026-11-12 (spec line 78): *"I don't care which version of
  the vendored tooling you use"*.
- Mounting hardware, G311: *"ok, then use the standard m3 hole. It doesn't
  matter that much. I have both sizes and this is for prototyping"* - recorded
  as reasoning (prototype: hardware in the drawer beats board area), *"not ...
  a standing preference for M3 on boards that are not prototypes"*.
- Socket, G312: *"yes to the dip-16 socket"*.
- Pour thresholds, G313: *"I don't care about pour thresholds"* - a declination,
  not a delegation; pour numbers gate nothing; nobody asks again unprompted.
- Hand assembly, G314 (binds EVERY output class): *"remember that I have
  fingers, so I need enough room between parts to use my fingers. I'm not a
  pick and place machine"* and *"Use 2mm min spacing and increase the board
  size to 150mm x 100mm"*. G314 also records that the directive was already on
  record for stripboard (`lib/stripboard/seed-area.ts`) and did not reach the
  PCB path, and that *"the next one to miss this is the SMD path, where 'room
  for fingers' means something different again and where nobody has asked him
  what it means."* Stripboard's touching-parts tolerance does not transfer:
  *"Don't worry about body collisions on the stripboard. It's extremely
  flexible."*
- U1 zone, 2026-11-13 (`floorplan-intent.json` `context.status`): *"loosen to
  80%. The chip should be near the middle of the drawing, but perfect
  alignment is not critical"*.
- Courtyard rule on his own layout, G315: *"I removed the courtyard rule
  because I don't need it for hand layout. I can make those judgements
  myself."* The 2 mm figure still binds the PLACER; the KiCad rule is not
  required on a board he placed. Open and his (G315 end): whether the
  floorplan criteria apply to a board he laid out himself; `make
  grade-pt2399-core` refuses his 45 x 100 board and is left refusing.
- On adoption (`f46c57ea`, G315): *"some of the layout choices are a little
  odd, so I want to start with one of them and make manual edits"*.
- Plan approval: *"phase 1 plan approved"*; spec: *"approved"*.

Governance the tooling states for layout:

- **Anti-goal 1** (spec line 55): *"A layout adopted without the owner seeing a
  render. The verdict on a board is his, on the picture."* Anti-goal 5: *"Copper
  hand-edited to make a run pass."* Anti-goal 6: a check that passes because its
  own severity filter hid the violation.
- **Criteria are never the producing agent's**: intent/rules/policy drafted by
  the agent, independently reviewed *"Not by the agent that drafted it"*, then
  owner-approved (plan Task 7 Steps 4-6); changing them invalidates every run.
  Measurements are numbers; thresholds are the owner's.
- **Render presentation**: plan Task 10 Step 5: *"Present the render to the
  owner, carrying a question and nothing else ... Do not attach a verdict to
  what he has not ruled on"*. Execution README lines 30-33: renders exist so he
  can look; no verdict is attached by the directory or the agent.
  `EVALUATING-DRAWINGS.md` line 8-9 (on both branches' lineage) defines a
  drawing as *"any rendered artifact a person is meant to read - a schematic
  page, a board layout, a stripboard plan"*, so its rules (owner is the only
  qualified judge; forbidden evaluative words) bind PCB renders.
- **Approval as a checked input** (spec lines 276-294, Phase 2, unbuilt): the
  owner's approval to be recorded against the exact routed board's sha256 and
  the exact render, in the shape of `stripboard/render-approvals.json`; a
  different passing candidate or a DRC-clean edit needs fresh approval.
- **Deliverable vs tooling tests** (`tests/pcb/placed-board.ts:12-25`): a test
  of the tooling takes a committed fixture; a test of the deliverable takes the
  live board and must fail when a hand edit breaks a rule.
- **Engine project-file writeback**: the engine rewrites the `.kicad_pro`
  beside its output (demotes `courtyards_overlap` to warning, writes track
  width 0.2998); `fab-standard.ts` refuses it; the probe staged the canonical
  project for grading and disclosed it (probe README lines 83-100).
