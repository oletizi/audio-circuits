# The bench build packet Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `make bench-packet` writes one printable US Letter PDF carrying both
off-board experiment circuits' build steps, hookup, bench procedures and
schematic pages, every node derived from the model.

**Architecture:** Three HTML parts printed by the existing `tools/guide/` print
path, concatenated with two freshly exported schematic PDFs between them, so
every insertion point is a document boundary and no page arithmetic is needed.
Build steps come from a per-circuit `BUILD_STAGES` declaration checked for exact
coverage against the circuit's copperhead intent; the hookup section comes from
`rigPt2399Core()` by designator; the procedures are the committed `BENCH.md`
files rendered, not transcribed.

**Tech Stack:** TypeScript on Bun; `kicad-cli` 10.0.5 for the schematic export;
Chrome via `HTML_TO_PDF` for printing; `qpdf` 12.3.2 via `PDF_MERGE` for
concatenation and page measurement. All three resolve through
`tools/cli/resolved-default.ts`.

**Spec:** `docs/superpowers/specs/2026-12-12-bench-build-packet-design.md`
(revision 4; approved by the owner at revision 3, 2026-12-12 — revision 4
records his answer to the one owner question and changes only what the cover
quotes)

**This plan is at revision 3.** Revision 2 answered an external review of the
plan on PR #35. **Revision 3 follows the owner's answer of 2026-12-12** — *"looks
good means approved"* — and carries it into Task 5 and Task 8: the cover prints
both of his recorded lines, each quotation parses from its own anchored line, and
the cover test that forbade the word `approved` outright is replaced by one that
permits it **only inside his quotation**. No task was added, removed or relaxed.

## Global Constraints

- **US Letter.** The owner has no A4 printer. The build pages print portrait;
  both schematic pages are US Letter landscape (792 × 612 pt), and this needs no
  mixed-orientation notice — `samePaper` in `tools/guide/paper.ts` is
  deliberately orientation-blind and says why.
- **No change to `tools/guide/`.** It produces the operator's real board
  packets. Read from it; do not edit it. `SCHEMATIC_PAGE = 2` in
  `tools/guide/merge-pdf.ts` is why this packet concatenates rather than inserts.
- **No change to any committed sheet, `.kicad_pro`, or sheet sha256.** The
  owner's verdict is bound to those bytes.
- **EXPORT WITHOUT `--black-and-white`.** Measured 2026-12-12: the committed
  pages' content streams match a colour export exactly for both circuits
  (`55044caa…` and `6699abc3…`), and differ from a `--black-and-white` export.
  `tools/guide/schematic-export.ts`'s `defaultExportSchematicPdf` passes that
  flag, so **it must not be reused here** — reusing it would print a different
  rendering than the page the owner gave his verdict on. Export with
  `["sch", "export", "pdf", "--output", pdfPath, schPath]`, as
  `tools/draught/draw-render.ts:220` does.
- **NEVER COMPARE A `kicad-cli` PDF BY WHOLE-FILE HASH.** Measured 2026-12-12:
  two exports of one sheet one second apart differ in exactly **one byte**,
  `/CreationDate (D:2026:12:12:08:06:03)` versus `…:04`. A whole-file hash
  comparison passes when two exports land in the same second and fails
  otherwise — green most of the time. Compare the **filtered content stream**
  through qpdf's own parser, which is stable across exports and differs between
  the two circuits.
- **Read a PDF through `qpdf`, never through a regex over the bytes.**
  `tools/guide/merge-pdf.ts` states the reason: *"a second PDF parser written
  for one step is a second thing that can be wrong, and this repository has
  already produced one false reading that way."*
- **`qpdf` MUST EXIT 0. THE REFUSAL ON EXIT 3 IS INHERITED, NOT RELAXED.** The
  design is explicit: *"`qpdf` exits 3 on success with warnings, and
  `tools/guide/merge-pdf.ts` refuses that, on the reasoning that a warning means
  a malformed input. That refusal is inherited, not relaxed."* **This plan said
  "accepts exit 0 or 3" until the external review caught it, and that was wrong
  twice over**: it contradicted the approved design, and it was incoherent with
  itself, because `concatPdfs` reads its own output back through
  `defaultPdfPageCount`, whose `run()` refuses every nonzero status — so a run
  that "accepted" 3 would have failed anyway, with a misleading message. The
  measured fact (qpdf exits 3 on success with warnings) is the criterion; *"so
  accept 3"* was my mechanism, and this repository had already tested that
  mechanism and rejected it for these inputs: the inputs are its own printed
  parts and the export of a committed sheet, so there is no legitimate warning.
- **Chrome exits 0 when it prints nothing**, and **existence plus `%PDF` does
  not establish freshness.** `tools/guide/print-pdf.ts`'s `assertPrinted` checks
  `fs.existsSync` and the magic bytes, neither of which can tell this run's
  output from last run's file at the same path. Print into a fresh per-run
  directory and publish only after verification.
- **No parts list is generated.** Both `BENCH.md` files carry one. No MPNs, no
  suppliers, no `bom.json`, no `parts/` catalog — `docs/known-gaps.md` **G245**.
- **No breadboard layout and no wiring topology.** A net prints as one row
  naming every pin, with no topology stated: daisy chain, star or rail is
  placement and the owner's at the bench.
- **No agent verdict on the packet, in the document, the code or any commit
  message.** Not readable, not clear, not ready. `EVALUATING-DRAWINGS.md` §5:
  the packet quotes the recorded verdict verbatim with its date and claims
  nothing beyond it.
- **Imports are explicit relative paths with the file extension** —
  `"../lib/model/index.ts"`, never `"../lib/model"` and never `@/`. The project
  `CLAUDE.md` overrides the global `@/` rule.
- **No fallbacks and no mock data outside test code.** Throw, naming what is
  missing, where to fix it, and why it is not defaulted.
- **Code files no larger than 300–500 lines.**
- **Do not write `boards/pt2399-core/` or `circuits/pt2399-core/pt2399-core.kicad_pcb`.**
  Read-only. Do not run `make geometry-pt2399-core`.
- **Never use `sed` for write or execute operations**; use Edit/Write. Never put
  `#` inside a Bash heredoc or multi-line quoted argument — write a file and use
  `git commit -F`. No git hooks, and never `--no-verify`.
- **No Claude/AI attribution in any commit message.** No `Co-Authored-By`, no
  `Claude-Session:`, no generated-with footer.
- **Do not write memory files** (`~/.claude/projects/*/memory/`).
- `docs/known-gaps.md` is FROZEN. Owner decisions only, verbatim.

## Review Focus

Five failure modes the spec implies that no task's happy path exercises. Each
line's test is added to the task that owns the code.

1. **A `kicad-cli` export compared by whole-file hash passes or fails by the
   clock.** One byte of `/CreationDate` moves per second. Task 6 pins it with a
   control that two exports of one sheet differ in whole-file bytes and agree in
   content stream — so the trap is proven real rather than assumed.
2. **Chrome exits 0 having printed nothing — and at a fixed output path that
   publishes the PREVIOUS run's file.** Existence and `%PDF` both pass on a
   stale part. Task 8 prints into a fresh per-run directory, publishes only
   after every check, and has a control that pre-seeds an old part and makes the
   converter exit zero without writing.
