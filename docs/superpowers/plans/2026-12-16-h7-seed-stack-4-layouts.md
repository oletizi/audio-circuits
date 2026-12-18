# h7 Seed stack plan 4: the board layouts and fab packages

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lay out the seven stack boards and the bus extender, have the owner give a verdict on each, and release a
bare-board gerber package for each approved board. The seven boards are:

- controls;
- power;
- bypass;
- audio in;
- audio out;
- I/O;
- Seed.

Each board is placed and routed by the pinned engine, against criteria the layout agent did not write, on a frame every
board shares. On every board:

- the bus header is in the same place;
- the standoff holes are in the same places;
- every part stays clear of the board behind it.

**Spec:** `docs/superpowers/specs/2026-12-12-h7-seed-stack-design.md` (approved, G348). It covers:

- goals 2-5;
- "The boards, front to back";
- "The bus";
- "Left to the builder", which assigns this plan the header part, the standoff hardware, the board spacing and the
  outline shapes.

**What it rests on:**

- **Plan 1** (`2026-12-12-h7-seed-stack-1-model-and-bus.md`):
  - the ownership file;
  - each board's network (`circuits/h7-seed-stack/boards.ts`);
  - the bus (`circuits/h7-seed-stack/bus.ts`);
  - the extender network.
- **Plan 2** (`2026-12-12-h7-seed-stack-2-schematics.md`): each board's approved pages, which carry the footprints.
- **Plan 3** (`2026-12-16-h7-seed-stack-3-panel.md`, `drafted/h7-seed-stack/panel/RELEASE.md`): the 26 HP panel, the
  panel positions and the USB-C cable constraint (G355).

**The pattern:** the bench board's plan (`2026-12-07-h7-seed-bench-board.md`, Tasks 7-11):

- the board is populated from the approved pages;
- the criteria are drafted, reviewed and owner-approved;
- the pinned engine places and routes;
- the owner gives a verdict on each layout;
- the gerbers are gated on that verdict.

`tools/pcb/` is reused, not copied. Its tools are the size search, `layout-approval.ts`, `fab-export.ts` and the height
and face checks.

## Global Constraints

