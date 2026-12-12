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
(revision 3, approved 2026-12-12)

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
- **`qpdf` exits 3 on success with warnings**, and **Chrome exits 0 when it
  prints nothing.** Neither exit code is evidence on its own.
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
2. **Chrome exits 0 having printed nothing, and an empty PDF is indistinguishable
   from a good one by exit code.** Task 7 asserts the printed part begins with
   `PDF_MAGIC` and has a page count of at least one, per part.
3. **`qpdf` exits 3 on success with warnings, so treating non-zero as failure
   refuses a good run.** Task 6 asserts a status of 0 or 3 is accepted and
   anything else refuses, naming the invocation.
4. **A later edit to a `BENCH.md` introduces a construct the renderer does not
   handle, or retitles a slice heading.** Either must stop the build naming the
   line or the heading — never drop a procedure step or relocate a caution
   silently. Task 1 renders both committed files on every run and asserts no
   refusal, plus a refusal per unsupported construct and per absent heading.
5. **A blank recording cell collapses to nothing when printed, so there is
   nowhere to write.** Their whole purpose is to be filled in with a pen. Task 7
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
  - `export interface MarkdownSlice { readonly headings: readonly string[] }`
  - `export function renderMarkdown(source: string, path: string): string`
  - `export function renderSlice(source: string, path: string, headings: readonly string[]): string`
  - `export function renderExcept(source: string, path: string, headings: readonly string[]): string`

  `headings` are exact `## ` heading texts without the marker. `renderSlice`
  emits those sections in the order they appear in the file; `renderExcept`
  emits every other section, preamble included.

- [ ] **Step 1: Write the failing tests**

```ts
test("renders every construct the two committed procedures use", () => {
  const lfo = readFileSync("docs/cmos-chaos-lfo/BENCH.md", "utf8")
  const drive = readFileSync("docs/vco-current-drive/BENCH.md", "utf8")
  expect(() => renderMarkdown(lfo, "docs/cmos-chaos-lfo/BENCH.md")).not.toThrow()
  expect(() => renderMarkdown(drive, "docs/vco-current-drive/BENCH.md")).not.toThrow()
})

test("refuses each unsupported construct, naming the line number", () => {
  for (const [construct, line] of [
    ["```ts\ncode\n```", "fenced code block"],
    ["[a](http://x)", "link"],
    ["![a](x.png)", "image"],
    ["> quoted", "blockquote"],
    ["*italic*", "italic"],
    ["<b>raw</b>", "raw HTML"],
  ] as const) {
    expect(() => renderMarkdown(`# T\n\n${construct}\n`, "t.md")).toThrow(/t\.md:3/)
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
  - `export function renderHookup(rows: readonly HookupRow[]): string`

  The external endpoints resolve from the component whose id is
  `core_power_signal_header`, **by designator, reading its pin numbers off the
  model** — never by walking a net and taking a pin.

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

test("each rig net's endpoint group equals its measured pin set exactly", () => {
  const rows = hookupRows()
  for (const [net, pins] of Object.entries(EXPECTED)) {
    expect(endpointKeys(rows, net)).toEqual(pins)
  }
})

test("+5V has 10 pins and GND has 34, including J1 pins 1 and 2", () => {
  expect(endpointKeys(hookupRows(), "+5V").size).toBe(10)
  expect(endpointKeys(hookupRows(), "GND").size).toBe(34)
  expect(endpointKeys(hookupRows(), "+5V")).toContain("core_power_signal_header:1")
  expect(endpointKeys(hookupRows(), "GND")).toContain("core_power_signal_header:2")
})

