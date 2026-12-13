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
  - board keep-outs, and height and 3D volume checks;
  - enforcement of the approved placement policy;
  - a committed place/route runner in place of the probe scripts;
  - a gerber export gated on a recorded owner approval.
- **The geometry.** Layout B's positions, the box, and the Seed's measured geometry go in as checked data with citations.

**Tech Stack:**
- TypeScript on Bun (`bun test`, `bun run typecheck`);
- KiCad 10.0.5 (`kicad-cli`, its bundled Python `pcbnew`);
- KiCadRoutingTools pinned by `krt.pin` (commit `749cfa83`);
- OpenCascade (`cadquery-ocp`) for reading STEP models in measurement scripts only.

**Spec:** `docs/superpowers/specs/2026-12-01-h7-seed-tht-prototype-design.md` ("The layout", and "The board" for the Seed and USB requirements). This is plan 2 of 2. Plan 1 (`docs/superpowers/plans/2026-12-01-h7-seed-prototype-schematic.md`) delivered the model and the owner-approved pages; its execution record is in `docs/superpowers/plans/2026-12-01-h7-seed-prototype-schematic-execution/`.

**Revised for the layout-plan review on issue 36** (https://github.com/oletizi/audio-circuits/issues/36, reviewing `ca3adb6c`): board keep-outs are separated from 3D volumes; alternatives are checked as alternatives; the placement policy is enforced on the final routed board; the model check covers footprint identity, pad inventory and NC pads; approval and export bind the full input set; the Seed's seated height comes from the socket bore.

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
3. **A part whose pads lose their nets, or whose footprint is swapped.** A multi-pad SMD footprint (an exposed pad, two pads sharing a number) gets a net on only its first pad; or a part carries another footprint whose remaining pads happen to match; or an intentional NC pad is given a net. Expected: the model-level check fails. Test in Task 5: `every pad of every part carries the model's net`, with a fixture footprint that has two pads numbered alike, and the identity and NC controls listed there.
4. **A not-fitted part left unrouted or squeezed.** Its pads stay unconnected, or it loses its reserved body space. Expected: the kept-parts check fails. Test in Task 9: `every not-fitted part keeps its footprint, its nets and its reserved space`.
5. **A tall part under a pot body or past the back plate.** Expected: the height check fails, naming the part, the region and both figures. Test in Task 9: `heights fit their rooms`, with a negative control that lists a 12 mm electrolytic under POS1.
6. **A candidate that passes DRC but breaks the approved placement policy** (a decoupling cap too far from its IC, a part outside its zone, two parts closer than the 2 mm finger spacing). Expected: acceptance and export refuse it. Test in Task 9: `a DRC-clean policy violation is refused`.
7. **A rules or criteria file edited after approval while the board bytes stay the same.** Expected: export refuses and writes nothing. Test in Task 11.

---

## Rulings this plan rests on

Each ruling is labelled "Controller ruling (the owner may override)" and is recorded in `docs/h7-seed-prototype/decisions.md` by the task that implements it.

1. **The tooling comes in by merge, not by port.** `git merge origin/feature/pt2399-core` keeps the tooling's tests unmodified as evidence that the code is the same code. It also keeps the history and the probe evidence its spec cites by path. A trial merge, in the tooling survey, conflicts in two documents and leaves three test call sites short of `blocks`.
   Cost: about 250 files of probe evidence come with it.
2. **Three boards from one model.** The main board and two hung footswitch boards are separate KiCad projects, populated from the model through a partition file that names each board's parts. Every model part is on exactly one board. The two-wire lead between a header pair is not a board part.
   - Each board's connectivity is checked against the model restricted to its parts. This model-level check takes the place of KiCad's schematic parity, which needs one board per schematic, and the approved pages are one hierarchical schematic.
   - Cost: KiCad's own parity check does not run on these boards. The model-level check compares against the canonical model directly.
3. **Not-fitted parts are data, not schematic attributes.** The list comes from the population manifest's Seed-default configuration. No page gains a `dnp` field.
4. **The board takes our own module's outline.** Underside part bodies, other than the Seed sockets J1 and J2, stay out of the 55 × 55 module outline at its layout B position (spec "The audio paths": *"with it fitted this path is silent"*). This restricts bodies, not copper: the sockets' pads and the routing to them sit inside the outline by design.
   Cost: underside area. The owner may release it.
5. **MIDI and USB-C on the rear wall, on the top face.** In front of the module outline the underside has 9.7 mm of depth, and an SJ1-3523N is 14.0 deep. So the two TRS jacks and the USB-C receptacle sit on the top face, between the pot columns, with their mouths at the rear wall. Their order and spacing are ruled in Task 4 and shown to the owner in the renders.
6. **The Seed's geometry is Electrosmith's Rev7 model wherever it and a photo differ** (`seed-measurements.md`). The plug clearances are the USB Type-C specification's largest plug body and a 10-pin 1.27 mm cable connector's body, each from a fetched document.
7. **The box is the design's.** Plan sizes, depths and boss positions come from O-17 and R-62 (on F-5). Only the 2.25 mm wall thickness comes from the Hammond 1590BBS model.
8. **The routed board's fab rules are the merged PCBWay standard.** Its surface-mount rows (solder-mask web, pad-to-pad) come from PCBWay's published capabilities, fetched and cited. These are bare boards with no assembly.

## Amendment: the owner places the Seed by hand

The owner, 2026-12-02, after the USB-C access drawings and the 3D model: *"Here's what we should do: if and when there is a suitable schematic for the pedal, start a pcb layout placing ONLY the fixed components that have a physical interface with the enclosure. Then I will place the daisy seed by hand."* Before that, on the module: *"our module's socket can be moved, right. We haven't done a pcb layout for it yet, so the socket placement is based on nothing but what seemed easiest to you when you first started the design."*

The approved plan-1 pages are the schematic. This amendment overrides the tasks below where they disagree:

- **Anchors are the enclosure-interface parts only:** the jacks, pots and buttons, LEDs, relays, the rear-wall USB-C and MIDI jacks, the footswitch boards and their holes. **J1 and J2 (the Seed sockets) are not anchors.** Task 3's data keeps the Seed's geometry and `SEED_SEATED`, but J1/J2's pose is no longer layout B's.
- **Ruling 4 is withdrawn** (controller ruling, the owner may override). With the owner placing the Seed, no 55 × 55 module outline is reserved. The module-outline volume is removed.
- **Task 6 ends in a hand-off.** It writes the outlines and locks the anchors, and leaves every other part unplaced. The owner then places J1 and J2 by hand in KiCad.
- **Task 6b (new): read back the owner's placement.** J1's and J2's poses are read from the board the owner returns, checked to form a valid pair (rows 15.24 apart, pin 1 to pin 1 as the contract numbers them, under CR-SEED-SEED-HANDEDNESS), and committed as owner anchors. The Seed-dependent volumes (USB-C plug, debug cable, the Seed's own body and bottom parts) are then computed from that pose, not from layout B. The volume and height checks of Task 9 use them.
- **Tasks 7 onward run after Task 6b.** The placer places only the parts that are neither anchors nor owner-placed.

