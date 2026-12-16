# h7 Seed stack, plan 3: the front panel drawing and drilling template - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The stack's aluminium front panel, drawn and shown to the owner, and delivered as the spec's decision 12 asks:
a 1:1 printable drilling template (PDF, with a scale check bar) and the same outline as a DXF, carrying every hole
centre and diameter, the four mounting slots and the legends, with the hand-drilling clearance stated on the template.
The panel's width in HP is fixed by the owner's verdict on the drawing (spec, "Panel width").

**Architecture:** The panel is data first. Four data files feed one checker and one generator:
`circuits/h7-seed-stack/panel/eurorack.ts` (the panel standard, cited), `panel/part-fronts.ts` (each panel part's cut-out,
front envelope and back envelope, cited), `drafted/h7-seed-stack/panel/panel-rules.json` with `panel-intent.json` (the
criteria, owner-approved before any arrangement exists), and `panel/arrangement.ts` (each part's centre on the panel).
`tools/stack/panel-check.ts` holds an arrangement to the rules; `tools/stack/panel-board.ts` writes the panel as a KiCad
board file (`Edge.Cuts` outline, holes and slots; legends, centre marks, hole labels, the scale bar and the drilling note
on drawing layers), and `kicad-cli pcb export pdf --scale 1` and `pcb export dxf --output-units mm` make the two
deliverables. The arrangement is also what plan 4 reads: each controls-board panel part's pose is derived from its hole
centre, as the box version's anchors are derived from layout B (`circuits/h7-seed-prototype/layout/anchors.ts`).

**Tech Stack:** TypeScript on bun, the stack model (`circuits/h7-seed-stack/`), KiCad 10 (kicad-cli; the lock's range),
poppler's `pdftotext` and `pdftoppm` for checking and rendering the PDF.

**Spec:** `docs/superpowers/specs/2026-12-12-h7-seed-stack-design.md` (approved, G348): owner decisions 3, 11 and 12;
"The boards, front to back" row 0; controller decisions "Panel width" and "Panel parts may change form, not function".
Plans 1 and 2 are complete (`2026-12-12-h7-seed-stack-1-model-and-bus.md`, `2026-12-12-h7-seed-stack-2-schematics.md`).

**This is plan 3 of 5** (4 layouts and fab; 5 the rig). It ends when the owner has approved the panel criteria and given
a verdict on the panel drawing, and the template and DXF made from the approved arrangement are committed.

## Global Constraints

- **The criteria are never the arranger's.** CLAUDE.md: an agent may never author the acceptance criteria for the
  artifact it produces. Task 3's rules and intent are written by an agent that writes no arrangement code or data in
  this plan, reviewed by a second agent that wrote neither, and approved by the owner before Task 4 starts. Every figure
  in them cites a data sheet, the panel standard (Task 1), or the pedal's mechanical spec
  (`docs/h7-platform/mechanical-and-controls.md`, "MC"), never the arrangement.
- **`EVALUATING-DRAWINGS.md` binds the panel drawing and the intent picture.** No agent judges either; the words better,
  best, good, clean, readable and legible are never used about one. Each goes to the owner in a message holding only the
  question. The panel drawing's verdict is recorded against its sha256 in `docs/schematic/verdicts.md`; the criteria's
  approval in `drafted/h7-seed-stack/panel/APPROVAL.md`, bound by sha256 like the bench's `APPROVAL.md`.
- **Nothing approved moves.** No change to the stack model's circuit, the bus (`circuits/h7-seed-stack/bus.ts`, G349,
  G350) or any approved stack page under `drafted/h7-seed-stack/h7-seed-stack-*/`. Plan 2's freeze still holds:
  `bash docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics-execution/freeze-check.sh` exits 0 before each
  commit, and so does `git diff --quiet <this plan's first commit>^ HEAD -- circuits/h7-seed-stack/bus.ts drafted/h7-seed-stack/h7-seed-stack-*`.
- **A part may be re-chosen only by amendment.** If a panel part cannot be arranged (its envelope will not fit any width
  the owner accepts), that is put to the owner; a re-choice amends `CR-STACK-PANEL-PARTS` in
  `docs/h7-seed-stack/decisions.md` and plan 2's pages for that part go back to him.
- **Sources are read, not remembered.** Every dimension cites a document and page, fetched or on disk, with the fetch date
  for a web page; a fetched page is saved under `docs/h7-seed-stack/panel/sources/` (or its URL and sha256 recorded where
  the licence forbids a copy). A figure without a citation is refused by the data file's own test.
- **Tests:** the unit tier (`bun run test`, 1 s a test, TESTING.md) for the data and checker; anything that runs
  `kicad-cli` or poppler goes in `integration/` (`bun run test:integration`). Repository rules: no `any`, no `as` casts
  (`as const` allowed), relative `.ts` imports, files under 500 lines, no fallbacks; owner decisions only in
  `docs/known-gaps.md`, verbatim; everything else in `docs/h7-seed-stack/decisions.md`.

## Decisions this plan makes (the owner may reverse any)

1. **The panel is a KiCad board file, exported by `kicad-cli`.** It needs no new tool (no DXF library is installed, and
   `kicad-cli pcb export pdf` and `export dxf` take `--scale 1` and `--output-units mm`), holes come out exactly as
   drawn, and plan 4 can read the same file to check the controls board against it. The panel is not fabricated as a PCB;
   the file is a drawing.
2. **Each hole's diameter:** the data sheet's recommended panel cut-out where one is printed; otherwise the bushing's
   thread major diameter plus 0.5 mm; in both cases rounded up to the next 0.5 mm, a common metric drill step. The rule and
   each hole's figure are printed on the template (spec decision 12: "clearance around each bushing chosen by the builder
   and stated on the template"). The owner drills; the template says what to drill.
3. **Both fits at every control position** (spec decision 11): each of the six positions carries the pot's hole and the
   button's hole on one centre, drawn as two concentric circles, each labelled with its diameter and its part ("POT 7.0",
   "BTN 6.5" style; figures from Task 2). The front clearance at a position is the larger of the two fits' envelopes
   (the 19 mm knob, MC:279, where the pot is fitted).