3. **A nonzero `qpdf` status must refuse, including 3.** The hazard here is the
   opposite of what it looks like: knowing that qpdf exits 3 on success invites
   accepting it, and **this plan did accept it until the external review caught
   it.** Task 6 requires status 0 and asserts the diagnostic is attached.
4. **A later edit to a `BENCH.md` introduces a construct the renderer does not
   handle, or retitles a slice heading.** Either must stop the build naming the
   line or the heading — never drop a procedure step or relocate a caution
   silently. Task 1 renders both committed files on every run and asserts no
   refusal, plus a refusal per unsupported construct and per absent heading.
5. **A blank recording cell collapses to nothing when printed, so there is
   nowhere to write.** Their whole purpose is to be filled in with a pen. Task 8
   asserts every blank-cell row carries the min-height class, and the packet is
   printed and read on paper before it is offered as finished — no automated
   check can see a column clipped at a page edge.

---

## File Structure

| file | responsibility |
| --- | --- |
| `circuits/cmos-chaos-lfo/cmos-chaos-lfo.packet.ts` | the LFO's `BUILD_STAGES` and its two slice headings |
| `circuits/vco-current-drive/vco-current-drive.packet.ts` | the drive's `BUILD_STAGES` and its one slice heading |
| `tools/bench-packet/markdown.ts` | render a closed markdown subset, in declared slices; refuse by name |
| `tools/bench-packet/stages.ts` | `BuildStage`, stage rendering, coverage assertion |
| `tools/bench-packet/hookup.ts` | the hookup section from `rigPt2399Core()`, by designator |
| `tools/bench-packet/verdict.ts` | parse the four bound hashes from `verdicts.md`, check them |
| `tools/bench-packet/concat-pdf.ts` | export the sheets, concatenate, check count, size and page identity |
| `tools/bench-packet/packet.ts` | assemble the three HTML parts and the cover |
| `tools/bench-packet/packet-cli.ts` | the `make bench-packet` entry point |
| `make/bench-packet.mk` | the root-level target, included from `Makefile` |
| `tests/circuits/bench-parts-tables.test.ts` | pin the hand-typed parts tables to the model |
| `docs/vco-current-drive/BENCH.md` | **modified**: the two off-page figures inline, and the step the deferred VCO row defers to |

`build/packet/` is the output and is already git-ignored by `build/*`.

---

### Task 1: The markdown renderer and its slices

**Files:**
- Create: `tools/bench-packet/markdown.ts`
- Test: `tests/bench-packet/markdown.test.ts`

**Interfaces:**
- Consumes: `STYLE`, `table`, `plainTable`, `tableWithHead` from
  `../guide/guide-page.ts` (read-only).
- Produces:
  - `export function renderMarkdown(source: string, path: string): string`
  - `export function renderSlice(source: string, path: string, headings: readonly string[]): string`
  - `export function renderExcept(source: string, path: string, headings: readonly string[]): string`

  `headings` are exact `## ` heading texts without the marker. `renderSlice`
  emits those sections in the order they appear in the file; `renderExcept`
  emits every other section, preamble included.

  **Preflight ruling (controller, 2026-12-12): there is no `MarkdownSlice`
  interface.** Revision 2 declared one and **no task consumes it** — Task 8
  passes `FRONT_HEADINGS`, a `readonly string[]`, straight to `renderSlice`. An
  exported type with no consumer is what the review rubric treats as a defect,
  so it is struck rather than written and then flagged.

- [ ] **Step 1: Write the failing tests**

```ts
test("renders every construct the two committed procedures use", () => {
  const lfo = readFileSync("docs/cmos-chaos-lfo/BENCH.md", "utf8")
  const drive = readFileSync("docs/vco-current-drive/BENCH.md", "utf8")
  expect(() => renderMarkdown(lfo, "docs/cmos-chaos-lfo/BENCH.md")).not.toThrow()
  expect(() => renderMarkdown(drive, "docs/vco-current-drive/BENCH.md")).not.toThrow()
})

test("refuses each unsupported construct, naming the line number", () => {
  // Each pair is [source, the construct's name]. Every construct sits on line 3
  // of the fixture below, which is what the assertion pins.
  for (const [source, construct] of [
    ["```ts\ncode\n```", "fenced code block"],
    ["[a](http://x)", "link"],
    ["![a](x.png)", "image"],
    ["> quoted", "blockquote"],
    ["*italic*", "italic"],
    ["<b>raw</b>", "raw HTML"],
  ] as const) {
    expect(() => renderMarkdown(`# T\n\n${source}\n`, "t.md")).toThrow(/t\.md:3/)
    expect(() => renderMarkdown(`# T\n\n${source}\n`, "t.md")).toThrow(new RegExp(construct))
  }
})

test("a slice heading that is absent refuses, naming the heading", () => {
  expect(() => renderSlice("# T\n\n## Parts\n\nx\n", "t.md", ["Parts", "Cautions"]))
    .toThrow(/Cautions/)
})

test("slice and except partition the document", () => {
  const src = "# T\n\npre\n\n## A\n\na\n\n## B\n\nb\n"
  expect(renderSlice(src, "t.md", ["A"])).toContain(">A<")
  expect(renderSlice(src, "t.md", ["A"])).not.toContain(">B<")
  expect(renderExcept(src, "t.md", ["A"])).toContain(">B<")
  expect(renderExcept(src, "t.md", ["A"])).not.toContain(">A<")
})