## Amendment 2: KiCad's schematic-to-board link is kept; one snap-off board

The owner, 2026-12-02:
- *"Ok, well... by breaking the link between the schematic and the pcb, we lose all of kicad's capabilities. That's stupid. We can drive the schematic from the circuit model and drive the pcb from the schematic AND the circuit model."*
- *"I know kicad can handle perforated boards that snap off--I'm pretty sure it's cheaper to do it that way."*
- Asked whether to write the footprints into the 13 pages (which re-opens their verdicts) or leave the pages unchanged: *"footprints written into the schematic"*.

The investigation behind this is in the execution record (`kicad-link-report.md`).

**Ruling 2 is reversed by the owner.** It overrides the tasks above and below where they disagree.

- **Task 6c (new): footprints into the pages.**
  - The model's footprint assignment is written into the Footprint field of every placed symbol on the 13 drafted pages. Nothing else on a page changes. A script driven by the model does it, and it is committed under `drafted/h7-seed-prototype/h7-seed-prototype/repair/`, with `REPLAY.md` extended so a replay reaches the new sha256 of each page (TOOLING.md step 5.5).
  - The renders are regenerated and compared with the approved ones.
  - Each page goes back to the owner with its render and only the question about its verdict. RECORD.md and `docs/schematic/verdicts.md` bind the new sha256s only after the owner's words are recorded.
  - Global constraint "No committed `.kicad_sch` page changes" is lifted for the Footprint field only.