4. **The USB-C bulkhead's D cut-out is drawn as its outline** with its two screw holes, from Neutrik drawing 20006447
   (already cited in `CR-STACK-PANEL-PARTS`). It is the panel's one non-round opening; the template says it is cut and
   filed, not drilled.
5. **The PDF page is US Letter, portrait**, with a 100 mm scale bar and a 4 in scale bar, so a print at the wrong scale is
   caught with either rule. A panel taller than the printable area of Letter is refused by the generator rather than
   scaled (128.5 mm fits).
6. **Width search:** the arrangement is tried from 26 HP upward (the spec's estimate is 26 to 30) and the narrowest
   width whose arrangement passes the approved rules is the one drawn. Every narrower width's refusal is reported by
   name (which rule, which parts). The width is not fixed until the owner's verdict on the drawing.
7. **The arranger is a deterministic program, not a search loop**: a small number of parts placed into the owner-approved
   zones on a 0.5 mm grid, in the intent's order, with each refusal named (CONSTITUTION: an algorithm for the understood
   problem). If it cannot place a zone, it refuses and says which; it does not relax a rule.
8. **Legends** are short function names taken from the model's port and block names (for example IN L, IN R, OUT L,
   OUT R, 9V, EXP, MIDI IN, MIDI OUT, USB, 1-6 at the control positions, FSW 1 and FSW 2). The wording is a controller
   ruling recorded in `decisions.md`; the owner may change any at the verdict. Legends go on a drawing layer, so the DXF
   that cuts the panel carries only outline, holes and slots.
9. **The four mounting slots** sit at the panel standard's positions (Task 1) and use the standard's slot form. Whether
   the owner's custom-built case takes those positions is his to say (Task 3), since nothing in the repository records
   the case's rails.

## Review Focus

1. **A rule written from the arrangement.** Task 3's rules must exist, be reviewed and be approved before Task 4 writes
   any position; the commit order and the `APPROVAL.md` sha256s show it. A rule whose figure cites the arrangement, or
   no source, is refused by `panel-rules.json`'s test.
2. **A hole drawn where the part's axis is not.** A bushing's axis is offset from its footprint origin on most of these
   parts. Every hole centre comes from the arrangement, and plan 4 derives the footprint pose from it; Task 2 records each
   part's footprint-origin-to-axis offset read from the footprint file on disk, and its test re-reads the file.
3. **A template that prints at the wrong scale while every test passes.** Task 5's test measures the PDF, not the board
   file: two marks 100.00 mm apart on the scale bar are 283.46 pt apart in `pdftotext -bbox` (+/- 0.1 pt), and every
   DXF circle matches the arrangement's hole to 0.01 mm. Negative controls: a PDF exported at `--scale 0.95` fails; a DXF
   with one hole moved 0.1 mm fails.