test("a blank table cell carries the writable class", () => {
  expect(renderMarkdown("# T\n\n| A | B |\n| --- | --- |\n| x | |\n", "t.md"))
    .toContain('class="writable"')
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test tests/bench-packet/markdown.test.ts`
Expected: FAIL — `renderMarkdown` is not defined.

- [ ] **Step 3: Implement the three functions in `tools/bench-packet/markdown.ts`**

The supported set, measured from the two files and closed: `h1`, `h2`,
paragraphs, tables, ordered lists with lazy continuation lines, bullets, bold,
and inline code. Everything else throws naming the path, the line number and the
construct. Table cells that are empty after trimming get `class="writable"` so
the stylesheet can give them print height.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `bun test tests/bench-packet/markdown.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add tools/bench-packet/markdown.ts tests/bench-packet/markdown.test.ts
git commit -F <message file>
```

---

### Task 2: Build stages and coverage

**Files:**
- Create: `tools/bench-packet/stages.ts`
- Create: `circuits/cmos-chaos-lfo/cmos-chaos-lfo.packet.ts`
- Create: `circuits/vco-current-drive/vco-current-drive.packet.ts`
- Test: `tests/bench-packet/stages.test.ts`

**Interfaces:**
- Consumes: `intentFromNetwork` and `CopperheadIntent` from
  `../draught/intent-from-network.ts`; each circuit's `DESIGNATORS` and
  `PIN_NUMBERS`; each circuit's existing `*.drawing.ts` for the intent inputs.
- Produces:
  - `export interface BuildStage { readonly title: string; readonly refs: readonly string[]; readonly note?: string }`
  - `export const BUILD_STAGES: readonly BuildStage[]` from each
    `*.packet.ts`, alongside `export const FRONT_HEADINGS: readonly string[]`
  - `export function renderStages(stages: readonly BuildStage[], intent: CopperheadIntent): string`
  - `export function assertStageCoverage(stages: readonly BuildStage[], intent: CopperheadIntent, designators: readonly string[]): void`

  A net prints in the stage where the last of its pins' parts is fitted.

- [ ] **Step 1: Write the failing tests**

```ts
const CASES = [
  { name: "cmos-chaos-lfo", stages: LFO_STAGES, intent: lfoIntent(), designators: lfoDesignators() },
  { name: "vco-current-drive", stages: DRIVE_STAGES, intent: driveIntent(), designators: driveDesignators() },
] as const

test.each(CASES)("$name: refs are exactly the model's designators, no repeats", (c) => {
  const refs = c.stages.flatMap((s) => s.refs)
  expect(new Set(refs).size).toBe(refs.length)
  expect([...refs].sort()).toEqual([...c.designators].sort())
})

test.each(CASES)("$name: every net's printed pin set equals the intent's exactly", (c) => {
  const printed = printedNetPins(renderStages(c.stages, c.intent))
  for (const net of c.intent.nets) {
    expect(printed.get(net.name)).toEqual(new Set(net.pins))
  }
  expect([...printed.keys()].sort()).toEqual(c.intent.nets.map((n) => n.name).sort())
})

test.each(CASES)("$name: noConnect pins are their own set, not net rows", (c) => {
  expect(printedNoConnect(renderStages(c.stages, c.intent))).toEqual(new Set(c.intent.noConnect))
})

test.each(CASES)("$name: coverage passes as committed", (c) => {
  expect(() => assertStageCoverage(c.stages, c.intent, c.designators)).not.toThrow()
})

// The controls. Each must fail, or the coverage assertion establishes nothing.
test("dropping one ref from a stage fails", () => { /* drop LFO_STAGES[0].refs[0] */ })
test("adding a ref the model does not have fails", () => { /* push "R999" */ })
test("dropping a noConnect pin fails", () => { /* intent minus one noConnect */ })
test("exchanging two pins between two nets fails, with every count preserved", () => {
  // swap one pin between two two-pin nets: pin counts, net count and total
  // pins are all unchanged, and set equality must still catch it
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test tests/bench-packet/stages.test.ts`
Expected: FAIL — `BUILD_STAGES` is not defined.

- [ ] **Step 3: Write `BUILD_STAGES` for both circuits**

Stuffing order, one stage per coherent group, every designator in the circuit's
`DESIGNATORS` appearing exactly once. `note` carries a physical caution only
where one belongs to that stage.

Measured from `drawingIntent()` in each `*.drawing.ts` on 2026-12-12:

| | nets | endpoints | two-pin nets | `GND` pins | `noConnect` | parts |
| --- | --- | --- | --- | --- | --- | --- |
| `cmos-chaos-lfo` | 17 | 58 | 8 | 12 | 3 | 21 |
| `vco-current-drive` | 14 | 49 | 5 | 11 | **0** | 19 |

**The drive has no `noConnect` pins at all**, so its open-pin set is empty and
that assertion passes trivially for it. The drop-a-`noConnect`-pin control can
only be exercised on the LFO — do not read its inapplicability on the drive as
the control being broken.

Also export `FRONT_HEADINGS`: `["Parts", "Which capacitors must be film"]` for
the LFO, `["Parts"]` for the drive. Measured — the drive's `## Parts` section
carries the R13 collision warning and the C11 polarity caution inside it; the
LFO's R13 warning is inside its `## Parts` and the film requirement is its own
heading.

- [ ] **Step 4: Implement `renderStages` and `assertStageCoverage` in `tools/bench-packet/stages.ts`**

Coverage compares three things as sets and refuses naming what differs: refs
against `designators`, each net's printed pins against `net.pins`, and the
printed open-pin set against `intent.noConnect`. Set equality rather than
presence or counts, because a swap preserves both.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `bun test tests/bench-packet/stages.test.ts`
Expected: PASS, including all four controls failing as required.

- [ ] **Step 6: Commit**

---

### Task 3: The hookup section

**Files:**
- Create: `tools/bench-packet/hookup.ts`
- Test: `tests/bench-packet/hookup.test.ts`

**Interfaces:**
- Consumes: `rigPt2399Core` from `../../circuits/vco-current-drive/rig-pt2399-core.ts`.
- Produces:
  - `export interface HookupEndpoint { readonly ref: string; readonly pin: string }`
  - `export interface HookupRow { readonly net: string; readonly endpoints: readonly HookupEndpoint[]; readonly deferred: boolean }`
  - `export function hookupRows(): readonly HookupRow[]`
  - `export function hookupRowsFrom(rig: Network): readonly HookupRow[]`
  - `export function assertHookup(rows: readonly HookupRow[]): void`
  - `export function renderHookup(rows: readonly HookupRow[]): string`

  The external endpoints resolve from the component whose id is
  `core_power_signal_header`, **by designator, reading its pin numbers off the
  model** — never by walking a net and taking a pin.

  **Preflight ruling (controller, 2026-12-12): `hookupRowsFrom` and
  `assertHookup` are declared here because this task's own tests call them** and
  revision 2's Produces block named neither. `hookupRows()` is
  `hookupRowsFrom(rigPt2399Core())`; the injectable form is what the renamed-header
  test needs.

  **AND `assertHookup` MUST RE-RESOLVE ITS EXPECTATIONS FROM `rigPt2399Core()`
  ITSELF, NEVER FROM THE ROWS IT IS HANDED.** The swap control
  (`assertHookup(swapAcrossRows(…))` must throw) can only fail if the expected
  endpoint for each rail comes from the model independently — J1's pin whose net
  is `+5V` is pin 1 because the model says so. Derived from the rows, every swap
  satisfies it. **This is precisely the defect the external review found in
  revision 1's Task 6**, where expectations came from the inputs and the test
  beside them could not fail; it is called out here because the same shape was
  one function signature away from recurring.

- [ ] **Step 1: Write the failing tests**

```ts
// Measured from rigPt2399Core() on 2026-12-12: 64 components, 45 nets.
const EXPECTED = {
  CV: new Set(["lfo_shape_select:2", "drive_depth_pot:cw"]),
  VCO: new Set([
    "drive_fixed_delay_resistor:a", "drive_collector_blocking_diode:anode",
    "core_power_signal_header:3", "core_delay_ic:6",
  ]),
}

// What each RAIL row instructs. MY CALL, and the reason is the design's own
// non-goal: a rail row that named all 10 or all 34 pins would either restate
// the stage rows that already cover the pins inside each block - "a second copy
// of anything the BENCH.md files already carry" - or choose daisy chain, star
// or rail between them, which is placement and his. So a rail row instructs the
// SOURCE pin on J1 and names each block's own rail net as the destination,
// choosing no pin inside a block.
const RAIL_PLUS5V = new Set(["core_power_signal_header:1", "lfo:+5V", "drive:+5V"])
const RAIL_GND = new Set(["core_power_signal_header:2", "lfo:GND", "drive:GND"])

test("each rig net's endpoint group equals its measured pin set exactly", () => {
  const rows = hookupRows()
  for (const [net, pins] of Object.entries(EXPECTED)) {
    expect(endpointKeys(rows, net)).toEqual(pins)
  }
})

// THE RAILS ARE ASSERTED AS EXACT SETS, NOT COUNTS. Revision 1 of this plan
// checked only cardinality (10 and 34) plus the presence of J1.1 and J1.2, and
// the external review is right that exchanging two endpoints between +5V and
// GND preserves every one of those assertions.
test("each rendered rail row instructs exactly its expected endpoint set", () => {
  expect(instructedEndpoints(renderHookup(hookupRows()), "+5V")).toEqual(RAIL_PLUS5V)
  expect(instructedEndpoints(renderHookup(hookupRows()), "GND")).toEqual(RAIL_GND)
})

test("exchanging J1 pin 1 and J1 pin 2 between the two rail rows fails", () => {
  expect(() => assertHookup(swapAcrossRows(hookupRows(), "+5V", "GND"))).toThrow()
})

// WHAT THE RIG CONTAINS AND WHAT THE PAPER INSTRUCTS ARE TWO SETS, and the
// review's sharpest point is that proving the first does not prove the second:
// the VCO rig net legitimately contains core_delay_ic:6, and the paper must
// never instruct it.
test("the external rows instruct J1 pins; U1 pin 6 appears only as a note", () => {
  const html = renderHookup(hookupRows())
  expect(instructedEndpoints(html, "VCO")).toEqual(new Set(["core_power_signal_header:3"]))
  expect(instructionCells(html).join(" ")).not.toMatch(/U1 pin 6/)
  expect(html).toContain("J1 pin 3")
  expect(noteCells(html).join(" ")).toMatch(/U1 pin 6/)
})

test("the VCO row is deferred and the rails are not", () => {
  const byNet = new Map(hookupRows().map((r) => [r.net, r]))
  expect(byNet.get("VCO")?.deferred).toBe(true)
  expect(byNet.get("+5V")?.deferred).toBe(false)
})

test("exchanging two endpoints across two rows fails", () => { /* swap, assert throw */ })

test("a renamed header refuses by name", () => {
  expect(() => hookupRowsFrom(rigWithout("core_power_signal_header")))
    .toThrow(/core_power_signal_header/)
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test tests/bench-packet/hookup.test.ts`
Expected: FAIL — `hookupRows` is not defined.

- [ ] **Step 3: Implement `hookupRows` and `renderHookup`**

`hookupRows` walks `rigPt2399Core()`'s components and units, collecting each
net's pins, then resolves the core-board end of `+5V`, `GND` and `VCO` through
the header component looked up by id. A missing header throws naming it. The
`VCO` row is marked `deferred`, and `renderHookup` prints a deferred row as the
last connection to make, stating that it waits for the drive procedure, with no
tick box on the cover.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `bun test tests/bench-packet/hookup.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

---

### Task 4: Pin the hand-typed parts tables to the model

**Files:**
- Create: `tests/circuits/bench-parts-tables.test.ts`
- Create: `tools/bench-packet/parts-tables.ts`

**Interfaces:**
- Produces:
  - `export interface PartsRow { readonly designator: string; readonly value: string }`
  - `export function parsePartsTable(source: string, path: string): readonly PartsRow[]`

  Grouped rows are expanded. **The first column is the designators and the
  second is the values; any further column is ignored.** Both committed tables
  have three columns and the third carries commas of its own
  (`| RV1, RV2, RV3 | 500K linear, wired as rheostats | RATE A, B, C |`), so a
  split taken over the whole row rather than over column 2 reads the notes as
  values.

  **PREFLIGHT RULING (controller, 2026-12-12): THE DESIGN'S COUNT RULE, TAKEN
  LITERALLY, REFUSES A ROW THE DESIGN REQUIRES TO PARSE.** The design says the
  parser *"decides by count — one value item means shared, N items for N
  designators means positional — and refuses, naming the line, on any other
  count"*, and in the paragraph above it names
  `RV1, RV2, RV3` / `500K linear, wired as rheostats` as *"three designators
  against a value phrase that contains a comma and is **not** positional"*, whose
  pairing the fixtures must assert. Those two sentences cannot both hold: that
  cell splits into **two** items against **three** designators, which is "any
  other count". The spec is the binding authority and here it contradicts itself,
  so the rule is narrowed by the smallest amount that keeps every real row
  parsing as the design says it must:

  1. Split column 2 on commas, trimming each item.
  2. `items.length === designators.length` → **positional**.
  3. `items.length === 1` → **shared**.
  4. `items.length > 1`, counts disagree, and **every item parses as a component
     value** through `parseValue` from `../../lib/model/units.ts` → **refuse,
     naming the line**.
  5. Otherwise → **shared**, the cell verbatim.

  **Measured 2026-12-12, which is why rule 4 discriminates and a bare count
  cannot:** `parseValue` accepts `10K`, `10u`, `100n`, `22K` and `4M7`, and
  throws on `SP3T`, `SPDT`, `500K linear`, `wired as rheostats` and the whole
  phrase `500K linear, wired as rheostats`. So the RV row reaches rule 5 and is
  shared, and `SW1, SW2` / `SP3T, SPDT` is positional by rule 2 before
  parseability is ever consulted.

  **The design's stated residual hazard is unchanged**: a shared phrase carrying
  exactly N−1 commas whose parts all parse as values would still read as
  positional, which is why every grouped row in both files is asserted verbatim.
  **What this ruling gives up** is a refusal on unparseable prose with a
  mismatched comma count — that now becomes one shared value. The net under it is
  the bidirectional model comparison in this same task: three designators each
  claiming one prose string cannot match three different model values. Cost if
  wrong: a mis-grouped prose row prints as a shared value and the model check
  catches it one test later.

- [ ] **Step 1: Write the failing tests**

```ts
// Both grouped forms are in use in the committed files, in the same table.
test.each([
  ["| R1, R2, R3 | 10K |", [["R1", "10K"], ["R2", "10K"], ["R3", "10K"]]],
  ["| C1, C2, C3 | 10u, 100n, 10n |", [["C1", "10u"], ["C2", "100n"], ["C3", "10n"]]],
  ["| C4, C5 | 10u |", [["C4", "10u"], ["C5", "10u"]]],
  ["| C6, C7 | 10u, 100n |", [["C6", "10u"], ["C7", "100n"]]],
  ["| SW1, SW2 | SP3T, SPDT |", [["SW1", "SP3T"], ["SW2", "SPDT"]]],
  ["| R4, R12, R13 | 4M7 |", [["R4", "4M7"], ["R12", "4M7"], ["R13", "4M7"]]],
  ["| RV1, RV2, RV3 | 500K linear, wired as rheostats |",
   [["RV1", "500K linear, wired as rheostats"], ["RV2", "500K linear, wired as rheostats"],
    ["RV3", "500K linear, wired as rheostats"]]],
])("expands %s", (row, pairs) => { /* assert the pairing verbatim */ })

// The fixture is TWO PARSEABLE VALUES against three designators. It read
// "| A1, A2, A3 | x, y |" until the preflight scan: neither `x` nor `y` parses
// as a component value, so that row reaches rule 5 and is shared, and the test
// could not have passed against the rule the row above it requires.
test("an ambiguous value count refuses, naming the line", () => {
  expect(() => parsePartsTable("| A1, A2, A3 | 10K, 22K |", "t.md")).toThrow(/t\.md:1/)
})

test("an unparseable phrase with a mismatched comma count is shared, not refused", () => {
  // Rule 5, and the row it exists for: three designators, two comma-separated
  // fragments, neither a value. This is the committed RV row's shape.
  expect(parsePartsTable("| A1, A2, A3 | 500K linear, wired as rheostats |", "t.md"))
    .toEqual([
      { designator: "A1", value: "500K linear, wired as rheostats" },
      { designator: "A2", value: "500K linear, wired as rheostats" },
      { designator: "A3", value: "500K linear, wired as rheostats" },
    ])
})

test("a third column is ignored, including its commas", () => {
  expect(parsePartsTable("| R1, R2 | 10K | series stops, both |", "t.md"))
    .toEqual([{ designator: "R1", value: "10K" }, { designator: "R2", value: "10K" }])
})

test.each(CIRCUITS)("$name: every table value equals the model's", (c) => { /* table -> model */ })

test.each(CIRCUITS)("$name: every DESIGNATORS entry appears in the table", (c) => {
  expect(new Set(parsePartsTable(c.bench, c.path).map((r) => r.designator)))
    .toEqual(new Set(Object.values(c.designators)))
})

test.each(CIRCUITS)("$name: no designator appears twice", (c) => { /* assert */ })

// Controls.
test("a doctored value fails", () => { /* 10K -> 12K */ })
test("a deleted grouped row fails, naming the designators that went with it", () => {
  // Delete "| R1, R2, R3 | 10K |" and assert the failure names R1, R2 and R3.
  // Revision 2's one-directional check passed on exactly this.
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test tests/circuits/bench-parts-tables.test.ts`
Expected: FAIL — `parsePartsTable` is not defined.

- [ ] **Step 3: Implement `parsePartsTable` in `tools/bench-packet/parts-tables.ts`**

- [ ] **Step 4: Run the tests to verify they pass**

Run: `bun test tests/circuits/bench-parts-tables.test.ts`
Expected: PASS. If a real disagreement with the model surfaces, stop and report
it — the tables were checked by hand on 2026-12-12 and agreed, so a failure here
is a finding, not a test to adjust.

- [ ] **Step 5: Commit**

---

### Task 5: The verdict binding

**Files:**
- Create: `tools/bench-packet/verdict.ts`
- Test: `tests/bench-packet/verdict.test.ts`

**Interfaces:**
- Produces:
  - `export interface BoundFile { readonly path: string; readonly sha256: string }`
  - `export function boundFiles(verdictsMd: string): readonly BoundFile[]`
  - `export function assertBound(files: readonly BoundFile[], read: (p: string) => Buffer): void`
  - `export interface Quoted { readonly words: string; readonly date: string }`
  - `export function verdictQuote(verdictsMd: string): Quoted`
  - `export function approvalQuote(verdictsMd: string): Quoted`

- [ ] **Step 1: Write the failing tests**

```ts
// The four identities verdicts.md records for the joint review.
const FOUR = [
  ["drafted/cmos-chaos-lfo/cmos-chaos-lfo/cmos-chaos-lfo.kicad_sch",
   "f04f6f23290be4fe0aff7bdd85f718f55ca610f5bdaf66780955587f14b2b808"],
  ["drafted/cmos-chaos-lfo/cmos-chaos-lfo/cmos-chaos-lfo.kicad_pro",
   "7011de249772b66b3fa6c55daa8cb44b4310b741aec6fc81ac3e7d2620b6dfa9"],
  ["drafted/vco-current-drive/vco-current-drive/vco-current-drive.kicad_sch",
   "d6a7171a21e01b2bec57eed82b095d64b2068067f96657ad4980b6c06ac60b96"],
  ["drafted/vco-current-drive/vco-current-drive/vco-current-drive.kicad_pro",
   "b072128bfcdf39caf5d8a7d478b0c074ef2c0fa1bcfb317ac26b642910cdafdd"],
]

test("parses all four bound files out of verdicts.md", () => {
  expect(boundFiles(readFileSync("docs/schematic/verdicts.md", "utf8")).map((f) => [f.path, f.sha256]))
    .toEqual(FOUR)
})

test("the four files on disk still hash to the recorded values", () => {
  expect(() => assertBound(boundFiles(VERDICTS), readFileSync)).not.toThrow()
})

test("the quote is verbatim with its date and carries no derived status", () => {
  expect(verdictQuote(VERDICTS)).toEqual({ words: "looks good", date: "2026-12-11" })
})

test("the approval is parsed from its own line, not from a search", () => {
  expect(approvalQuote(VERDICTS)).toEqual({ words: "looks good means approved", date: "2026-12-12" })
})

// The entry holds two quoted phrases and one CONTAINS the other as a prefix, so
// a search-based parse could return either and both readings look right.
test("verdictQuote does not return the approval line's words", () => {
  expect(verdictQuote(VERDICTS).words).not.toContain("approved")
})
test.each(["Verdict, verbatim", "Approval, verbatim"])("refuses when the %s line is absent", (label) => {
  /* delete the line from a copy; assert throw naming the label */
})
test.each(["Verdict, verbatim", "Approval, verbatim"])("refuses when the %s line is duplicated", (label) => {
  /* duplicate the line in a copy; assert throw naming the label */
})

// Controls. Revision 2's check compared the cover to the file it had just
// hashed, so it could not fail at all.
test.each(FOUR)("a doctored byte in %s fails, naming it", ([path]) => { /* assert throw /path/ */ })
test("a doctored expectation in the parsed record fails", () => { /* flip one hex digit */ })
test("a changed .kicad_pro fails even though the PDF would still export", () => { /* assert */ })
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test tests/bench-packet/verdict.test.ts`
Expected: FAIL — `boundFiles` is not defined.

- [ ] **Step 3: Implement the three functions in `tools/bench-packet/verdict.ts`**

`boundFiles` parses the bench-circuits entry's `Sheets:` block. It refuses if it
finds other than four `path` + `sha256` pairs, because the count is what revision
2 got wrong. `assertBound` hashes each file and throws naming the file and both
hashes on the first mismatch. `verdictQuote` and `approvalQuote` each anchor on
their own named line within that entry — `Verdict, verbatim` and
`Approval, verbatim` — and refuse, naming the label, when the line is absent or
appears more than once. **Neither may fall back to searching the entry for a
quoted phrase**: one of the two phrases contains the other as a prefix, so a
search would return either silently (design revision 4).

- [ ] **Step 4: Run the tests to verify they pass**

Run: `bun test tests/bench-packet/verdict.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

---

### Task 6: Export the sheets and concatenate, with page identity

**Files:**
- Create: `tools/bench-packet/concat-pdf.ts`
- Test: `tests/bench-packet/concat-pdf.test.ts`

**Interfaces:**
- Consumes: `defaultPdfPageCount` and `defaultPdfPageSizes` from
  `../guide/merge-pdf.ts` (read-only), and `PageSize` from `../guide/paper.ts`.
- Produces:
  - `export function exportSheetPdf(kicadCli: string, schPath: string, pdfPath: string): void`
  - `export function pageContentHashes(pdfMerge: string, pdf: string): readonly string[]`
  - `export function concatPdfs(pdfMerge: string, inputs: readonly string[], outPath: string): void`

  `exportSheetPdf` passes **no** `--black-and-white`. `pageContentHashes`
  returns one sha256 per page, of the page's filtered content stream, read
  through qpdf: `--json=latest --json-key=pages` for each page's `contents`
  object reference, then `--show-object=<n> --filtered-stream-data`.

- [ ] **Step 1: Write the failing tests**

```ts
test("the exported pages match the committed pages by content stream", () => {
  // Measured 2026-12-12: a colour export reproduces both committed pages
  // exactly. This is the check that the packet prints the page he approved.
  for (const c of CIRCUITS) {
    exportSheetPdf(KICAD_CLI, c.sch, tmp(c.name))
    expect(pageContentHashes(PDF_MERGE, tmp(c.name)))
      .toEqual(pageContentHashes(PDF_MERGE, c.committedPdf))
  }
})

test("two exports of one sheet differ in bytes and agree in content stream", () => {
  // The /CreationDate trap, proven rather than assumed: one byte per second.
  // A whole-file hash comparison would be green most of the time.
  exportSheetPdf(KICAD_CLI, LFO_SCH, tmp("a"))
  exportSheetPdf(KICAD_CLI, LFO_SCH, tmp("b"))
  expect(pageContentHashes(PDF_MERGE, tmp("a"))).toEqual(pageContentHashes(PDF_MERGE, tmp("b")))
  // bytes may or may not differ depending on the second boundary, so this
  // asserts the direction that is always true: content streams agree.
})

test("the two circuits' pages have equal size and different content", () => {
  // Why page count and page size cannot establish page identity.
  expect(defaultPdfPageSizes(PDF_MERGE, LFO_PDF)).toEqual(defaultPdfPageSizes(PDF_MERGE, DRIVE_PDF))
  expect(pageContentHashes(PDF_MERGE, LFO_PDF)).not.toEqual(pageContentHashes(PDF_MERGE, DRIVE_PDF))
})

test("concatenation preserves page count, page sizes and page identity in order", () => { /* assert */ })

test("a resized page is refused, naming the input page", () => { /* assert throw */ })

test("any nonzero qpdf status refuses, with the diagnostic attached", () => {
  // 0 only. Exit 3 is success-with-warnings and is refused here exactly as
  // tools/guide/merge-pdf.ts refuses it: the inputs are this repository's own
  // printed parts and the export of a committed sheet, so a warning means a
  // malformed input. Assert the message carries qpdf's own stderr.
})

// THERE IS DELIBERATELY NO SWAP CONTROL IN THIS TASK, and saying so is the
// point. `concatPdfs` derives its expected hashes FROM THE INPUTS IT IS GIVEN,
// so a correct merge of swapped inputs satisfies every check above - this
// task's checks establish that the merge preserved what it was handed, and
// nothing about whether it was handed the right thing. An earlier revision of
// this plan asserted "exchanging the two schematic inputs fails" right here,
// which THE IMPLEMENTATION BESIDE IT COULD NOT SATISFY. The slot binding lives
// at the assembly boundary, in Task 8, where the names are.
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test tests/bench-packet/concat-pdf.test.ts`
Expected: FAIL — `exportSheetPdf` is not defined.

- [ ] **Step 3: Implement the three functions in `tools/bench-packet/concat-pdf.ts`**

`concatPdfs` invokes `qpdf --empty --pages <each input> -- <out>`, **requires
exit 0**, then re-reads the output and refuses unless its page count is the sum
of the inputs', every page's size equals its source page's, and every page's
content hash equals its source page's in the declared order. Each refusal names
the input and the page.

**The whole mechanism was verified by hand on 2026-12-12 before this plan was
written**, so none of it is a guess the implementer discovers is wrong: that
invocation over the two committed pages exits 0, yields 2 pages, and each output
page's filtered content-stream hash equals its source page's (`55044caa…` and
`6699abc3…`). The per-page `contents` object reference comes from
`qpdf --json=latest --json-key=pages`; on these files it is object 5, but read it
rather than assuming it.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `bun test tests/bench-packet/concat-pdf.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

---

### Task 7: Amend the drive's authored procedure

**THE DESIGN PROMISES TWO EDITS TO AN AUTHORED FILE AND REVISION 1 OF THIS PLAN
HAD NO TASK FOR EITHER.** Found by the external review; my own self-review step
1 is exactly the check that should have caught a spec requirement with no task,
and did not. Both edits belong in the authored source rather than the renderer,
which is what the design says about this class: *"Resolved in the authored
source rather than in the renderer… `markdown.ts` stays a pure renderer."*

**Files:**
- Modify: `docs/vco-current-drive/BENCH.md`
- Test: `tests/bench-packet/drive-procedure.test.ts`

**Interfaces:** none. This task changes authored prose and the tests that pin it.

- [ ] **Step 1: Write the failing tests**

```ts
const BENCH = "docs/vco-current-drive/BENCH.md"

test("the two off-page figures are printed inline with their attribution", () => {
  // The procedure tells him to compare 21.2K against noteFiveFloorOhms() and
  // recommendedMinOhms() with no number beside either, and the packet cannot
  // require a screen. Resolved and recorded in the design: 1000 and 9200.
  const src = readFileSync(BENCH, "utf8")
  expect(src).toMatch(/1000\s*(ohms|Ω)/i)
  expect(src).toMatch(/9200\s*(ohms|Ω)/i)
})

test("the inline figures equal what the datasheet reader derives", () => {
  // Not a transcription with a date on it: this re-derives both on every run.
  expect(noteFiveFloorOhms()).toBe(1000)
  expect(recommendedMinOhms()).toBe(9200)
})

test("the J1 pin 3 handoff step exists and follows the resistors-to-ground step", () => {
  const src = readFileSync(BENCH, "utf8")
  expect(src).toMatch(/J1 pin 3/)
  expect(src.indexOf("J1 pin 3")).toBeGreaterThan(src.indexOf("resistor from pin 6 to ground"))
})

test("the handoff says to remove the measurement load before attaching", () => {
  expect(readFileSync(BENCH, "utf8")).toMatch(/remove .*load/i)
})

test("the amended file still renders with no refusal", () => {
  expect(() => renderMarkdown(readFileSync(BENCH, "utf8"), BENCH)).not.toThrow()
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test tests/bench-packet/drive-procedure.test.ts`
Expected: FAIL — neither figure is inline and there is no handoff step.

- [ ] **Step 3: Amend `docs/vco-current-drive/BENCH.md`**

Two edits, in the authored voice the file already uses, and **nothing else** —
this is the owner's bench procedure:

1. In `## Power-on: the permitted rail rise`, print **1000 Ω** and **9200 Ω**
   inline beside their existing `noteFiveFloorOhms()` and `recommendedMinOhms()`
   attributions, the way the file already does for 2.4920 V, 1123.8 ms, 21.2K
   and 1188 Ω.
2. After step 2 of `## First measurements, in this order` — the
   resistors-to-ground sweep — add the step that completes the deferred hookup:
   remove the measurement load from pin 6, then attach the drive's `vco_drive`
   to **J1 pin 3**, with its own tick box. This is the step the hookup section's
   deferred row promises, and without it the packet defers a connection it never
   calls for.

Use the Edit tool. Do not reflow or re-word surrounding prose.

**Preflight ruling (controller, 2026-12-12): insert at position 3 and renumber
the two steps that follow.** The section's steps are explicitly numbered 1–4, so
a step inserted after step 2 makes the existing 3 and 4 into 4 and 5.
**Renumbering the list markers is not re-wording, and it is required** — the
alternative, appending the handoff at the end of the list, would put it after two
measurements that have nothing to do with it and bury the step the hookup
section's deferred row points at. **Verified before ruling: nothing anywhere in
the repository references these steps by number** (grepped across
`docs/vco-current-drive/`, `circuits/vco-current-drive/` and `tests/circuits/` —
the only hit is the section heading itself). Cost if wrong: a renumbered list in
his authored file, trivially reordered.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `bun test tests/bench-packet/drive-procedure.test.ts`, then
`bun test tests/circuits/bench-parts-tables.test.ts` to confirm the parts table
is untouched.
Expected: PASS both.

- [ ] **Step 5: Commit**

---

### Task 8: Assemble the packet, the CLI and the make target

**Files:**
- Create: `tools/bench-packet/packet.ts`
- Create: `tools/bench-packet/packet-cli.ts`
- Create: `make/bench-packet.mk`
- Modify: `Makefile` — add the include beside the ones already there, in the
  same `include $(shell git rev-parse --show-toplevel)/make/<name>.mk` form. (The
  plan said "the existing six" until the preflight scan counted **five**. Read
  the file; do not trust a count in prose.)
- Test: `tests/bench-packet/packet.test.ts`

**Interfaces:**
- Consumes: everything produced by Tasks 1–6, plus `STYLE` and `CHECKBOX` from
  `../guide/guide-page.ts` and `defaultPrintGuidePdf` from `../guide/print-pdf.ts`.
- Produces:
  - `export function frontHtml(): string`
  - `export function circuitHtml(circuit: PacketCircuit): string`
  - `export function buildPacket(tools: PacketTools, outDir: string): string` — returns the output PDF path.

- [ ] **Step 1: Write the failing tests**

```ts
test("the cover quotes both of his lines verbatim, each with its date", () => {
  const html = frontHtml()
  expect(html).toContain("looks good")
  expect(html).toContain("2026-12-11")
  expect(html).toContain("looks good means approved")
  expect(html).toContain("2026-12-12")
})

test("the cover derives no status of its own", () => {
  const html = frontHtml()
  for (const word of ["ready", "serviceable", "passed", "signed off", "verified", "validated"]) {
    expect(html.toLowerCase()).not.toContain(word)
  }
  // "approved" is now HIS word and must appear ONLY inside his quotation —
  // this test read `not.toContain("approved")` until design revision 4, which
  // the amended cover would have failed.
  expect(html.toLowerCase().split("looks good means approved").join("")).not.toContain("approv")
})

test("the cover names the packet's two sources rather than claiming they agree", () => {
  expect(frontHtml()).toMatch(/two sources/i)
})

test("the cover names the kicad-cli version that exported the pages in this run", () => { /* assert */ })

test.each(CIRCUITS)("$name: every physical caution precedes the first fit step", (c) => {
  const html = circuitHtml(c)
  for (const caution of c.cautions) {
    expect(html.indexOf(caution)).toBeGreaterThan(-1)
    expect(html.indexOf(caution)).toBeLessThan(firstFitStepIndex(html))
  }
})
// c.cautions, measured: the LFO's R13 collision and film-capacitor requirement;
// the drive's R13 collision and "C11 is non-polarized, and a polarized part
// there is a fault."

test.each(CIRCUITS)("$name: the parts table precedes the first fit step", (c) => { /* assert */ })

test("every blank recording cell carries the writable class", () => { /* assert */ })

test("two runs produce byte-identical HTML", () => {
  expect(frontHtml()).toBe(frontHtml())
  // The PDF cannot be byte-identical across runs - kicad-cli stamps
  // /CreationDate - so HTML is what determinism is asserted over.
})

test("each printed part is a real PDF with at least one page", () => {
  // Chrome exits 0 when it prints nothing.
  for (const part of printedParts()) {
    expect(readFileSync(part).subarray(0, 4).toString()).toBe(PDF_MAGIC)
    expect(defaultPdfPageCount(PDF_MERGE, part)).toBeGreaterThanOrEqual(1)
  }
})

// THE SLOT BINDING. Task 6 establishes that the merge preserved what it was
// handed; this establishes that it was handed the right thing. (That read
// "Task 7" until the preflight scan - a stale cross-reference from inserting
// Task 7 in revision 2, which pointed at the BENCH.md amendment.) Each named slot
// is bound to the identity independently derived from THAT CIRCUIT'S OWN sheet
// path, taken from the circuit's declaration rather than from the array order.
test("each schematic slot carries the page exported from that circuit's sheet", () => {
  const out = buildPacket(TOOLS, freshDir())
  const hashes = pageContentHashes(PDF_MERGE, out)
  for (const c of CIRCUITS) {
    expect(hashes[slotIndex(out, c.name)]).toBe(expectedPageHash(c.sch))
  }
})

test("swapping the two schematic paths at the assembly boundary refuses", () => {
  expect(() => buildPacket({ ...TOOLS, sheets: swapped(TOOLS.sheets) }, freshDir())).toThrow()
})

test("supplying one circuit's sheet twice refuses", () => {
  expect(() => buildPacket({ ...TOOLS, sheets: duplicated(TOOLS.sheets) }, freshDir())).toThrow()
})

// THE STALE-PDF RERUN. assertPrinted in tools/guide/print-pdf.ts checks
// existence and %PDF, and neither can tell this run's output from last run's
// file at the same path - so a Chrome that exits 0 writing nothing would
// publish the previous run's part. That file may not be edited by this plan,
// so the remedy is here: fresh per-run paths, published only after
// verification.
test("a converter that exits 0 without writing refuses, even with an old part in place", () => {
  const dir = freshDir()
  writeFileSync(join(dir, "front.pdf"), readFileSync(A_PREVIOUS_PART)) // pre-seed
  expect(() => buildPacket({ ...TOOLS, htmlToPdf: EXITS_ZERO_WRITES_NOTHING }, dir)).toThrow()
})

test("nothing is published when any check fails", () => {
  const dir = freshDir()
  expect(() => buildPacket({ ...TOOLS, htmlToPdf: EXITS_ZERO_WRITES_NOTHING }, dir)).toThrow()
  expect(existsSync(join(dir, PACKET_NAME))).toBe(false)
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test tests/bench-packet/packet.test.ts`
Expected: FAIL — `frontHtml` is not defined.

- [ ] **Step 3: Implement `packet.ts`**

`frontHtml` is the cover plus the hookup section: what the packet is, the four
bound identities, the `kicad-cli` version from this run, the verdict quoted
verbatim with its date, the statement that the net rows and the printed pages are
two sources with nothing yet comparing them, and the contents.

`circuitHtml` emits, in this order: the `BENCH.md` front slice via
`renderSlice(source, path, FRONT_HEADINGS)`, then `renderStages`, then
`renderExcept(source, path, FRONT_HEADINGS)`.

- [ ] **Step 4: Implement `packet-cli.ts` and `make/bench-packet.mk`**

The CLI resolves `KICAD_CLI`, `HTML_TO_PDF` and `PDF_MERGE`, calls
`assertBound` before anything is written, then **prints and exports into a fresh
per-run directory**, concatenates in the declared order, checks the slot binding,
and only then publishes the one PDF into `build/packet/`. A per-run directory is
what makes the freshness check mean anything: at a fixed path, Chrome's
documented exit-0-writes-nothing case is indistinguishable from success.

`PacketTools` carries the three resolved binaries and `sheets`, a map from
circuit name to sheet path, so a slot is bound by name rather than by position
in an array.

`make/bench-packet.mk` declares `bench-packet` at the repository root and resolves
the three tool variables through `tools/cli/resolved-default.ts` the way
`make/board.mk` does, with the same `ifeq ($(origin …),undefined)` shape. Root
level because these are not boards: `make/board.mk`'s verbs resolve a board from
`$(CURDIR)` and require a `perfboard.json`. No `CIRCUIT=` variable — the target
builds both.

- [ ] **Step 5: Run the whole suite and the real command**

Run: `bun run typecheck`, then `bun test tests/bench-packet/`, then
`bun test tests/circuits/bench-parts-tables.test.ts` — Task 4's test lives under
`tests/circuits/` and the glob above does not reach it — then `make bench-packet`.
Expected: typecheck clean; tests pass; one PDF written under `build/packet/`
whose page count is the sum of its parts.

- [ ] **Step 6: Print it and read it on paper**

Not a test and not automatable. `CLAUDE.md`: *"Look at the output, not only the
tests. Render it, print it, read it."* Read specifically for net rows and blank
recording tables clipped at a page edge or a column boundary — no check above can
see a clipped column. Report what the paper shows; do not characterise the
packet.

- [ ] **Step 7: Commit**

---

## Self-Review

**1. Spec coverage.** Goals 1–6: Task 8 (one PDF, one command), Task 2 (build
steps with tick boxes), Task 3 (hookup), Tasks 1 and 8 (procedures and their
blank tables, cautions first), Task 6 (both pages, unscaled, from the committed
sheets), Tasks 2 and 3 (every node from the model). The four revision-3 findings:
Task 3 (J1 by designator, swap control), Task 8 (caution ordering) with Tasks 3
and 7 (the deferred VCO row and the step it defers to), Task 5 (four-identity
binding), Task 4 (bidirectional parts check), Tasks 6 and 8 (page identity, and
the slot binding). Checks table: every row maps to a named test except the
manual print read, which is Task 8's last step by design.

**AND THIS CHECK FAILED ONCE, WHICH IS WHY IT IS WORTH RUNNING TWICE.** Revision
1 of this plan had **no task for either of the two authored-file edits the design
promises** — the 1000 Ω and 9200 Ω figures printed inline, and the step the
deferred VCO row defers to. Both are stated plainly in the design, in sections
this plan cites elsewhere. I ran this coverage check and still missed them;
the external review found them. **A spec requirement with no task is the one
failure this checklist exists to catch, and reading for it is not the same as
enumerating the spec's own promises and ticking each off.** Task 7 is the repair.

**2. Step scan.** No step says "handle edge cases" or "add validation". Bodies
appear only where the signature does not determine the algorithm — the markdown
subset, the coverage comparison, the qpdf invocation.

**3. Type consistency.** `BuildStage`, `CopperheadIntent`, `HookupRow`,
`PartsRow`, `BoundFile`, `PageSize` are each defined once and referenced by the
same name after. `FRONT_HEADINGS` is produced in Task 2 and consumed in Task 8.
`pageContentHashes` is produced in Task 6 and used again in Task 8 for the slot
binding — the one helper crossing a task boundary, which is why `PacketTools`
carries `sheets` as a name-keyed map rather than an array.

**4. Review Focus.** Five written, each pinned: `/CreationDate` (Task 6), the
stale part at a fixed path (Task 8), a nonzero qpdf status (Task 6), later
`BENCH.md` edits (Task 1), blank cells and clipping (Task 8, test plus the paper
read).

**5. Internal consistency, which the external review had to add.** Task 6 once
carried a test — *"exchanging the two schematic inputs fails"* — that the
implementation specified three paragraphs below it **could not satisfy**, because
that implementation derives its expectations from the inputs it is handed. A
test and its implementation can contradict each other inside one task without
either looking wrong alone, so the check is: for each assertion, name the thing
that would make it fail, and confirm the specified code can produce it.

**6. Proportion.** Code blocks are test names and assertions, not
implementations, and no step carries a function body the signature and tests
already determine. The plan is longer than the design but within the same order,
not several times it.

**NO LINE COUNT IS WRITTEN HERE, AND THAT IS THE FOURTH VERSION OF THIS LINE.**
It read "~560 lines" (an estimate presented as a count), then "792" (measured,
then stale the moment the review fixes added a task), then "1006 against 648"
(stale before the paragraph was finished, because editing it changed it). Three
wrong figures in one line of one document, which is this repository's own
`CLAUDE.md` lesson arriving the hard way: **a measurement goes in something that
re-runs it, never in prose.** To re-derive:

```bash
wc -l docs/superpowers/plans/2026-12-12-bench-build-packet.md \
      docs/superpowers/specs/2026-12-12-bench-build-packet-design.md
```

## What this plan does not settle

- **The owner question is answered**, 2026-12-12, verbatim: *"looks good means
  approved"* — so the two pages may be printed and built from
  (`docs/known-gaps.md` **G350**, and the entry in `docs/schematic/verdicts.md`).
  Nothing here depended on it and nothing here changes: the packet still quotes
  his words and claims nothing beyond them, and his answer is not a licence for
  any task to assert a status in his place.
- **Whether the two pages join `drafted-render-binding.test.ts`.** Out of scope,
  on his open-items list, and the only thing that would make the packet's two
  sources demonstrably one circuit.
- **Whether the packet aids assembly.** A bench finding, and his.
- **A LATENT HOLE IN `tools/guide/print-pdf.ts` THAT REACHES THE OPERATOR'S REAL
  BOARD GUIDES, NOT JUST THIS PACKET.** `assertPrinted` exists precisely because
  *"a Chrome that could not load the page reports success and prints nothing"* —
  and it checks `fs.existsSync(pdfPath)` and the `%PDF` magic, neither of which
  can distinguish this run's output from a file already at that path. So on a
  rerun into a fixed path, `make guide` can publish the previous run's PDF while
  every check reads green. Found by the external review of this plan.
  **This plan may not fix it**: *"No change to `tools/guide/`"* is one of its
  constraints, and that directory produces the operator's real board packets.
  Task 8 works around it locally with fresh per-run paths. **The fix belongs in
  `print-pdf.ts` — unlink or write to a temporary path and rename — and it is a
  separate change the owner should get on its own terms.** Recorded here rather
  than in `docs/known-gaps.md`, which is frozen.