- **Task 6d (new): one linked board.**
  - The board becomes `h7-seed-prototype.kicad_pcb` beside the schematic project in `drafted/h7-seed-prototype/h7-seed-prototype/`. It holds the main board and both footswitch boards, joined by mouse-bite tabs to PCBWay's published rules (1.6 gap, 0.55–0.6 holes, 5–6 per tab, tabs at least 2 wide).
  - It is populated from the schematic's netlist with the schematic's footprints. `boardAgainstModel` stays as a second check. DRC runs with `--schematic-parity`.
  - The three separate board directories and their partitions are deleted, because supersede means delete. Their tooling (outline, anchors, keep-outs) is reused: the hung boards' anchors are given in the panel's frame with a stated transform to where they hang in the box.
  - The standoff holes become NPTH `MountingHole_3.2mm_M3_Washer7.0mm` footprints (`pcbway-fab-rules.md:36`).
  - The courtyard overlaps between locked anchors are identified and ruled on.
  - The hand-off to the owner (Task 6's HAND-PLACEMENT.md) is made on this board.
- **J13/J15: controller ruling, the owner may override.** The 1×2 header on each hung board (8.38 tall) does not fit the 6.5 gap in build B. The two-wire lead is soldered instead: J13 and J15 take KiCad's `Connector_Wire` solder-wire footprint, the size chosen in Task 6c and verified on disk. It is assigned in the model's footprints, so it reaches the pages with the other footprints. The main-board ends J12/J14 keep their headers.
  - Cost: the hung board's lead cannot be unplugged.
- Task 6b then reads the owner's J1/J2 placement from this board. Tasks 7 onward work on this one board.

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
- **The z frame**, used by every height and volume in this plan: z = 0 at the main board's top face, positive up toward the panel, so the underside is z = −1.6 and the back plate's centre face is lower still. `BOX` states each room in this frame.
- `layout/seed.ts` exports `SEED`: the Rev7 geometry from `seed-measurements.md` (outline, pin grid, USB-C body, debug header, bottom-side parts, insulator 2.54, pins 8.04). It also exports:
  - `seedPinPosition(contractPin: number): { x: number; y: number }` in the box frame;
  - `SEED_SEATED`: the Seed's z transform, derived from the selected socket's bore, not from the insulator sitting flush. The Mill-Max 801-43-020-10-012000 is 4.19 tall with a 3.71 bore (`mechanical-and-controls.md:216`). The Seed's exposed post is 8.04 − 2.54 = 5.50, longer than the bore, so it bottoms and holds the insulator 5.50 − 3.71 = 1.79 proud of the socket. The Seed's PCB bottom is then 4.19 − 3.71 + 8.04 = 8.52 below the main board's underside (z = −10.12), against 6.73 for flush seating. The USB-C, debug-header and bottom-side-part volumes and the back-plate check all use this transform. The mate is still confirmed at assembly (bring-up, MODULE-SOCKET-MATE).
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
  - `every anchored designator exists in DESIGNATORS and is on the physical board, or is a footswitch axis`. It does not require every anchor to be fitted: RV5-RV10 and SW1-SW6 are mutually exclusive pairs, and a valid build fits one of each;
  - `SEED_SEATED puts the Seed's PCB bottom 8.52 below the underside`, derived from the bore figures, with a control that a post shorter than the bore would seat flush;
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
- `layout/clearances.ts` exports two kinds of rule, because a flat keep-out cannot say what a height-limited volume means:
  - `BOARD_KEEPOUTS: readonly BoardKeepout[]`, where `interface BoardKeepout { name: string; polygon: readonly {x: number; y: number}[]; layers: readonly ("F.Cu" | "B.Cu" | "F.Courtyard" | "B.Courtyard")[]; forbids: readonly ("copper" | "footprints" | "vias")[]; source: string }`. These are board-plane exclusions, written onto the board as Rule Areas, used only where copper or a footprint actually conflicts. The entries: the Ø7.0 footswitch-axis holes and the standoff holes, each with its copper clearance.
  - `VOLUMES: readonly MechanicalVolume[]`, where `interface MechanicalVolume { name: string; polygon: readonly {x: number; y: number}[]; zMin: number; zMax: number; permits: readonly string[]; source: string }`, in the z frame of Task 3. A volume forbids part bodies that intersect it in three dimensions, except the designators in `permits`. It says nothing about copper. The entries:
    - the module outline on the underside, from the underside down to the back plate, permitting J1 and J2 (ruling 4);
    - the USB Type-C plug body in front of the Seed's USB-C socket (largest per the USB Type-C specification), at its height under `SEED_SEATED`;
    - the 10-pin 1.27 mm cable connector over the debug header, likewise;
    - the footswitch collar keep-outs (MC:396), at the collar's height.
- Rear-wall anchors for the USB4085 and the two SJ1-3523N, added to `ANCHORS` (ruling 5). The order and spacing ruled here, citing the full design's hint (LCF:69) that USB-C sits near pins 36/37.

**Rulings recorded in decisions.md:**
- the NMJ6HCD2's rear extent against the Neutrik drawing, and, if it reaches POS1's or POS3's pot pins, what moves (a jack moving is the owner's call, raised with a drawing);
- the footswitch stack-up reworked for the B3F-1000's force, travel, plunger and rating (MC §5 rules 1 and 2, the windows, build A against build B; geometry survey §5);
- a through-hole standoff part and its hole positions for the hung boards, with its screw head checked against the collar keep-out;
- the lead-trim rule for underside THT leads under a pot body (extends EC-LEAD-TRIM and FIG-SOCKET-TAILS).

