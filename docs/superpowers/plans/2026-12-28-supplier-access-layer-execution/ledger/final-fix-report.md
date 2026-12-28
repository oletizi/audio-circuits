Final-review fix report (commit 5a6cff00, pushed)

1. capture.ts comment (about :79-80): now says it is the answer the access layer returned on that date, may be cached, not proof of what the site stated; no age learned. No test asserted the old text.
2. Rate limit scope: access.ts module comment and CLAUDE.md access-layer paragraph state it holds within one process. Limiter unchanged.
3. access.ts: new storeFailure() message ("could not store an answer ... later requests are refused rather than sent uncached") used by refuseIfStoreFailed; open-time refusal() unchanged.
4. access.ts: the SQLite store is held in a variable and `keyv.store !== sqliteStore` refuses, naming the cache file. Finding: Keyv 6.2 emits its fallback "error" inside the constructor and, having no listener, throws it there (throwOnEmptyListeners), so the fallback is already loud; the identity check does not rely on that. Not triggerable from a test (a KeyvSqlite is always accepted); said so in a comment.
5. no-direct-calls.test.ts: rules for Bun.fetch( and for imports of node:http, node:https, http, https (from/import/dynamic import) outside the layer; planted cases for each (8 expected hits, layer file skipped); module comment states it checks spellings, not reachability, host rule is the backstop.
6. tests/bom/run.test.ts: comment on fetch.preconnect.
7. liveCheck: `today` parameter removed; select.ts and tests/bom/live-check.test.ts callers updated.
8. tests/bom/availability.test.ts: "writes nothing" test deleted, plus its now-unused imports and afterAll.
9. engines.test.ts: new test, cacheFile is an existing directory; rejects naming the file with "could not be opened", zero sends. Passes.
10. part-selection-execution/README.md: one line added about the four .ts.txt scripts.

Verification
- bun test tests/suppliers tests/bom tests/cli tests/stripboard/temp-scratch.test.ts: 892 pass, 0 fail.
- bun run typecheck: clean.
- test-access-*/access-* entries in os.tmpdir(): 689 before, 689 after (not grown; pre-existing leftovers).
- Full bun run test: 4973 pass, 5 fail:
  - the real converter prints a multi-page PDF from a page with the guide's print CSS (known)
  - (unnamed) with "pipelineCommit: git rev-parse HEAD ... exited null" (not in the known list; a git subprocess failure in a run-dir test, touches nothing changed here)
  - the bench is isolated from the box version > no bench file ... (known)
  - records that need the hung boards' z refuse at board depth 8.4 > docs/h7-seed-prototype/usb-plug-at-seed/measure.ts exits non-zero (not in the known list; h7 docs, unrelated to changed files; not run against HEAD to confirm)
  - h7-seed-stack-controls: kicad-cli's export of the root, right now, agrees with the whole board model (known)
- Freeze guards: both exit 0 before commit. Untracked fab directory untouched. No fixtures/*.net rewritten.

Concerns: the two failures outside the known list were not verified as pre-existing.
