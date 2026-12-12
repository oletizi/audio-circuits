Task 10 routing work: re-review 1 (the review fix round)

Scope:
- Package: review-fba4fb45..b0577613.diff, commits 5728aee5 and b0577613.
- The implementer's account: task-10-routing-report.md, section "Review fix round".
- Rulings R34h and R33g (progress.md lines 212-213).
- Held against task-10-routing-review.md I-1, I-2 and m-1 to m-7.
- m-8 is parked by the coordinator until the size search ends, and is not assessed here.

VERDICTS
- SPEC COMPLIANCE: PASS. I-1 and I-2 are fixed, m-1 to m-7 are fixed, and R34h and R33g are recorded. The record says
  plainly that the box was not checked.
- TASK QUALITY: APPROVED, with 0 Critical, 0 Important and 4 Minor findings. None of the Minor findings blocks.

========================================================================================================================
WHAT I VERIFIED
========================================================================================================================

I-1: FIXED.
- tools/pcb/run-closing.ts closingStep decides in this order:
  1. No grid: NOT RUN, and the summary is not read (line 76).
  2. The summary read sits in try/catch (lines 80-85). A capped, missing or non-JSON summary returns REFUSED by name.
     The run keeps the whole-board board and continues.
  3. Nothing open: NOT RUN.
  4. Otherwise the pass runs.
- run-layout.ts:268 carries `refused` into `verdictOf(checks, stoppedAt !== null || refused !== null)`.
- verdictOf (run-checks.ts:280-284) returns "fail" for that flag. Refill and the checks run on the whole-board board.
- tests/pcb/run-closing.test.ts drives each branch through the runner's own function, with the engine and argv builder
  injected:
  - no grid with an unreadable summary;
  - capped, missing and truncated summaries;
  - nothing open;
  - the pass running, where the argv is the open nets, then "!" for every other pad net, then --grid-step 0.05
    (this covers m-6);
  - route.py failing.
- tests/pcb/run-layout-from-placement still expects the no-grid NOT RUN path (pt2399-core).

I-2: FIXED, as a behaviour test.
- reconcile-probe.py runs route.py's own __main__ in-process. It wraps repair_planes.repair_planes.
- route.py imports that function at call time (`from repair_planes import (`, route.py:4016), so the wrapper is the
  one the finalize calls.
- After the real finalize, the wrapper shortens a routed net (XNET), and in mode 'xy' also the "!"-excluded YNET. It
  does this both on the live board and in the written file.
- The test asserts five things:
  - the "Measured-open backstop ... enrolling: XNET" line;
  - XNET in the reconciliation list;
  - XNET connected on the output;
  - YNET absent from both the backstop and the reconciliation (mode 'xy');
  - this exercises the call-site scope `{nid for _n, nid in net_ids}`, which is what the first review said was
    untested.
- I confirmed the unpatched measurement the record cites from the saved logs. I made no router run of my own.

| run (scratchpad routing-fix/) | backstop line | reconciliation retries | JSON_SUMMARY_MIN open | gate |
| --- | --- | --- | --- | --- |
| rpm-engine-unpatched-x | none | "/GND" only | ["/GND"] | XNET shipped open: the C79 case |
| rpm-engine-unpatched-xy | none | "/GND" only | ["/GND"] | lost ["YNET"], verdict reject |
| rpm-krt-x | enrols XNET | "/GND, XNET" | ["/GND"] | gained ["XNET"] |
| rpm-krt-xy | enrols XNET | "/GND, XNET" | ["/GND"] | YNET never enrolled; lost ["YNET"], gained ["XNET"], accept |

- An unpatched engine therefore fails the new test on behaviour, not on a missing symbol. A patch that scoped the
  backstop to every board net would fail the 'xy' test.

The Minor findings:
- m-1: fixed in krt.pin's comment and in decisions.md's MEASURED-RECONCILE entry ("net THIS RUN ROUTED", gap stated).
  The patch docstring is left as it is, deliberately, to keep the engine identity. The test file's header still says
  "every in-scope"; see n-4.
- m-2: fixed in three places:
  - route-order.ts finePassGridStep's comment names the ties pass, the fine-pitch pass and the closing pass, and says
    the whole-board pass is excluded;
  - the run.json note on the fine-pitch passes;
  - run-layout.ts's step list.
- m-3: fixed. I checked the units:
  - 2,889,383,936 B is 2.69 GiB;
  - 4,146,626,560 B is 3.86 GiB;
  - 5,783,552,000 B is 5.39 GiB;
  - 5,328,720 KiB is 5.08 GiB.
- m-4: fixed. Each strap is now one failed link (route-closing.log 1743 and 1806) after its nearest-approach attempt
  (1741 and 1795). The cited lines match the log.
