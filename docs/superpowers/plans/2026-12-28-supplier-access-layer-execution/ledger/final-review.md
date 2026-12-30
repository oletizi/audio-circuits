Final review: supplier access layer, 6288ea7f..f81f19ca

Reviewer: final whole-branch reviewer (read-only). Diff read in four passes: access layer and send/sites/types/real;
clients, capture, parsers, refresh/source/status-map; bom/cli (availability, live-check, run-set, parts, select,
perfboard); tests, make, package, CLAUDE.md. Named risks checked against node_modules and with one scratch probe
(outside the repo, temp dir removed). Focused tests run: tests/suppliers/, tests/bom/availability.test.ts,
tests/cli/perfboard-availability-verb.test.ts, tests/cli/parts*.test.ts, tests/stripboard/temp-scratch.test.ts:
238 pass, 0 fail. `bun run typecheck`: exit 0. test-access-*/access-* dirs in TMPDIR: 689 before, 689 after.

### Strengths

- The layer has the shape the spec asks for: `cache.wrap(key, () => queue.add(() => pRetry(() => send)))`
  (tools/suppliers/access/access.ts:92-122, 135-139). I found no hand-written expiry, storage, merge, staleness or
  pacing logic. tools/suppliers/pacing.ts and its tests are deleted.
- I checked the engine behaviour the design depends on in the installed sources, not only in the tests.
  cache-manager 7.2.12's `wrap` awaits the store write before it returns (`nonBlocking` defaults to false), so G389's
  "on disk before the call returns" holds. It coalesces concurrent misses, and a factory throw stores nothing.
  Its `get` swallows store errors (`catch {}`), so the Keyv "error"-event guard is needed and is wired in. Under Bun,
  @keyv/sqlite 6.2.0 auto-selects `bun:sqlite` (better-sqlite3 is installed but has no built `.node` and is never
  loaded), and it honours `busyTimeout` through `PRAGMA busy_timeout`.
- Store failure is loud. My probe shows a directory used as the cache file and a garbage cache file both refuse at
  open with 0 sends. A read-only cache refuses on the first write, and every later request refuses before sending.
- The credential path is sound end to end. Mouser's apiKey exists only in the URL `authorise` builds. Digi-Key's
  token exists only in a header and in memory. The token exchange bypasses the cache and the observer. Every body is
  redacted (raw, percent-encoded and form-encoded forms) before it is parsed, so stored values, `observe` and client
  quotes never hold a secret. The byte scans in sites.test.ts and redaction-and-refusal.test.ts, with the MARKER
  positive control, plus the live scan with positive controls, back this up.
- Mouser's refused 200 (`Errors` array) is thrown inside the retried send, before anything is cached. That one hook
  fixed three real defects (a refusal cached for 3 days, MaxCallPerMinute in a 200 not retried, and a 404 detail
  quoted unredacted).
- `make availability` follows G394 exactly. It writes nothing, is nobody's prerequisite (tested), gates on an
  approved, complete BOM before any lookup, and its exit 2 never prints "available".
- G392 is applied cleanly. `fetched` is gone from offers and parsers, and only the writing commands (`source`,
  `refresh`) stamp a date.
- The tests exercise real behaviour: persistence across processes, a not-found answer read back in a second
  process, two concurrent writers, expiry, the queue held during a backoff, and failures not cached. The scan test has
  a planted positive control.

### Issues

#### Critical

None.

#### Important

I1. The rate cap does not hold across back-to-back invocations, and nothing outside the spec says so.
`tools/suppliers/access/access.ts:68` (`queueFor`): each `createSupplierAccess` builds fresh p-queues, so the first
request of every process goes out at once.
- **The understatement.** The spec's stated limit (G391) speaks only of "two runs at the same moment". Sequential
  runs do not share spacing either.
- **Who is exposed.** The part researcher's normal pattern is many short `bun run parts lookup|search|source`
  processes (.claude/agents/part-researcher.md). More than 30 distinct Mouser lookups a minute that way still hits
  MaxCallPerMinute. p-retry then waits it out, which is backing off after being refused, not politeness.
- **Not a regression.** The old pacer was also per process.
- **The docs.** CLAUDE.md:540-547 and the access.ts module comment say nothing about it, so an agent reading them
  will believe "rate limiting is built in so client code doesn't need to be polite" (G390) holds across commands.
- **Fix:** state the limit, including the sequential case, in the access.ts module comment and the CLAUDE.md
  paragraph. Put to the owner whether a standard rate limiter with a shared persistent store should replace the
  in-process queue. For example, rate-limiter-flexible's SQL/SQLite-backed limiters; check what is current before
  proposing one.

