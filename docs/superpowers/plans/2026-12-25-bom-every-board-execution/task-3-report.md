Task 3 report: excluding a line with a reason

Commit b945b845, pushed.

Built
- tools/bom/board-bom.ts: `Exclusion {line, why}`, `BoardBom.excluded` (optional in bom.json, empty when absent), `excludedKeys`. Refuses: non-array, missing line or empty why, a line in both `lines` and `excluded`, a line excluded twice.
- tools/bom/report.ts: excluded lines are not unchosen; an exclusion naming no derived line goes into `removed` (text now says "chosen or excluded"). The report shape is unchanged.
- tools/bom/bulk.ts: `buyItems` skips excluded lines.
- tools/bom/render.ts: excluded lines leave the tables and appear under "## Not bought here" (Designators, Needs, Why), before Nothing to buy and Totals. No section when none.
- Tests: board-bom (5 new), report (2), render (1); BoardBom literals in report/render/bulk tests gained `excluded: []`.

TDD
- RED: `bun test ./tests/bom/board-bom.test.ts ./tests/bom/report.test.ts ./tests/bom/render.test.ts` gave 49 pass, 8 fail.
- GREEN: after implementing, one failure was my own over-specified render assertion (I forgot the Needs column); I fixed the test. `bun test ./tests/bom` then gave 277 pass, 0 fail.

Checks
- `bun run typecheck` clean.
- `bun run test`: 4607 pass, 6 skip, 3 fail (print-pdf, bench-isolation, controls round-trip: the known three).
- Both freeze guards exit 0.
- `make bom` on pt2399-core and transistor-preamp-staged leaves BOM.md byte-identical (git status clean for boards/). pt2399-core `make bom` exits 1 for 12 unchosen lines, which the earlier needs widening (Task 2) produced; its `make check` also stops earlier on a lead-span refusal. Neither comes from this change.

Concerns
- pt2399-core's BOM check is not clean in the sense of complete (unchosen lines from earlier tasks), only unchanged by this task.
