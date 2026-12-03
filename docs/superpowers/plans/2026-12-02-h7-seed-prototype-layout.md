# Through-hole Daisy Seed prototype: layout to gerbers, Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lay out the h7 Seed prototype: a main board in the 1590BB-size box with every panel part at its layout B position, plus two hung footswitch boards. The layout is placed and routed by the pinned engine. The owner gives a verdict on each board's renders, and each approved board goes out as a gerber package for bare-board fabrication.

**Architecture:**
- **The tooling.** The through-hole place-and-route tooling of `feature/pt2399-core` is merged onto this branch. It is then generalised off its one board and extended, by only what this board uses:
  - panel anchors;
  - a fixed polygon outline;
  - three boards made from one model;
  - surface-mount pads and not-fitted parts;
  - a model-level netlist check;
  - height and clearance checks;
  - a committed place/route runner in place of the probe scripts;
  - a gerber export gated on a recorded owner approval.
- **The geometry.** Layout B's positions, the box, and the Seed's measured geometry go in as checked data with citations.

**Tech Stack:**
- TypeScript on Bun (`bun test`, `bun run typecheck`);
- KiCad 10.0.5 (`kicad-cli`, its bundled Python `pcbnew`);
- KiCadRoutingTools pinned by `krt.pin` (commit `749cfa83`);
- OpenCascade (`cadquery-ocp`) for reading STEP models in measurement scripts only.

**Spec:** `docs/superpowers/specs/2026-12-01-h7-seed-tht-prototype-design.md` ("The layout", and "The board" for the Seed and USB requirements). This is plan 2 of 2. Plan 1 (`docs/superpowers/plans/2026-12-01-h7-seed-prototype-schematic.md`) delivered the model and the owner-approved pages; its execution record is in `docs/superpowers/plans/2026-12-01-h7-seed-prototype-schematic-execution/`.

**Inputs this plan starts from** (read before any task):
- The two surveys that shaped the plan, committed with it as `docs/superpowers/plans/2026-12-02-h7-seed-prototype-layout-inputs/tooling-survey.md` and `geometry-survey.md`. Each is an agent's survey; where one states a figure, the cited source binds.
- `docs/h7-seed-prototype/seed-measurements.md`: the owner's Seed photos, Electrosmith's Rev7 STEP figures, the box wall thickness and the plug ruling.
- The tooling's own spec, `docs/superpowers/specs/2026-11-12-agent-pcb-place-and-route-design.md`, arrives with the merge. Its governance binds:
  - criteria never come from the producing agent;
  - the intent, rules and policy files are drafted, independently reviewed, and owner-approved before they bind;
  - copper is never hand-edited to make a run pass.

## Global Constraints

Everything in plan 1's Global Constraints carries over unchanged. Those are: the transcription rule, through-hole for every Seed-default part, KiCad names verified on disk, no change to the h7 models, pages or contract, the TypeScript rules, the shell and git rules, and the three checks that stay green after every task. In addition:

- **Every drawing and every layout render is the owner's to judge** (`EVALUATING-DRAWINGS.md`). The forbidden words are: better, best, good, clean, readable, legible. A message carrying a render carries only a question, and the render goes first. Only an electrical fault may withhold a render: model disagreement or a DRC error.
- **No committed `.kicad_sch` page changes.** Every drafted page keeps the sha256 its verdict is bound to. Whatever this plan needs from the circuit comes from the model.
- **Anchored parts never move.** Placement and routing leave every anchor's position, rotation and side exactly as the anchor file gives them. A check enforces this after every run.
- **Criteria are not the producing agent's** (CLAUDE.md; spec anti-goal 5):
  - The intent, rules and policy files bind only after an independent review and the owner's approval.
  - Layout B's positions are the owner's and come in as anchors.
  - Any other rule is a controller ruling in `docs/h7-seed-prototype/decisions.md`, labelled "Controller ruling (the owner may override)".
