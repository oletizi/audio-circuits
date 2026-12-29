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

