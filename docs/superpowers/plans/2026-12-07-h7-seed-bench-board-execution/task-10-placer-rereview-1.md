Task 10 placer fixes, round 1 - scoped re-review (81afbd4a..129276ac)

Scope:
- Are my review's I1, I2 and M1-M7 fixed, and do the fixes add any new defect?
- Does decisions.md state the fix-round proof run's unconnected figure honestly?
- I3 (the R33a box comparison) is out of scope. Its pids 14952, 71237 and 71242 were left untouched; ps shows them running
  at 4:09:00 and 1:10:32 elapsed.

Inputs:
- review-81afbd4a..129276ac.diff (9e4f8c37, 62fa1b5f, 5b48832d, 129276ac);
- the "FIX ROUND 1" section of task-10-placer-report.md;
- scratchpad/placer-fix/run-fix1/runs/1, against run-final/runs/1.

Labels: MEASURED = I ran it or read the figure from a log or artifact; READ = from the code at the cited place.

Tests, MEASURED:
- Command: bun test tests/krt/placer-patches.test.ts tests/krt/acquire-patches.test.ts tests/krt/via-floor-patch.test.ts
  tests/pcb/route-order.test.ts.
- Result: 30 pass, 0 fail, 124 expect() calls.
- I read the tests first. The probes run with -B into temp directories. `git -C .tools/krt status --short` was identical
  before and after.

=====================================================================================================================
VERDICTS
=====================================================================================================================

SPEC COMPLIANCE: COMPLIANT FOR THE ROUND'S SCOPE.
- I1, I2 and M1-M7 are each fixed against the criterion my review stated.
- No approved criteria file is in the diff. The box guard and I3 are out of scope here.

TASK QUALITY: ACCEPTABLE IN CODE; ONE IMPORTANT RECORD FINDING.
- The fixes add no code defect I could find.
- The fix-round proof run's routed half in decisions.md is not honest enough about the unconnected figure (R1 below).

Findings in this re-review: Critical 0, Important 1, Minor 3.

=====================================================================================================================
PRIOR FINDINGS
=====================================================================================================================

I1 (".1uF" sorted last): FIXED.

What changed (READ):
- decap_seat.cap_farads replaces the old reader. It reads a decimal with an optional leading dot, an SI prefix and an
  optional F (_PLAIN), and RKM values (_RKM).
- It raises a ValueError for anything else. The error names the cap, the value, the forms it reads and where to fix it.
- The silent math.inf default is gone.

Value census, MEASURED (scratchpad/rv-capvals.py, the same two regexes):
- On drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_pcb and the box board, all 88 caps on each board are read.
- Distinct values: .01uF, .047uF, .1uF, 1000pF, 100pF, 100uF, 10uF, 110pF, 160pF, 1uF, 2200pF, 220pF, 22uF, 4700pF,
  47pF.

Tests (READ, and passing):
- The fixture's hf cap is now C2 ".1uF", named after its 10uF partner.
- A test asserts C2 is seated first and no farther than C1.
- The `decap_bad_value` case asserts the named refusal.

Proof run, MEASURED from the implementer's figures in the report, consistent with decisions.md: U3's C7 (.1uF) is
seated first at 5.75 mm.

Records:
- Module docstring corrected.
- CR-BENCH-ENGINE-DECAPS corrected, and its earlier false statement is recorded as false for run-final, not erased.

I2 (cleanup could delete a tracked file): FIXED.

How it works now (READ, tools/krt/acquire.ts):
- For each path a patch creates, it runs `git cat-file -e <commit>:<path>` AFTER the checkout.
- If the commit tracks the path, it refuses by name and leaves the engine unstamped.
- Otherwise it runs `git clean -f -- <path>`, which removes untracked files only.

Why that closes the hole:
- This is the path my scratch experiment showed turning a refusal into an overwrite.
- A path that is untracked and git-ignored is left alone by `git clean` without -x. The apply check then refuses it loudly,
  which fails safe.