4. **Back-side collisions.** Two parts whose fronts clear each other can collide behind the panel (the jack bodies, the
   USB-C bulkhead's 29.4 mm body). The checker tests back envelopes in plan view as well as fronts. Board depth (which
   part seats at which spacing, `decisions.md` "OPEN for the controls-board layout") is plan 4's and is not settled here.
5. **A control position with one fit only**: the checker refuses a position whose pot hole and button hole are not
   concentric, and the template test finds both circles and both labels at each of the six positions.

---

### Task 1: The panel standard, cited

**Files:**
- Create: `circuits/h7-seed-stack/panel/eurorack.ts`
- Create: `docs/h7-seed-stack/panel/sources/` (fetched pages, or URL and sha256)
- Create: `tests/circuits/h7-seed-stack-panel-standard.test.ts`

**Interfaces:**
- Produces: `EURORACK_PANEL: { height: Cited<number>; hp: Cited<number>; widthForHp(hp: number): number; mountingHoles(hp: number): readonly Slot[]; railZone: Cited<number> }`,
  where `Cited<T> = { value: T; source: string }` and a `Slot` is a centre, a width and a length. `railZone` is the band
  at the top and at the bottom of the panel that the rails and screw heads occupy, where no front part may sit.

- [ ] **Step 1:** Fetch the Doepfer A-100 mechanical page (front panel height and width per HP, mounting hole positions
  and diameter) and at least one second source for any figure Doepfer does not publish (the bench spec already cites
  Elby Designs' mechanical specification, rev. 2023-08-17, and the SDIY wiki for the rail clearance). Save each page or
  its URL and sha256 under `docs/h7-seed-stack/panel/sources/`, with the fetch date.
- [ ] **Step 2: Write the failing test:** every `Cited` field has a non-empty source naming a saved document and a page or
  section; `widthForHp` and `mountingHoles` reproduce the source's own worked examples (for example its table of widths,
  if it has one); a width below 1 HP or a non-integer HP is refused.
- [ ] **Step 3: Run, expect FAIL** (`bun test tests/circuits/h7-seed-stack-panel-standard.test.ts`).
- [ ] **Step 4: Implement** `eurorack.ts` from the saved sources. Where sources disagree, record both and the choice in
  `decisions.md` (controller ruling), as the bench spec did for the 108 mm rail clearance.
- [ ] **Step 5: Run, expect PASS. Commit and push** (guards first).

### Task 2: Each panel part's cut-out and envelopes

**Files:**
- Create: `circuits/h7-seed-stack/panel/part-fronts.ts`
- Create: `tests/circuits/h7-seed-stack-panel-parts-fronts.test.ts`

**Interfaces:**
- Consumes: `PANEL_SUBSTITUTIONS`, `ALREADY_PANEL_MOUNT`, `PANEL_FEEDTHROUGHS` (`circuits/h7-seed-stack/panel-parts.ts`);
  the controls board's components from plan 1 (`boardNetwork(fits, "controls")`, `CONTROL_FIT_COMBINATIONS`).
