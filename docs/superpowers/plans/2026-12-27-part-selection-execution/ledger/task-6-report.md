Task 6 report

Status: done. Commit ea3b8347, pushed.

What I did
- tools/bom/set.ts: extracted exported `sumItems(memberItems, sets, purchasing)` (tally, itemNeed and label logic moved, not copied). `sumSetParts` is now `sumItems` over each member's `buyItems`. The input type is a named interface `MemberItems { board, items }`, structurally the same as the ruling's inline type. tests/bom/set.test.ts passes unchanged.
- tools/bom/plan-cost.ts: `SelectionLine`, `Assignment`, `PlanCost`, `assignmentCost`. Each line becomes a BuyItem (id/key/label = line id, entry narrowed to its one chosen source with id `entryId@site`). Then `sumItems`, `planBuys`, and a total of quantity x toMicros(unitPrice) over each part's single source. `perSite` is keyed by supplier. A missing line, a candidate not in the line's candidates (compared by entry id, site and sourceIndex), and a missing source index each throw, naming the line.
- tests/bom/plan-cost.test.ts: the PR 43 counterexample (A 1_000_000, B 500_000), one part from two lines (400_000), the same across two boards, the same part at two sites (per-site totals), and two throw cases. All fixture prices carry an "invented" comment.

TDD
- RED: the test file failed with 0 pass / 1 error because tools/bom/plan-cost.ts did not exist.
- GREEN: after implementing, `bun test tests/bom` gave 412 pass, 0 fail. `bun run typecheck` clean. Both freeze guards exit 0.

Files: tools/bom/set.ts, tools/bom/plan-cost.ts, tests/bom/plan-cost.test.ts.

Self-review: no `any` or `as`; relative imports with .ts; files under 500 lines; no fallbacks. The untracked fab folder was not staged.

Concerns: none. `perSite` uses the supplier of the narrowed source, which equals the candidate's site.