I2. Capture writes a false provenance claim into committed fixtures. `tools/suppliers/capture.ts:79-80` writes
"A live <supplier> lookup ... captured <today> ... Prices and stock are what the site stated that day".
- **Why it is false.** The recorder now sees cached answers too (by design, per the spec), so the answer may be up
  to 3 days old and not live.
- **Why it matters.** Fixtures are evidence ("Transcription is evidence, not memory"). This was deferred as Task 3
  M1 as a comment nit, but the string is the comment field written into every new fixture file, not a code comment.
- **Fix (one string):** e.g. "captured <date> through the supplier access layer by `bun run parts capture` ...;
  the answer may be one the layer cached up to 3 days before". This keeps G392, since capture still does not learn
  the answer's age.

#### Minor

- **m1. Misleading refusal after a write failure.** `access.ts:39` and `access.ts:140`: when the store write fails
  after a send (probe: read-only cache), the refusal says "could not be opened ... requests are never sent uncached",
  but one request was just sent and its answer discarded. Give the post-send case its own message: the answer was
  fetched but could not be stored, so it was not returned.
- **m2. A constructor-time Keyv fallback would go unseen.** `access.ts:47-55`: Keyv's `resolveStore` emits "falling
  back to KeyvMemoryAdapter" synchronously inside the constructor. The `error` listener is attached afterwards, so an
  unrecognised adapter (a future version bump against the keyv override) would silently give an in-memory cache. The
  "persists across processes" test would catch it at test time, not at run time. A one-line identity check after
  construction (the store Keyv holds is the KeyvSqlite instance) closes it.
- **m3. Spellings the scan misses.** `tests/suppliers/access/no-direct-calls.test.ts:19`: the lookbehind that allows
  `deps.fetch(` also lets `Bun.fetch(` through. `node:http(s)` imports are not covered. The host rule is the real
  backstop. Add `Bun.fetch` and `node:https?` to the rules, and say in the module comment that the scan checks
  spellings, not reachability (Task 4 deferred minor).
- **m4. Test edited to dodge the scan.** `tests/bom/run.test.ts:61`: `globalThis.fetch.preconnect` was changed to
  `fetch.preconnect` to stop matching the scan's `globalThis.fetch` rule. That is a rename to pass the check, not
  compliance. It is benign (the test is a network guard that spies on fetch), but say so in a comment at that line, or
  give the scan an explicit, commented exemption.
- **m5. `today` is a dead parameter.** `tools/bom/live-check.ts:94`: `liveCheck(..., today)` no longer uses it
  (Task 3 M2, carried to Task 5 "if touched"; Task 5 touched the file and left it). Remove it, so no reader thinks
  the live check dates anything.
- **m6. A test that cannot fail.** `tests/bom/availability.test.ts:100`: `checkAvailability` has no filesystem
  access, so the "writes nothing" unit test cannot fail (Task 5 M4). The CLI test is the real one. Delete it, since a
  check that cannot fail reads as coverage.
- **m7. Test wiring duplicates real.ts.** `tests/suppliers/access/test-access.ts:1826-1846`: `testClientDeps`
  re-implements real.ts's credentials-to-sites/missing wiring, and its missing-site message differs ("no site is
  configured" vs real.ts's "not sent. <reason>"). The CLI tests therefore do not exercise real.ts's wrapper. To fix,
  let `realSupplierAccess` take an injected `send` and timing (real.ts stays the only file naming the global fetch).
- **m8. Test helpers leak if the cleanup hook is forgotten.** `tests/cli/parts-test-helpers.ts`: a future test that
  imports `baseOpts` without `afterAll(cleanUpTempScratch)` leaks a directory per verb, and no guard row covers it.
  That is the exact failure class the temp-scratch guard exists for. Moving the hook into the helpers, or giving the
  guard a row for `baseOpts`, would close it.

### Deferred-minor triage (from the ledger)

Fix before merge:
- **Task 3 M1** (capture "live"/"that day"): promoted to I2. It writes false text into committed evidence, and the
  fix is one string.
- **Task 4** "scan catches spellings, not reachability; say so in its module comment": comment only, plus `Bun.fetch`
  (m3). It is cheap, and CLAUDE.md tells agents the scan is the enforcement.

Fix soon (worth doing, not blocking):
- **Task 4** "a future test importing parts-test-helpers.ts without afterAll would leak silently" (m8). This is the
  failure that once filled the owner's disk.
