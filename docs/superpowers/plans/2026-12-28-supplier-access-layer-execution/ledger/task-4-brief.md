### Task 4: Nothing else can call a supplier API; the rule is written down

**Files:**
- Create: `tests/suppliers/access/no-direct-calls.test.ts`
- Modify: `CLAUDE.md` (one paragraph under Practices), `.claude/agents/part-researcher.md` (any sentence about
  pacing or rate limits now points at the layer)

**Interfaces:**
- Produces, inside the test file: `directCalls(files: readonly { path: string; text: string }[]): string[]`, one line
  per violation `<path>:<line>: <what>`.

Rules `directCalls` applies, to every git-tracked `.ts` file outside `tools/suppliers/access/`:
- a bare call of the global fetch: `/(?<![\w.$])fetch\s*\(/` or `globalThis.fetch`;
- in files outside `tests/`, a supplier API host: `api.mouser.com` or `api.digikey.com`;
- an import of `access/send.ts` or `access/sites.ts` from outside `tools/suppliers/access/` and
  `tests/suppliers/access/`.

- [ ] **Step 1: Write the tests**: `the repository has no direct calls` (runs `directCalls` over
  `git ls-files '*.ts'` with their contents; expects `[]`), and `a planted direct call is caught` (three planted
  in-memory files, one per rule, at paths outside the layer; expects three lines naming them).
- [ ] **Step 2: Run** `bun test tests/suppliers/access/no-direct-calls.test.ts` — the planted test passes, and the
  repository test passes only if Task 3 left nothing behind; any line it prints is fixed in this task.
- [ ] **Step 3: Write the CLAUDE.md paragraph**: supplier APIs are reached only through
  `tools/suppliers/access/` (G388); its cache and rate limit come from cache-manager, Keyv/SQLite, p-queue and
  p-retry and are configured, never written (G390); `tests/suppliers/access/no-direct-calls.test.ts` enforces it; the
  cache is `~/.cache/audio-circuits/suppliers/cache.sqlite` and deleting it clears it.
- [ ] **Step 4: Run** `bun run typecheck` and `bun run test` — record the result; the known failures
  (bench-isolation, controls round-trip, and print-pdf if present) are not this plan's.
- [ ] **Step 5: Commit**, freeze guards first.