- **No copper hand-edited** to make a check pass. A failing run is re-run with changed inputs, or reported.
- **A skipped check never looks like a passing one.** A missing engine, a missing tool or an unreadable model refuses loudly.
- **Owner questions** go one per message, in plain words. A circuit or layout question carries a drawing. Record the owner's words verbatim.

## Review Focus

1. **An anchor that drifts.** The engine's placement or routing moves a locked part by a rounding step, a rotation flip or a side swap. Expected: an exact-pose check fails. Test in Task 9: `anchors survive the run`, with a negative control that moves one part by 0.01 mm.
2. **A Seed plugged in mirrored.** The socket footprints are placed so contract pin 1 lands where pin 20 or pin 21 should be. Expected: the pin-position check fails. Test in Task 3: `contract pin 1 and pin 39 (VIN_MOD) land where the Seed's own pins 1 and 39 do, plugged face-down`.
3. **A part whose pads lose their nets.** A multi-pad SMD footprint (an exposed pad, two pads sharing a number) gets a net on only its first pad. Expected: the model-level check fails. Test in Task 5: `every pad of every part carries the model's net`, with a fixture footprint that has two pads numbered alike.
4. **A not-fitted part left unrouted or squeezed.** Its pads stay unconnected, or it loses its courtyard space. Expected: the kept-parts check fails. Test in Task 9: `every not-fitted part keeps its footprint, its nets and its courtyard`.
5. **A tall part under a pot body or past the back plate.** Expected: the height check fails, naming the part, the region and both figures. Test in Task 9: `heights fit their rooms`, with a negative control that lists a 12 mm electrolytic under POS1.

---

## Rulings this plan rests on

Each ruling is labelled "Controller ruling (the owner may override)" and is recorded in `docs/h7-seed-prototype/decisions.md` by the task that implements it.

1. **The tooling comes in by merge, not by port.** `git merge origin/feature/pt2399-core` keeps the tooling's tests unmodified as evidence that the code is the same code. It also keeps the history and the probe evidence its spec cites by path. A trial merge, in the tooling survey, conflicts in two documents and leaves three test call sites short of `blocks`.
   Cost: about 250 files of probe evidence come with it.
2. **Three boards from one model.** The main board and two hung footswitch boards are separate KiCad projects, populated from the model through a partition file that names each board's parts. Every model part is on exactly one board. The two-wire lead between a header pair is not a board part.
   - Each board's connectivity is checked against the model restricted to its parts. This model-level check takes the place of KiCad's schematic parity, which needs one board per schematic, and the approved pages are one hierarchical schematic.
   - Cost: KiCad's own parity check does not run on these boards. The model-level check compares against the canonical model directly.
3. **Not-fitted parts are data, not schematic attributes.** The list comes from the population manifest's Seed-default configuration. No page gains a `dnp` field.
4. **The board takes our own module's outline.** Underside parts stay out of the 55 × 55 module outline at its layout B position (spec "The audio paths": *"with it fitted this path is silent"*).
   Cost: underside area. The owner may release it.
5. **MIDI and USB-C on the rear wall, on the top face.** In front of the module outline the underside has 9.7 mm of depth, and an SJ1-3523N is 14.0 deep. So the two TRS jacks and the USB-C receptacle sit on the top face, between the pot columns, with their mouths at the rear wall. Their order and spacing are ruled in Task 4 and shown to the owner in the renders.
6. **The Seed's geometry is Electrosmith's Rev7 model wherever it and a photo differ** (`seed-measurements.md`). The plug clearances are the USB Type-C specification's largest plug body and a 10-pin 1.27 mm cable connector's body, each from a fetched document.
7. **The box is the design's.** Plan sizes, depths and boss positions come from O-17 and R-62 (on F-5). Only the 2.25 mm wall thickness comes from the Hammond 1590BBS model.
8. **The routed board's fab rules are the merged PCBWay standard.** Its surface-mount rows (solder-mask web, pad-to-pad) come from PCBWay's published capabilities, fetched and cited. These are bare boards with no assembly.

---

### Task 1: Bring the tooling onto this branch