- **Task 3 M2 / Task 5 M8** (liveCheck `today` unused) (m5). Trivial.
- **Task 5 M4** ("writes nothing" unit test cannot fail) (m6). Delete it.
- **Task 1 M1** (no test of the Keyv error-event probe path). I measured the behaviour and it is correct (directory
  and garbage file both refuse, 0 sends), but nothing re-runs that measurement. Add the two cases to
  engines.test.ts; the current "cannot open" test fails at mkdir, before the probe.

Safe to defer as recorded:
- **Task 1:** M2, M3 (token exchange not logged; the live record says so), M4, M5, M6, and the retry that reuses an
  authorised request. A token that expires during a backoff fails loudly as a 401 and is not cached.
- **Task 1 M7** is resolved by measurement: the driver is `bun:sqlite`, and better-sqlite3 is inert (no built addon).
  Record that in the ledger rather than leave it open.
- **Task 2:** token-exchange dedupe untested; byte checks without an in-test positive control (now partly covered by
  MARKER in redaction-and-refusal.test.ts); 30 s margin untested; `mouserGet` misnamed; token-exchange 429 thrown, not
  retried (loud).
- **Task 3:** M3 (circular import; harmless at call time), M4, M5 (runCli in parts.ts catches a close rejection; the
  perfboard verbs' `finally` could mask an exit code only if `bun:sqlite` close throws), final-scan path untested
  (defence in depth), quote/backslash redaction (theoretical), the `isRecord` cross-module import.
- **Task 4:** the import rule needs import/from on the path's line; the `redactSecrets` re-export.
- **Task 5:** M1, M5 (a repeat lookup in a set is a cache hit, coalesced, so no extra send), M6, M7, M8 (perfboard.ts
  at 496 lines, under the limit but at it; the real layer opened before the board is known is harmless), and picks
  coming from bom.lines (sound behind the completeness gate).

Owner items that must reach him at the end (both are in the ledger; make sure neither is dropped):
- The keyv 6.2.0 override: cache-manager 7.2.12 and @cacheable/utils declare keyv ^5.6.0.
- The 689 test-access-* directories already leaked into TMPDIR by Tasks 1-3 (about 28 KB each).

Add I1's per-process rate-limit question to these.

### Rulings you disagree with (from the ledger)

None. Notes on two of them:
- **T1-b / I3 (keyv override):** I agree. The engine tests, especially persistence across processes, are the right
  guard. m2 is the one gap in that guard at run time.
- **T4-a (renaming the prior plan's ledger scripts to `.ts.txt`):** I agree. It does change another plan's committed
  record, so the rename belongs in that plan's execution README, if it has one, not only in this ledger.

### Declined to judge

- Exact rate figures (30/min, 120/min) and the 3-day expiry: owner-approved (G387, G391).
- Concurrent multi-process rate limiting: an approved, stated limit (G391). I1 is only about the sequential case and
  the docs.
- Refresh/source stamping today's `checked`/`seen` on answers that may be cached: the owner ruled this (G392).
- `make bom` and `make check` staying offline and unchanged: G393.
- Cache-key choice (site, method, endpoint path, body; locale headers and passStatuses not in the key): "left to the
  builder" in the spec, and the `suppliers-v1` namespace is the version lever.
- Expired rows never pruned from cache.sqlite: Keyv's own behaviour, not specified, and the scale is small.
- Exit-code scheme 0/1/2 for availability, which differs from select's 1: plan-specified.
- The live run's numbers (live-check.md): I did not re-run them, by instruction, and I take them as the controller's
  record.
- The full suite: I did not run it, by instruction. The ledger records 4965 pass and 3 known fails after Task 4.

### Recommendations

1. Fix I2 (one string) and the scan comment plus `Bun.fetch` rule (m3) before merge.
2. Write I1's limit into access.ts and CLAUDE.md, and add it to the owner questions with the keyv override and the
   leaked TMPDIR directories.
3. Take m1, m2, m5, m6, m8 and the Task 1 M1 probe-path tests in one small follow-up commit. Each is a few lines.

### Assessment

**Ready to merge?** With fixes.

**Reasoning:** The layer is the only path to the APIs. Its cache, persistence, spacing and retry come from configured
engines, and I verified their behaviour in their sources and by probe. Credentials stay out of every stored or
printed byte. Before merge, the capture fixture's false "live ... that day" claim (I2) should be corrected and the
scan's comment and `Bun.fetch` rule (m3) added. I1 needs to be documented and put to the owner, but it is not a
regression.
