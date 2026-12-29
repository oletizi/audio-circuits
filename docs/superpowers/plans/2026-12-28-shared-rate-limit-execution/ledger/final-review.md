Final whole-change review: shared supplier rate limit (487f31e5..eb313c2d)

Verdict: FIX FIRST. One Important finding: the change breaks the unit tier (`bun run test`). Nothing is wrong with
the limiter's behaviour; the problem is in the tests and the tier rules.

Counts: Critical 0, Important 1, Minor 5 (two of them are deferred Task 1 minors carried forward).

Method

- Read the spec, the plan (Global Constraints, Review Focus), the ledger, the Task 1 report and review, the live-check
  record, and the G388-G396 entries.
- Read on disk in full: tools/suppliers/access/limiter.ts, access.ts, tests/suppliers/access/limiter.test.ts and
  limiter-process.ts. Read the diff for sites.ts, types.ts, real.ts, CLAUDE.md, package.json and the changed tests.
- Read the engine sources in node_modules/rate-limiter-flexible/lib: RateLimiterDrizzle.js, RateLimiterQueue.js,
  RateLimiterStoreAbstract.js and RateLimiterInsuredAbstract.js.
- Ran:
  - `bun test tests/suppliers/access/`: 37 pass.
  - `bun run typecheck`: clean.
  - `bun run test`, the full unit tier: 4990 pass, 4 fail, one of which is this change's (below).
  - `bun test tests/test-limit.test.ts`: fails on this change.
  - JUnit timings of limiter.test.ts, three runs.
- Ran a scratch probe with five checks (see below).
- No network requests. ~/.cache was not touched.

Strengths

- Pacing and counting come entirely from configured engines (G390). There is no hand-written window, counter, sleep or
  expiry. In the engine, consume is one atomic `INSERT ... ON CONFLICT DO UPDATE ... RETURNING`, so two processes
  cannot both take a slot. In-memory blocking defaults to 0 and no insurance limiter is set, so nothing per-process
  sits in front of the shared store.
- Every failure I could produce is loud and sends nothing (probe results below). The engine's one quiet fallback is
  `RateLimiterQueue.getTokensRemaining`, which returns full points when the store cannot be read. The layer never
  calls it.
- Limiter refusals inside p-retry are wrapped in AbortError, so a spent cap or a store failure is final whatever the
  site's matcher says. This is a good piece of defensive design.
- The WAL-switch SQLITE_BUSY retry is the configured engine, limited to one error code and bounded. I agree with the
  Task 1 ruling.
- The live check shows the property that was asked for: Mouser requests from two processes went out 2,006 ms apart,
  and Digi-Key requests 502 ms apart.

Probe results (scratch only; all passed)

- A garbage file at the limiter path: refused at creation, naming the file.
- An existing good file made read-only: refused on the first take, naming the file, "was not sent".
- An existing table with the wrong schema: refused on the first take, naming the file.
- A process killed with SIGKILL while queued for slots: the next process got a slot after 430 ms, with a 1,000 ms
  interval. Nothing stays held by a dead process. The waits are timers in the dead process, not locks or rows.
- A long-running process taking 25 slots at 200 ms, with five short processes started beside it: the short ones
  waited 42, 403, 203, 200 and 202 ms. The long process does not starve them. Slots go to whichever process consumes
  first when the window expires, so there is no FIFO order across processes, which is fine at this scale.

Critical

None.

Important

I1. The unit tier is red: limiter.test.ts raises its own per-test timeout, and its cross-process test takes longer
    than a unit test may.
    - Where:
      - tests/suppliers/access/limiter.test.ts:81 and :108 (`}, 20_000)`).
      - The guard that catches it is tests/test-limit.test.ts:48-53.
    - What fails: `bun test tests/test-limit.test.ts` fails with
      "a unit test that needs longer belongs in integration/ (TESTING.md)". It lists both 20000 ms timeouts.
      `bun run test` therefore fails, and so does `bun run check`, which runs the unit tier. TESTING.md states the rule
      outright: "No unit test raises its own limit."
    - Why it was missed: the Task 1 run was `bun test tests/suppliers/`, which does not include
      tests/test-limit.test.ts. A plain `bun test` is also not a checked run.
    - The timeout is not just decoration:
      - "shares spacing across processes" took 1.25 s in all three JUnit runs. It needs 8 gaps of 150 ms (1.2 s) plus
        spawn time, so it cannot pass the unit tier's 1 s limit without the raised timeout.
      - "a spent daily budget is seen by another process" takes about 45 ms, so its 20_000 is simply unnecessary.
    - Failure scenario: the next agent runs `bun run check` before committing anything, sees a red unit tier, and
      either spends time diagnosing someone else's failure or learns to ignore it.
    - Fix, two options:
      - (a) Move the cross-process spacing test to an integration-tier file under integration/ (e.g.
        integration/suppliers/limiter-cross-process.test.ts), where the 5-minute limit applies.
      - (b) Shrink it below a second, e.g. 3 children of 2 slots at 100 ms (5 gaps, about 0.5 s plus spawn), keeping
        the floor in proportion. Deferred Minor 4 below asks for more slack, which points towards (a).
      - Either way, delete the explicit 20_000 on the daily-budget test.
      - Then run `bun run test`, not a directory, to confirm.

Minor