- m-5: fixed. tools/pcb/route-summary.ts is now the one reader of the summary line. A line that is not JSON is refused
  by name, and the M3-1 residue is noted in that module. Both callers use it.
- m-6: fixed by the closingStep test above, with R34h recorded.
- m-7: run times are added. Ties take 10-11 s, consistent with my reading of the run-r4 log times. The figure of 0.15 s
  over 201 nets is the implementer's; I did not re-measure it.

Rulings recorded:
- R34h: decisions.md "RULING R34h", and the first branch of closingStep.
- R33g: decisions.md CR-BENCH-ENGINE-BOX-COMPARISON, at lines 814-829.
  - It says "IT WAS NOT MEASURED" and "R33a is MEASURED-ABSENT".
  - It calls every R33 box paragraph "ANALYSIS ONLY", and says "The box was not checked".
  - Its evidence matches the scratch files: box-new/place-seed.log has 4 lines; box-base/place-seed.log has 5, ending
    "place_seed exit 143"; box-base/grade.log is a check_floorplan usage error.
  - The box runs are no longer alive (pids 14952, 71237 and 71242 are absent from `ps`).
  - It makes no claim that the box was checked. See n-1 for an older paragraph that still reads as current.

General checks:
- Box diff against 62f46517 is clean.
- placement-policy.json still hashes to 8515315b..., so the size identity is unchanged.
- The krt.pin change is comments only. The engine identity is the commit plus the patch sha256s, so it is unchanged.
- tsc --noEmit is clean.
- No `any`, no non-const `as`, no @ts-ignore. Imports are relative .ts. Files are under 500 lines (largest:
  run-layout.ts at 412).
- No AI attribution in the commits.

Tests (each read first; all write only under os.tmpdir()):
- `bun test --timeout 60000` over tests/pcb/run-closing, route-closing, route-order, route-grid, route-ties and
  tests/krt/route-measured-reconcile-patch: 29 pass, 0 fail.
- `git status --short --untracked-files=all` in .tools/krt is identical before and after the run.

========================================================================================================================
FINDINGS
========================================================================================================================

MINOR

n-1. An older box paragraph still says the comparison is in progress, two days after R33g stopped it.
     - decisions.md:725-732 (the box paragraph of CR-BENCH-ENGINE-DECAPS) says "A box comparison is running ... Until
       its per-rule result is written HERE". R33g stopped that comparison, and no result will be written there.
     - decisions.md:790 and :808 still send readers to "CR-BENCH-ENGINE-DECAPS for the box comparison", which leads to
       that out-of-date text instead of CR-BENCH-ENGINE-BOX-COMPARISON.
     The new entry is correct and does not claim the box was checked. A reader who follows the old pointers is told
     the comparison is still running.
     Fix: strike the "is running" sentence, as this record already does for other corrections, and point the two
     cross-references to the new entry.

n-2. A refused closing pass is not stated in run.json's top-level fields, and the size search can record such a seed
     as "refused" with no reason.
     - LayoutRun carries no `refused` field. The refusal appears only in the route-closing step's deviation, while
       `stoppedAt` stays null.
     - size-search.ts fromRun (lines 151-161) builds `failing` from the grade, `stoppedAt` and failing checks. It
       returns "refused" unless a check failed or the grade failed.
     - So a run whose closing pass was refused and whose checks all pass would be recorded as verdict "refused" with
       `failing` empty. That is unlikely in practice: a capped summary means more than 20 open nets, so drc-routed fails.
     - The record's sentence "graded 'fail' after" (decisions.md REVIEW FIX ROUND, the "SEEDS BEFORE AND AFTER"
       paragraph) holds only when a check also fails.
     Fix: add the refusal to `failing`, for example through LayoutRun or a "refused:" entry, or narrow the sentence.

n-3. A refusal raised while building the closing pass's net list still ends the run.
     - run-closing.ts:89 calls `closingPassNets(open, boardNets(inputs.routed))` outside the try/catch at lines 80-85.
     - closingPassNets refuses a net whose name starts with "!", and refuses an open net that is not on the board.
       boardNets can throw on a board it cannot parse.
     - Any of these escapes closingStep and the run, so I-1's failure mode returns: no run.json, and the size search
       records the seed as "refused" and will not move past that size.
     - All three are rare on today's board: no net name starts with "!", and the summary comes from the same board.
     Fix: put these calls inside the same refusal path.

n-4. One stale sentence from m-1 remains. tests/krt/route-measured-reconcile-patch.test.ts:3 still says the
     reconciliation "retries every in-scope, pour-less, multi-pad net". krt.pin and decisions.md now say "nets this
     run routed". This is a test comment, so editing it would not change the engine identity.