**Files:**
- Merge: `origin/feature/pt2399-core` (tip `8e921177` or later).
- Resolve: `docs/known-gaps.md` (both branches added a different G311). Renumber the tooling branch's G311-G315 to G312-G316, and rewrite every citation of them that the merge brings in (`git grep -n "G31[1-5]"` over the merged files).
- Resolve: `docs/standards/pcbway-fab-rules.md` (add/add). Keep the tooling's three-column document, because `tools/pcb/fab-standard.ts` parses it. Add our plated-slot row (the h7 DC jack) in its format. Keep our provenance paragraph.
- Fix: `tests/bom/needs.test.ts`, three call sites that need `blocks: []`.
- Modify: `tools/krt/acquire.ts`. Install the engine's Python dependencies against a committed constraints file, `krt.constraints.txt`, pinning numpy 2.5.4, scipy 1.18.1 and shapely 2.2.0 (the versions in the working build, tooling survey §1l).

- [ ] **Step 1:** Merge with `--no-ff`. Resolve the two conflicts and the three test call sites as above. Commit "Merge the through-hole PCB tooling from feature/pt2399-core".
- [ ] **Step 2:** Write the failing test `tests/krt/acquire.test.ts: installs against krt.constraints.txt`. It asserts the pip argv names the constraints file. Run it and expect FAIL. Implement. Run it and expect PASS.
- [ ] **Step 3:** Run `make krt` in this worktree. Expected: the engine builds at `.tools/krt` with stamp `749cfa83`. Then run `make krt-preflight` and expect `allSucceeded: true`.
- [ ] **Step 4:** Full checks:
  - `bun run typecheck`;
  - `bun test`: no new failure, and the tooling's 523 PCB/engine/BOM tests pass;
  - `make check`;
  - verify.sh: 17 `PASS`.
- [ ] **Step 5:** Commit and push.

### Task 2: The tooling serves any board, not only pt2399-core

**Interfaces produced:**
- `tools/pcb/board-config.ts`: `interface PcbBoardConfig { dir: string; basename: string; intent?: string; rules?: string; policy?: string; fabFloor: string; projectLibraries: Readonly<Record<string, string>> }` and `loadPcbBoardConfig(dir: string): PcbBoardConfig`. It reads `<dir>/pcb-board.json` and refuses a missing key by name.
- `make/pcb.mk` targets take the board directory (`make -C <board-dir> pcb-<verb>`), the same way `make/board.mk` does. The pt2399-core targets remain as thin aliases.

**Files:**
- Modify: every hardcoded pt2399 path the tooling survey lists in §4 ("Board-specific hardcoding"): `make/pcb.mk:13-16`, `mounting-hardware.ts:44`, `place-mounting-holes.ts:303`, `mounting-envelope-fixtures.ts:58-61`, and the messages naming pt2399 targets.
- Create: `circuits/pt2399-core/pcb-board.json`.
- Modify: `tools/pcb/fp-lib-table.ts`, so a project library from `PcbBoardConfig.projectLibraries` resolves under the same one-place rule as `lib/kicad/footprint-pads.ts`. A nickname found in two places throws.

- [ ] **Step 1:** Write the failing tests:
  - `tests/pcb/board-config.test.ts`: loads pt2399-core's config; refuses a config missing `fabFloor`, naming the key and the file;
  - `tests/pcb/fp-lib-table.test.ts`: `a nickname in both a project map and an fp-lib-table throws`.

  Run them and expect FAIL.
- [ ] **Step 2:** Implement. Run the whole `tests/pcb` suite: every pt2399-core test passes unchanged.
- [ ] **Step 3:** Full checks. Commit "PCB tooling: board directory configuration, no hardcoded board".

### Task 3: Layout B, the box and the Seed as checked data

