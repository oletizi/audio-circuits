Task 4 review: board sets bought as one order (b945b845..30237b83)

SPEC COMPLIANCE: ✅

- All six brief tests exist under the brief's names and test what they say. "The same part on two
  boards" and "sets multiplies" are in both set.test.ts (sums) and run-set.test.ts (rendered rows, with
  the part appearing exactly once). "Bought 100 once, not per board" uses the stack's purchasing verbatim.
  It shows a single summed item of 6, a plan buy of 100 @ 0.05, and exactly one bulk decision. That
  structure is the per-set property, so the test does not pass vacuously. "Incomplete member" checks
  exit 1, the member's name, and that the complete member is not named. "Listed twice" uses the
  trailing-slash spelling, which proves the check compares resolved paths. "No perfboard.json" checks
  the path is named and nothing is written.
- `BomSet`, `parseBomSet(json, file)` and `runBomSet(dir, deps?)` match the brief's signatures. Boards
  resolve against the file's own directory.
- Rulings:
  - Shrinkage once: `itemNeed` (set.ts:1267-1273) applies the margin a single time to the summed need.
    The mixed-spares fold is one ceiling on the sum (quantity.ts `ceiling` has a 1e-9 tolerance, so
    10 x 1.1 does not round up to 12).
  - Per-part total, boards with their designators, and the buy are in BOM.md.
  - Extras are summed by catalog id together with lines.
  - Excluded lines and nothing-to-buy designators have their own headings and name the board.
  - bom-set.mk has `bom` only, and a make -n test pins that `check` has no rule.
- Bulk caps run on the set's per-supplier order: `planBuys` is called once over every summed part with
  the set's purchasing (render-set.ts:672-673).
- Members' purchasing does not leak into the set. `buyItems` reads no purchasing (bulk.ts:81-106), and
  run mode's `boards` multiplier (quantity.ts:65) is neutralised by the `boards: 1` refusal in
  parseBomSet. Checked: coverQuantity is the only place `boards` multiplies.
- Two boards choosing different catalog ids for the same line become two rows. That is correct: each
  member's own choice is honoured.

FINDINGS

Critical: none.

Important: none.

Minor:

1. tools/bom/render-set.ts:628-639. An extra naming an unknown catalog id is absent from the set's
   BOM.md. `buyItems` skips it (bulk.ts:99), and "Not chosen" lists only lines. The board's own BOM.md
   renders it as an unknown-part row (render.ts:221). It is not silent overall: the member is
   incomplete, its report (with the unknown id) is printed, and "Incomplete:" names the board. But the
   set's sheet does not show the missing buy, which is the gap Review Focus 1 guards against at the set
   level. Suggested fix: add unknown-id extras to "Not chosen" with the board, "-" for Needs, and the
   state `unknown part "<id>"`.
2. tools/cli/perfboard-bom-verb.ts:1362-1364. `holdsBomSet` reads through `deps.fs`, but the
   both-files refusal checks perfboard.json with the real `fs.existsSync`. The two are inconsistent,
   and the refusal branch has no test. The same `deps.fs ?? REAL_BOM_FS` should be used for both.
3. tools/bom/run-set.ts:928-931. Stale-price warnings are printed only inside an incomplete member's
   report, so a complete set prices its order from stale sources with no console note. The report's
   concern 3 half-acknowledges this. The board run prints staleness every time (run.ts reportText), so
   the set run drops something a board run gives.
4. tools/bom/set.ts:1224 and run-set.ts:901. A member is named by its directory's basename. Two
   members with the same basename under different parents (`../a/main`, `../b/main`) pass the
   duplicate check, are summed correctly, and are indistinguishable in Covers and in the report.
   Unlikely in this repository's flat `boards/` layout. A refusal on duplicate names would cost one
   line.
5. tests/bom/run-set.test.ts:128-135. "sets multiplies the need" does not assert the exit code or the
   writes. The rendered row is enough to show the arithmetic, so this is cosmetic.

On the implementer's concerns:
- Concern 1 (run mode in a set must say `boards: 1`): sound. The refusal names both fields and says
  which to change.
- Concern 2 (mixed spares): the arithmetic is exact and respects the "once" ruling.
- Concern 4 (the added "Not chosen" section): needed. Without it an incomplete member's unchosen
  lines would vanish from the set's sheet, which is Review Focus 1.
- Moving the make test to its own file: justified by the mkdtemp guard.

Quality:
- Responsibilities are split cleanly: set.ts parses and sums, run-set.ts does I/O and orchestration,
  render-set.ts formats.
- render.ts changes only `export` keywords. run.ts's `evaluate` is reused, not copied.
- Every refusal names the file and the fix.
- No `any`, no `as`, relative .ts imports, nothing in tools/ names a board, and every file is under
  310 lines. The cited spec docs/superpowers/specs/2026-12-25-bom-every-board-design.md exists.

⚠️ Cannot verify from diff
- The real `loadDeclaration` path, with no injected deps, against an actual set directory on disk.
  Task 6 creates the first one.
- The implementer's claim that pt2399-core and transistor-preamp-staged BOM.md regenerate
  byte-identical. That needs the tests or a make run, and this review was told not to re-run them.

VERDICT: Approved. The minor findings can be folded into Task 5 or a follow-up. Finding 1 is the one
worth doing before Task 6 writes the stack's set.
