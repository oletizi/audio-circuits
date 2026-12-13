Task 10 routing work: independent task review (h7 Seed bench board plan)

Scope: review-37f304ea..fba4fb45.diff (d003bd63, 6a7c188f, ee4d0dd4, 0aa32b1c, 8366e443, fba4fb45), against
task-10-routing-dispatch.md, rulings R34a-R34f (progress.md lines 209-211), owner decision G338, the engine checkout
.tools/krt, and proof runs routing-fix/run-r2, run-r3, run-r4 (runs/1) against placer-fix/run-fix3/runs/1.

VERDICTS
- SPEC COMPLIANCE: PASS. Every item the dispatch and rulings ask for is present and verified below. One item is met
  to the letter but not in substance (the patch test's "fails unpatched"); it is graded under quality as I-2.
- TASK QUALITY: NEEDS CHANGES. 0 Critical, 2 Important, 8 Minor.

========================================================================================================================
WHAT I VERIFIED (each by a check that could have failed)
========================================================================================================================

Policy and approval
- `shasum -a 256` of placement-policy.json is 8515315245ddd4b61d8b206e6d9834a974c49a5031251a81816241c130614be6. That is
  the value in APPROVAL.md's table and in run-r4's run.json approval.bound. The d003bd63 version hashes to 8cf42dbd...,
  which is the "previously" value in the second amendment. The other four criteria hashes match the table.
- `git diff 37f304ea HEAD` touches only two files in drafted/h7-seed-bench/h7-seed-bench: APPROVAL.md and
  placement-policy.json. The policy diff is one added route.allowed entry (`--grid-step`, value "0.05") plus the comma on
  the entry before it. d003bd63..8366e443 changes only that entry's reason string. No clearance, width, via, floor,
  predicate or post-condition text changed.
- Both amendments name G338 and say "their words". G338 (docs/known-gaps.md:5153) covers exactly "routing-program options
  the plan needs, each with its reason".
- docs/known-gaps.md is not in the diff.
- Box: `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype
  docs/h7-seed-prototype` exits 0.
- No commit message carries AI attribution.

Runner
- The grid value is read from the policy (route-order.ts finePassGridStep), never typed.
- gridArgs go to the fine-pitch passes and the closing pass only; the whole-board pass gets [] (run-layout.ts). The
  run.json argv agree: in run-r2, r3 and r4, ties 0.05, fine 0.05, route none, closing 0.05 (r4 only).
- policy-flags.ts holds an allowed literal-valued flag to its literal.
- Tie, fine-pitch and closing scopes are all derived:
  - ties: from pad geometry (tiesOf);
  - fine-pitch exclusions: from the last fine-pitch pass's JSON_SUMMARY_MIN;
  - closing scope: from the whole-board pass's JSON_SUMMARY_MIN and the board's pad nets.
- A missing or capped summary refuses by name (route-closing.ts openNetsOf; tested).
- The closing pass is recorded NOT RUN when nothing is open. tests/pcb/run-layout-from-placement covers the no-grid case
  only (pt2399-core); see m-6.
- The closing pass only adds copper on run-r4:
  - Its argv carries the 2 open nets positively and 199 "!" patterns.
  - The routed board references exactly 201 nets, so every other net is excluded.
  - route-closing.log has 199 "Exclusion '...' matched" lines.
  - route-closing.log:2024 reads JSON_IMPROVEMENT_GATE "lost": [] with "verdict": "accept".
- TypeScript:
  - No `any`, no non-const `as`, no @ts-ignore in added lines.
  - Imports are relative .ts.
  - File sizes: run-layout.ts 412, route-order.ts 291, route-closing.ts 76, policy-flags.ts 112.

Engine patch
- tools/krt/acquire.ts applies every krt.pin patch with `git apply --check` first. It refuses loudly and leaves the
  engine unstamped when a patch no longer applies (lines 348-357).
- The patch is the tenth krt.pin line, with a comment.
- Its sha256 is in build/krt/invocations.json engineCommit and in run-r3/r4's engineCommit.
- Upstream v0.24.18, read with `git show` only: the #655 zero-copper backstop (route.py:9224) and the #293 print-only
  warning (repair_planes.py:3653) are present; no measured-open enrolment is. So the patch is not obsolete upstream.
- Contract: repair_planes' #293 text says "re-route them before shipping", and the reconcile is the in-run re-router.
  The patch makes the #655 measurement rule cover a net that kept some copper. That is a defect against the engine's
  own contract, and the patch is narrow: one helper plus three lines at the reconcile gate and enrolment, mirroring #655.
- A "!"-negated net is never enrolled. The call site passes `{nid for _n, nid in net_ids}`. At route.py:4703, net_ids
  is resolve_net_ids(expand_net_patterns(...)), minus already-routed and single-pad nets, and it is not reassigned
  after line 1439. Negated names never enter it.
- A backstop net that is retried and still fails reaches JSON_SUMMARY_MIN. merge_summaries takes the failure state from
  the reconciliation sub-run's last summary (route_summary.py:52-58).

Tests run (after reading them; each writes only to os.tmpdir(); the krt probe runs `-B -I`)
- `bun test --timeout 60000` on tests/pcb/route-order, route-closing, route-grid, route-ties and
  tests/krt/route-measured-reconcile-patch: 22 pass, 0 fail.
- `git status --short` in .tools/krt is unchanged afterwards.

Record against the run files (my script: scratchpad/review-t10/summ.py)

| | run-fix3 | run-r2 | run-r3 | run-r4 |
| --- | --- | --- | --- | --- |
| unconnected | 11 | 7 | 5 | 4 |
| error violations | 0 | 0 | 0 | 0 |
| kept-parts findings | 69 | 50 | 50 | 50 |
| whole-board gate lost | - | ["/GND"] | ["/GND"] | ["/GND"] |
| closing gate lost | - | - | - | [] |
| verdict | fail | fail | fail | fail |

- The failing and refused checks are identical in run-r2, r3 and r4, and match the record: drc-routed, engine-connected,
  kept-parts and model-parity-drc fail; schematic-parity is refused. Every other check passes.
- Cited log lines, checked:
  - run-r3 route.log:5334 is the backstop enrolment of Net-(C79-Pad1).
  - The reconciliation lists are run-r2 route.log:5335 and run-r3 route.log:5336. C79 appears in r3 only.
  - run-r2 route.log:5250 is the #293 warning, and 5387 is the HANDS-OFF /GND line.
  - run-fix3 route.log:2875 and 5504-5508 match the diagnosis.
- run-r2's whole-board JSON_SUMMARY_MIN omits C79, as the record says.
- Per-item causes for run-r4's 4 items are in route-closing.log:
  - 1464 and 1466 (C71.2 and U13.3 left untapped);
  - 1738-1806 (the strap failures and the 0.45/0.2 via rung skipped below the floor);
  - 1846-1848 (/5V_A_CODEC and /VA_PROTO blockers);
  - 1855 (HANDS-OFF /GND);
  - 1865 (HANDS-OFF C67).
  See m-4 on how the straps are counted.
- Cost: route.log to route-closing.log mtimes are 1796969817 to 1796970099, which is 282 s. run-r4-closing-rss.txt gives
  max_rss_kb 5328720. See m-3 on the unit.
- Box effect is stated in every entry.

========================================================================================================================
FINDINGS
========================================================================================================================

IMPORTANT

I-1. One whole-board pass with many open nets now crashes the run, where it used to record "fail". On the box, this
     happens even though its closing pass would not run.
     Where:
     - tools/pcb/run-layout.ts:256 calls `openNetsOf(route.output, route.log)` unconditionally, before the
       `gridStep === null` test at :258.
     - openNetsOf throws on a capped list (tools/pcb/route-closing.ts:41-43).
     - route.py caps every JSON_SUMMARY_MIN name list at 20 (route_summary.py summary_min, name_cap=20).
     - The throw escapes routeAndCheck and engineHalfOf (run-layout.ts:379). runLayout writes no run.json.
     What happens: a candidate whose whole-board pass leaves more than 20 nets in failed_single (or open_single,
     terminal_restores_broken or pad_pairs_open.nets) throws. Before 8366e443 the same candidate ran refill and the
     checks and was graded "fail". Now:
     - size-search.ts:281-283 records the seed as "refused", not "fail".
     - :298-299 says a size whose seeds were refused "is not known to fail", so the search does not walk on past it.
     - On resume, refused seeds are re-run (:262-263), so the search pays about 8 minutes of whole-board routing per
       seed again, with the same outcome.
     The running size search (R34g, pid 6104) goes through this code. A smaller candidate is the likeliest to leave many
     nets open, so the failure is most likely exactly where the search is heading.
     The box: its policy states no grid, so the closing pass is NOT RUN whatever the summary says. A box run with a
     capped summary still throws first. That contradicts decisions.md CR-BENCH-ROUTE-CLOSING ("a box route is
     unchanged").
     Why it matters even though the spec asks for a refusal: the ruling asks for a capped summary to refuse the CLOSING
     PASS by name, and it does. It does not ask that the run lose its routed board and its verdict.
     Fix:
     - Check the grid before reading the summary.
     - On a capped or missing summary, record route-closing as REFUSED by name (exit null, with the reason) and continue
       to refill and the checks on `routed`, so the candidate is still judged.
     - Add a run-layout test with a stubbed capped summary.

I-2. The engine patch's test fails unpatched only because a function is missing. The behaviour the patch exists for,
     enrolment in the final reconciliation, has no regression test.
     Where:
     - The probe imports and calls `measured_open_nets` directly with a scope set it builds itself
       (tests/krt/measured-open-probe.py).
     - The test refuses any engine whose stamp is not the full pinned identity before it runs the probe
       (tests/krt/route-measured-reconcile-patch.test.ts:39-45).
     So, unpatched, it fails on the identity check, or on ImportError if the probe is run by hand. Both are
     missing-symbol failures, and the probe only passes after a module import succeeds. The engine's own testing rule
     (.tools/krt/CLAUDE.md: "a non-zero exit is not evidence - assert the REASON") names this pattern.
     The patch's second and third hunks are the contract fix:
     - `_open_pre9` joining the reconcile gate condition;
     - `_open9` extending `_rec_names` (patch lines 55-87).
     Neither is executed by any test.
     The scope the call site passes (`{nid for _n, nid in net_ids}`) is not tested either. The "a '!'-negated net is
     never enrolled" claim is tested only on the helper's parameter, which the probe supplies.
     How it fails: a later edit drops the `or _open_pre9` term from the gate, or passes the wrong scope (for example
     every board net, which would enrol hands-off nets against R33d). This test still passes, and the C79 silent
     casualty returns, or a "!"-excluded net gets enrolled.
     Run-r3 is end-to-end evidence that the patch works once. It is not a regression test.
     Fix: a probe that runs route.py on a throwaway board (as hands-off-probe.py already does), where:
     - the main pass connects a net;
     - the board is then made to show it open with copper before the reconcile (or the gate is driven directly);
     - the test asserts the "Measured-open backstop ... enrolling: X" line and X in the reconciliation list;
     - a "!"-excluded open net is absent from both.

MINOR

m-1. The patch's scope is narrower than the record and the krt.pin comment say.
     - decisions.md:1051-1052 and the patch docstring say it names "every in-scope net".
     - net_ids at the call site has already had filter_already_routed applied (route.py:1276-1278). So a net in --nets
       that was connected when the run started, was skipped, and was then broken by the finalize is not enrolled.
     - No instance on this board: R33c's "!" exclusions make most such nets hands-off, and the closing pass excludes
       every connected net.
     Fix: state the scope as "nets this run routed", or note the gap beside the code.

m-2. Stale text about where the grid is used.
     - route-order.ts:256-264 (finePassGridStep doc) still says the step is "passed on the FIRST pass only" and "The
       second pass keeps the router's own grid". It is now passed on the ties pass, the fine-pitch pass and the
       closing pass.
     - run-layout.ts:228 writes into every fine-pitch step's run.json note that the grid "is appended on the fine-pitch
       passes only". run-r4's own record also shows it on route-closing.
     - run-layout.ts:11-12 (module steps list) omits the closing pass.
     A reader of run.json, or of the function that now also feeds the closing pass, is told something false.

m-3. Memory unit slip in the closing-pass cost (decisions.md:1232, report Round 3, progress.md R34g "peaks 5.3 GB").
     - run-r4-closing-rss.txt gives max_rss_kb 5328720. ps reports RSS in KiB, so that is 5.08 GiB, or 5.46 GB.
     - "5.33 GB" reads the KiB figure as decimal kB.
     - The exp-wholegrid figure (5.8 GB, /usr/bin/time -l, in bytes) is in a different unit beside it.
     This matters for the --jobs sizing the controller based on it.

m-4. The per-item strap counts overstate what the log shows (decisions.md:1244-1247).
     - For C47.2 the record lists two unroutable straps. The log has one FAILED link, route-closing.log:1743
       (267.62,53.28)<->(267.03,54.43), preceded by its "strapping nearest approach (264.00,50.11)<->(263.20,49.99)"
       attempt at :1741, which has no FAILED line of its own.
     - U13.3 is the same pattern: :1795 nearest approach, :1806 FAILED.
     - The conclusion (unroutable at the floor) is supported. "Two straps" is one link and its nearest-approach attempt.

m-5. route-closing.ts:34 calls JSON.parse with no handler. A truncated JSON_SUMMARY_MIN line throws a bare SyntaxError
     that names neither the log nor the step, against the refusal rule.
     openNetsOf also duplicates firstPassVerdict's parsing (route-order.ts:195-201 and route-closing.ts:23-43, including
     the CAPPED regex). The two can drift, and the M3-1 residue recorded at decisions.md (an empty pad_pairs_open
     after an exception) applies to both without being noted for the closing pass.

m-6. The closing pass is also NOT RUN when the policy states no grid (run-layout.ts:258).
     - R34f does not rule this. It is a reasonable choice and is recorded, but it is the implementer's.
     - No test covers the bench path: grid present and nets open, with a closing argv that excludes every other net.
     - tests/pcb/route-closing.test.ts tests the helpers. run-layout-from-placement tests only the no-grid NOT RUN.
     - The 199-exclusion completeness was proven only by run-r4.

m-7. Run time is missing from two cost entries.
     - CR-BENCH-ROUTE-TIES (decisions.md:1147) states no time for the extra route.py invocation per candidate. From
       run-r4's log mtimes it is about 10 s, so small, but unstated.
     - CR-BENCH-ENGINE-MEASURED-RECONCILE (decisions.md:1062) states the cost in checks, not time.
     Both entries should state their run time, as the closing entry does.

m-8. The widened reason in placement-policy.json justifies the closing pass by exp-wholegrid ("the whole-board pass at
     0.05 joined every island"). It does not say that the closing pass itself, measured on run-r4, joined one island of
     four and left three.
     The reason is not false, and the ruling widened it before the result. But a reader of the approved criteria file
     is given an expectation the measured run did not meet. A pointer to CR-BENCH-ROUTE-CLOSING's measured result would
     close that gap. Changing the reason again would need G338 and a re-bind, so this may be left as is.

========================================================================================================================
NOT FINDINGS (checked and cleared)
========================================================================================================================
- The sed -i incident (Round 2) is disclosed. The committed change matches an Edit-made one-line diff
  (route-hands-off-patch.test.ts slice(7, 9)).
- Seed 2 not run: correct. The dispatch makes it conditional on seed 1 routing clean.
- The ties pass's own verdict is computed but unused for exclusions. That is by design: the second fine-pitch pass has
  every fine-pitch net in scope (R34b).
- The closing pass may rip and re-route the open nets' own copper. That is within "can only add copper" to every other
  net, and its gate (lost []) would have caught a loss.