- Produces: `PANEL_PART_FRONTS: Readonly<Record<string /* mpn */, PartFront>>`, where a `PartFront` holds: the opening
  (a circle with a cited cut-out or thread diameter, or the bulkhead's D outline and screw holes); the drill diameter by
  decision 2; the front envelope (the largest feature on the panel face: nut across corners, washer, knob, plug body,
  lens; each cited); the back envelope in plan view (the body behind the panel, from the data sheet or the footprint's
  courtyard read on disk); and the footprint-origin-to-axis offset read from the footprint file.

- [ ] **Step 1: Write the failing test:**
  - every controls-board component over all 64 fits whose MPN is a panel part has a `PartFront`, and no `PartFront` names
    an MPN the controls board does not carry (the list is derived from the model, never restated);
  - each figure carries a source naming a data sheet and page; the figures already in `CR-STACK-PANEL-PARTS` are the ones
    cited there (the test reads them from `decisions.md` only by citation, not by copying numbers into the test);
  - each drill diameter follows decision 2 from its own opening;
  - each axis offset equals the one the test re-derives from the footprint file on disk (`lib/kicad/footprint-pads.ts`
    and the file's `F.Fab` circle where the bushing is drawn), for every `h7_seed_stack:` and KiCad-library footprint.
  - Negative controls: a `PartFront` with a drill below its opening is refused; a footprint offset off by 0.1 mm is
    reported.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement** from the data sheets `CR-STACK-PANEL-PARTS` already cites (Amphenol ACJS catalogue pp. 129-134,
  Same Sky PJ-011A p. 2, NKK C74-C76, Bourns PTV09A, Kingbright WP7113ID, Neutrik NAUSBC and drawing 20006447). The knob is
  MC:279's 19 mm; a figure no source prints is refused with a message naming what is missing, never defaulted.
- [ ] **Step 4: Run, expect PASS. Commit and push.**

### Task 3: The panel criteria, written apart and approved first

**Agents:** a **criteria author** (writes Step 1-3 only; writes no code or data in Tasks 4-5), a **criteria reviewer**
(neither author nor arranger), then the owner.

**Files:**
- Create: `drafted/h7-seed-stack/panel/panel-rules.json`, `drafted/h7-seed-stack/panel/panel-intent.json`
- Create: `tools/stack/panel-rules.ts` (reads and validates the two files), `tools/stack/panel-check.ts` (holds an
  arrangement to them)
- Create: `tools/stack/panel-intent-render.ts` (the intent picture), `drafted/h7-seed-stack/panel/renders/intent.png`
- Create: `tests/stack/panel-rules.test.ts`, `tests/stack/panel-check.test.ts`
- Create: `drafted/h7-seed-stack/panel/APPROVAL.md`

**Interfaces:**
- Produces: `checkPanel(arrangement, rules, intent, fronts, standard): readonly PanelFinding[]`, each finding naming the
  rule, the parts and the measured and required figures; an empty list is a pass.

- [ ] **Step 1 (criteria author): the rules.** `panel-rules.json` states, each with a source: the usable area (the panel
  less the rail zones and a stated edge margin); the least gap between front envelopes (MC:286, 4 mm between knobs; MC:287,
  10 mm knob to footswitch nut; a stated gap for every other pair, each with its reason: a plug's body, a finger on a
  button, a nut wrench); that back envelopes do not overlap in plan view; that each control position's two fits are
  concentric; that each footswitch's LED is within a stated distance of its button. No figure in it may cite the
  arrangement.
- [ ] **Step 2 (criteria author): the intent.** `panel-intent.json` names the zones and their order on the panel (for
  example: control positions 1-6 as in the pedal's two rows of three, MC section 4.1; the two footswitch buttons with
  their LEDs; the jacks and sockets), each zone's parts by designator from `circuits/h7-seed-stack/drawing/designators.ts`,
  and why. Where MC or the spec states an order, the intent follows it and cites it.
- [ ] **Step 3: the checker, tested against the rules, not against an arrangement.** `panel-check.test.ts` builds small
  synthetic arrangements, one per rule, each failing exactly that rule, and one passing all; `panel-rules.test.ts`
  refuses a rule with no source or with a source naming `arrangement`.
- [ ] **Step 4 (criteria reviewer):** reviews the two files against the spec, MC and the data sheets, and reports in
  `docs/superpowers/plans/2026-12-16-h7-seed-stack-3-panel-execution/`. Every finding is answered before Step 5.
- [ ] **Step 5 (owner):** render the intent picture (zones over the panel outline at 26 HP, with every rule's figure in a
  table beside it) and send it alone, with only the question *"These are the zones and spacing rules the front panel
  will be arranged to. What is your verdict?"* In a separate message before it, the one question the repository cannot
  answer: *"Do your case's rails take the standard Eurorack mounting positions, <Task 1's figures>, or different ones?"*
  Record both answers verbatim (the case answer in `docs/known-gaps.md` as an owner decision; the verdict in `APPROVAL.md`
  with the two files' sha256s).
- [ ] **Step 6: Commit and push.** Task 4 does not start until `APPROVAL.md` records an approval.

### Task 4: The arrangement and the width

**Files:**
- Create: `tools/stack/panel-arrange.ts`, `circuits/h7-seed-stack/panel/arrangement.ts`
- Create: `tests/stack/panel-arrange.test.ts`, `tests/circuits/h7-seed-stack-panel-arrangement.test.ts`

**Interfaces:**
- Consumes: the approved `panel-rules.json` and `panel-intent.json` (refused if their sha256 is not the one
  `APPROVAL.md` binds), `PANEL_PART_FRONTS`, `EURORACK_PANEL`.
- Produces: `PANEL_ARRANGEMENT: { hp: number; parts: readonly { ref: string; mpn: string; centre: Point; rotation: number }[] }`
  in the panel frame (origin at the panel's top-left corner seen from the front, x right, y down, mm), with a stated
  transform to the controls board's frame for plan 4.

- [ ] **Step 1: Write the failing tests:** the arranger is deterministic (two runs, identical output); at the width it
  reports, `checkPanel` returns no finding; at every narrower width from 26 HP it reports which rule refused which parts;
  `arrangement.ts` equals the arranger's output (regenerated and compared by content, CLAUDE.md "Derived artifacts").
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement** decision 7's arranger. It places zones in the intent's order on a 0.5 mm grid, and refuses,
  naming the zone and rule, rather than relaxing anything.
- [ ] **Step 4: Run, expect PASS.** Record in `decisions.md`: the width found, each narrower width's refusal, and the
  arranger's ordering choices (controller rulings).
- [ ] **Step 5: Commit and push.**

### Task 5: The panel board file, the template PDF and the DXF

**Files:**
- Create: `tools/stack/panel-board.ts`, `drafted/h7-seed-stack/panel/h7-seed-stack-panel.kicad_pcb`
- Create: `drafted/h7-seed-stack/panel/Makefile` (targets `panel-board`, `panel-template`, `panel-dxf`, `panel-render`)
- Create: `drafted/h7-seed-stack/panel/h7-seed-stack-panel-template.pdf`, `h7-seed-stack-panel.dxf`
- Create: `integration/circuits/h7-seed-stack-panel-template.test.ts`

- [ ] **Step 1: Write the failing test** (integration tier):
  - the board file regenerates byte-identically from the arrangement;
  - the DXF (exported with `--output-units mm`, outline, holes and slots only) holds one circle per hole, each centre and
    diameter equal to the arrangement's and decision 2's to 0.01 mm, the outline equal to `widthForHp` by the height, the
    four slots at Task 1's positions, and nothing else;
  - the PDF is US Letter; `pdftotext -bbox` finds the scale bar's two end labels 283.46 pt apart (+/- 0.1 pt) and the 4 in
    bar's 288.00 pt apart; it finds every legend, every hole's diameter label, both labels at each control position, and
    the drilling note stating decision 2's rule.
  - Negative controls: the same export at `--scale 0.95` fails the scale check; a DXF with one hole moved 0.1 mm fails;
    a board with one control position's button hole removed fails.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement** the generator and the Makefile. Holes and slots as non-plated holes and `Edge.Cuts` contours;
  centre crosshairs, labels, legends, scale bars and the note on `User.Drawings` and `F.Silkscreen`; the PDF from
  `kicad-cli pcb export pdf --scale 1 --mode-single` over those layers plus `Edge.Cuts`; the DXF from
  `kicad-cli pcb export dxf --output-units mm --mode-single --layers Edge.Cuts`.
- [ ] **Step 4: Run, expect PASS.** Then print the PDF on paper and measure both scale bars with a rule: that is the
  owner's to do, and the template says so beside the bars.
- [ ] **Step 5: Commit and push.**

### Task 6: The owner's verdict on the panel drawing

- [ ] **Step 1:** Render the PDF to PNG (`pdftoppm -r 300`), record the sheet's and the render's sha256, and send the PNG
  alone with only the question *"What is your verdict on this front panel drawing for the h7 Seed stack, at <hp> HP?"*
- [ ] **Step 2:** Record the verdict verbatim in `docs/schematic/verdicts.md` against the board file's and the PDF's
  sha256. If the owner asks for a change, the change goes to whichever file owns it (a rule or zone back through Task 3's
  approval; a legend or a hole label through Task 5), and the drawing goes back to him. Only his words change its status.
- [ ] **Step 3:** On approval, record the panel width in `decisions.md` ("Panel width", fixed by the owner's verdict) and in
  `docs/known-gaps.md` as an owner decision with his words.
- [ ] **Step 4: Commit and push.**

### Task 7: Close the plan

- [ ] **Step 1:** `docs/h7-seed-stack/decisions.md` gains a "Panel" section: decisions 1-9 above as ruled, the approved
  rules and intent (by sha256), the width and why narrower widths were refused, each legend, and what any owner verdict
  changed.
- [ ] **Step 2:** Both tiers pass (`bun run test`, `bun run test:integration`) with the baseline skip count; both guards
  exit 0.
- [ ] **Step 3: Commit and push.**
