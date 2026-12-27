# Task 3 review: excluding a line with a reason (890a3de4..b945b845)

## Spec compliance: ✅

- `Exclusion { line, why }` and `BoardBom.excluded: readonly Exclusion[]` match the brief. `"excluded"` is optional in bom.json and defaults to `[]` (`parseExcluded`, board-bom.ts).
- The four brief tests exist and test what they say:
  - "an excluded line is complete, not bought, and rendered with its reason" is split across report.test.ts (complete, `unchosen` empty, absent from `buyItems`) and render.test.ts (the "Not bought here" section, reason, before Totals, absent from "On the board", no "not chosen").
  - "a line in both lines and excluded refuses" is in board-bom.test.ts.
  - "an exclusion for a line the circuit no longer has is reported" is in report.test.ts. It asserts `removed` and `!isComplete`.
  - "an empty why refuses" is in board-bom.test.ts. A whitespace-only why is tested, via `requireNonEmptyString`.
- The extra parse tests cover a non-array, a missing line and a repeated line.

## Correctness (the paths I checked)

- **Buy plan.** `buyItems` skips excluded keys. `planBuys` and the bulk decisions in report.ts and render.ts are built from `buyItems`, so an excluded line cannot enter the plan or the totals.
- **Completeness.** `unchosen` filters excluded keys. `unmet`, `unknownParts`, stale prices and the referenced ids iterate `bom.lines` and `bom.extras`. Parse makes `lines` and `excluded` disjoint, so an excluded line cannot enter them.
- **Callers.** `run.ts` is the only caller of `parseBoardBom` and goes through `compareBom` and `renderBomMarkdown`. `tools/perfboard/check.ts` uses `checkBoardBom`. I found no other reader of `bom.lines`, so the check hook cannot see an excluded line as unchosen.
- **Prefix matching.** Matching is by exact key (`Set.has`, `===`). An exclusion cannot hide a different line.
- **A stale exclusion** appears in `removed`, which already fails `isComplete`. The report wording was updated to "chosen or excluded".
- **Vacuous tests.** I found none. The render regex requires the designators, a non-empty needs cell and the reason together. The report test asserts a positive `buyItems` result (only the resistor).

## Findings

### Critical
None.

### Important
None.

### Minor
1. tools/bom/render.ts, `renderNotBoughtHere`: `?.why ?? ""` is a dead fallback. The `find` always matches, because the rows come from exclusions. Under the "no fallbacks" rule, build rows from the exclusions directly, or throw if no match is found. It cannot misbehave today.
2. tools/bom/render.ts: an excluded key absent from `lines` is skipped silently in the render. The report flags it as `removed`, so the loud path exists. `make bom` and the check would still render a BOM.md that omits the exclusion. This is acceptable, since the check fails.
3. tools/bom/board-bom.ts, the `parseBoardBom` doc comment: the parenthetical was spliced into an existing line and now runs long. This is cosmetic.
4. tests/bom/render.test.ts: the test does not assert that the excluded line is absent from Totals. This is implied by `buyItems`, and report.test.ts covers it.
5. The perfboard CLI help text (tools/cli/perfboard.ts:193, "unchosen, removed, unmet or unknown") is still accurate. No change is needed.

## Cannot verify from diff
- Whether any committed bom.json already carries an `excluded` key. This is not part of this task.
- I did not run tests, per the instructions.

## Verdict: Approved