**Interfaces produced:**
- `circuits/h7-seed-prototype/layout/box.ts` exports `BOX`:
  - the frame: x from the left wall, y from the rear wall, seen from above, in mm;
  - inside plan at the top panel, 112.66 × 87.16;
  - top panel 2.25;
  - walls 2.25;
  - rim 30.0, lip 28.0 and back plate 31.0 below the panel's inner face;
  - board top face 10.7 below the panel, 1.6 thick;
  - lid-screw boss centres 103.50 × 78.00 apart, and the 9.58 corner allowances;
  - the rooms of FIG-ROOM-UNDER-BOARD (18.7 / 15.7 / 17.7);
  - the 1 mm tolerance;
  - each figure with its citation.
- `layout/anchors.ts` exports `ANCHORS: readonly Anchor[]`, where `interface Anchor { ref: string; x: number; y: number; rotation: 0 | 90 | 180 | 270; side: "top" | "bottom"; source: string }`. It covers every row of the geometry survey's §3 table, keyed by designator:
  - J3-J7 and J16;
  - RV5-RV10 and SW1-SW6;
  - D8 and D9;
  - K1 and K2;
  - J1 and J2 (the Seed sockets);
  - the footswitch axes.

  The pose is the footprint origin's, derived from each footprint file read on disk, and the derivation is stated beside each row.
- `layout/seed.ts` exports `SEED`: the Rev7 geometry from `seed-measurements.md` (outline, pin grid, USB-C body, debug header, bottom-side parts, insulator 2.54, pins 8.04). It also exports `seedPinPosition(contractPin: number): { x: number; y: number }` in the box frame.
- `layout/outline.ts` exports `MAIN_OUTLINE`, `FSW1_OUTLINE` and `FSW2_OUTLINE` as closed polygons, `readonly { x: number; y: number }[]`:
  - the main board is the inside plan less the corner allowances, less a wall clearance;
  - each hung board is the 24 × 15 rectangle of MC §5;
  - the wall clearance is a ruling recorded here: 0.5 mm plus the 1 mm tolerance.

**Requirements:**
- Every number is transcribed from `docs/h7-platform/mechanical-and-controls.md` §2, §4.1 and §5 (lines 267-277), `layout-B.svg` lines 114-162, or `seed-measurements.md`, with a file:line citation beside it.
- **Handedness is derived, not taken from the envelope study.** Take the Seed's pins as Electrosmith numbers them, seen from its chip side (`seed-measurements.md`: pin 1 is the USB-end pin of the lower row with the chips up and the USB end on the left). Turn the Seed face-down into the sockets. Then place it so its pins land on layout B's socket rows. The result says which wall the USB-C end faces. Record that in decisions.md, and state the disagreement with the envelope study's pure rotation (open item AUDIO-BOARD-MECH-LAYOUT).

- [ ] **Step 1:** Write the failing tests in `tests/circuits/h7-seed-prototype-layout-data.test.ts`:
  - `anchors match MC §4.1`: each anchor's mating point (shaft axis, jack bushing face and axis, relay body) equals the table's figure to 0.01;
  - `plan-check rules hold` (MC:283-290): clearance 1; knobs at least 4 apart; knob to footswitch nut at least 10; relay to its jacks within 10; LED to its footswitch within 20;
  - `contract pin 1 and pin 39 land where the Seed's own pins 1 and 39 do, plugged face-down` (Review Focus 2), with a negative control that mirrors the socket placement;
  - `every anchored designator exists in DESIGNATORS and is fitted in seed-default, or is a footswitch axis`;
  - `outlines are closed, simple, and inside the box less the walls and corner allowances`.

  Run them and expect FAIL.
- [ ] **Step 2:** Implement the four modules. Run the tests and expect PASS.
- [ ] **Step 3:** Full checks. Commit "h7 Seed prototype layout: box, layout B anchors, Seed geometry and outlines as data".

### Task 4: Mechanical facts from data sheets, and the rulings they force

Every figure comes from a fetched document, cited with its document number, revision, page and URL. A document that cannot be fetched leaves its item open, and the task reports it.