M1. A clock stepped backwards makes every command wait quietly, possibly for hours.
    - Where: tools/suppliers/access/limiter.ts:172 (`removeTokens(1)` with no deadline).
    - Scenario: the machine's clock is wrong forward and NTP corrects it back by an hour. The interval row's `expire`
      is now an hour in the future. RateLimiterQueue waits msBeforeNext (capped only at about 24.8 days), so every
      Mouser command stalls silently for an hour. Under a consistent clock, an interval key never needs more than one
      interval.
    - Fix (optional): pass the engine's own deadline argument, `removeTokens(1, undefined, expiresUnixAt)`, set a
      generous multiple of the interval ahead. The engine then rejects with RateLimiterQueueError, which the existing
      catch turns into a loud refusal naming the file. This configures the engine rather than adding pacing logic.

M2. A daily point is spent on a request that is never sent.
    - Where: tools/suppliers/access/limiter.ts:155-175. The daily point is consumed before the interval wait, so a
      command interrupted (Ctrl-C) or killed while queued has spent one point it never sent.
    - This errs towards the cap, never past it, and the cost is one point per killed process. Recording it is enough:
      a sentence in the spec's "Known imprecision".

M3. CLAUDE.md:548 says "deleting that file resets the budgets".
    - That is true of the local count, but for the daily cap it does not reset Mouser's count. The code's daily-cap
      message deliberately does not suggest deleting the file (Task 1 decision 6), for that reason.
    - Fix: "deleting that file resets the local count (not the site's own)". Otherwise CLAUDE.md describes the layer
      accurately: the engines, the shared file, the daily cap refusing rather than waiting, and the removed
      per-process caveat. I diffed the passage at HEAD against the plan's Task 2 Step 1 wording, and it matches.

M4. Deferred Task 1 Minor 1, carried forward: the deletion comment claims a replacement that does not exist.
    - Where:
      - tests/suppliers/access/engines.test.ts:235-237.
      - access.ts:116-117 (the code comment there is accurate).
    - The comment says "a retry attempt waits for a slot" pins what the deleted test pinned. It pins a different
      property. The hold during a backoff is dropped, not replaced.
    - Does a per-minute refusal now behave worse than before? I checked: no.
      - In one process, the hold only mattered for concurrent same-site requests. No caller makes them:
        `git grep Promise.all -- tools/suppliers tools/cli` finds nothing, and the clients await sequentially.
      - Across processes, there was never a hold. Before, other processes kept sending at their own unshared spacing
        during one process's backoff.
      - Now they send at the shared spacing. That is no worse, and their total rate is lower.
    - What remains is a missed opportunity, not a regression. A Mouser MaxCallPerMinute caused outside this layer
      still lets each process be refused and retried, spending up to 3 daily points per request.
      rate-limiter-flexible's `block(key, secDuration)` on the site's interval key would hold every process, as the
      task review said, but that is a design change for the owner or the controller.
    - Fix: correct the comment to say the hold is dropped and why it has no practical effect today. Add one line to
      the spec's "Known imprecision".

M5. Deferred Task 1 Minor 2, carried forward: no test pins that the Digi-Key token exchange takes a slot.
    - Where: access.ts:108-114.
    - This is a named Global Constraint ("the Digi-Key token exchange included"), and swapping `sendLimited` for
      `sendRaw` in sendOnce would pass every test.
    - Fix: a Digi-Key layer with a 200 ms interval and no token yet; one request; assert the token POST and the API
      call start at least 190 ms apart.

Triage of the five deferred Task 1 minors

1. Deletion comment and the dropped hold (M4): fix before calling this done. It is a false statement in a test file,
   and fixing it is one comment plus one spec line.
2. Token-exchange slot untested (M5): fix before done. A Global Constraint with no test that could fail is the gap
   most likely to regress silently. One short test.
3. AbortError finality untested: may stay deferred. Neither real matcher can match a limiter message today, so it is
   not reachable in practice. Add it if the test file is being reopened anyway, since it is cheap.
4. Cross-process slack: settled together with I1. If the test moves to integration/ (option a), widen the interval
   there as the review suggested (e.g. 300 ms with a 250 ms floor). If it is shrunk instead (option b), keep the floor
   in proportion and rerun it several times.
5. Measured figures in the limiter.ts:104-106 comment: fix (trivial). CLAUDE.md treats a figure in prose as a
   transcription with a date on it. Keep the reason, and point to the Task 1 report or the plan execution record for
   the measurement.

Other unit-tier failures seen, not attributed to this change

`bun run test` also failed three tests in files this change does not touch:
- tests/circuits/h7-seed-bench-isolation.test.ts: about 10 s against a 1 s limit; also times out on its own.
- tests/guide/print-pdf.test.ts: 1.23 s in the full run, and passed on its own.
- The h7-seed-stack-controls kicad-cli export check in tests/circuits/drafted-project.ts.
I did not run the base revision to prove they fail there, so they are recorded as observed, not as caused by this
change. The controller should check them at 487f31e5 before calling the tier red for any other reason.

Declined to judge

- Whether 2,000 ms spacing is exactly at Mouser's limit. It is 30 per minute, and 31 requests fall inside a closed
  60 s window. The interval predates this change and the spec keeps it unchanged.
- Whether the daily window should align with Mouser's own reset: recorded in the spec's Known imprecision and loud
  when wrong.
- A ~/.cache on a network filesystem, where WAL is unsupported: not reachable here, and outside the spec.
- Cross-user or cross-HOME sharing. The budget is per HOME by construction (`supplierLimiterFile(home)`), as the spec
  states.
- The G391 text still describes the old per-run limit. G395 supersedes it, and known-gaps.md is frozen except for
  owner decisions.
- That Mouser's published daily figure is 1,000: no network access.