- [ ] **Step 1:** Write the failing tests in `tests/circuits/h7-seed-prototype-mech.test.ts`:
  - `every fitted footprint has a height`;
  - `every keep-out and volume cites a fetched source`;
  - `every volume's z range lies in the Task 3 frame and inside the box`;
  - `rear-wall parts sit between the relays and clear the pot bodies`;
  - `the footswitch rest gap lies inside the reworked window for the chosen build`.

  Run them and expect FAIL.
- [ ] **Step 2:** Fetch the documents, write the data and the rulings, and implement. Run the tests and expect PASS.
- [ ] **Step 3:** Full checks. Commit "h7 Seed prototype layout: part heights, keep-outs and volumes, rear-wall positions, footswitch stack-up".

### Task 5: Three boards populated from the model, every pad netted

**Interfaces produced:**
- `circuits/h7-seed-prototype/layout/partition.ts` exports `BOARD_PARTITION: Readonly<Record<"main" | "fsw1" | "fsw2", readonly string[]>>`, keyed by designator. `fsw1` holds SW7 and J13, and `fsw2` holds SW8 and J15.
- `tools/pcb/update-from-model.ts` exports `modelBoardInstructions(network: Network, designators: Readonly<Record<string, string>>, refs: readonly string[]): UpdateInstructions`. It produces the same instruction JSON that `update-from-schematic.ts` feeds to `update-from-schematic.py`: footprints from the model's `withFootprints` assignments, and nets from the model.
- `tools/pcb/board-model-check.ts` exports `boardAgainstModel(boardPath: string, network: Network, designators, refs): ModelCheck`, where `interface ModelCheck { missingParts: string[]; extraParts: string[]; footprintMismatches: { ref: string; board: string; model: string }[]; missingPads: { ref: string; pad: string }[]; extraPads: { ref: string; pad: string }[]; padNetMismatches: { ref: string; pad: string; board: string; model: string }[]; ncConnected: { ref: string; pad: string; net: string }[] }`. It covers fitted, not-fitted and alternative parts alike:
  - the footprint identity (library and name) against the model's `withFootprints` assignment;
  - a two-way pad inventory against the footprint file on disk, counting every pad, including repeated numbers;
  - the net of every numbered pad. A pin the model leaves NC (for example the PCM3060's ZEROL/ZEROR) must have its pad present and on no net;
  - mechanical pads are excused only when unnumbered or listed by name in the footprint's own entry in `lib/kicad/footprint-pads.ts`, never by a blanket rule.
- `tools/pcb/update-from-schematic.py`: assigns the net to **every** pad whose number matches the pin (line 68), not only the first.
- Board projects under `circuits/h7-seed-prototype/pcb/{main,fsw1,fsw2}/`, each holding:
  - `.kicad_pro` with the fab standard and net classes (power nets in `Power`);
  - `fp-lib-table` naming `h7_seed_prototype`;
  - `pcb-board.json`;
  - an empty `.kicad_pcb`, populated by this task.
- `make -C circuits/h7-seed-prototype/pcb/<board> pcb-populate`.

- [ ] **Step 1:** Write the failing tests:
  - `tests/pcb/board-model-check.test.ts`: `every pad of every part carries the model's net` (Review Focus 3), on a fixture footprint with two pads numbered alike, one of which the old `FindPadByNumber` path leaves unnetted. Negative controls, each of which must be reported:
    - a wrong footprint on a ref whose remaining pad nets still match;
    - an expected pad deleted;
    - one of two repeated-number pads on the wrong net;
    - an NC pad given a net;
    - each on a fitted part and on a not-fitted part;
  - `tests/circuits/h7-seed-prototype-boards.test.ts`:
    - `the partition covers every model part exactly once`;
    - `each populated board agrees with the model restricted to its refs` (empty mismatch lists);
    - `every not-fitted part of seed-default is on the main board`;
    - `the fab standard holds on each .kicad_pro`.

  Run them and expect FAIL.
- [ ] **Step 2:** Implement, and populate the three boards. Run the tests and expect PASS.
- [ ] **Step 3:** Full checks. Commit "h7 Seed prototype layout: three boards populated from the model; every pad netted".

### Task 6: Outline, anchors and keep-outs written onto the boards

**Interfaces produced:**
- `tools/pcb/board-outline.ts` gains `--write-polygon <json>`, which writes an Edge.Cuts polygon (`gr_poly`) from a closed point list.
- `tools/pcb/resolve-intent-zones.ts` accepts a polygon outline:
  - zones resolve against the polygon's bounding box, and the resolver says so in its output;
  - a declared `envelope.polygon` must equal the board's Edge.Cuts to 0.001, or it refuses.
- `tools/pcb/place-anchors.ts` exports `placeAnchors(boardPath: string, anchors: readonly Anchor[]): void`. It writes each anchored footprint at its pose, locked, on its side, with `footprint-accounting.ts` proving no footprint is added or lost. A designator missing from the board refuses.
- `tools/pcb/place-keepouts.ts` writes each `BoardKeepout` as a Rule Area forbidding exactly what it names, on exactly its layers, plus the non-plated holes (Ø7.0 axes, standoff holes). `MechanicalVolume`s are not written as Rule Areas: they are checked in three dimensions by Task 9, and drawn on the box view.
- `make ... pcb-geometry` runs all three.

- [ ] **Step 1:** Write the failing tests:
  - `tests/pcb/board-outline.test.ts: a polygon outline round-trips`;
  - `tests/pcb/resolve-intent-zones.test.ts: a polygon envelope that disagrees with Edge.Cuts refuses`;
  - `tests/pcb/place-anchors.test.ts: every anchor lands exactly, locked; a missing ref refuses`;
  - `tests/circuits/h7-seed-prototype-boards.test.ts: main board geometry holds anchors, keep-outs and outline`, and `no Rule Area covers the module outline` (the sockets and their routing must be free to sit there).

  Run them and expect FAIL.
- [ ] **Step 2:** Implement. Run `pcb-geometry` on the three boards, then the tests, and expect PASS.
- [ ] **Step 3:** Full checks. Commit "PCB tooling: polygon outline, anchors and board keep-outs; h7 Seed prototype geometry written".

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

  Every zone, rule and severity carries a one-line reason. **The 2 mm finger spacing binds** (G315 after Task 1's renumbering; G314 on the tooling branch: *"remember that I have fingers ... Use 2mm min spacing"*).
- The **policy** states its own pass/fail predicate: which grader findings, at which severity, reject a candidate. It is part of the file the reviewer checks and the owner approves, so the predicate is never the implementer's choice. The imported policy says *"Nothing here is enforced by code yet"*; Task 9 adds the enforcement.
- **Independent review.** A fresh reviewer, never the drafting agent, checks the files against the spec, the anchors and G315, and writes its review to the workspace.
- **Owner approval.** Render the outline, anchors, keep-outs, volumes and intent zones as one picture (`renders/intent.png`). Send it to the owner as its own message with only the question: *"These are the zones the placer will work to on the main board. What is your verdict?"* Record the owner's words verbatim in `circuits/h7-seed-prototype/pcb/main/APPROVAL.md`, with the sha256 of each of the four files. The files bind only once recorded. A changed file invalidates the record.

- [ ] **Step 1:** Draft the files. Run `make ... pcb-resolve` and `pcb-grade` on the anchored, unplaced board. Expected: the grader runs and reports. It may report violations, since nothing is placed yet.
- [ ] **Step 2:** Independent review; the drafter fixes the findings; the reviewer re-reviews.
- [ ] **Step 3:** Render and send to the owner; record the approval. Commit "h7 Seed prototype layout: intent, rules and policy, reviewed and owner-approved".

### Task 8: A committed layout runner in place of the probe scripts

**Interfaces produced:**
- `tools/pcb/run-layout.ts` exports `runLayout(config: PcbBoardConfig, seeds: readonly number[]): LayoutRun[]`. Per seed, it:
  - seeds placement from the anchored board (`place_seed.py`, unlocked parts only);
  - grades the placement (an early report; it decides nothing);
  - pours GND on B.Cu;
  - routes every net with the fab floor;
  - refills;
  - writes each candidate under `<board-dir>/runs/<seed>/` with a `run.json` manifest: engine commit, argv, the input set's sha256s (see `inputSet` below), and each Task 9 check's result on the **final routed board**, the policy check among them.

  The argv for each operation is the one `build/krt/invocations.json` records. Refuses when the Task 7 approval record does not match the input files.
- `tools/pcb/input-set.ts` exports `inputSet(config: PcbBoardConfig): InputSet`, a map from each input's role to its path and sha256. The roles: the model partition (a canonical serialisation of the model restricted to the board's refs, with their footprint assignments), the `.kicad_pro`, any `.kicad_dru`, the fab floor, the intent, rules and policy, the anchors, keep-outs, volumes, heights and box data, and the population manifest. The candidate's `.kicad_pcb` is added once it exists. Task 10's approval binds to it and Task 11 compares against it.
- `tools/pcb/render-board.ts` writes the five views the probe made (both coppers, front copper, back copper mirrored, 3D top and bottom). It also writes a **box view**: the board in the box frame with the panel holes, the Seed outline, every keep-out, and every volume drawn over it with its z range labelled.
- `make ... pcb-run SEEDS="1 2 3 4"` and `pcb-render`.

- [ ] **Step 1:** Write the failing tests in `tests/pcb/run-layout.test.ts`, on pt2399-core's committed placed fixture:
  - `a run writes a manifest naming every input's sha256`, which asserts every role of `inputSet` is present;
  - `a run refuses a stale approval`;
  - `a run refuses when the engine stamp is missing, naming make krt`.

  Run them and expect FAIL.
- [ ] **Step 2:** Implement, porting the logic of `task-10-probe/scripts/run-probe.py` and `render.sh` into TypeScript and recording any argv deviation. Run the tests and expect PASS.
- [ ] **Step 3:** Full checks. Commit "PCB tooling: committed layout runner and renders".

### Task 9: The checks a routed board must pass

**Interfaces produced** (each in `tools/pcb/` with a CLI, and run by `pcb-run` on every candidate):
- `anchors-check.ts`: `anchorsUnmoved(boardPath, anchors): string[]`. The test is `anchors survive the run` (Review Focus 1), with a negative control moved by 0.01 mm.
- `kept-parts-check.ts`: `notFittedKept(boardPath, refs, network, manifest): string[]`. The refs are every part not fitted in seed-default plus every part of every Alternative in the population manifest (pot and button at each control position, and the button's pull-up), as the review on issue 36 asked. Each listed part:
  - is present at its pose, with `boardAgainstModel`'s identity, pad and NC checks passing for it;
  - has every connected pad routed by copper;
  - has its reserved body space free of unrelated parts. For an Alternative, the reserved space is the union of its options' bodies, and only the options of that one Alternative may overlap each other (MC §4.2 puts the button inside the pot body on purpose). The button-only pull-up stays in the button option.

  Mechanism: the Alternatives sit on separate axes and do not overlap each other, so checking each option against every unrelated part covers every pot/button combination without enumerating the 64. The tests: `every not-fitted part keeps its footprint, its nets and its reserved space` (Review Focus 4), with a valid pot build, a valid button build, both options of one position fitted together (refused), and an unrelated part inside either option's reserved space (refused).
- `height-check.ts`: `heightsFit(boardPath, heights, box, volumes): HeightFinding[]`, in the Task 3 z frame. It covers:
  - each face's room;
  - the 1.6 mm room under each pot body;
  - the lip band and the rim;
  - the Seed at `SEED_SEATED`, with its bottom-side parts at 1.97, over our board's parts;
  - the Seed's tallest part against the back plate (the spec: *"show the Seed clears the back plate in the box, or say plainly that it does not"*).

  The test is `heights fit their rooms` (Review Focus 5), with a negative control.
- `volume-check.ts`: no part body intersects a `MechanicalVolume` in three dimensions unless the volume permits it. It does not look at copper; copper conflicts are the keep-outs' and DRC's. Controls:
  - positive: J1 and J2 with their routing inside the module outline pass;
  - positive: copper and a low part under the elevated USB-C plug volume, clear of it in z, pass;
  - negative: an unrelated underside body inside the module outline is refused;
  - negative: a tall part reaching up into the USB-C plug volume is refused.
- `policy-check.ts`: `policyHolds(boardPath, config): PolicyResult`. It runs the grader on the board and applies the approved policy's predicate (Task 7). It refuses a missing, malformed or incomplete grader report as a failure, never a pass. The test is `a DRC-clean policy violation is refused` (Review Focus 6): a fixture that passes DRC with a decoupling cap moved past its distance.
- `drc.ts` gains a `parity: "kicad" | "model"` option. In `"model"` mode it runs whole-board DRC without `--schematic-parity` and runs `boardAgainstModel` instead (ruling 2). pt2399-core stays on `"kicad"`.

- [ ] **Step 1:** Write the failing tests above, with fixtures under `tests/fixtures/pcb/`. Run them and expect FAIL.
- [ ] **Step 2:** Implement. Run them and expect PASS.
- [ ] **Step 3:** Full checks. Commit "PCB tooling: anchor, kept-part, height, volume and policy checks; model-parity DRC".

### Task 10: Place, route and show the three boards

- [ ] **Step 1:** `make -C circuits/h7-seed-prototype/pcb/main pcb-run SEEDS="1 2 3 4 5 6 7 8"` (use nohup if it runs past 10 minutes). Then run the same on fsw1 and fsw2, which are anchored, so routing only.
- [ ] **Step 2:** For every candidate, every check from Task 9 runs:
  - DRC errors 0;
  - unconnected 0;
  - model mismatches 0;
  - anchors unmoved;
  - kept parts;
  - heights;
  - volumes;
  - the approved placement policy.

  A candidate that fails is reported with its numbers and not shown as a layout to judge. If none passes, change the inputs (seeds, or a rule through Task 7's approval path) and re-run. Never edit copper.
- [ ] **Step 3:** Commit the passing candidates under `runs/`, with their renders and manifests.
- [ ] **Step 4:** Show the owner each passing main-board candidate, one message each: the box view first, then the other views, then only the question *"What is your verdict on this layout of the main board?"* Then show the two hung boards together, with *"What is your verdict on these two footswitch boards?"*. Every render is shown; no agent ranks them.
- [ ] **Step 5:** Record the owner's words verbatim in `circuits/h7-seed-prototype/pcb/<board>/APPROVAL.md`, against the candidate's full `inputSet` (the `.kicad_pcb` and every other role), its `run.json` sha256, and the sha256 of each render shown. Each of the three boards has its own record. If the owner asks for changes, they go back through Task 7's inputs or a re-run, never through copper edits. If the owner chooses to hand-edit, as with pt2399-core, the hand-edited board is recorded as the owner's and re-checked by Task 9's checks, which report and do not refuse. Any placement requirement the owner waives is named in the record, and the waiver covers only that board's approved input set.
- [ ] **Step 6:** Commit "h7 Seed prototype layout: routed boards and the owner's verdicts".

### Task 11: Gerbers, gated on the recorded approval

**Interfaces produced:**
- `tools/pcb/fab-export.ts` exports `exportFab(config: PcbBoardConfig): FabPackage`. It:
  - computes the current `inputSet` and compares every role with the `APPROVAL.md` record **before** creating anything, as the imported tooling spec's release mechanism orders it (read the record, digest the inputs, compare). It refuses on any mismatch, naming the role that differs, or on a missing record, with no directory, zip or plot written;
  - runs every Task 9 check, the policy check included, reporting rather than refusing only for an owner hand-edit and only for the requirements the record waives;
  - exports with `kicad-cli pcb export gerbers` (every copper, mask, silk and Edge.Cuts layer), `kicad-cli pcb export drill` (PTH and NPTH Excellon, separate files), and the IPC-D-356 netlist;
  - zips the result to `<board-dir>/fab/<basename>-fab.zip`, with a `MANIFEST.txt` of each file's sha256.

  There is no position file and no BOM: bare boards (spec Non-goals).
- `make ... pcb-fab`.

- [ ] **Step 1:** Write the failing tests in `tests/pcb/fab-export.test.ts`:
  - `refuses a board whose sha256 differs from its approval, creating nothing`;
  - `refuses with no approval record`;
  - `refuses a rules, project or criteria edit after approval that leaves the board bytes unchanged, creating nothing` (Review Focus 7), once for the `.kicad_pro`, once for the policy and once for the volumes data;
  - `refuses a DRC-clean policy violation` on the export path;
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
