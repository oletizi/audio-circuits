# Parts lists for every board - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `make bom` produces a checked, orderable parts list for any board in the repository and for a set of boards
bought together, with Digi-Key and Mouser upload files; first used on the h7 Seed stack's six module boards.

**Architecture:** The existing parts-list tool (`tools/bom/`, verb `bom` in `tools/cli/perfboard-bom-verb.ts`) already
loads any board with a `boards/<board>/perfboard.json`, perfboard or `pcb`. This plan widens what it can derive (every
model kind, the footprints PCB boards use), lets a board keep its operating conditions in a module beside its circuit,
lets `bom.json` exclude a line with a reason, adds board sets summed into one order, and writes supplier upload files.

**Tech Stack:** TypeScript on Bun, `bun test` (unit tier `bun run test`, integration `bun run test:integration`),
make, the `part-researcher` agent, `bun run parts` (Mouser and Digi-Key lookups, `tools/suppliers/`).

**Spec:** `docs/superpowers/specs/2026-12-25-bom-every-board-design.md` (approved by the owner 2026-12-25), which
extends `docs/superpowers/specs/2026-09-30-bom-design.md`. Read both; every decision in the older file's table binds.

## Global Constraints

- Nothing in `tools/` may name a circuit, a board or a footprint library by name; rules key on the model's kind, its
  values and the footprint's NAME pattern (a project library that forks a stock footprint keeps its name).
- Refuse rather than guess: a kind, footprint or condition the tool has no rule for refuses, naming what is missing and
  where to add it. No fallbacks, no defaults that hide a missing fact (CLAUDE.md).
- `make bom` never changes a choice; choices are made by a person or the `part-researcher` agent.
- Stack purchasing, verbatim from the spec: one set, `prototype` mode, `stockQuantity` 100, `maxStockUnitPrice` 0.15
  (USD), `maxStockOverage` 0.5, `shrinkage` 0.1.
- Stack exclusions, the owner's words: *"I have my own seed modules I will use for this prototype build. I can also
  order the buss headers, standoffs, and screws myself."* - the bus headers are the `ESQ-132-14-G-D` and
  `ESQ-114-14-G-D` parts on every board. The Seed module is not a model part; standoffs and screws are not either.
- Stack calls the owner approved: DIP sockets under every DIP part (extras); the Seed board's two 1x20 sockets
  (`801-43-020-10-012000`) stay; the small pin headers and the four loop test points (`5001`) stay; bare-pad test
  points need no part.