test("the external rows name J1 and its pin numbers, not the PT2399's pin", () => {
  const html = renderHookup(hookupRows())
  expect(html).toContain("J1 pin 3")
  // U1 pin 6 may appear only as a note that it is the same net, never as the
  // instruction. The design's correction is this exact distinction.
  expect(instructionCells(html).join(" ")).not.toMatch(/U1 pin 6/)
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

  Grouped rows are expanded. One value item means shared across the row's
  designators; N items for N designators means positional; **any other count
  refuses, naming the line.**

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

test("an ambiguous value count refuses, naming the line", () => {
  expect(() => parsePartsTable("| A1, A2, A3 | x, y |", "t.md")).toThrow(/t\.md:1/)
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
  - `export function verdictQuote(verdictsMd: string): { readonly words: string; readonly date: string }`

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
hashes on the first mismatch.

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

test("exchanging the two schematic inputs fails", () => { /* assert throw */ })
test("inserting one schematic twice fails", () => { /* assert throw */ })
test("a resized page is refused, naming the input page", () => { /* assert throw */ })

test("a qpdf exit of 3 with warnings is accepted and 2 is not", () => {
  // qpdf exits 3 on success with warnings - measured, and merge-pdf.ts
  // already refuses that. Accept 0 and 3; refuse anything else naming the
  // invocation.
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test tests/bench-packet/concat-pdf.test.ts`
Expected: FAIL — `exportSheetPdf` is not defined.

- [ ] **Step 3: Implement the three functions in `tools/bench-packet/concat-pdf.ts`**

`concatPdfs` invokes `qpdf --empty --pages <each input> -- <out>`, accepts exit 0
or 3, then re-reads the output and refuses unless its page count is the sum of
the inputs', every page's size equals its source page's, and every page's content
hash equals its source page's in the declared order. Each refusal names the input
and the page.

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

### Task 7: Assemble the packet, the CLI and the make target

**Files:**
- Create: `tools/bench-packet/packet.ts`
- Create: `tools/bench-packet/packet-cli.ts`
- Create: `make/bench-packet.mk`
- Modify: `Makefile` — add the include beside the existing six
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
test("the cover quotes the verdict verbatim with its date and derives no status", () => {
  const html = frontHtml()
  expect(html).toContain("looks good")
  expect(html).toContain("2026-12-11")
  for (const word of ["approved", "ready", "serviceable", "passed", "signed off"]) {
    expect(html.toLowerCase()).not.toContain(word)
  }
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
`assertBound` before anything is written, prints the three parts, exports the two
sheets, concatenates in the declared order and writes `build/packet/`.

`make/bench-packet.mk` declares `bench-packet` at the repository root and resolves
the three tool variables through `tools/cli/resolved-default.ts` the way
`make/board.mk` does, with the same `ifeq ($(origin …),undefined)` shape. Root
level because these are not boards: `make/board.mk`'s verbs resolve a board from
`$(CURDIR)` and require a `perfboard.json`. No `CIRCUIT=` variable — the target
builds both.

- [ ] **Step 5: Run the whole suite and the real command**

Run: `bun run typecheck`, then `bun test tests/bench-packet/`, then
`make bench-packet`.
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

**1. Spec coverage.** Goals 1–6: Task 7 (one PDF, one command), Task 2 (build
steps with tick boxes), Task 3 (hookup), Tasks 1 and 7 (procedures and their
blank tables, cautions first), Task 6 (both pages, unscaled, from the committed
sheets), Tasks 2 and 3 (every node from the model). The four revision-3 findings:
Task 3 (J1 by designator, swap control), Task 7 (caution ordering) and Task 3
(deferred VCO row), Task 5 (four-identity binding), Task 4 (bidirectional parts
check) and Task 6 (page identity). Checks table: every row maps to a named test
except the manual print read, which is Task 7 Step 6 by design.

**2. Step scan.** No step says "handle edge cases" or "add validation". Bodies
appear only where the signature does not determine the algorithm — the markdown
subset, the coverage comparison, the qpdf invocation.

**3. Type consistency.** `BuildStage`, `CopperheadIntent`, `HookupRow`,
`PartsRow`, `BoundFile`, `PageSize` are each defined once and referenced by the
same name after. `FRONT_HEADINGS` is produced in Task 2 and consumed in Task 7.
`pageContentHashes` is the one page-identity helper and is used only in Task 6.

**4. Review Focus.** Five written, each pinned: `/CreationDate` (Task 6), empty
Chrome output (Task 7), qpdf exit 3 (Task 6), later `BENCH.md` edits (Task 1),
blank cells and clipping (Task 7, test plus the paper read).

**5. Proportion.** Plan 792 lines against a 639-line design, 1.24×. Code blocks
are test names and assertions, not implementations. **This line first read
"~560 lines", which was my estimate and not a count** — corrected by running
`wc -l`, because a figure in prose is a transcription with a date on it and this
one was wrong on the day it was written.

## What this plan does not settle

- **The owner question is still open** and nothing here depends on it: whether
  *"looks good"* is sanction to print these pages and build from them. The packet
  quotes his words and claims nothing beyond them either way. What depends on the
  answer is whether he should build from the printed pages before giving it.
- **Whether the two pages join `drafted-render-binding.test.ts`.** Out of scope,
  on his open-items list, and the only thing that would make the packet's two
  sources demonstrably one circuit.
- **Whether the packet aids assembly.** A bench finding, and his.