**Interfaces produced:**
- `layout/heights.ts` exports `PART_HEIGHTS: Readonly<Record<string, { above: number; below: number; source: string }>>`, keyed by footprint name. `above` is body height above the face the part sits on. `below` is lead or body depth through the board after trimming, under the trim rule ruled here. It covers every fitted THT part, including:
  - the TO-220 (U2), the R-78E (U1) and the electrolytics;
  - the Ø12 disc C87;
  - headers with shunts, the DIPs, the RM-065 trimmers and the relays;
  - the jacks, the USB4085 and the SJ1-3523N;
  - the B3F-1000.
- `layout/clearances.ts` exports `CLEARANCES: readonly Clearance[]`, where `interface Clearance { name: string; polygon: readonly {x: number; y: number}[]; side: "top" | "bottom"; zMin: number; zMax: number; source: string }`. The entries are:
  - the USB Type-C plug body in front of the Seed's USB-C socket (largest per the USB Type-C specification);
  - the 10-pin 1.27 mm cable connector over the debug header;
  - the module outline on the underside (ruling 4);
  - the footswitch collar keep-outs (MC:396);
  - the Ø7.0 footswitch-axis holes.
- Rear-wall anchors for the USB4085 and the two SJ1-3523N, added to `ANCHORS` (ruling 5). The order and spacing ruled here, citing the full design's hint (LCF:69) that USB-C sits near pins 36/37.

**Rulings recorded in decisions.md:**
- the NMJ6HCD2's rear extent against the Neutrik drawing, and, if it reaches POS1's or POS3's pot pins, what moves (a jack moving is the owner's call, raised with a drawing);
- the footswitch stack-up reworked for the B3F-1000's force, travel, plunger and rating (MC §5 rules 1 and 2, the windows, build A against build B; geometry survey §5);
- a through-hole standoff part and its hole positions for the hung boards, with its screw head checked against the collar keep-out;
- the lead-trim rule for underside THT leads under a pot body (extends EC-LEAD-TRIM and FIG-SOCKET-TAILS).

- [ ] **Step 1:** Write the failing tests in `tests/circuits/h7-seed-prototype-mech.test.ts`:
  - `every fitted footprint has a height`;
  - `every clearance cites a fetched source`;
  - `rear-wall parts sit between the relays and clear the pot bodies`;
  - `the footswitch rest gap lies inside the reworked window for the chosen build`.

  Run them and expect FAIL.
- [ ] **Step 2:** Fetch the documents, write the data and the rulings, and implement. Run the tests and expect PASS.
- [ ] **Step 3:** Full checks. Commit "h7 Seed prototype layout: part heights, clearance volumes, rear-wall positions, footswitch stack-up".

### Task 5: Three boards populated from the model, every pad netted

**Interfaces produced:**
- `circuits/h7-seed-prototype/layout/partition.ts` exports `BOARD_PARTITION: Readonly<Record<"main" | "fsw1" | "fsw2", readonly string[]>>`, keyed by designator. `fsw1` holds SW7 and J13, and `fsw2` holds SW8 and J15.
- `tools/pcb/update-from-model.ts` exports `modelBoardInstructions(network: Network, designators: Readonly<Record<string, string>>, refs: readonly string[]): UpdateInstructions`. It produces the same instruction JSON that `update-from-schematic.ts` feeds to `update-from-schematic.py`: footprints from the model's `withFootprints` assignments, and nets from the model.
- `tools/pcb/board-model-check.ts` exports `boardAgainstModel(boardPath: string, network: Network, designators, refs): ModelCheck`, where `interface ModelCheck { missingParts: string[]; extraParts: string[]; padNetMismatches: { ref: string; pad: string; board: string; model: string }[] }`. It reads every pad, including multiple pads sharing a number.
- `tools/pcb/update-from-schematic.py`: assigns the net to **every** pad whose number matches the pin (line 68), not only the first.
- Board projects under `circuits/h7-seed-prototype/pcb/{main,fsw1,fsw2}/`, each holding:
  - `.kicad_pro` with the fab standard and net classes (power nets in `Power`);
  - `fp-lib-table` naming `h7_seed_prototype`;
  - `pcb-board.json`;
  - an empty `.kicad_pcb`, populated by this task.
- `make -C circuits/h7-seed-prototype/pcb/<board> pcb-populate`.

