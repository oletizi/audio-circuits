Task 1 review: shared limiter in the access layer (487f31e5..c31f1c81)

Spec compliance: PASS
Task quality: APPROVED (no Critical or Important findings; five Minor)

What was checked

- Read in full on disk: tools/suppliers/access/limiter.ts, tools/suppliers/access/access.ts, tests/suppliers/access/limiter.test.ts,
  tests/suppliers/access/limiter-process.ts; the rest of the diff (sites.ts, types.ts, real.ts, package.json, bun.lock, the six
  modified tests).
- Read the engine sources the design leans on, in node_modules: rate-limiter-flexible RateLimiterDrizzle.js (consume is ONE
  atomic `INSERT ... ON CONFLICT DO UPDATE ... RETURNING`, so two processes cannot both win a slot, and an autocommit write
  statement takes the write lock up front, so busy_timeout applies to it - unlike the WAL switch), RateLimiterQueue.js (rejects
  with any Error the store raises, re-queues on a RateLimiterRes, waits msBeforeNext), p-retry index.js (AbortError is unwrapped
  to its originalError and is checked before shouldRetry/onFailedAttempt).
- Ran `bun test tests/suppliers/access/limiter.test.ts` three times: 7 pass, 0 fail each time (about 1.6 s).
- `git grep` for p-queue/PQueue outside docs: none. Commit message carries no AI attribution. limiter.ts 181 lines, access.ts 173.
  No `any`, no `as`, no ts-ignore in the new files; relative .ts imports throughout.

Spec / brief items, each confirmed against the code

- Standard engines only: pacing is RateLimiterDrizzle + RateLimiterQueue, retry is p-retry; no hand-written window, counter,
  expiry or sleep. limiter.ts:124-143.
- No insurance limiter, no fallback: none configured; open failure refuses naming the file (limiter.ts:94-119), a store error at
  take refuses naming the file and "was not sent" (limiter.ts:88-92, 160, 174). The extra post-creation store-failure test pins it.
- One budget per site across processes: keyPrefix `<site>:interval` / `<site>:daily` in one file; cross-process spacing test and
  cross-process daily-budget test both able to fail (a per-process limiter would print three near-simultaneous first slots; an
  unshared daily budget would send "/fresh").
- Rates: MOUSER_MIN_INTERVAL_MS 2000 and DIGIKEY_MIN_INTERVAL_MS 500 unchanged; MOUSER_DAILY_CAP 1000 with the URL;
  DIGIKEY_DAILY_CAP null with its reason (sites.ts:563-569 in the diff). sites.test.ts asserts all four plus the override.
- Spent daily cap refuses unsent and unwaited, naming site and time to free: daily consume happens before the interval wait and a
  RateLimiterRes rejection throws at once with "frees in H h M min (at ISO)" (limiter.ts:155-169). Made final through AbortError
  (access.ts:122-124), so p-retry never retries it.
- Every sent request takes a slot: token exchange via sendLimited (access.ts:108-114), every p-retry attempt via take just before
  sendRaw (access.ts:122-126). Cache hits take nothing, which is right.
- Interval <= 0 (and non-finite) refused at creation (limiter.ts:60-66); test pins zero.
- supplierLimiterFile(home) beside supplierCacheFile (access.ts:38-40); real.ts wires it; sites.test.ts asserts the file appears.
- Client code above the layer unchanged: the diff touches no mouser.ts / digikey.ts / clients.ts.
- p-queue removed from package.json and bun.lock; new deps at exact versions.
- Tests use freshTempScratch + afterAll(cleanUpTempScratch); the helpers put the limiter beside the cache so a second layer on
  the same cache file shares the budget. engines.test.ts's tempFile gives each call its own directory, so unrelated tests do not
  share a limiter file by accident.
- Enforcement test: INTERNAL_IMPORT gains `limiter`, with a planted import proving it bites (8 -> 9).

Rulings on the implementer's decisions

- Decision 2, SQLITE_BUSY on the WAL switch: ACCEPTED. The diagnosis matches SQLite's documented behaviour (the busy handler is
  not guaranteed to be invoked where waiting could deadlock, and the journal-mode change needs an exclusive lock), the evidence
  is a measured failure rate before and after, and the remedy is the project's already-adopted retry engine, configured, narrowed
  to `SQLiteError` with code SQLITE_BUSY, bounded (10 retries, capped at 1 s), and ending in the same loud refusal naming the
  file. That is configuration of a standard engine, not hand-written retry, so G390 holds. The reorder (busy_timeout, then
  CREATE TABLE, then WAL) is a justified deviation from the brief's listed order and is disclosed. Checking the current
  journal_mode first would not remove the race on a new file, so it is not a better alternative.