- Credentials are read only by `tools/suppliers/credentials.ts`; never print, log or commit a key.
- TypeScript: no `any`, no `as` (except `as const`), no ts-ignore, relative `.ts` imports, files under 500 lines.
- The plan 2 freeze guards must exit 0 before every commit (the stack's circuit modules and drawings are frozen):
  `bash docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics-execution/freeze-check.sh` and
  `git diff --cached --quiet 2cb8598c2690bd60a4c49769d3d8ee1ab2921197 -- ':(glob)circuits/h7-seed-stack/*.ts' circuits/h7-seed-stack/drawing circuits/h7-seed-stack/footprints.pretty ':(glob)drafted/h7-seed-stack/h7-seed-stack-*/*.kicad_sch'`
- Process: commit and push each task with explicit paths, `git commit -F <file>`, no AI attribution lines; no `#` in
  Bash heredocs or quoted multi-line args; no sed writes; no memory files; nothing added to `docs/known-gaps.md`.
- Unit-tier baseline (from plan 4 Task 9): 4531 pass, 6 skip, 3 fail (print-pdf and bench-isolation time out at 1 s,
  the controls board's round-trip, G356). A task may not add a failure.

## Review Focus

1. A line silently missing from the order: every model part ends as a line, an excluded line with a reason, or a
   named no-part rule; the set total equals the sum of its boards. Pinned in Tasks 3 and 4.
2. A 1/4 W resistor that needs more passing because a bound was loose or absent. Pinned in Task 2 (a resistor with no
   bound under a rail it cannot survive refuses; a bound whose arithmetic exceeds the rating refuses).
3. A part counted per board instead of per set, so 100 bought six times. Pinned in Task 4.
4. An upload file that a supplier rejects or misreads (wrong columns, a supplier SKU from the other site, a quantity
   below the minimum break). Pinned in Task 5 against each supplier's documented format.
5. A stale `BOM.md` or upload file committed after a catalog or bom.json change. Pinned in Task 5's `check` hook.

---

### Task 1: Needs rules for every model kind and the footprints PCB boards use

**Files:**
- Modify: `tools/bom/needs.ts`, `tools/bom/footprints.ts`, `tools/bom/types.ts`, `tools/bom/fit.ts`,
  `tools/bom/needs-text.ts`, `tools/bom/ordering.ts` (only where a new kind or physical needs a case)
- Test: `tests/bom/needs.test.ts`, `tests/bom/footprints.test.ts`, `tests/bom/fit.test.ts`

**Interfaces:**
- Produces: `deriveNeeds` accepts every `ComponentKind`; `UNSUPPORTED_KINDS` is deleted. New `Physical` arms:
  `axial-diode` (`body: "DO-35" | "DO-41"`, `leadSpacingMm`), `radial-capacitor` (non-polarised radial; `maxDiameterMm`,
  `leadSpacingMm`), `socket-strip` (`rows`, `pins`, `pitchMm`), `pin-header` gains `rows`, `to220`, `to92` for any
  packaged kind, `test-loop`, and `module` (a footprint whose part is named only by the model's `part.mpn`: relay,
  DC-DC converter; matched on `specs.type`). `disc-capacitor` matches a `C_Disc_D<d>mm_W<w>mm_P<p>mm` name with any
  suffix (e.g. `_LaidDown`) in any library.
- Produces: `NO_PART_FOOTPRINTS` - a bare pad (`TestPoint_THTPad_*`) yields no line and is listed in `BOM.md` under
  "nothing to buy" with its designators.

- [ ] **Step 1: Failing tests.** In `tests/bom/needs.test.ts`: `diode, opamp, ic (TO-220, TO-92, relay, DC-DC), switch,
  inductor and photoresistor each derive a line`; a diode line carries `partType` and an `axial-diode` physical;
  `an opamp's line is matched on specs.type`; `a bare-pad test point yields no line and is reported as nothing to buy`;
  `an unknown footprint refuses naming the footprint and the known list`. Inductor: `henries` in the key, no current
  rating derived (stated in the rule's comment, as pots carry no wattage). Switch: `poles`/`throws` from the model.
  In `tests/bom/footprints.test.ts`: each new pattern parses the names in the inventory below and a near-miss refuses.
- [ ] **Step 2:** `bun test ./tests/bom/needs.test.ts ./tests/bom/footprints.test.ts` - FAIL on the new cases.
- [ ] **Step 3: Implement.** Footprint names to cover (the six stack boards' full inventory, read from their circuit
  modules): `Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal`, `Diode_THT:D_DO-41_SOD81_P10.16mm_Horizontal`,
  `Capacitor_THT:C_Radial_D8.0mm_H11.5mm_P3.50mm`, `h7_seed_stack:C_Disc_D12.0mm_W4.5mm_P7.50mm_LaidDown`,
  `Connector_PinSocket_2.54mm:PinSocket_{1x20,2x14,2x32}_P2.54mm_Vertical`,
  `Connector_PinHeader_2.54mm:PinHeader_{1x03,1x07,2x02}_P2.54mm_Vertical`,
  `TestPoint:TestPoint_Loop_D2.50mm_Drill1.0mm`, `TestPoint:TestPoint_THTPad_D2.0mm_Drill1.0mm`,
  `Package_TO_SOT_THT:TO-220-3_Horizontal_TabDown`, `Package_TO_SOT_THT:TO-92_Inline` (kind `ic`),
  `h7_platform:Relay_DPDT_Omron_G6K-2P-Y`, `Converter_DCDC:Converter_DCDC_RECOM_R-78E-0.5_THT`. A diode's rating
  rule: reverse voltage at least the board's highest rail (`requiredCapacitorVolts`' rail figure, unrounded), compared
  with a catalog `specs.volts`; record the rule in the needs comment. Add `Specs` fields only where a rule compares one,
  with its evidence key.
- [ ] **Step 4:** the same command - PASS; `bun run typecheck` clean; `bun run test` at baseline.
- [ ] **Step 5:** guards, commit, push.

### Task 2: Operating conditions beside the circuit, and per-part bounds

**Files:**
- Modify: `tools/perfboard/declaration.ts` (optional `bomConditions` path), `tools/bom/run.ts`,
  `tools/bom/rail-bound.ts`, `tools/bom/conditions.ts`
- Test: `tests/bom/rail-bound.test.ts`, `tests/bom/conditions.test.ts`, `tests/bom/run.test.ts`,
  `tests/perfboard/declaration.test.ts`

**Interfaces:**
- Produces: `DeclarationCommon.bomConditionsPath?: string` (from `"bomConditions"` in `perfboard.json`, resolved from
  `dir`). When present, `bomConditions` is read from that module instead of the circuit module; absent, behaviour is
  unchanged.
- Produces: `RailBoundPower.bounds?: Readonly<Record<string, PartBound>>`, keyed by component id, with
  `type PartBound = { readonly volts: number; readonly basis: string } | { readonly amps: number; readonly basis: string }`.
  A resistor with a bound is rated `V^2/R` (volts) or `I^2 R` (amps) instead of the whole rail; a 0 ohm resistor needs
  an `amps` bound. A potentiometer is accepted only with a bound, rated over its end-to-end resistance (`volts`) or
  `I^2 R` (`amps`, required when its wiper is tied to an end).
- Consumes: `railBoundResistorWatts(network, railBound, where)` keeps its signature.

- [ ] **Step 1: Failing tests:** `a bomConditions path in perfboard.json is read instead of the circuit module`;
  `a resistor whose V^2/R over the rail exceeds ratedWatts and has no bound refuses, naming it and the basis`;
  `a volts bound rates V^2/R`; `an amps bound rates I^2 R`; `a 0 ohm resistor without an amps bound refuses`;
  `a bound whose result exceeds ratedWatts refuses`, `a bound on an id the circuit lacks refuses`,
  `a potentiometer with no bound still refuses`, `a rheostat-wired pot with a volts bound refuses`.
- [ ] **Step 2:** `bun test ./tests/bom/rail-bound.test.ts ./tests/bom/conditions.test.ts ./tests/bom/run.test.ts ./tests/perfboard/declaration.test.ts` - FAIL.
- [ ] **Step 3:** implement; every refusal names the part, the figure and the basis it contradicts.
- [ ] **Step 4:** the same command - PASS; typecheck; unit tier at baseline.
- [ ] **Step 5:** guards, commit, push.

### Task 3: Excluding a line with a reason

**Files:**
- Modify: `tools/bom/board-bom.ts`, `tools/bom/report.ts`, `tools/bom/render.ts`, `tools/bom/bulk.ts`
- Test: `tests/bom/board-bom.test.ts`, `tests/bom/report.test.ts`, `tests/bom/render.test.ts`

**Interfaces:**
- Produces: `BoardBom.excluded: readonly Exclusion[]`, `interface Exclusion { readonly line: string; readonly why: string }`
  (`"excluded"` in `bom.json`, optional, default empty). An excluded line is not unchosen, is not bought, and appears in
  `BOM.md` under "Not bought here" with its designators and reason. A line both chosen and excluded refuses; an
  exclusion naming no derived line is reported as removed (like a stale choice).

- [ ] **Step 1: Failing tests:** `an excluded line is complete, not bought, and rendered with its reason`;
  `a line in both lines and excluded refuses`; `an exclusion for a line the circuit no longer has is reported`;
  `an empty why refuses`.
- [ ] **Step 2:** `bun test ./tests/bom/board-bom.test.ts ./tests/bom/report.test.ts ./tests/bom/render.test.ts` - FAIL.
- [ ] **Step 3:** implement.
- [ ] **Step 4:** PASS; typecheck; unit tier at baseline.
- [ ] **Step 5:** guards, commit, push.

### Task 4: Board sets bought as one order

**Files:**
- Create: `tools/bom/set.ts` (parse `bom-set.json`, load members, sum), `tools/bom/run-set.ts`, `make/bom-set.mk`
- Modify: `tools/cli/perfboard-bom-verb.ts` (a directory holding `bom-set.json` runs the set)
- Test: `tests/bom/set.test.ts`, `tests/bom/run-set.test.ts`

**Interfaces:**
- Produces: `bom-set.json`: `{ "boards": ["../h7-seed-stack-power", ...], "sets": 1, "purchasing": { ...Purchasing } }`;
  `interface BomSet { readonly dir: string; readonly boards: readonly string[]; readonly sets: number; readonly purchasing: Purchasing }`,
  `parseBomSet(json: unknown, file: string): BomSet`, `runBomSet(dir: string, deps?: BomDeps): Promise<BomRun>`.
- Behaviour: each member is evaluated as `make bom` evaluates it (its own `bom.json` choices, extras and exclusions);
  bought items with the same catalog id are summed across members, times `sets`, before `planBuys` runs with the set's
  purchasing. A member's own `purchasing` is used only for its own `BOM.md`. The set writes `BOM.md` in its directory:
  per catalog part, the total, the boards and designators it covers, and the buy. The set is complete only when every
  member is complete; an incomplete member is named.

- [ ] **Step 1: Failing tests:** `the same part on two boards is one line with the summed need`; `sets multiplies the
  need`; `a 0.05 USD stock part needed 6 times across three boards is bought 100 once, not per board`; `an incomplete
  member makes the set incomplete and is named`; `a board listed twice refuses`; `a member directory with no
  perfboard.json refuses`.
- [ ] **Step 2:** `bun test ./tests/bom/set.test.ts ./tests/bom/run-set.test.ts` - FAIL.
- [ ] **Step 3:** implement; `make/bom-set.mk` gives a set directory `make bom` and nothing else.
- [ ] **Step 4:** PASS; typecheck; unit tier at baseline.
- [ ] **Step 5:** guards, commit, push.

### Task 5: Digi-Key and Mouser upload files

**Files:**
- Create: `tools/bom/upload.ts`
- Modify: `tools/bom/run.ts`, `tools/bom/run-set.ts`, the `check` hook (`checkBoardBom`, and a set equivalent)
- Test: `tests/bom/upload.test.ts`

**Interfaces:**
- Produces: `uploadFiles(items, plan): ReadonlyMap<string, string>` - supplier file name -> CSV text, for the suppliers
  that have a documented BOM upload: `digikey-upload.csv`, `mouser-upload.csv`, written beside `BOM.md`.
- Behaviour: each file is the WHOLE order at that supplier: every bought item that has a source from it, at the
  quantity the buy plan suggests for that source, its supplier part number (`sku`), manufacturer part number, and a
  customer reference naming board(s) and designators. `BOM.md` states each supplier's order total and lists the items
  that supplier does not carry, so the owner can order from one site or split. Column layout and header text come from
  each supplier's own BOM-upload documentation; cite the URL and the date read in `upload.ts`'s comment. An item with no
  `sku` at a supplier refuses (naming the catalog entry) rather than being written without one.
- `check` fails when a committed upload file differs from a fresh rendering.

- [ ] **Step 1: Failing tests:** `each supplier file lists every item it carries at the plan's quantity`; `an item only
  at Mouser is absent from the Digi-Key file and named in BOM.md as not carried there`; `a source with no sku refuses`;
  `a customer reference names the boards and designators`; `check reports a stale upload file`.
- [ ] **Step 2:** `bun test ./tests/bom/upload.test.ts` - FAIL.
- [ ] **Step 3:** implement.
- [ ] **Step 4:** PASS; typecheck; unit tier at baseline.
- [ ] **Step 5:** guards, commit, push.

### Task 6: The h7 Seed stack's conditions, choices and set

**Files:**
- Create: `circuits/h7-seed-stack/bom/conditions.ts` (shared rails and bounds) and one module per board exporting
  `bomConditions` (`circuits/h7-seed-stack/bom/<board>.ts`); `boards/h7-seed-stack-<board>/bom.json` (six);
  `boards/h7-seed-stack-set/bom-set.json` and its `Makefile`
- Modify: `boards/h7-seed-stack-<board>/perfboard.json` (add `"bomConditions"`), six

**Interfaces:**
- Consumes: Task 2's `bomConditions` path and `PartBound`; Task 3's `excluded`; Task 4's `bom-set.json`.

- [ ] **Step 1:** Write each board's conditions: the rails the board's circuit ports carry, `ratedWatts` 0.25 with the
  parts-list design's basis (1/4 W, "the smallest size the layouts assume"), and a bound for every resistor and
  trimmer the rail refuses. Each bound's `basis` states the arithmetic from the circuit (the node voltages either side,
  or the current, read from the model and its datasheets). If any part genuinely needs more than 1/4 W, STOP and report
  it: the model's part is the owner's to change, not this task's.
- [ ] **Step 2:** Write each `bom.json`: the purchasing above; `excluded` for the `ESQ-132-14-G-D` and
  `ESQ-114-14-G-D` lines with the owner's words as `why`; extras: one DIP socket per DIP part, matched to its pin count
  (catalog accessory entries researched in Task 7); `lines` left empty.
- [ ] **Step 3:** Write `boards/h7-seed-stack-set/bom-set.json` (the six boards, `sets` 1, the purchasing above).
- [ ] **Step 4:** `make -C boards/h7-seed-stack-set bom` - expected: runs, every model part is a line, an exclusion or
  nothing-to-buy, and every line is reported unchosen (exit 1). Save the unchosen list to the task report.
- [ ] **Step 5:** guards, commit, push.

### Task 7: Research every unchosen line

**Files:**
- Create: `parts/<id>.json`, one per new catalog part
- Modify: `boards/h7-seed-stack-<board>/bom.json` `lines` and `extras`

- [ ] **Step 1:** Dispatch the `part-researcher` agent (`.claude/agents/part-researcher.md`) over Task 6's unchosen
  list, in batches of at most 15 lines. Where the model names an order code (`part.mpn`), the line's part is that part:
  confirm it at Digi-Key and Mouser with `bun run parts lookup`, record its SKU at each, and write the catalog entry
  with evidence; choose a substitute only when neither site lists it, and say so in `why`. Mark resistors, ceramic
  capacitors and pin headers `stock: true` when their unit price makes them commodity parts.
- [ ] **Step 2:** `make -C boards/h7-seed-stack-set bom` - expected exit 0: no unchosen, unmet or unknown line.
- [ ] **Step 3:** guards, commit, push (catalog entries and bom.json together, per batch).

### Task 8: Generate, check and hand over

- [ ] **Step 1:** `make -C boards/h7-seed-stack-<board> bom` for each board and `make -C boards/h7-seed-stack-set bom`;
  commit every `BOM.md` and both upload files.
- [ ] **Step 2:** `make check` passes on the stack boards (the BOM hook finds nothing stale); unit tier at baseline;
  `bun run test:integration` unchanged from before this plan.
- [ ] **Step 3:** Commit the execution record at `docs/superpowers/plans/2026-12-25-bom-every-board-execution/`
  (ledger, rulings, reviews), with a README saying it is not findings.
- [ ] **Step 4:** Tell the owner, in plain words: each supplier's total, what each lacks, what was excluded and why, and
  the two file paths and GitHub links to upload.
