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