- Decision 7, deleting "a rate backoff holds the site's queue": ACCEPTED, with Minor 1 below. The test pinned per-process queue
  behaviour that the brief replaces; keeping it would have meant re-creating a per-process hold, which the shared design and
  "supersede means delete" both rule out.
- Decision 3 (limiter refusals are final via AbortError), 4 (daily consumed before the interval wait), 5 (dailyCap validation),
  9 (limiter opened after the cache, Keyv disconnected on limiter refusal): all correct and in scope.

Critical

None.

Important

None.

Minor

1. tests/suppliers/access/engines.test.ts:235-237 (deletion comment) and access.ts:116-117. The deleted test pinned a property -
   "while one request is in its rate-refusal backoff, the site sends nothing else" - and the comment names
   "a retry attempt waits for a slot" as what pins the new behaviour. That test pins a DIFFERENT property (a retry takes a slot);
   the hold itself is dropped, not replaced. access.ts:117 does say "a backoff holds nothing else up", so it is in the code, but
   the consequence is not recorded where the owner would see it. Failure scenario: Mouser answers MaxCallPerMinute (e.g. the
   key is used outside this layer); during the 60 s backoff, this process and every other one keep sending at 1 per 2 s, each
   refused, each spending up to three daily points across its own retries. Fix: say plainly in the deletion comment that the
   hold is dropped, and record it in the spec's "Known imprecision" (or the plan record). If the owner wants the hold back,
   rate-limiter-flexible's own `block(key, secDuration)` on the site's interval key, called from onFailedAttempt on a rate
   refusal, would hold every process through the shared file with no hand-written logic - a decision for the controller, not
   this task.

2. No test pins that the Digi-Key token exchange takes a slot (access.ts:108-114). The code is right by reading, but replacing
   `sendLimited` with `sendRaw` in sendOnce would pass every test. The brief's test list did not ask for it, so this is not a spec
   failure. Fix: a Digi-Key layer with interval 200 ms and a fresh token, one request; assert the token POST and the API call are
   >= 190 ms apart.

3. No test pins that a limiter refusal is final when the site's rate-refusal matcher would match (access.ts:122-124). Neither
   real matcher matches the daily-cap message today, so removing the AbortError wrap would pass every test. Fix: a test site
   whose isRateRefusal returns true for everything, dailyCap 1, two requests; assert the second rejects promptly with the daily
   message and send was called once.

4. tests/suppliers/access/limiter.test.ts:80. The cross-process test allows 10 ms of slack below the 150 ms interval, and the
   child prints Date.now() after take() resolves, so scheduling delay on one slot shrinks the gap to the next. Three bun
   processes starting at once is exactly when that delay is largest. Passed 3 of 3 here and 10 of 10 per the report, so not
   observed to flake. Fix if it ever does: widen the interval (e.g. 300 ms with a 250 ms floor) rather than the floor alone.

5. tools/suppliers/access/limiter.ts:104-106. The comment carries measured figures ("1 in 400 children, and 38 in 120"). Per
   CLAUDE.md a figure in prose is a transcription with a date on it; the reason (SQLite answers SQLITE_BUSY at once for the WAL
   switch's exclusive lock) is the durable part. Fix: keep the reason, drop the counts or point to where the measurement is
   recorded (the plan execution record).

Cannot verify from the diff

- That Mouser's published daily figure is 1,000 calls (https://www.mouser.com/apihome): no network request was made.
- The stress figures in the report for the WAL fix (100 runs x 4 children, 0 failures) and the full-suite counts (168 pass in
  tests/suppliers/, typecheck clean): not re-run, per instruction. The limiter test file was re-run (3 x 7 pass).
- Behaviour of the WAL + busy_timeout setup if ~/.cache ever sits on a network filesystem, where SQLite's WAL is unsupported:
  not reachable from tests and not in scope.
- CLAUDE.md's access-layer paragraph still says the limit holds within one process and names p-queue; that is false from this
  commit until Task 2 lands (the report flags it; CLAUDE.md is outside this task's file list).
