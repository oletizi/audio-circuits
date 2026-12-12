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
  (`docs/known-gaps.md` **G342**, and the entry in `docs/schematic/verdicts.md`).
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