Tests (READ, passing):
- The first pins the call order: checkout, then cat-file, then clean, then apply --check.
- The second covers the tracked case: refused, no clean, no apply, no stamp.

M1 (distance re-implemented): FIXED.
- groups.decap_bbox_distance is the expression lifted unchanged out of decap_tethers. decap_tethers now calls it.
- decap_seat.graded_distance calls groups._centroid, chip_boundary.build_chip_list and decap_bbox_distance on posed copies
  of the two footprints.
- The test holds the seeder's distance EQUAL to decap_tethers' distance, cap by cap, on the seeded board.
- via-floor-patch.test.ts's apply test now archives groups.py too.

M2 (decap_misses incomplete): FIXED.
- Post-polish misses from reseat_walked are appended to decap_misses.
- A cap the seed already missed is excluded from the re-seat, so each miss is named once.
- decap_untethered is added to the result and to JSON_SUMMARY.

M3 (USB-C comment): FIXED. The route-order.ts comment now names U8, U12 and U15, and says J19 is 0.85 mm and not
fine-pitch, which matches my measurement.

M4 (gap below clearance unnoted): FIXED. place-edge-zones.patch adds a note when `0 <= free and gap < state.clearance`,
using the run's own clearance.

M5 (exclusive gaps): FIXED as far as the narrow backport goes.
- exclusive_blockers is shared by pose_ok and by _seat_edge's on_board.
- An unseated part that has exclusive claims gets a note naming the zones.
- Upstream's census verdict is not ported, and the record says so.

M6 (tests rest on a key guard): FIXED.
- The key guard is gone. A missing key now reads as empty and fails a behavioural assertion; for decap_miss, the expected
  [["C3","U2"]] list fails.
- Both post-polish re-seats are now functions that place_seed calls: decap_seat.reseat_walked and
  seeder.reseat_zone_violators.
- The probe's `reseat` mode tests those functions on a walked board. It covers the functions, not place_seed's call site,
  which I read and which passes the same arguments.

M7 (inert tol literals): FIXED.
- A zone constraint and tolerance are passed only when there is a zone (zone_kw).
- The zoneless eviction context carries floorplan.DEFAULT_ZONE_TOLERANCE_MM, named.

=====================================================================================================================
NEW FINDINGS
=====================================================================================================================

R1 (Important, record). decisions.md's "FIX ROUND 1 PROOF RUN, ROUTED HALF" does not state the unconnected figure honestly
enough to read. It also leaves standing an earlier statement that the run contradicts.

Where: docs/h7-seed-bench/decisions.md, the routed-half paragraph added by 129276ac, and CR-BENCH-ROUTE-ORDER line 816.

1. The figures are there, but no sentence says the drc-routed check failed.
   - It reads "drc-routed 0 errors (...) and 28 unconnected items (run-final 16, baseline 25)". It then lists PASS for
     engine-drc and drc-unrouted, and FAIL only for engine-connected and model-parity-drc.
   - MEASURED (run-fix1 run.json): drc-routed is FAIL with 28 unconnected items.
   - A reader can take "drc-routed 0 errors" for a pass.