- [ ] **Step 1:** Write the failing tests:
  - `tests/pcb/board-model-check.test.ts`: `every pad of every part carries the model's net` (Review Focus 3), on a fixture footprint with two pads numbered alike, one of which the old `FindPadByNumber` path leaves unnetted;
  - `tests/circuits/h7-seed-prototype-boards.test.ts`:
    - `the partition covers every model part exactly once`;
    - `each populated board agrees with the model restricted to its refs` (empty mismatch lists);
    - `every not-fitted part of seed-default is on the main board`;
    - `the fab standard holds on each .kicad_pro`.

  Run them and expect FAIL.
- [ ] **Step 2:** Implement, and populate the three boards. Run the tests and expect PASS.
- [ ] **Step 3:** Full checks. Commit "h7 Seed prototype layout: three boards populated from the model; every pad netted".

### Task 6: Outline, anchors and clearances written onto the boards

**Interfaces produced:**
- `tools/pcb/board-outline.ts` gains `--write-polygon <json>`, which writes an Edge.Cuts polygon (`gr_poly`) from a closed point list.
- `tools/pcb/resolve-intent-zones.ts` accepts a polygon outline:
  - zones resolve against the polygon's bounding box, and the resolver says so in its output;
  - a declared `envelope.polygon` must equal the board's Edge.Cuts to 0.001, or it refuses.
- `tools/pcb/place-anchors.ts` exports `placeAnchors(boardPath: string, anchors: readonly Anchor[]): void`. It writes each anchored footprint at its pose, locked, on its side, with `footprint-accounting.ts` proving no footprint is added or lost. A designator missing from the board refuses.
- `tools/pcb/place-clearances.ts` writes each `Clearance` as a Rule Area that keeps out footprints and copper on its side, plus the non-plated holes (Ø7.0 axes, standoff holes).
- `make ... pcb-geometry` runs all three.

- [ ] **Step 1:** Write the failing tests:
  - `tests/pcb/board-outline.test.ts: a polygon outline round-trips`;
  - `tests/pcb/resolve-intent-zones.test.ts: a polygon envelope that disagrees with Edge.Cuts refuses`;
  - `tests/pcb/place-anchors.test.ts: every anchor lands exactly, locked; a missing ref refuses`;
  - `tests/circuits/h7-seed-prototype-boards.test.ts: main board geometry holds anchors, clearances and outline`.

  Run them and expect FAIL.
- [ ] **Step 2:** Implement. Run `pcb-geometry` on the three boards, then the tests, and expect PASS.
- [ ] **Step 3:** Full checks. Commit "PCB tooling: polygon outline, anchors and clearance volumes; h7 Seed prototype geometry written".

### Task 7: The intent, rules and policy files, reviewed and approved

**Files:**
- Create: `circuits/h7-seed-prototype/pcb/main/floorplan-intent.json`, `placement-rules.json`, `placement-policy.json` and `route-fab-floor.txt`, in the engine's formats as pt2399-core's are.
- Hung boards: rules and floor only. Their two parts are anchored.

**Requirements:**
- The **intent** places blocks in zones from the signal flow:
  - inputs near the right-wall jacks, outputs near the left;
  - power by the DC jack;
  - the codec's SMD group together;
  - decoupling within the engine's distance of each IC;
  - the Seed and module outline kept clear on the underside.

  Every zone, rule and severity carries a one-line reason. **The 2 mm finger spacing binds** (G314 as renumbered: *"remember that I have fingers ... Use 2mm min spacing"*).
- **Independent review.** A fresh reviewer, never the drafting agent, checks the files against the spec, the anchors and G314, and writes its review to the workspace.
- **Owner approval.** Render the outline, anchors, clearances and intent zones as one picture (`renders/intent.png`). Send it to the owner as its own message with only the question: *"These are the zones the placer will work to on the main board. What is your verdict?"* Record the owner's words verbatim in `circuits/h7-seed-prototype/pcb/main/APPROVAL.md`, with the sha256 of each of the four files. The files bind only once recorded. A changed file invalidates the record.

