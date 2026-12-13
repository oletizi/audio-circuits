Task 10 placer patches and routing order (R33, R33a) - independent task review

Scope reviewed: 64edc9cb..81afbd4a (5d9d7e4c, 47f9dac7, de90b340, 81afbd4a), the patched engine in .tools/krt (seeder.py,
place_seed.py, decap_seat.py, quench.py) against the grader (floorplan.py rule_decap_distance / rule_zone_exclusive,
groups.py decap_tethers / _pads_are_collinear / _centroid, py_router/chip_boundary.py build_chip_list), upstream 11baa9f8c,
the proof runs run-step1 and run-final, and the box comparison directories box-base and box-new.

Labels: MEASURED = I ran it or read the figure from a log or artifact; READ = from the code at the cited line.

What I ran (read-only): bun test tests/krt/placer-patches.test.ts tests/krt/acquire-patches.test.ts
tests/pcb/route-order.test.ts: 22 pass, 0 fail (MEASURED). I read the tests first; the probe runs place_seed with -B into a
temp dir, and `git -C .tools/krt status --short` was byte-identical before and after. A git-apply experiment in my own
scratch directory (scratchpad/rv-apply) for finding I2. Nothing edited, committed or pushed. pids 14952 and 16717 untouched.

=====================================================================================================================
VERDICTS
=====================================================================================================================

SPEC COMPLIANCE: COMPLIANT, CONDITIONAL ON R33a. All five items are implemented as the dispatch asks. No approved criteria
file is touched. `git diff --quiet 62f46517 HEAD -- <box four>` exits 0. The diff has no path under drafted/ or
docs/known-gaps.md. The R33a STOP condition (a box criterion met before and failed after) has NOT been measured, and the
committed record points to a report that does not carry the result (I3).

TASK QUALITY: NEEDS FIXES. There are two Important code defects. One is a decap value parser that inverts the stated
hf-first seating on every 100 nF cap on the bench (I1). The other is an acquire cleanup that can delete a tracked file and
turn a loud patch refusal into a silent overwrite (I2). There is also one Important open record (I3) and seven Minor
findings.

Findings: Critical 0, Important 3, Minor 7.

=====================================================================================================================
IMPORTANT
=====================================================================================================================

I1. The decap value parser does not read ".1uF", so every 100 nF cap on the bench sorts last. The hf cap is then seated
after its bulk cap and farther away, the reverse of what the patch and its record say.

