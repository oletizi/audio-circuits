Task 5 report

Implemented tools/bom/candidates.ts (SiteName, Candidate, candidatesFor with the ruled signature incl. `exists`) and tests/bom/candidates.test.ts (5 tests).

Semantics: entries with no requiredMisfits; per source, requires status present, stocking normally-stocked, not struck; active -> candidate, nrnd -> nrnd candidate, used only when no active candidate remains (struck removed first). Sorted by entry id then site.

TDD: RED `bun test tests/bom/candidates.test.ts` -> "Cannot find module candidates.ts", 0 pass 1 fail. GREEN after implementation and fixing fixture specs: 5 pass 0 fail. `bun test tests/bom`: 406 pass 0 fail. `bun run typecheck`: clean. Both freeze guards exit 0.

Commit 3c21c6d0, pushed. Files: tools/bom/candidates.ts, tests/bom/candidates.test.ts.

Concerns: a struck active source lets nrnd qualify (my reading; brief silent). Sources with the same supplier name twice in one entry would share a strike key.