- [ ] **Step 1:** Draft the files. Run `make ... pcb-resolve` and `pcb-grade` on the anchored, unplaced board. Expected: the grader runs and reports. It may report violations, since nothing is placed yet.
- [ ] **Step 2:** Independent review; the drafter fixes the findings; the reviewer re-reviews.
- [ ] **Step 3:** Render and send to the owner; record the approval. Commit "h7 Seed prototype layout: intent, rules and policy, reviewed and owner-approved".

### Task 8: A committed layout runner in place of the probe scripts

**Interfaces produced:**
- `tools/pcb/run-layout.ts` exports `runLayout(config: PcbBoardConfig, seeds: readonly number[]): LayoutRun[]`. Per seed, it:
  - seeds placement from the anchored board (`place_seed.py`, unlocked parts only);
  - grades;
  - pours GND on B.Cu;
  - routes every net with the fab floor;
  - refills;
  - writes each candidate under `<board-dir>/runs/<seed>/` with a `run.json` manifest: engine commit, argv, sha256 of every input (board, intent, rules, policy, floor, approval record), and each check's result.

  The argv for each operation is the one `build/krt/invocations.json` records. Refuses when the approval record does not match the input files.
- `tools/pcb/render-board.ts` writes the five views the probe made (both coppers, front copper, back copper mirrored, 3D top and bottom). It also writes a **box view**: the board in the box frame with the panel holes, the Seed outline, and every clearance volume drawn over it.
- `make ... pcb-run SEEDS="1 2 3 4"` and `pcb-render`.

- [ ] **Step 1:** Write the failing tests in `tests/pcb/run-layout.test.ts`, on pt2399-core's committed placed fixture:
  - `a run writes a manifest naming every input's sha256`;
  - `a run refuses a stale approval`;
  - `a run refuses when the engine stamp is missing, naming make krt`.

  Run them and expect FAIL.
- [ ] **Step 2:** Implement, porting the logic of `task-10-probe/scripts/run-probe.py` and `render.sh` into TypeScript and recording any argv deviation. Run the tests and expect PASS.
- [ ] **Step 3:** Full checks. Commit "PCB tooling: committed layout runner and renders".

### Task 9: The checks a routed board must pass