- Where: tools/krt/patches/place-seed-decaps.patch, new file py_placer/placement/decap_seat.py, `_value_key` (the
  review diff's lines 1361-1371). The regex is `\s*([0-9]+(?:\.[0-9]+)?)\s*([pnuµmk]?)` and needs a leading digit.
- MEASURED: on ".1uF" it returns None. "10uF" gives ('10','u'). "4u7" gives ('4','u'), which is RKM misread as 4 uF.
- MEASURED: on the bench board every hf decap's Value is ".1uF":
  - C7, C19, C21, C36, C38, C40, C44, C45, C47, C56, C85 and C86 are ".1uF";
  - their partners are "10uF", "1uF" or "100uF".
- Every ".1uF" cap therefore gets `math.inf` and goes out in the LAST round of its site.
- Run-final place-seed.log, MEASURED:
  - U3's three caps landed C8 (10uF) 5.50 mm, C5 (100uF) 7.50 mm, C7 (.1uF) 8.68 mm. The hf cap is the farthest, 1.32 mm
    inside the 10 mm limit.
  - C20 (10uF) is noted before C19 (.1uF), C41 before C40, and C57 before C56.
- This contradicts three statements:
  - the module docstring ("a site's first cap, seated first and nearest, is its smallest (the hf cap ...)");
  - plan()'s sort;
  - docs/h7-seed-bench/decisions.md CR-BENCH-ENGINE-DECAPS ("the hf one seated first and nearest").
- It also drives most of the schematic mismatch the implementer raised as concern 5 (see the concern 5 section).
  - Rail /5V_A_CODEC: chips U8 (one site) and U9 (two sites); caps C36 .1uF, C37 10uF, C42 1uF.
  - The current order (C42, C37, C36) put C42 at U8 and both C36 and C37 at U9 (MEASURED notes). U8's VCC pin has only the
    1 uF cap that is U9's input cap within reach.
  - Parsed correctly, the order is C36, C42, C37, and C36 (U8's 100 nF) goes to U8's site first.
- Why the tests miss it: the fixture's values are "100n" and "10u" (tests/krt/placer_fixture.py case_decaps), which the
  regex reads.
- Why nothing reported it: the silent `math.inf` default for an unreadable value hid it. The docstring argues the default
  is harmless ("it changes which cap is nearest, never whether a cap is seated within the limit"). Which cap is nearest
  is exactly what went wrong, unreported.
- Failure scenario: on any board whose small caps are written with a leading dot (the bench's style), every hf cap is
  seated last at its site. On a tighter limit, or a crowded site, the hf cap is the one that misses or lands at the edge.
- Fix:
  - parse leading-dot and RKM values;
  - refuse an unreadable value by name (cap, value, where to fix it) instead of sorting it to infinity;
  - add a fixture cap with value ".1uF";
  - correct the record if the behaviour stays.

I2. The acquire.ts cleanup removes whatever is at a patch-created path, including a file the pinned commit TRACKS. On the
second build after such a re-pin, the patch overwrites the upstream file silently instead of refusing.

- Where: tools/krt/acquire.ts, the new loop after `git reset --hard` in acquire() (the review diff's lines 984-990), and
  filesPatchAdds.
- How it fails: `git reset --hard` restores tracked files. The loop then runs `fs.rmSync(path.join(dir, added), {force:
  true})` for every `--- /dev/null` / `+++ b/<path>` pair, whether the path is tracked or not.
- MEASURED in scratch (scratchpad/rv-apply), with a repo tracking f.py and a patch that creates f.py:
  - `git apply --check` with f.py present: exit 1, "already exists in working directory";
  - after `rm f.py`: exit 0;
  - `git apply` then writes the patch's content, and `git status` shows " M f.py".
- Failure scenario: upstream adds py_placer/placement/decap_seat.py (or any path a patch creates) and the pin moves to
  that commit.
  - First `make krt`: the old checkout lacks the file, rm does nothing, checkout brings it in, and apply refuses loudly
    (correct).
  - Second `make krt` (no stamp, so it rebuilds): reset --hard restores the tracked file, the loop deletes it, checkout
    of the same commit is a no-op, and apply succeeds.
  - The stamp then names the full pinned identity, over an engine whose upstream file was replaced by the patch's copy.
- This defeats the dispatch's "refusing loudly if it no longer applies" on exactly the re-pin path the record anticipates.
- The `..` / absolute-path refusal is sound. A quoted `+++ "b/..."` header or a timestamped header fails loudly or
  harmlessly, so the defect is confined to tracked files and to untracked non-patch files at the same path.
- Fix: remove only paths git reports as untracked, for example `git clean -f -- <paths>`, or test with `git ls-files
  --error-unmatch` and refuse by name when the pinned commit tracks a path a patch creates. Add a test where the fake
  checkout tracks the path.

I3. R33a is unmeasured, and the committed record defers its result to a gitignored report that does not carry it.

- MEASURED at review time:
  - box-base/ and box-new/ hold only h7-seed-prototype.kicad_pro and place-seed.log;
  - neither has grade.log or grade.json;
  - both place_seed processes are still running (pid 14952 elapsed 1:19:38, pid 16717 1:07:57), each log ending at
    "Loading ...".
- There is no grade.json to compare, so I cannot report a criterion the box met before and fails after. The base engine
  is as slow as the patched one, so the run time is not attributable to the patches.
- decisions.md CR-BENCH-ENGINE-DECAPS says: "the Task 10 placer report carries its result". The report says "NOT YET
  MEASURED", and the report lives under .superpowers/ (gitignored). CLAUDE.md says a gitignored plan ledger is not a
  record.
- Failure scenario: the box comparison finishes, nobody amends the committed record, and the R33a "STOP and report"
  condition is never checked against anything a later reader can see.
- Fix:
  - when box-base/grade.json and box-new/grade.json exist, compare them by rule;
  - record the per-rule result in decisions.md in place of the pointer;
  - STOP per R33a if any box criterion regresses.

=====================================================================================================================
MINOR
=====================================================================================================================

M1. decap_seat.graded_distance re-implements the grade's distance instead of calling it.

- Where: decap_seat.py graded_distance and CHIP_MARGIN_MM.
- The chip set and collinearity do call the grade's own functions, verified:
  - build_chip_list(min_pads=DECAP_MIN_IC_PADS) less groups._pads_are_collinear;
  - net_queries.is_ground_net_name;
  - the `or nets` rail rule;
  - the exactly-two-nets test;
  - the all-pads centroid.
- The bounding box, however, is recomputed from pads with a copied 0.5 mm margin. The 0.5 is a literal inside
  chip_boundary.build_chip_list, not a constant. groups.decap_tethers' own docstring warns against this ("Grading the
  quench's own decap rule against a second implementation of it would measure the reimplementation").
- Today the two agree (READ).
- Failure scenario: upstream or a later patch changes build_chip_list's margin. The seeder's "within" check and its
  "landed N mm" notes then disagree with the grade, silently.
- Lower risk because the grade remains the judge.

M2. JSON_SUMMARY decap_misses is not the complete list of bound caps left past the limit.

- Two cases are missing:
  - a planned cap that the post-polish re-seat cannot bring back within the limit (place_seed.py post-polish loop prints
    a "DECAP LIMIT" NOTE and `continue`s; the summary takes `result['decap_misses']` from the seed only);
  - the bound caps the grade cannot tether (C3 and C4 on the bench, notes only).
- Both are named in NOTE lines, and the grade fails the first loudly, so neither is silent.
- A consumer reading decap_misses as "every miss" is misled.

M3. A factual error in the route-order.ts module comment.

- It says "On the bench ... the 0.5 mm USB-C receptacle [is] fine-pitch".
- MEASURED: the bench's J19 is USB_C_Receptacle_GCT_USB4085 (through-hole) at a minimum pad pitch of 0.85 mm. It is not
  fine-pitch, and run-final's FIRST PASS note selects U12, U15 and U8 only.
- The comment is a transcription that is wrong about the board it names.

M4. Edge-zones: equal gaps can fall below the 2 mm part gap with no note.

- Where: place-edge-zones.patch (seeder stage 1).
- The patch names a zone's connectors only when they overlap (free < 0). A positive gap below the 2 mm part-to-part
  courtyard rule (G315 / the .kicad_dru) is seated without a note.
- Stage 1 runs no legality gate, and edge claims are locked for the polish.
- Not observed on the bench (run-final courtyards_overlap 0).
- Failure scenario: three 8 mm junctions in a 30 mm zone stretch get 1.5 mm gaps and reach DRC as courtyards_overlap,
  unexplained by any seeder note.

M5. Exclusive zones: two gaps against upstream #797, both outside the narrow backport.

- The seat predicate refuses an intruder, but the no-pose verdict is unchanged. A part that only an exclusive zone
  refuses still gets neighbour prose (no_movable_neighbour / no_single_lift_frees). Upstream #797 added
  zone_exclusive_blocks for exactly this, and its commit message calls that prose "false". The decisions record says
  such a part "goes unseated and is named"; it is named, with a possibly false reason.
- `_seat_edge` (repair of declared edge parts, seeder.py ~812) does not go through pose_ok, so the new conjunct does not
  bind there.
- The backport is otherwise correct and narrow (READ against 11baa9f8c):
  - courtyard rect only;
  - `> legality.EPS`;
  - membership as the allow list;
  - side filtered as in rule_zone_exclusive;
  - before candidate_valid;
  - armed at seed_from_intent (so reseat_scope), repair_placement and the post-polish re-seat;
  - graders' states unarmed.
- Own-zone tolerance is unchanged, because the conjunct applies to non-members only.

M6. The tests can only show a per-patch failure through the implementer's scratch measurements, not through the suite.

- requireBuiltEngine demands the full pinned identity.
- runCase throws when JSON_SUMMARY lacks decap_misses.
- So on any engine missing the decap patch, every placer test (edge_zones, exclusive, wide_zone included) fails on that
  guard, not on its behaviour.
- The per-patch figures (J2 8.55 mm, 7/12 zone_exclusive, 6 reduced and 2 out of zone) rest on the implementer's
  per-patch engines (scratch pz-/px-/pw-engine-base exist). I did not re-run them; that is not permitted here.
- The behavioural assertions themselves are real: the engine's own grade, poses and notes. The decaps test's note text
  ("C1: decap for U2 ") sits beside the grade assertions, not in place of them.
- Not covered by any test:
  - the post-polish decap re-seat;
  - the post-polish exclusive-intruder re-seat;
  - a leading-dot cap value (I1).

M7. Hard-coded `tol ... else 0.5` literals in zoneless branches.

- Where: _seat_decap, the post-polish decap and intruder re-seats.
- They are inert, because `tol` is read only with a constraint.
- A reader cannot tell that without reading _try_place, and "no defaults" asks for none. Passing the constraint-free
  call without a tol would say so.

=====================================================================================================================
ITEM BY ITEM
=====================================================================================================================

Decaps (R33 item 1)

- The chip is the grade's (D4), READ in two places.
  - decap_seat.grade_chips: build_chip_list(min_pads=groups.DECAP_MIN_IC_PADS) less groups._pads_are_collinear.
  - cap_rail: non-ground nets via net_queries.is_ground_net_name, `or nets`, and exactly two nets.
- These are the same functions and the same inputs as groups.decap_tethers (groups.py:206-278), which
  floorplan.rule_decap_distance (floorplan.py:947-973) calls.
- The grade measures against the NEAREST rail chip. Seating within the limit of the planned chip bounds that distance,
  so the choice is sound.
- The distance is a re-implementation (M1).
- Every bound cap gets a site, and same-rail pairs are both seated:
  - round-robin over sites, so a single-pin pair gets both caps (MEASURED: run-final U3 takes C5, C7 and C8);
  - no planned cap enters the generic queue unless its chip was never seated, and then it is named (DECAP LIMIT) and
    listed in decap_misses.
- Untetherable bound caps (C3, C4) go to the centroid stage, named in a note.
- Caps are seated before the zone pack: planned chips first in their zone, and each chip's caps right after it (READ in
  stage 2.0, stage 2 and the stage-3 hook).
- A miss is named in a note and in JSON_SUMMARY, with the two gaps in M2.
- MEASURED in run-final:
  - 32 caps were planned, every one landed 3.50-8.68 mm from its chip (limit 10);
  - none at reduced clearance;
  - decap_misses [];
  - decap_distance 0.
- The stated order within a site is wrong for ".1uF" caps (I1).

Concern 5 (shared rail: the cap is held to the chip the grade picks, which may not be the schematic's). My answer is
NEITHER a defect of the patch against the approved criterion NOR a defect of the criterion as written. Its measured extent
on the bench, though, is largely the patch's own value-parse defect (I1).

- The approved rule text (floorplan-intent.json context.decap_rule, R15) binds a cap by distance, and says:
  - "Which IC a cap tethers to is the engine's to compute on each candidate (the nearest IC sharing the rail)";
  - "a placed candidate is graded on its own".
- The only caps it binds for a pin-specific reason ("a reference or noise-reduction pin wants its bypass at the pin") are
  C40, C41 (U8 VCOM) and C60 (U15 NR/SS). Their nets are on one chip, so they cannot be held to another one.
- MEASURED in run-final: C40 and C41 went to U8, C60 to U15.
- The criterion therefore states the behaviour the patch delivers.
- MEASURED in run-final, caps that went to a chip other than the one circuits/h7-seed-bench/designators.ts pairs them
  with:
  - C36 and C37 (U8 VCC hf/bulk) went to U9, and C42 (U9's input) went to U8;
  - C44 (U10's) went to U9;
  - C56 and C57 (U14's hf/bulk) went to U15, and C59 (U15's output) went to U14;
  - C38 (U8 VDD hf) went to U13.
- The input and output op-amps (C19/C20 to U4, C21/C22 to U5, C31/C32 to U6, C33/C34 to U7) happen to match.
- The implementer's "may" understates this: it happened on 8 caps in the one run measured.
- Fixing I1 restores hf-first and pairs several of these correctly (e.g. C36 to U8).
- A tie-break on the footprint's schematic sheet (groups._sheet_of exists) would pair the rest. The patch uses only the
  block, and the codec block spans five sheets.
- Whether the owner wants pairing graded is the criterion's question. It is not this patch's to settle.

Edge junctions (item 2)

- Along-edge position comes from the declared zone's projection on the edge, in ref order, with equal courtyard gaps
  (READ).
- Zoneless connectors keep the whole-edge split.
- `_edge_pose`, `_edge_correct`, `edge_seat_ok` and the band (R31 0.5 mm) are unchanged: the hunk touches only the frac
  computation.
- MEASURED in run-final: edge_connector 0 and zone_containment 0, against a baseline of J35 and J27/J30/J31.
- See M4 for the gap below 2 mm.

Exclusive zones (item 3)

- The backport is narrow and faithful in what it takes (M5).
- The answer on tolerance is correct: the conjunct has no tolerance, so the 0.5 mm containment tolerance no longer lets a
  non-member stand in an exclusive zone, and own-zone containment tolerance is unchanged (READ).

Search window (item 4)

- `_zone_sweep` runs per clearance level after the rings, only for a constrained, uncapped call. So the whole zone is
  searched at full clearance before 1.0 or 0.02 (READ, place-zone-search.patch).
- Reduced clearance is still noted by the callers, unchanged.
- Decap seats carry max_disp, so they do not sweep.
- MEASURED: run-final has 0 reduced-clearance notes (25 in run-step1, 21 in the baseline).

Routing order (item 5)

- The fine-pitch set comes from the board: the minimum centre-to-centre distance between a footprint's copper pads,
  against the fab floor's via_diameter. It is read by routed-survey.readFabFloor and refused by name when absent, with a
  "does not default it" reason. No reference is typed.
- The bench floor has `via_diameter = 0.8` (route-fab-floor.txt:33).
- Flags: placement-policy.json route.allowed lists --nets (and --output, --no-fix-drc-settings), and route.required
  --fab-overrides. Both passes carry --fab-overrides, and each argv goes through checkArgv. Exactly what is passed is
  permitted (READ).
- `\!` escaping is honoured by route.py (net_queries.py:44-50, 643-650).
- Not a fallback in disguise:
  - both passes always run, in a stated order;
  - a non-zero first-pass exit stops the run with stoppedAt;
  - the second pass is the previous "every net" run on the first pass's output;
  - both logs and projects reach the fab-floor-not-relaxed and engine-project-fab-standard checks;
  - the result is judged by the same checks.
- Observation, not a finding: engine-drc moved from pass to fail on run-final, on one router copper clearance at U8 (via
  0.228 mm against 0.25). It is caught loudly by engine-drc and drc-routed, and the implementer recorded it as
  undiagnosed.

Patches and the pin

- Each patch is under tools/krt/patches/, with a commented `patch` line in krt.pin, applied by acquire's generic loop.
- The stamp identity carries all four patches with their sha256 (build/krt/invocations.json re-recorded).
- The refusal on a failed apply is the existing `git apply --check` path. I2 weakens it for created files.
- via-floor-patch.test.ts's apply test now archives seeder.py and place_seed.py as well, and all seven patches apply in
  order.

TypeScript

- No `any`, no non-const `as`, and no @ts-ignore in route-order.ts, run-layout.ts, acquire.ts or the new tests (grep).
- Relative .ts imports.
- Sizes: run-layout.ts 364, route-order.ts 98, acquire.ts 411, placer-patches.test.ts 180 lines.

Box and criteria (R33a)

- No box file changed (git diff --quiet exit 0), and no criteria file is in the diff.
- The per-patch box statements in decisions.md are present. The measured comparison is outstanding (I3).
