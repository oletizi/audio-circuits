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

