Task 4 report. Status: DONE_WITH_CONCERNS. Commit f6e56890, pushed.

Implemented
- tests/suppliers/access/no-direct-calls.test.ts: directCalls() with the three rules; tests "the repository has no direct calls" and "a planted direct call is caught" (in-memory files, five of them: three violations plus one inside the layer and one allowed test import that must not be flagged). Patterns are assembled from pieces so the file does not match itself.
- CLAUDE.md: one paragraph under Practices.
- .claude/agents/part-researcher.md: no sentence about pacing or rate limits (grep for pace/rate/wait/sleep/delay found only unrelated "package" hits), left unchanged.
- Ruling T4-a: the four ledger scripts (apply, list, roundtrip, rt2) renamed with git mv to .ts.txt. No markdown in that ledger references them by path (only a "scratchpad/height-pass/list.ts" mention, a different location), so no reference edits. The scan needs no exception for them.

TDD / planted failure
- First run of the repository test found real leftovers: tests/bom/run.test.ts:61 (globalThis.fetch.preconnect inside a no-network spy; changed to fetch.preconnect) and tools/suppliers/capture.ts importing redactSecrets from access/send.ts (now re-exported from access/access.ts, capture imports it there; behaviour unchanged).
- Planted run: appended a bare fetch call to tools/suppliers/credentials.ts, ran the test, reverted with git checkout (never committed). Output:
  "tools/suppliers/credentials.ts:102: calls the global fetch; go through tools/suppliers/access/" ; (fail) the repository has no direct calls; 1 pass 1 fail.
- After revert: 2 pass 0 fail.

Files changed
- New: tests/suppliers/access/no-direct-calls.test.ts
- Modified: CLAUDE.md, tests/bom/run.test.ts, tools/suppliers/access/access.ts (re-export), tools/suppliers/capture.ts, tests/suppliers/access/{engines.test.ts,sites.test.ts,test-access.ts}
- Renamed: the four ledger .ts files to .ts.txt

Extra fix beyond the brief
- The full suite showed the guard "every mkdtemp site under tests/ either removes its own directory or registers it" failing on the three access test files (earlier tasks' work: named imports of mkdtempSync were counted as unnamed sites). Switched those three files to import * as fs from "node:fs" (fs.mkdtempSync / fs.rmSync); directories were already removed, so this only makes the guard see it. Re-ran tests/stripboard/temp-scratch.test.ts and tests/suppliers: 174 pass 0 fail.

Results
- bun run typecheck: clean (tsc --noEmit, no errors).
- bun run test (before the temp-dir fix): 4964 pass, 6 skip, 4 fail. Failures: "the real converter prints a multi-page PDF from a page with the guide's print CSS" (print-pdf, known); "every mkdtemp site under tests/ ..." (fixed above, verified passing); "the bench is isolated from the box version > no bench file, of any type, names a prototype path outside a comment, ..." (bench-isolation, known); "h7-seed-stack-controls: kicad-cli's export of the root, right now, agrees with the whole board model" (controls round-trip, known). The full suite was not re-run after the temp-dir fix; only the affected files were.
- Freeze guards: both exit 0 before commit. Untracked fab directory untouched. No tests/fixtures/*.net rewrites.

Self-review / concerns
- The rule flags the text "fetch(" anywhere in a line, including comments or strings in tracked .ts files; none exist now. A future comment mentioning it will fail the test (loud, by design).
- The globalThis.fetch rule forced an edit to an unrelated no-network test (tests/bom/run.test.ts); semantics unchanged.

Fix round 1

Changes
- tests/suppliers/access/test-access.ts: freshCacheFile uses freshTempScratch("test-access-"); exit handler and dirs list deleted; node:fs namespace import reverted.
- engines.test.ts and sites.test.ts: namespace import reverted; directories made with freshTempScratch and removed by afterAll(cleanUpTempScratch).
- afterAll(cleanUpTempScratch) added to every test file that reaches test-access.ts: suppliers/{mouser,digikey,digikey-lookup,capture,status-parsers}.test.ts, suppliers/access/redaction-and-refusal.test.ts, and (through baseOpts) cli/{parts,parts-errors,parts-digikey}.test.ts.
- tests/stripboard/temp-scratch.test.ts: REGISTERING gains "test-access.ts": freshCacheFile, testAccess, testClientDeps. parts-test-helpers.ts cannot be listed (the guard requires a module to call the registry itself), so the three CLI files arm the hook by hand; noted in a comment.
Covering tests: the guard's static checks (13 pass) and the directory count below.
Counts of test-access-* entries in os.tmpdir(): before `bun test tests/suppliers/ tests/cli/parts` 689; after 689; after the whole bun run test 689. Leaked directories were not deleted.
Commands: bun run typecheck clean; bun run test: 4965 pass, 3 fail, exactly the known ones (print-pdf "the real converter prints a multi-page PDF ...", bench-isolation, controls round-trip "h7-seed-stack-controls: kicad-cli's export of the root ..."). Freeze guards both 0. Commit pushed (see git log).