**Interfaces produced** (each in `tools/pcb/` with a CLI, and run by `pcb-run` on every candidate):
- `anchors-check.ts`: `anchorsUnmoved(boardPath, anchors): string[]`. The test is `anchors survive the run` (Review Focus 1), with a negative control moved by 0.01 mm.
- `kept-parts-check.ts`: `notFittedKept(boardPath, refs, network): string[]`. The refs are every part not fitted in seed-default plus every part of every Alternative in the population manifest (pot and button at each control position, and the button's pull-up), as the review on issue 36 asked. Each listed part has its footprint, every pad netted and connected by copper, and its courtyard free of other courtyards. The test is `every not-fitted part keeps its footprint, its nets and its courtyard` (Review Focus 4).
- `height-check.ts`: `heightsFit(boardPath, heights, box, clearances): HeightFinding[]`. It covers:
  - each face's room;
  - the 1.6 mm room under each pot body;
  - the lip band and the rim;
  - the Seed seated on its 2.54 insulator, with its bottom-side parts at 1.97, over our board's parts;
  - the Seed's tallest part against the back plate (the spec: *"show the Seed clears the back plate in the box, or say plainly that it does not"*).

  The test is `heights fit their rooms` (Review Focus 5), with a negative control.
- `clearance-check.ts`: no footprint body or copper inside a clearance volume on its side. Its negative control is a resistor placed in the USB-C plug volume.
- `drc.ts` gains a `parity: "kicad" | "model"` option. In `"model"` mode it runs whole-board DRC without `--schematic-parity` and runs `boardAgainstModel` instead (ruling 2). pt2399-core stays on `"kicad"`.

- [ ] **Step 1:** Write the failing tests above, with fixtures under `tests/fixtures/pcb/`. Run them and expect FAIL.
- [ ] **Step 2:** Implement. Run them and expect PASS.
- [ ] **Step 3:** Full checks. Commit "PCB tooling: anchor, kept-part, height and clearance checks; model-parity DRC".

### Task 10: Place, route and show the three boards

- [ ] **Step 1:** `make -C circuits/h7-seed-prototype/pcb/main pcb-run SEEDS="1 2 3 4 5 6 7 8"` (use nohup if it runs past 10 minutes). Then run the same on fsw1 and fsw2, which are anchored, so routing only.
- [ ] **Step 2:** For every candidate, every check from Task 9 runs:
  - DRC errors 0;
  - unconnected 0;
  - model mismatches 0;
  - anchors unmoved;
  - kept parts;
  - heights;
  - clearances.

  A candidate that fails is reported with its numbers and not shown as a layout to judge. If none passes, change the inputs (seeds, or a rule through Task 7's approval path) and re-run. Never edit copper.
- [ ] **Step 3:** Commit the passing candidates under `runs/`, with their renders and manifests.
- [ ] **Step 4:** Show the owner each passing main-board candidate, one message each: the box view first, then the other views, then only the question *"What is your verdict on this layout of the main board?"* Then show the two hung boards together, with *"What is your verdict on these two footswitch boards?"*. Every render is shown; no agent ranks them.
- [ ] **Step 5:** Record the owner's words verbatim in `circuits/h7-seed-prototype/pcb/<board>/APPROVAL.md`, against the candidate's `.kicad_pcb` sha256 and the render sha256s. If the owner asks for changes, they go back through Task 7's inputs or a re-run, never through copper edits. If the owner chooses to hand-edit, as with pt2399-core, the hand-edited board is recorded as the owner's and re-checked by Task 9's checks, which report and do not refuse.
- [ ] **Step 6:** Commit "h7 Seed prototype layout: routed boards and the owner's verdicts".

### Task 11: Gerbers, gated on the recorded approval

**Interfaces produced:**
- `tools/pcb/fab-export.ts` exports `exportFab(config: PcbBoardConfig): FabPackage`. It:
  - compares the board's sha256 with its `APPROVAL.md` record **before** creating anything, and refuses on a mismatch or a missing record;
  - runs every Task 9 check;
  - exports with `kicad-cli pcb export gerbers` (every copper, mask, silk and Edge.Cuts layer), `kicad-cli pcb export drill` (PTH and NPTH Excellon, separate files), and the IPC-D-356 netlist;
  - zips the result to `<board-dir>/fab/<basename>-fab.zip`, with a `MANIFEST.txt` of each file's sha256.

  There is no position file and no BOM: bare boards (spec Non-goals).
- `make ... pcb-fab`.

- [ ] **Step 1:** Write the failing tests in `tests/pcb/fab-export.test.ts`:
  - `refuses a board whose sha256 differs from its approval, creating nothing`;
  - `refuses with no approval record`;
  - `the package lists every layer, both drill files and the netlist`.

  Run them and expect FAIL.
- [ ] **Step 2:** Implement. Run the tests and expect PASS. Export the three approved boards.
- [ ] **Step 3:** Full checks. Commit "h7 Seed prototype: fab packages for the three approved boards".

### Task 12: Assembly notes and the execution record

**Files:**
- Modify: `docs/h7-seed-prototype/bring-up.md`. Add an assembly section:
  - the hung boards' standoffs and shims for the chosen build;
  - the two-wire leads;
  - the lead-trim rule under the pot bodies and the Seed;
  - the Seed's orientation in its sockets (which end the USB-C faces), from Task 3;
  - the USB-C plug and ST-Link access with the back plate off, as the box view shows it.
- Create: `docs/superpowers/plans/2026-12-02-h7-seed-prototype-layout-execution/README.md`, with the ledger, briefs, reports and reviews copied beside it. It says it is not findings, and that decisions.md binds.

- [ ] **Step 1:** Write both, citing each figure's source.
- [ ] **Step 2:** Full checks. Commit "h7 Seed prototype: assembly notes and the layout plan's execution record".
