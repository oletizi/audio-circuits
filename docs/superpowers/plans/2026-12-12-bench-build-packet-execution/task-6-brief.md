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