2. The rise from 16 to 28 is not explained, and the explanation is in the logs.
   - The route-order paragraph and the reader are left with "7 pad pairs (fewer than 10)", which reads as an improvement,
     while the DRC measure rose by 12.
   - MEASURED, per net (scratchpad/rv-unconn.py over both runs' drc.json):
     - run-fix1: 16 of the 28 items are /3V3_CODEC. Its pads on U8, U9, U10, U11, U13, C38, C39, C43, C44, C45, C47, D7 and
       R48/R54 are joined almost nowhere, so the codec's 3.3 V rail is effectively unrouted.
     - The rest of run-fix1: /5V_A_CODEC 5, Net-(U15-FB) 2, and 1 each on /CODEC_DOUT, /VINL, /VOUTL+, /VOUTR+ and
       Net-(U8-MD/SDA/DEMP).
     - run-final had /3V3_CODEC 2 and /5V_A_CODEC 4.
   - MEASURED (run-fix1 logs/route.log:8256-8260): the second pass reports "broken by this run: /3V3_CODEC, /5V_A_CODEC,
     /VINL, Net-(U15-FB)" (JSON_IMPROVEMENT_GATE "lost").
   - So the fine-pitch pass had connected those four nets, and the "--nets *" pass broke them. It "shipped" because it
     connected more nets than it broke.
   - run-final's second pass did the same to six nets: /3V3_CODEC, /5V_A_CODEC, /DOUT_CODEC, /LRCK_CODEC, Net-(U8-BCK1) and
     Net-(U8-MODE) (route.log:8545).
   - So this is not new in the fix round. It is the two-pass order's own behaviour, and neither record states it.

3. The record's list of open nets omits one.
   - The record lists 7 nets left open "after the second" pass. /VINL is missing.
   - /VINL is in the DRC's unconnected items (U8 pad 25 to a dangling track) and in route.py's own "broken" list.

4. CR-BENCH-ROUTE-ORDER still says the second pass runs "on that output (route.py skips a net already routed)". Both proof
   runs show the second pass breaking nets the first had completed.

What I said in my first review needs correcting too. I said the two passes are a stated order rather than a fallback. That
still holds: neither pass is conditional on the other failing. But "the second pass may rip only what route.py's own
rules let it" (the record's cost line) is what actually happens, and measurably: it undid most of the first pass's
benefit on the codec rails.

Failure scenario: a reader of decisions.md concludes that routing at the codec improved in the fix round (fewer open pad
pairs, kept-parts 96 -> 41). They then tune the next step, R2 or an order change, without knowing:
- that the 3.3 V codec rail was routed and then broken by the second pass;
- that the DRC unconnected count rose.

Settle it:
- state drc-routed FAIL;
- give the per-net breakdown and the "broken by this run" sets for both runs;
- add /VINL to the open list;
- correct line 816.

Whether to keep two passes, or protect first-pass nets in the second (route.py's own rip rules or its flags), is the next
task's question. Any new flag touches the approved policy.

M-a (Minor). A Value the seeder cannot read is refused as a Python traceback from place_seed (exit 1), not as a CLI refusal.
- The implementer states this as a concern.
- The last line names the cap, the value and the fix, so it is loud and actionable.
- A layout run reports it as a place_seed exit and not as a named refusal in run.json's stoppedAt.

M-b (Minor). cap_farads is called for every cap in a plan group, including a group with one cap, where order does not
matter.
- A cap with an unreadable value therefore stops the whole seed even when no ordering decision depends on it.
- Loud and arguably right under "refuse rather than guess". Noted because it widens the refusal's reach beyond what its
  reason ("it decides ORDER") covers.

M-c (Minor). Small leftovers in tests/krt/placer-probe.py.
- It now writes out['stderr'] twice in the no-output branch (lines 657-658 of the diff). Harmless.
- The reseat mode rebuilds the plan from decap_seat.plan on the walked board rather than reading the seed's own plan. It
  tests the re-seat functions on a plan, not necessarily the seed's plan. Acceptable, and stated in the probe's comment.

=====================================================================================================================
THE FIGURES CHECKED
=====================================================================================================================

run-fix1 run.json checks, MEASURED:
- PASS: grade, engine-drc, drc-unrouted, isolated-copper, pour, model, fab-floor-not-relaxed, engine-project-fab-standard,
  routed-survey, anchors-unmoved, heights, volumes, faces, orientations, policy.
- FAIL: drc-routed (errorViolations 0, unconnectedItems 28), engine-connected, kept-parts (41), model-parity-drc.
- Refused: schematic-parity.
- Verdict: fail.

These match the coordinator's figures: placement and final grade 0, DRC 0 errors, 28 unconnected, kept-parts 41.