- **Plan 2's freeze holds.** Both guards run on the index and on each commit, as in plan 3:
  - the freeze check: `bash docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics-execution/freeze-check.sh`;
  - the model diff, against baseline `2cb8598c2690bd60a4c49769d3d8ee1ab2921197` (moved from `8249569b80a89e62960ebda06cca05785ae3c217` by the owner's G367, the commit recording his verdict on the redrawn bus page; the old baseline failed on changes he had approved, G357 and G360): `circuits/h7-seed-stack/*.ts`,
    `drawing`, `footprints.pretty` and `drafted/h7-seed-stack/h7-seed-stack-*` pages. As a command:
    `git diff --cached --quiet 2cb8598c2690bd60a4c49769d3d8ee1ab2921197 -- ':(glob)circuits/h7-seed-stack/*.ts'
    circuits/h7-seed-stack/drawing circuits/h7-seed-stack/footprints.pretty
    ':(glob)drafted/h7-seed-stack/h7-seed-stack-*/*.kicad_sch'`. The `:(glob)` form holds it to what this bullet names:
    without it git's `*` crosses `/`, so the plan 3 form also caught `circuits/h7-seed-stack/layout/` and each board's
    `pcb-board.json`, `APPROVAL.md` and `.kicad_pcb`, which this plan writes by design. Controller ruling, 2026-12-18;
    cost if wrong: a change to a layout module under `layout/` is not caught by this guard (the tests and the approval
    records hold those).

  A task that needs a frozen file changed stops and puts the change to the owner. The relay rename (G351) is the
  precedent: a footprint corrected for the ESQ header, or a part re-chosen for depth or height, changes an approved page,
  and the page goes back to him. The plan 3 panel files are released (`RELEASE.md`), and their test holds them.
- **TypeScript:** no `any`, no `as` (`as const` allowed), no `@ts-ignore`. Relative `.ts` imports. Files under 500
  lines.
- **No fallbacks, no defaults.** A missing input throws, naming what is missing, where to fix it, and why it is not
  defaulted. A skipped check is reported as skipped.
- **TDD, with the red run recorded.** `bun run test` and `bun run typecheck` after every task. `bun run
  test:integration` after any task that touches a board file. Runs over 10 minutes go under `nohup`, are watched for
  output growth, and are resumable.
- **KiCad names are verified on disk** under `defaultFootprintDir(defaultKicadCli())`, never written from memory.
- **Records:**
  - `docs/known-gaps.md` takes owner decisions only, verbatim.
  - Rulings go to `docs/h7-seed-stack/decisions.md`, each labelled as a controller ruling with its cost if wrong.
  - A plan record goes in `docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts-execution/`.
- **Drawings** (`EVALUATING-DRAWINGS.md`):
  - Every render goes to the owner, and the message that carries it carries only the question.
  - Only an electrical fault withholds a render: model disagreement, an ERC error or a DRC error.
  - The forbidden words are never used about a drawing.
- **Criteria are never the producing agent's.** Per board:
  - one agent drafts the intent, the rules, the policy and the fab floor;
  - a second agent reviews them;
  - the owner approves them.

  The agent that runs the layouts is neither of the first two. The frame (Task 1) and the depth table (Task 2) are
  computed from cited data, not chosen. Where a figure is a choice, it is a controller ruling, shown to the owner with
  the criteria.
- **Git:** explicit paths, small commits, push after each, with the session's trailer.

## Review Focus

1. **A board whose header or standoffs are off by a pitch.** Its pads' nets all match, and the stack will not plug
   together. Expected: the cross-board check (Task 7) compares every board's header pad and standoff hole coordinates
   with the frame's, to 0.01. Negative control: one board's header moved one pitch.
2. **A part taller than the gap to the next board.** It collides when the stack is assembled, though every per-board
   check passes. Expected: every board is held to the frame's height limit on both faces (Task 1), including the THT
   leads on its back. Negative control: an electrolytic 1 mm over the limit.
3. **A controls-board footprint not on its panel hole.** Expected: each panel part is anchored at `axisToFootprintPose`
   of the released arrangement and locked; the check recomputes each pose from `arrangement.ts`. Negative control: one
   pot rotated a quarter turn about its pad 1.
4. **A header pin on the wrong net on one board.** Expected: each routed board's header pad nets equal `BUS_PINS`
   through `busPinPlacement`. Negative control: two pins swapped on one board.
5. **The USB-C lead not reaching J19 within its bend.** Expected: J19's pose is accepted only with a sourced bend radius
   and a reach computed from `USB_CABLE`. With no source, the task stops; it does not assume a radius.

## Decisions this plan makes (the owner may reverse any)

1. **One outline for every board**, as the spec allows:
   - height 106.0, the 108 rail aperture less `apertureMargin` 1.0 at each rail;
   - width 129.5, the 26 HP panel's 131.73 less `backEdgeMargin` 1.0 at each side, rounded down to 0.5.

   There is no size search. A board that does not route on it is reported, with what failed. It is not enlarged past
   the panel.
2. **The bus header pose is common to every board.** It is a column (or row) of the two ESQ parts, placed by a program
   at a position that clears every locked controls-board footprint on both faces. On every other board it is locked at
   the same coordinates. If no position clears, the task stops and the clash goes to the owner with figures.
3. **The board pitch.** The distance from one board to the next is the ESQ -14 stackthrough's mated height, read from
   Samtec's drawing and cited. PC/104's 0.6 in (15.24) is the expected figure, to be confirmed, not assumed.
4. **The height limit.**
   - **The figure:** the pitch, less the board thickness 1.6, less the THT lead protrusion of the board behind, less a
     1.0 clearance.
   - **Where it holds:** on the side of every board that faces another board, in any order (spec goal 3).
   - **The Seed board:** it is held to the limit too, because the order is free. If the seated Seed exceeds it, the
     task says so with figures, and the owner decides whether the Seed board must always be last.
5. **Four standoff holes**, `MountingHole_3.2mm_M3`, in the same place on every board, chosen to clear the header and
   the controls board's locked parts.
6. **The controls board's depth** is computed in Task 2 from each panel part's cited body and lead dimensions.
   - If one panel-to-board distance seats every direct part (with spacers where a part's data sheet allows them), that
     is the layout.
   - If not, the task stops and puts the options to the owner with the figures: a re-chosen part, a second controls
     board, or leads in place of board mounting.
7. **Bare boards, through-hole, PCBWay standard fab floor** (as the bench board). No BOM and no position file (G245:
   the boards are hand-built).
8. **The extender** is two small boards, each carrying the header pair and a ribbon connector. The ribbon connector's
   pin count is fixed by the 78 positions. The extender's network gains the ribbon connectors only by an amendment the
   owner approves, since the model is frozen. Its layout is the last one, after the seven boards.

## Tasks

### Task 1: The stack frame

**Files:**
- Create: `circuits/h7-seed-stack/layout/frame.ts`, `tests/circuits/h7-seed-stack-frame.test.ts`.
- Modify: `docs/h7-seed-stack/panel/sources/README.md`, adding Samtec's ESQ drawing and the stack height source.

**Produces:**
- `STACK_FRAME`:
  - `outline {width, height}`;
  - `pitch`, the board-to-board distance;
  - `heightLimit {front, back}`;
  - `busHeaderPose`, the two parts' footprint poses;
  - `standoffs` (four centres);
  - `leadProtrusion`.

  Each figure is cited, derived, or a ruling named as one.
- The ESQ hole size, checked against the stand-in footprint
  (`Connector_PinSocket_2.54mm:PinSocket_2x20_P2.54mm_Vertical`). If the hole differs, the task stops: the footprint
  change goes to the owner (Global Constraints).
- The F-212 current note in CR-STACK-BUS ("ESW mated with TSW") is checked against the ESQ drawing, and the finding is
  recorded.

- [x] **Step 1:** Fetch and save Samtec's ESQ -14 drawing. Record the mated stack height and the hole size it states,
  with the words read.
- [x] **Step 2:** Write the failing tests:
  - the outline lies inside the case's rail aperture and the panel width, with the margins;
  - the pitch equals the cited stack height;
  - the height limit is derived from the stated parts;
  - the header and standoff holes lie inside the outline, with the fab floor's edge clearance.

  The pose that clears the controls board comes in Task 4, so it is a stub here and refused until then. Run the tests and
  expect FAIL. Implement, and expect PASS.
- [x] **Step 3:** Record decisions 1, 3, 4 and 5 in `decisions.md`. Commit and push.

*Done.*
- **The figures:** outline 129.5 x 106, standoff 16.0, pitch 17.6 (tail seated 5.64), height limit 13.0 (corrected to 13.6 in Task 3: the project's 1.4 lead trim). The stand-in
  footprints' 1.0 holes clear the ESQ tail.
- **Deviation:** the standoff holes move to Task 4 with the header pose, since both must clear the controls board's
  locked parts.
- **The red run:** none is recorded; the module came first.

### Task 2: The controls board's depth

**Files:**
- Create: `circuits/h7-seed-stack/layout/controls-depth.ts`, `tests/circuits/h7-seed-stack-controls-depth.test.ts`.

For each direct item in `PANEL_INVENTORY`, the task records, from the part fronts and each data sheet:

- the distance from the panel's back face to where its legs can be soldered: the least and the most;
- whether the part takes a spacer, a raised mounting or extended legs, with the data sheet's words.

`seatingRange(items)` intersects the ranges. If the intersection is not empty, it gives the panel-to-board distance and
the standoff length, and with it the spacer for each part that needs one. If it is empty, it names the parts that do not
overlap.

- [x] **Step 1:** Write the failing tests:
  - every direct item has a cited range;
  - the intersection of synthetic ranges, including an empty one, which names the parts;
  - the real outcome is computed, not typed.

  Implement.
- [x] **Step 2:**
  - **If the intersection is not empty:** record the distance and the standoffs in `decisions.md` (it closes "OPEN for
    the controls-board layout"). Commit and push.
  - **If it is empty:** stop. Put the parts and figures to the owner with the options in decision 6, and record his
    answer verbatim in `docs/known-gaps.md` before any controls-board task goes on. The other six boards do not wait.

*Done; stopped for the owner.*

- **The figures** (in `decisions.md`, "Controls board depth, computed"): the pots and DC jack seat at 8.4-8.5 behind the
  panel, and the 1/4 in jacks and buttons at about 24. No one distance seats them all.
- **The owner, G356:** *"stop screwing around with the control board. we'll deal with it later. I don't care about it
  yet"*.

**Amendment (G356).** Tasks 3-7 cover the six module boards: power, bypass, audio in, audio out, I/O and Seed. The
controls board is set aside:

- **Its parts:** Task 4's controls-board anchors and J19 are not done.
- **The header and standoffs:** their poses are chosen for the six boards alone.
- **Cross-board checks:** Task 7 runs over six boards.

When the owner takes the controls board up again, it is laid out around the shared header and standoffs, or those move
on all six boards and the six go back to him.

### Task 3: The eight boards populated from their pages

**Files:** per board under `drafted/h7-seed-stack/h7-seed-stack-<board>/`, as the bench board's Task 7:

- `<board>.kicad_pcb`, populated by `make pcb-update` from the approved pages;
- the project's fab standard and net classes;
- `fp-lib-table`;
- `pcb-board.json`;
- `Makefile`;
- `model-partition.json`.

Plus `circuits/h7-seed-stack/layout/heights.ts`, with every footprint's height on both faces, each with its source.

- [x] **Step 1:** Write the failing tests, one per board:
  - the board agrees with its model (`boardAgainstModel`);
  - DRC parity with the schematic (unrouted);
  - the fab standard holds;
  - every footprint has a sourced height.
- [x] **Step 2:** Populate the boards. Expect PASS.
- [x] **Step 3:** The height census: each part's height against the frame's limit, per board and face. A part over the
  limit is reported with its figure, and nothing is changed by the census. Re-choosing a part, or laying it down where
  its footprint allows, goes to the owner under the freeze. Commit and push.

*Done for the six module boards (G356); stopped at Step 3 for the owner.*

- **Populated.** Each board is populated from its pages: no model finding, schematic parity clean, the fab standard
  holding, and every footprint with a sourced height (`integration/circuits/h7-seed-stack-boards-populated.test.ts`,
  42 tests).
- **Project file.** Each `.kicad_pro` gains the board's settings after the owner's verdict, recorded in each RECORD, and
  the replays reach every sha256.
- **The census** (`integration/circuits/h7-seed-stack-heights.test.ts`) finds four parts over the 13.6 limit:
  - audio in C12 and C17 (KEMET C326, 15.49);
  - power U2 (LM2940 TO-220 standing, 17.01);
  - io C87 (12.5 mm 2 kV disc, 16.8).
- **Deviation:** the frame's lead trim is corrected from 2.0 to the project's 1.4 (CR-SEED-LEAD-TRIM), which raises the
  limit from 13.0 to 13.6.
- **The red run:** none is recorded; the boards and modules came before their tests.

### Task 4: Anchors

**Files:** `circuits/h7-seed-stack/layout/anchors.ts`, `board-geometry.ts`, and their tests.

- **Controls board:**
  - every direct panel item is placed at `axisToFootprintPose(part.axis.at, centre, rotation)` from `arrangement.ts` and
    locked;
  - the header pose is found clear of them (decision 2), and the frame's stub is filled from it;
  - the standoffs are placed clear (decision 5).
- **J19 (USB4085):**
  - The task first finds a bend radius for the NAUSBC-5G-FL10 lead: Neutrik's data sheet, or the USB Type-C cable
    specification for its cable class, cited.
  - With a radius, J19's pose is one where the plug reaches within 100 of lead from the lead's start, 29.4 behind the
    panel face, with no bend tighter than the radius. A test computes the reach for the chosen pose.
  - Without a radius, the task stops and asks the owner, under Review Focus 5.
- **Every board:** the header and standoffs are locked at the frame's poses, on the face the stack order needs. The
  controls board takes the header on its back. Every other board takes the ESQ's socket on the front and its tails out
  of the back.

- [x] **Step 1:** Write the failing tests:
  - each pose recomputed from `arrangement.ts`;
  - the quarter-turn negative control (Review Focus 3);
  - the header clear of every locked footprint on both faces;
  - J19's reach and bend;
  - every board's header and standoffs at the frame's coordinates.

  Implement, then `make pcb-geometry` per board. Expect PASS.
- [x] **Step 2:** Record the rulings. Commit and push.

*Done for the six module boards (G356). The controls board's anchors and J19 are not done.*

- **The rulings** are in `decisions.md`, "Anchors":
  - the header along the top edge, the two ESQ parts 21 columns apart;
  - the four M3 holes at the corners, 5.0 in.
- **Every board carries the same geometry,** written by `make pcb-geometry` from `layout/board-geometry.ts`.
  `integration/circuits/h7-seed-stack-anchors.test.ts` reads each committed board back: every header pad lands on the
  frame's point to 0.01.
- **Negative controls:** a part moved a pitch, a part turned a half turn, and J38 moved a pitch on a committed board.
  Each fails.
- **The red run:** none is recorded; the modules came before their tests.

### Task 5: Criteria per board, reviewed and owner-approved

**Who:**
- **Drafter:** one agent drafts each board's `floorplan-intent.json`, and one shared `placement-rules.json`,
  `placement-policy.json` and `route-fab-floor.txt`. The shared files hold the bench board's fab floor, with the stack's
  differences each stated.
- **Reviewer:** a second agent reviews every file.
- **Owner:** approves.

Neither agent runs the layouts.

**What the draft must cover** (the reviewer checks each):

- **Audio:**
  - audio parts sit near the header's audio pins (columns 1-16 in `bus.ts`), away from the switching lines;
  - each stage's decoupling is within the engine's distance of its IC.
- **Each board's own parts:**
  - the power board's regulators and their heat;
  - the bypass board's relay drivers;
  - the I/O board's MIDI opto and its USB data pair routed as a pair.
- **Seed board:** the Seed's USB reachable from behind (spec), with the bench board's Seed volumes carried over and
  cited.
- **Heights and spacing:** the height limit as a hard rule; the 2 mm finger spacing (G315); test points as the bench
  board's CR-BENCH-TEST-POINTS, where the model has them.
- **Reasons:** every zone, rule and severity carries a one-line reason.

- [ ] **Step 1:** Draft, then resolve and grade on each anchored, unplaced board.
- [ ] **Step 2:** Review. The drafter answers every finding, and the reviewer re-checks until none is open.
- [ ] **Step 3:** Render each board's outline, anchors, header, standoffs and zones (`renders/intent.png`). Send the
  renders in one message carrying only: *"These are the zones the placer will work to on each stack board, with the
  header, standoffs and panel parts where they will sit. What is your verdict on each?"* Record his words in each
  board's `APPROVAL.md`, with the sha256 of each file. Commit and push.

### Task 6: Place, route, and the owner's verdict per board

- [ ] **Step 1:** Per board, `pcb-run SEEDS="1 2 3 4"` under nohup. A candidate is shown only when every check passes:
  - DRC errors 0;
  - unconnected 0;
  - model mismatches 0;
  - anchors unmoved;
  - kept parts;
  - heights within the frame's limit;
  - volumes;
  - faces;
  - the policy.

  A board with no passing candidate is reported with its numbers. Copper is never hand-edited.
- [ ] **Step 2:** For each board, send each passing candidate's renders, one message each, carrying only *"What is your
  verdict on this layout of the <board> board?"* Record his words in `LAYOUT-APPROVAL.md` against the input set,
  `run.json` and each render's sha256. A change he asks for goes back through Task 5, or to a re-run.
- [ ] **Step 3:** Commit and push per board.

### Task 7: Cross-board checks

**Files:** `tools/stack/stack-check.ts`, `integration/circuits/h7-seed-stack-boards.test.ts`.

On the seven routed boards:

- every header pad's net equals `BUS_PINS`;
- the header and standoff coordinates equal the frame's, to 0.01;
- every board's tallest part on each face is within the limit;
- the controls board's panel parts are at their panel poses;
- the stack's total depth behind the panel is computed and stated against the case's depth.

The negative controls are Review Focus 1-4, each made on a copy of one board, and each must fail.

- [ ] **Step 1:** Write the tests and expect FAIL on the controls. Implement. Expect PASS on the routed boards. Commit
  and push.

### Task 8: The extender

- [ ] **Step 1:** Put decision 8's amendment to the owner: the ribbon connectors added to `busExtender()`, as a model
  change under the freeze. Nothing is laid out until he answers.
- [ ] **Step 2:** On his answer:
  - draw its page, which goes to the owner as plan 2 did;
  - lay it out through Tasks 3-6's steps, on its own outline;
  - add it to Task 7's header check.

### Task 9: Fab packages, gated per board

- [ ] **Step 1:** Run `make pcb-fab` per approved board. The run refuses any board whose bytes differ from its approval.
  Each package holds the gerbers, the PTH and NPTH drill files, the IPC-D-356 netlist and `MANIFEST.txt`, with each
  file's sha256 and the board's size. Test: a board edited after approval is refused, with nothing written.
- [ ] **Step 2:** Commit and push.

### Task 10: Release record and close

- [ ] **Step 1:** `drafted/h7-seed-stack/RELEASE-BOARDS.md` binds every approved board, its approval and its fab
  package by sha256, and a test recomputes them. It names what plan 5 (the rig) reads: the frame, the header pose and
  each board's test points.
- [ ] **Step 2:** `decisions.md` gains a "Boards" section. Both tiers pass, with the baseline skip counts. Both guards
  exit 0. Commit the plan's execution record. Commit and push.
