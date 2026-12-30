# h7 Seed stack, plan 3: the front panel drawing and drilling template - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The stack's aluminium front panel, drawn and shown to the owner, and delivered as the spec's decision 12 asks:
a 1:1 printable drilling template (PDF, with a scale check bar) and the same drawing as a DXF, carrying every hole centre
and diameter, the four mounting slots and the legends, with the hand-drilling clearance stated on the template. The
panel's width in HP is fixed by the owner's verdict on the drawing (spec, "Panel width").

**Architecture:** The panel is data first. Five inputs feed one checker and one generator:
`circuits/h7-seed-stack/panel/case.ts` (the panel standard and the owner's case, cited or in his words),
`panel/inventory.ts` (every physical item on the panel, derived from the model), `panel/part-fronts.ts` (each item's
openings and its front and back envelopes, cited), `drafted/h7-seed-stack/panel/panel-rules.json` with
`panel-intent.json` (the criteria, owner-approved before any arrangement exists), and `panel/arrangement.ts` (each
position's centre and rotation). `tools/stack/panel-check.ts` holds an arrangement to the rules over all 64 control fits;
`tools/stack/panel-board.ts` writes the panel as a KiCad board file, and `kicad-cli` exports the PDF and the DXF. The
arrangement is what plan 4 reads: each direct-mounted part's footprint pose is derived from its hole, and the USB-C
bulkhead hands plan 4 a cable constraint, not a pose.

**Tech Stack:** TypeScript on bun, the stack model (`circuits/h7-seed-stack/`), KiCad 10 (kicad-cli; the lock's range),
poppler (`pdftocairo -svg` for the PDF's vector geometry, `pdftoppm` for the render shown to the owner).

**Spec:** `docs/superpowers/specs/2026-12-12-h7-seed-stack-design.md` (approved, G348): owner decisions 3, 11 and 12;
"The boards, front to back" row 0; controller decisions "Panel width" and "Panel parts may change form, not function".
Plans 1 and 2 are complete (`2026-12-12-h7-seed-stack-1-model-and-bus.md`, `2026-12-12-h7-seed-stack-2-schematics.md`).

**This is plan 3 of 5** (4 layouts and fab; 5 the rig). It ends when the owner has approved the panel criteria and given
a verdict on the panel drawing, and the PDF and DXF made from the approved arrangement are committed with a release record.

**Revised after the third-party review** (GitHub issue 42, "Plan review: H7 Seed stack plan 3", against `8249569b`). Each
finding was checked against the repository before the plan changed; all eight are taken, one in part:

1. The USB-C bulkhead is not a controls-board part (`PANEL_FEEDTHROUGHS` calls it a cable assembly). The panel inventory is
   now its own derived list, and the bulkhead hands plan 4 a cable constraint (Task 2).
2. The footprints carry no single axis feature: the jack and button footprints draw rectangles on `F.Fab`, the pot two
   concentric circles, the PJ-011A's circle is its body and its plug opening sits 2.00 off the thread axis, KiCad's LED
   uses arcs. Each footprint's axis is now stated with its cited evidence and checked by a transformed pose (Task 3).
3. The six control positions are now exclusive fit groups derived from the model (`OFF_BOARD`'s `fits`), and the checker
   runs every one of the 64 fit combinations (Tasks 2 and 4).
4. **Taken in part.** The DXF now carries the legends, as spec decision 12 asks (the first version's decision 8 dropped
   them), with the two alternatives at each control position on separate named layers so they are never mistaken for two
   cuts. **Not taken: a cut-ready DXF per fit selection.** The spec asks for one template and one DXF; the owner drills his
   own panels by hand (decision 12, *"I make my own panels"*); and a per-selection cut file is a product for a CAM
   operator nobody has asked for. It is one generator option to add later if the owner wants one, and the DXF says on its
   notes layer that it is a reference drawing, not a cut file.
5. The PDF is now checked by its vector geometry (`pdftocairo -svg`), not by text boxes, in both axes, against a stated
   printable rectangle, with negative controls that move geometry while keeping text (Task 6).
6. The case and the panel thickness are now inputs settled before the criteria are approved, and they feed the checker,
   the arranger and both exports; the checker now holds rear envelopes and direct-mount footprints inside the rail
   aperture (Tasks 1 and 4).
7. The width search is bounded by an approved maximum and claims only what the arranger found (decision 6).
8. The guards check the staged tree against a pinned baseline, the approval binds every input that supplies a figure, and
   a release record binds the outputs and the render shown (Global Constraints, Tasks 4 and 8).

## Global Constraints

- **The criteria are never the arranger's.** CLAUDE.md: an agent may never author the acceptance criteria for the
  artifact it produces. Task 4's rules and intent are written by an agent that writes no arrangement code or data in this
  plan, reviewed by a second agent that wrote neither, and approved by the owner before Task 5 starts. Every figure in
  them cites a data sheet, the case data (Task 1), or the pedal's mechanical spec
  (`docs/h7-platform/mechanical-and-controls.md`, "MC"), never the arrangement.
- **`EVALUATING-DRAWINGS.md` binds the panel drawing and the intent picture.** No agent judges either; the words better,
  best, good, clean, readable and legible are never used about one. Each goes to the owner in a message holding only the
  question. Only the owner's words change a status, and no agent writes a verdict he did not give.
- **The baseline is `8249569b80a89e62960ebda06cca05785ae3c217`.** Before each commit, with the change staged, both guards
  run on the index, and again on the new commit before push:
  - plan 2's freeze, `bash docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics-execution/freeze-check.sh`;
  - `git diff --cached --quiet 8249569b80a89e62960ebda06cca05785ae3c217 -- circuits/h7-seed-stack/*.ts circuits/h7-seed-stack/drawing circuits/h7-seed-stack/footprints.pretty drafted/h7-seed-stack/h7-seed-stack-*`
    (the stack model, its drawing networks and footprints, and every approved page; `circuits/h7-seed-stack/panel/` is
    this plan's and is outside it).
- **An amendment stops the plan; it is never a guard edit.** If a panel part cannot be arranged at any width the owner
  accepts, or plan 4 later finds a panel pose it cannot seat, the plan stops and the question goes to the owner. A part
  re-chosen on his word amends `CR-STACK-PANEL-PARTS` in `docs/h7-seed-stack/decisions.md`, its plan 2 pages go back to
  him, the guard's baseline moves to the commit that records his decision (named in this plan's execution record), and
  every approval below that the change reaches is taken again.
- **Sources are read, not remembered.** Every dimension cites a document and page, fetched or on disk, with the fetch date
  for a web page; a fetched page is saved under `docs/h7-seed-stack/panel/sources/` (or its URL and sha256 where the
  licence forbids a copy). A figure without a citation is refused by its data file's own test.
- **Tests:** the unit tier (`bun run test`, 1 s a test, `TESTING.md`) for the data and the checker; anything that runs
  `kicad-cli` or poppler goes in `integration/` (`bun run test:integration`). Repository rules: no `any`, no `as` casts
  (`as const` allowed), relative `.ts` imports, files under 500 lines, no fallbacks; owner decisions only in
  `docs/known-gaps.md`, verbatim; everything else in `docs/h7-seed-stack/decisions.md`.

## Decisions this plan makes (the owner may reverse any)

1. **The panel is a KiCad board file, exported by `kicad-cli`.** No DXF library is installed, and `kicad-cli pcb export
   pdf` takes `--scale 1` and `export dxf` takes `--output-units mm`; plan 4 can read the same file. The panel is not
   fabricated as a PCB; the file is a drawing.
2. **Each hole's diameter:** the data sheet's recommended panel cut-out where one is printed; otherwise the bushing's
   thread major diameter plus 0.5 mm; in both cases rounded up to the next 0.5 mm, a common metric drill step. The rule and
   each hole's figure are printed on the template (spec decision 12).
3. **Both fits at every control position** (spec decision 11): each of the six positions carries the pot's opening and the
   button's opening on one centre, drawn as two concentric circles on two named layers (`POT_FIT`, `BUTTON_FIT`), each
   labelled with its diameter and its fit. The owner drills one. Clearances are checked per fit combination (Task 4),
   using each fit's own envelopes, not the larger of the two.
4. **The USB-C bulkhead's opening is drawn as its D outline** with its two screw holes, from Neutrik drawing 20006447
   (cited in `CR-STACK-PANEL-PARTS`). The template says it is cut and filed, not drilled.
5. **The PDF page is US Letter, portrait,** set in the board file's page settings. Its printable rectangle is the page less
   a stated margin; the whole drawing, both scale bars (one horizontal, one vertical, each 100 mm, with a 4 in bar beside
   the horizontal one) and the note must lie inside it at 1:1. A drawing that does not fit is refused, never scaled. The
   template says *print at Actual Size / 100%, not Fit to Page*, and asks the owner to measure both bars.
6. **Width search, bounded.** The arranger tries widths from 26 HP up to the maximum Task 4 approves (no more than the
   case's opening, Task 1, and the printable width, decision 5). The narrowest width it finds is the one drawn, described
   as *the narrowest width this arranger placed*, not as the narrowest possible. If no width up to the maximum places,
   the result is a named "no arrangement found" outcome listing every width tried and the rule and zone that stopped it,
   and it goes to the owner; no rule is relaxed. The width is not fixed until his verdict on the drawing.
7. **The arranger is a deterministic program, not a search loop**: a small number of positions placed into the approved
   zones on a 0.5 mm grid, in the intent's order, with each refusal named (CONSTITUTION: an algorithm for the understood
   problem).
8. **Legends** are short function names from the model's port and block names (IN L, IN R, OUT L, OUT R, 9V, EXP, MIDI IN,
   MIDI OUT, USB, 1-6 at the control positions, FSW 1, FSW 2). The wording is a controller ruling recorded in
   `decisions.md`; the owner may change any at the verdict. Legends are in the PDF and, on their own layer, in the DXF.
9. **The DXF is a reference drawing,** not a cut file: outline, mounting slots, fixed openings, the D cut-out and its screw
   holes, each alternative on its fit layer, legends, hole labels and a notes layer saying what it is. One DXF, as the spec
   asks.
10. **The mounting slots, the rail keep-outs and the panel thickness come from Task 1's case data,** which carries the
    owner's answer about his case. If his rails differ from the standard, his figures replace the standard's there and
    everywhere downstream reads them.

## Review Focus

1. **A rule written from the arrangement.** Task 4's rules must exist, be reviewed and be approved before Task 5 writes any
   position; the commit order and `APPROVAL.md`'s bound sha256s show it.
2. **A hole drawn where the part's axis is not.** Task 3's test transforms each footprint by an asymmetric pose and a
   nonzero rotation in KiCad's convention and recovers the axis; the PJ-011A's offset plug envelope turns about the
   drilled axis.
3. **A missing or doubled panel item.** The inventory is derived from the model; the checker refuses an arrangement whose
   positions are not exactly the inventory's (each fixed item once, both fits at each of the six positions, no extra or
   duplicate ref).
4. **A template that prints wrong while every test passes.** Task 6 measures the PDF's vector paths in both axes, and its
   negative controls move a hole or a scale tick in the PDF alone, keeping its text and the DXF.
5. **A part that fits the panel and not the stack.** Rear envelopes and direct-mount footprints must lie inside the rail
   aperture; board depth stays open for plan 4 (`decisions.md` "OPEN for the controls-board layout"), which must show its
   seating is feasible before it accepts the panel poses.

---

### Task 1: The case, the panel standard and the panel thickness

**Files:**
- Create: `circuits/h7-seed-stack/panel/case.ts`, `docs/h7-seed-stack/panel/sources/`
- Create: `tests/circuits/h7-seed-stack-panel-case.test.ts`

**Interfaces:**
- Produces: `PANEL_CASE: { height: Cited<number>; hp: Cited<number>; widthForHp(hp: number): number; mountingSlots(hp: number): readonly Slot[]; railKeepout: Cited<{ top: number; bottom: number }>; screwHead: Cited<number>; railAperture: Cited<number>; thickness: Cited<number>; maxWidth: Cited<number> }`,
  where `Cited<T> = { value: T; source: string }`, a source being a saved document and page or an owner decision (`G<n>`).
  `railAperture` is the height behind the panel that boards and part bodies must stay within (the bench spec's 108 mm,
  cited there).

- [ ] **Step 1:** Fetch the Doepfer A-100 mechanical page (panel height, width per HP, mounting hole positions and
  diameter) and a second source for any figure Doepfer does not publish (the bench spec cites Elby Designs' specification,
  rev. 2023-08-17, and the SDIY wiki). Save each under `docs/h7-seed-stack/panel/sources/` with the fetch date.
- [ ] **Step 2: Two questions to the owner,** in one message before any criteria exist, each with the figures Step 1 found:
  *"Do your case's rails take the standard Eurorack mounting positions (<figures>), or different ones?"* and *"What
  thickness of aluminium will you make the panel from? The button's bushing takes at most 3.9 mm with its hardware (NKK
  C76), and <the shortest other thread from the data sheets> limits it too."* Record both answers verbatim in
  `docs/known-gaps.md`. Nothing below starts until both are answered.
- [ ] **Step 3: Write the failing test:** every `Cited` field names a saved document and page or an owner decision;
  `widthForHp` and `mountingSlots` reproduce the source's own worked figures; the thickness is within every panel part's
  thread length less its nut and washer (from Task 3's data once it exists; until then, from the data sheets
  `CR-STACK-PANEL-PARTS` cites); a non-integer or sub-1 HP is refused.
- [ ] **Step 4: Run, expect FAIL. Implement** `case.ts` from the sources and the owner's answers. Where sources disagree,
  record both and the choice in `decisions.md`.
- [ ] **Step 5: Run, expect PASS. Commit and push** (guards on the index, then on the commit).

### Task 2: The panel inventory, derived from the model

**Files:**
- Create: `circuits/h7-seed-stack/panel/inventory.ts`
- Create: `tests/circuits/h7-seed-stack-panel-inventory.test.ts`

**Interfaces:**
- Consumes: `PANEL_SUBSTITUTIONS`, `ALREADY_PANEL_MOUNT`, `PANEL_FEEDTHROUGHS` (`circuits/h7-seed-stack/panel-parts.ts`);
  `OFF_BOARD` (`circuits/h7-seed-bench/off-board.ts`, each control position's `fits`); `STACK_DESIGNATORS`; the controls
  board's components over `CONTROL_FIT_COMBINATIONS`.
- Produces: `PANEL_INVENTORY: readonly PanelPosition[]`, each position one physical place on the panel with a stable id
  (`pos1`..`pos6`, `fsw1`, `fsw1_led`, a jack's function, `usb`), and either one `fixed` item or an exclusive `fits` group
  (`{ pot, button }`). An item is `direct` (a board part: its ref, MPN and footprint) or `feedthrough` (the panel MPN, its
  board ref as a cable connection, and the lead length).

- [ ] **Step 1: Write the failing test:** the inventory is exactly the controls board's panel items: every direct item's
  ref is a controls-board component in some fit and carries that component's MPN; every controls-board component whose MPN
  is a panel part (substituted or kept) is one item, once; each of the six positions has both fits, matching `OFF_BOARD`;
  the USB-C position is a feedthrough naming NAUSBC-5G-FL10 and the board ref of the USB4085 (J19), never a direct item.
  Negative controls: removing the bulkhead fails; giving the USB position the board's MPN fails; a seventh fit group, a
  duplicate ref and a position with one fit each fail.
- [ ] **Step 2: Run, expect FAIL. Implement** by derivation; nothing in the file is a retyped list of designators.
- [ ] **Step 3: Run, expect PASS. Commit and push.**

### Task 3: Each item's openings, envelopes and axis

**Files:**
- Create: `circuits/h7-seed-stack/panel/part-fronts.ts`
- Create: `tests/circuits/h7-seed-stack-panel-part-fronts.test.ts`

**Interfaces:**
- Produces: `PANEL_PART_FRONTS: Readonly<Record<string /* mpn */, PartFront>>`. A `PartFront` holds: the openings (a
  circle with its cited cut-out or thread diameter; for the bulkhead the D outline and two screw holes); the drill
  diameter by decision 2; the front envelope as a shape in the part's frame about its axis (nut across corners, washer,
  knob, plug body, lens; the PJ-011A's plug opening 2.00 off its axis); the back envelope as a shape in plan view (body
  behind the panel; for the bulkhead its flange, its 29.4 body and its cable egress); thread length, nut and washer
  thickness; and, for a direct item, the axis in the footprint's frame with its evidence.
- Produces: `axisToFootprintPose(item, holeCentre, rotation)` and its inverse, in KiCad's convention, for plan 4.

**The axis of each footprint, stated with its evidence** (the test re-checks each against the file on disk and the cited
data sheet layout; no `F.Fab` geometry is added and nothing defaults to the origin):
- ACJS-MV-5, ACJS-MV35-3, MB2011, PJ-011A: the footprint origin, which `circuits/h7-seed-stack/footprints.ts` puts on the
  bushing or thread axis by construction (`CR-STACK-PANEL-PARTS` gives each one's data sheet layout and page; for the
  MB2011, terminal 2's line and the body centre per NKK C77). The test reads the pad coordinates from the file and checks
  them against the cited layout's distances from the axis.
- PTV09A-6: the shaft centre, (7, -2.5) in the copied footprint, where its two concentric `F.Fab` circles are centred; the
  test checks both circles share that centre and that the pads sit at the Bourns layout's distances from it.
- WP7113ID on `LED_THT:LED_D5.0mm`: the lens centre, midway between the two pads (1.27, 0), checked against the
  Kingbright drawing's lead spacing and the footprint file's pads.

- [x] **Step 1: Write the failing test:** every inventory item's MPN has a `PartFront`, and no other MPN does; every
  figure has a source; each drill follows decision 2 from its own opening; each axis is as stated above and re-derived
  from the file; `axisToFootprintPose` with an asymmetric hole centre and a rotation of 90 and of 270 recovers the hole
  centre from the transformed footprint; the PJ-011A's plug envelope rotates about the drilled axis, not its own centre.
  Negative controls: a drill below its opening; an axis off by 0.1 mm; a rotation applied about the wrong point.
- [x] **Step 2: Run, expect FAIL. Implement** from the data sheets `CR-STACK-PANEL-PARTS` cites. The knob is MC:279's 19 mm.
  A figure no source prints is refused with a message naming what is missing.
- [x] **Step 3: Run, expect PASS. Commit and push.**

*Done.* The shapes and the pose transform are in `panel/geometry.ts`, beside `part-fronts.ts`. What the data sheets did
not settle is in `docs/h7-seed-stack/decisions.md`, "Panel part fronts": the ACJS-MV-5's nut and the MB2011's nut and cap
have no source; the owner ruled *"dont worry about nut sizes"* (G354), so they are named in `notModelled` and placeable; the MIDI
jack's thread is 0.85 short for its nut on the 2 mm panel; and decision 4's D outline is a round cut-out on Neutrik's
drawing, drawn as the drawing gives it.

### Task 4: The panel criteria, written apart and approved first

**Agents:** a **criteria author** (Steps 1-2; writes no code or data in Tasks 5-6), a **criteria reviewer** (neither
author nor arranger), then the owner. The checker in Step 3 may be written by the implementer, because it encodes the
rules, it does not choose them; its tests use synthetic arrangements, never a candidate panel.

**Files:**
- Create: `drafted/h7-seed-stack/panel/panel-rules.json`, `drafted/h7-seed-stack/panel/panel-intent.json`
- Create: `tools/stack/panel-rules.ts`, `tools/stack/panel-check.ts`, `tools/stack/panel-intent-render.ts`
- Create: `tests/stack/panel-rules.test.ts`, `tests/stack/panel-check.test.ts`
- Create: `drafted/h7-seed-stack/panel/APPROVAL.md`, `drafted/h7-seed-stack/panel/renders/intent.png`

**Interfaces:**
- Produces: `checkPanel(arrangement, rules, intent, inventory, fronts, case): readonly PanelFinding[]`, each finding naming
  the rule, the positions, the fit combination where it applies, and the measured and required figures; empty is a pass.

- [x] **Step 1 (criteria author): the rules,** each with a source: the usable front area (the panel less the case's rail
  keep-outs, the screw heads and washers at each slot, and a stated edge margin); the least gap between front envelopes
  for each kind of pair (MC:286, 4 between knobs; MC:287, 10 from a knob to a footswitch nut; every other pair with its
  reason: a plug's body, a finger on a button, a nut wrench); back envelopes not overlapping in plan view; rear envelopes
  and every direct item's footprint courtyard (placed by `axisToFootprintPose`) inside the rail aperture; each fit
  group's two fits concentric; each footswitch LED within a stated distance of its button; and the maximum width for
  decision 6, no more than the case's opening and the printable width. No figure may cite the arrangement.
- [x] **Step 2 (criteria author): the intent.** `panel-intent.json` names the zones and their order (for example, control
  positions 1-6 in the pedal's two rows of three, MC section 4.1; the two footswitch buttons with their LEDs; the jacks
  and sockets), each zone's inventory positions by id, and why. Where MC or the spec states an order, it follows and cites
  it.
- [x] **Step 3: the checker.** It evaluates every one of the 64 fit combinations: in each, the fitted item at each
  position, front and back shapes at their location and rotation, checked against every other simultaneously fitted item;
  the two fits of one position are never checked against each other. It refuses an arrangement whose positions are not
  exactly the inventory's. `panel-check.test.ts` builds synthetic arrangements, each failing exactly one rule, and one
  passing all, including: a valid concentric pot and button (passes); a missing alternative; a missing fixed connector; a
  duplicate ref; a collision behind the panel present only when one position takes its button and its neighbour its pot;
  one alternative displaced 0.5 mm from its partner; a rear body crossing the rail aperture; a footprint outside it.
  `panel-rules.test.ts` refuses a rule with no source or with a source naming the arrangement.
- [x] **Step 4 (criteria reviewer):** reviews the two files against the spec, MC, the case data and the data sheets, and
  reports in `docs/superpowers/plans/2026-12-16-h7-seed-stack-3-panel-execution/`. Every finding is answered before Step 5.
- [x] **Step 5 (owner):** render the intent picture (zones over the panel outline at 26 HP, every rule's figure in a table
  beside it) and send it alone with only the question *"These are the zones and spacing rules the front panel will be
  arranged to. What is your verdict?"* Record his words verbatim in `APPROVAL.md` with the sha256 of every file that
  supplies an approved figure or turns one into geometry: `panel-rules.json`, `panel-intent.json`, `case.ts`,
  `inventory.ts`, `part-fronts.ts`, `panel-rules.ts`, `panel-check.ts`, the reviewer's report and the intent render. A test
  recomputes them; a changed file sends the approval back through Steps 4 and 5.
- [x] **Step 6: Commit and push.** Task 5 does not start until `APPROVAL.md` records an approval.

*Done.* The owner approved the criteria on 2026-12-16 (*"approved."*), recorded with every bound file's sha256 in
`drafted/h7-seed-stack/panel/APPROVAL.md`. Deviations, each in `task-4-review-answers.md`: `checkPanel` returns a report
(findings and notices) rather than a bare list; the schema gained `alignTolerance`, `backEdgeMargin`,
`ledNearerOwnFootswitch` and a grid zone's `even`; the approval also binds CRITERIA-NOTES.md, geometry.ts and the review
answers. The author's six questions (Q1-Q6) were shown and not answered one by one; they stay open.

### Task 5: The arrangement and the width

**Files:**
- Create: `tools/stack/panel-arrange.ts`, `circuits/h7-seed-stack/panel/arrangement.ts`
- Create: `tests/stack/panel-arrange.test.ts`, `tests/circuits/h7-seed-stack-panel-arrangement.test.ts`

**Interfaces:**
- Consumes: the approved inputs (refused if any sha256 differs from `APPROVAL.md`).
- Produces: `PANEL_ARRANGEMENT: { hp: number; positions: readonly { id: string; centre: Point; rotation: number }[] }` in
  the panel frame (origin at the panel's top-left corner seen from the front, x right, y down, mm), with the stated
  transform to the controls board's frame, and for the USB-C position the cable constraint plan 4 must meet (lead length,
  bend, the plug's reach to J19).
- Produces: `arrangeOutcome: { kind: "placed"; hp: number; refusedBelow: readonly Refusal[] } | { kind: "none-found"; tried: readonly Refusal[] }`.

- [x] **Step 1: Write the failing tests:** the arranger is deterministic; at a `placed` width `checkPanel` returns nothing;
  every narrower width tried has a named refusal; `arrangement.ts` equals the arranger's output, compared by content. With
  synthetic rules: an impossible zone gives `none-found` with every width up to the maximum listed; no width past the
  maximum is tried; no rule is changed by a run (the rules file's sha256 is unchanged after it).
- [x] **Step 2: Run, expect FAIL. Implement** decision 7's arranger.
- [x] **Step 3: Run, expect PASS.** Record in `decisions.md` the outcome, each refusal and the arranger's ordering choices
  (controller rulings). A `none-found` stops the plan and goes to the owner.
- [x] **Step 4: Commit and push.**

*Done.* Placed at 26 HP, the intent's starting width, so `refusedBelow` is empty; the outcome, the ordering rulings and
the synthetic controls are in `docs/h7-seed-stack/decisions.md` "Panel arrangement". Deviation: the outcome also carries
the arrangement and the check's notices; `USB_CABLE.bendRadius` is `undefined`, since no saved source states one.

### Task 6: The panel board file, the template PDF and the DXF

**Files:**
- Create: `tools/stack/panel-board.ts`, `drafted/h7-seed-stack/panel/h7-seed-stack-panel.kicad_pcb`
- Create: `drafted/h7-seed-stack/panel/Makefile` (targets `panel-board`, `panel-template`, `panel-dxf`, `panel-render`)
- Create: `drafted/h7-seed-stack/panel/h7-seed-stack-panel-template.pdf`, `h7-seed-stack-panel.dxf`
- Create: `tools/stack/pdf-geometry.ts` (reads a PDF's paths through `pdftocairo -svg`), `tools/stack/dxf-geometry.ts`
- Create: `integration/circuits/h7-seed-stack-panel-template.test.ts`

- [x] **Step 1: Write the failing test** (integration tier), on the committed files and on a fresh export, which must
  match them (a stale committed output fails):
  - the board file regenerates byte-identically from the arrangement and sets US Letter portrait;
  - the PDF's vector paths, in pt converted at 72/25.4 per mm: the outline's width and height; both 100 mm scale bars'
    tick-to-tick lengths (horizontal and vertical, each 283.46 pt +/- 0.1) and the 4 in bar (288.00 pt +/- 0.1); every
    opening's centre and diameter, both circles at each control position, the four slots and the D outline with its two
    screw holes, each against the arrangement to 0.05 mm; everything inside decision 5's printable rectangle;
  - each diameter label is the nearest label to the opening it names, and states that opening's figure; the note states
    decision 2's rule and *print at Actual Size / 100%*;
  - the DXF, read through an explicit frame transform (KiCad's y down to DXF's y up, tested on a known point): the
    outline, each slot contour, each fixed opening, the D contour and its screw holes, each alternative on its named fit
    layer, the legends on their layer, the notes layer; each to 0.01 mm; no other entity.
  - Negative controls: a PDF with one hole moved 0.5 mm and its label and the DXF untouched; a PDF with one scale tick
    moved; a PDF at `--scale 0.95`; a PDF with one button circle removed and its label kept; a drawing clipped by the page;
    a DXF with both alternatives on one layer; a committed PDF older than the board file. Each fails.
- [x] **Step 2: Run, expect FAIL. Implement** the generator and the Makefile: holes and slots as non-plated holes and
  contours; the alternatives, legends, labels, crosshairs, scale bars and note on named drawing layers; the PDF from
  `kicad-cli pcb export pdf --scale 1 --mode-single` over the drawing layers; the DXF from `kicad-cli pcb export dxf
  --output-units mm` with each layer kept apart.
- [x] **Step 3: Run, expect PASS. Commit and push.** The paper check (print, measure both bars with a rule) is the owner's,
  and is separate from these automated checks; the template asks for it beside the bars.

*Done.* Deviations, in `docs/h7-seed-stack/decisions.md` "Panel drawing": the openings are Edge.Cuts contours, not
non-plated pads; the USB-C opening is round (Task 3's finding); a committed PDF is compared with a fresh export by geometry
and text, since the PDF carries a creation date; the export flags live in `tools/stack/panel-export.ts`, and labels are
placed by `tools/stack/panel-labels.ts`.

### Task 7: The owner's verdict on the panel drawing

- [x] **Step 1:** Render the committed PDF to PNG (`pdftoppm -r 300`), record the board file's, the PDF's, the DXF's and the
  render's sha256, and send the PNG alone with only the question *"What is your verdict on this front panel drawing for
  the h7 Seed stack, at <hp> HP?"*
- [x] **Step 2:** Record his words verbatim in `docs/schematic/verdicts.md` against those four sha256s. A change he asks for
  goes to the file that owns it (a rule or zone back through Task 4's review and approval; a legend or label through Task
  6), and the drawing goes back to him.
- [x] **Step 3:** On approval, record the width in `decisions.md` ("Panel width", fixed by his verdict) and in
  `docs/known-gaps.md` with his words.
- [x] **Step 4: Commit and push.**

*Done.* The owner, 2026-12-16: *"approved"*, on the drawing at 26 HP (G355, `docs/schematic/verdicts.md`).

### Task 8: The release record, and close

- [x] **Step 1:** `drafted/h7-seed-stack/panel/RELEASE.md` binds by sha256 the approved inputs (as `APPROVAL.md`), the
  arrangement, the board file, the PDF, the DXF and the render shown with the verdict; a test recomputes every one and
  fails on drift. It names what plan 4 must establish before it accepts the panel poses: that every direct item seats at a
  feasible board spacing (`decisions.md` "OPEN for the controls-board layout"), and that the USB-C lead reaches J19 within
  its stated bend.
- [x] **Step 2:** `docs/h7-seed-stack/decisions.md` gains a "Panel" section: decisions 1-10 as ruled, the approved rules and
  intent, the width and each narrower width's refusal, each legend, and what any owner verdict changed.
- [x] **Step 3:** Both tiers pass (`bun run test`, `bun run test:integration`) with the baseline skip count; both guards
  exit 0 on the index and on the commit.
- [x] **Step 4: Commit and push.**
