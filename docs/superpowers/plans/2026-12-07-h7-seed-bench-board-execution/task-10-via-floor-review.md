Review: engine via-floor patch (Task 10, rulings R32 / R32a / R32b), range 13515896..9f8e9177

Reviewer: independent task reviewer. Read-only. Nothing edited, committed, pushed or rebuilt; .tools/krt untouched (its
`git status` is the three patched files plus .built-commit before and after); the running size search (pid 2719) and
drafted/h7-seed-bench/h7-seed-bench/size-search* not touched (its run logs are still empty and were not read).

VERDICTS

SPEC COMPLIANCE: PASS, CONDITIONAL on I-1 (the record's coverage sentence is false for the pour step, and that step is
on the router path the dispatch names).
TASK QUALITY: PASS, CONDITIONAL on I-2 (the "both ladders are guarded" check is a text match that a guard which does not
skip would pass).

Findings: 0 Critical, 2 Important, 5 Minor.


WHAT WAS CHECKED, AND HOW

1. The defect's cause, against the proof run's own artifacts (scratchpad/edge-patch/proof/160x108/runs/1).
   - steps/poured.kicad_pcb has no via below 0.8 mm; steps/routed.kicad_pcb has exactly five, all 0.45 / 0.2, at
     (77.4,50.7) (77.4,46.0) (97.8,47.4) (95.7,49.4) (107.2,37.2) (counted with a small parser over `(via ...)` blocks,
     scratchpad/vias045.py). So the pour did not lay them; the route step did.
   - logs/route.log, the oracle recheck round 1 (lines ~12822-12949), has exactly three /GND oracle links that succeeded
     with vias: "(80.40,50.08)<->(81.09,50.81) OK 6 seg(s), 2 via(s)", "(98.47,49.70)<->(98.48,50.45) OK 3 seg(s), 2
     via(s)", "(101.53,37.14)<->(100.90,36.63) OK 8 seg(s), 1 via(s)" - 2 + 2 + 1 = 5, in the same regions. The log does
     not print the via size, so this is strong circumstantial support for the oracle ladders as the source, not proof;
     the patched route log's new "via rung ... skipped" line is what will prove it.
   - The implementer's report says this came from the "#572 forced edges" leg (route.log:13619). That leg is the final
     reconciliation AFTER the oracle; the vias appear in the oracle recheck above it. The attribution in the report is
     to the wrong log line, but the site (kicad_oracle.py's ladders) agrees with the evidence. Not a finding against the
     patch; noted so nobody goes looking in the #572 code.

2. The patch in context (.tools/krt/py_router/kicad_oracle.py, patched lines 35-53, 1885-1893, 2163-2169).
   - Both ladders `continue` past a rung below the floor before any config/obstacle build, so a skipped rung lays nothing.
   - The nominal rung is gated too. That is safe: route.py:5803-5813 pins --via-size/--via-drill up to the floor
     (enforce_fab_floors) before routing, so config.via_size is at or above 0.8 / 0.4 and the nominal rung always runs.
   - The floor is read from fab_tiers' process-wide default, which route.py:5802 installs from --fab-overrides
     (set_default_fab_tier(*fab_tier_from_args(args))). With the override file the ladder is one rung, so
     fab_floor_for_param gives 0.8 / 0.4 on both boards (route-fab-floor.txt uses the engine's keys via_diameter /
     via_drill, which _PARAM_FLOOR_KEY maps from 'via_size' / 'via_drill').
   - fab_floor_for_param returns None only for a parameter with no floor key; via_size and via_drill always have one, so
     on this path None cannot arise and the `is not None` arms are dead code rather than a silent allow.
   - NO --fab-overrides: the floor is fab_floor_min of the tier, 0.25 / 0.15 (standard escalates to advanced), so the
     0.45 rung is kept. That is right: without an override file the engine's own stated floor is the advanced tier, and
     0.45 / 0.2 is legal under it; the patch only stops the literal from undercutting a floor the run declared. In this
     repository the route step always passes --fab-overrides (tools/pcb/run-layout.ts:194, policy route.required).
   - Upstream comparison (R32b): the report's reading of v0.23.0 oracle_via_rungs (descent rung from
     escalation_rungs -> fab_floor_ladder, one hard rung under overrides) matches what the patch does. Not re-verified
     against the upstream clone by this reviewer.

3. Other sub-floor sites on the router path (route.py and callees, the oracle, route_planes.py, repair_planes.py).
   Searched py_router for 0.45 literals, via_size=/via_drill= literals, fab_floor_ladder / fab_floor_min users, and the
   track/clearance ladders.
   - Via: the two oracle ladders are the only hard-coded via rungs on route.py's path. net_rescue._rescue_rungs
     (net_rescue.py:266-282, used by the oracle's weld escalation and exact-fill strap), plane_pad_tap's tap clamp
     (plane_pad_tap.py:1327-1339) and single_ended_routing._unblock_via_refit (:556-596) all take their via rungs from
     fab_floor_ladder, which under --fab-overrides is the single 0.8 / 0.4 rung. Guarded by the override, not by the patch,
     and correctly so.
   - Track width / clearance on route.py's path: net_rescue and fine_tap_configs step clearance down to
     fab_floor_clearance_track (fab_floors -> the override's 0.25 / 0.25) and narrow track to max(fab_track, ...) or
     min(nominal, fab_track, netclass floor); the net classes are 0.3 / 0.5, so nothing goes below 0.25 under the
     override. REPAIR_MIN_TRACK_WIDTH is the strap patch's (R29). The oracle's width upgrade (kicad_oracle.py:2203) only
     widens. No track or clearance site on route.py's path was found that can go below the floor file's values.
   - The two island-trace margin ladders, kicad_oracle.py:799 and :2009 (patched numbering), use 0.2 / 0.15 as flood
     margins for picking anchor points; they lay no copper. See m-1: the record names only the first.
   - route_planes.py: NOT covered. See I-1.
   - repair_planes.py: this repository does not run its CLI (run-layout.ts runs route_planes, route.py, kicad-cli only);
     route.py's in-run finalize uses its functions under route.py's installed floor.

4. Pin, acquire, stamp, invocations.
   - krt.pin: third `patch` line with a comment naming the defect, the backport, the re-pin consequence and the decision.
   - tools/krt/acquire.ts applies every pin patch in order with `git apply`, refuses loudly if one does not apply
     (:310-321), and buildIdentity includes each patch's sha256 (:155). No change was needed there.
   - sha256 of tools/krt/patches/oracle-via-floor.patch = 8459df7d...e0c6, equal to the digest in .tools/krt/.built-commit
     and in build/krt/invocations.json. invocations.json differs from 13515896 in exactly one line, engineCommit.

5. Tests.
   - Ran `bun test tests/krt/via-floor-patch.test.ts` after confirming it cannot write into .tools/krt: it extracts into
     os.tmpdir(), and the probe imports only modules whose .pyc in py_router/__pycache__ is fresh (kicad_oracle,
     kicad_parser, fab_tiers, env_knobs; checked by script, scratchpad/pyc_fresh.py), so no bytecode write. Result: 3 pass,
     0 fail. .tools/krt status unchanged after.
   - Did NOT run tests/krt/edge-margin-patch.test.ts: its probe imports placement.seeder, whose import chain reaches
     py_placer modules with no fresh .pyc (56 of 162 engine sources lack one), so it could write __pycache__ files into
     .tools/krt. Not run per the dispatch's constraint.
   - Can they fail on the unpatched engine? The behaviour test does: the stamp check throws (identity lacks the third
     patch) and gate_present would be false. The pin test and the apply test do not depend on the engine build.
   - Could the structural check catch a wrong guard? Measured on a copy of the source in memory (scratchpad/mutate.py):
     replacing the main ladder guard's `continue` with `pass`, and pointing the exact-fill guard at the wrong pair
     (vs, vd instead of _vs, _vd), both leave the probe's counts at (2 ladders, 2 guarded). See I-2.

6. The sed -i file. `git diff 13515896 HEAD -- tests/krt/edge-margin-patch.test.ts` holds three changes only: the pin
   assertion relaxed to slice(0, 2) with a comment, the test title renamed, and kicad_oracle.py added to the archived
   file list. All intended.

7. Criteria and box. `git diff --stat 13515896 HEAD -- drafted/h7-seed-bench/h7-seed-bench/` is empty (no criteria file,
   .kicad_dru or APPROVAL.md touched). `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype
   drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype` exits 0. Observation outside the change:
   the working tree carries an uncommitted modification to drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro
   (278+/7-), present at session start; it is not in any commit under review and HEAD is clean, but whoever owns it
   should know it is there.

8. decisions.md CR-BENCH-ENGINE-VIA-FLOOR states R32a's box reasoning (same 0.8 / 0.4 floor, the policy's "pins the floor
   to one rung" sentence, change only where the box would break its own floor, no box file edited), R32b's reason
   (hundreds of other behaviours, re-proving R29 / R31 and the box records), and a cost if wrong (a link a 0.45 via would
   have completed is left unrouted and reported). Present and accurate except for the sentence in I-1.

9. TypeScript: no any, no `as` casts, no @ts-ignore, relative .ts imports, files 112 / 134 lines.


IMPORTANT

I-1. The record says the fab tier tables cannot bind on either board; the pour step runs with no floor installed.
   Where: docs/h7-seed-bench/decisions.md, CR-BENCH-ENGINE-VIA-FLOOR: "the fab tier tables are replaced by
   --fab-overrides on both boards"; the same claim in the implementer's site list ("fab_tiers.py:44-58 tier tables ...
   overlaid by --fab-overrides, so they do not bind on either board"). tools/pcb/run-layout.ts:176 runs
   py_router/route_planes.py with no --fab-overrides, and the zone-refill policy does not list the flag.
   Why it matters: route_planes.py's own --via-size help (route_planes.py:4247) says a pad tap "can escalate to the
   --fab-tier via ... Pass --fab-overrides to forbid the escalation". Without it the pour runs on the standard ladder
   (0.45 / 0.2, then 0.25 / 0.15 via; 0.127 track and clearance), all computed from the fab_tiers.py constants. The
   dispatch puts route_planes.py inside the scope of "every place ... that can lay a via below the fab floor".
   Failure scenario: a board revision puts a /GND surface-mount pad on F.Cu (the bench's codec footprints are SMD);
   the B.Cu pour taps it with a via, the 0.8 mm via does not fit the pad field, and plane_pad_tap clamps it to a
   0.45 / 0.2 or 0.25 / 0.15 rung. routed-survey would refuse the board (so it is loud, not silent), and the next agent,
   reading this record, would look for an unpatched oracle literal.
   Current exposure, measured: on the 160x108 proof run the pour placed 0 vias ("SMD pads on B.Cu (no via needed): 48",
   "New vias placed: 0", zone clearance followed the 0.25 routed clearance), so it did not cause these five vias.
   Settles it: correct the sentence in the record (and krt.pin is fine as is), and put the pour step's missing floor to
   the controller - passing --fab-overrides to route_planes.py is a policy change (placement-policy.json zone-refill),
   i.e. an approved criteria file, so it is not this implementer's to make.

I-2. The "both oracle ladders are guarded" check is a text match that a non-skipping guard passes.
   Where: tests/krt/via-floor-probe.py:31-33 (regex counts of `(0.45, 0.2)):` and
   `if _via_rung_below_fab_floor(pcb_data, _?vs, _?vd):`); tests/krt/via-floor-patch.test.ts:37 and :106-107; the test's
   docstring and the decisions record both present this as "both oracle ladders carrying the rung are guarded".
   Measured: with the main ladder's `continue` replaced by `pass`, or the exact-fill guard testing (vs, vd) instead of
   (_vs, _vd), the probe still reports 2 ladders and 2 guarded (scratchpad/mutate.py). The gate function's arithmetic IS
   tested behaviourally (both floor files and no-overrides); its wiring into the ladders is not.
   Failure scenario: a later re-made patch (for example when R31's or this patch is rebased) keeps the guard line and
   loses the `continue`, or tests the wrong pair; all three tests pass, and the 0.45 vias come back, caught only by
   routed-survey on a full layout run.
   Settles it: an AST check in the probe, over the engine's kicad_oracle.py, that each For loop whose iterable is a tuple
   literal containing (0.45, 0.2) has, as an early statement of its body, an If whose test is a call to
   _via_rung_below_fab_floor with the loop's own target names as arguments 2 and 3 and whose body ends in Continue.
   That is cheap and fails on both mutations above. End-to-end evidence still waits on the size search's routed boards,
   as the implementer says.


MINOR

m-1. The record's list of non-copper ladders names kicad_oracle.py:778 (unpatched numbering) and omits the second
   island-trace margin ladder, unpatched :1988 / patched :2009 `(max(config.clearance, 0.2) + 0.1, 0.2, 0.15)`. Same
   class (anchor flood, lays no copper), so no defect; the survey claims "only the two kicad_oracle ladders matched" and a
   reader comparing the list to the source will find a site it does not mention.

m-2. The refusal can be swallowed. The "board declares no copper layers" RuntimeError (patched kicad_oracle.py:46-48) is
   raised inside oracle_reconnect; route.py:3815 wraps the cap-move call in `except Exception` and prints "(scoped cap
   move failed: ...)", continuing the run. Practically unreachable (a board with no copper layers cannot have reached the
   oracle), so the refusal-names-what-is-missing requirement is met in wording; noted because one caller turns it into a
   log line.

m-3. The skip log line names the rung but not the floor ("via rung 0.45/0.2 skipped (below the fab via floor)"). Naming
   the floor values (e.g. "below 0.8/0.4") would make the route log self-sufficient when the size search's routed board is
   read for the end-to-end evidence I-2 waits on.

m-4. tests/krt/edge-margin-patch.test.ts's "every committed patch applies" test is now identical to via-floor-patch's
   "all three committed patches apply" test (same three files, same loop). One of them is redundant; if a fourth patch
   touches another file both must be edited.

m-5. via-floor-patch.test.ts:92 `const parsed: ProbeOut = JSON.parse(r.stdout)` assigns an untyped parse to a typed
   binding with no validation (the same pattern as edge-margin-patch.test.ts). Not an `as` cast, but it is the same
   bypass in effect: a probe that printed a different shape would be read through the interface regardless. The
   optional `cases?` and the `?.` accesses soften it; acceptable in a test, noted for consistency with the no-bypass rule.


NOT FINDINGS, RECORDED FOR THE CONTROLLER

- Report attribution: the implementer's report cites route.log's "#572 forced edges" as where the five vias were laid;
  the log shows them in the oracle recheck round 1 three oracle links, above that line (section 1).
- Diagnosis status: the cause is supported by the five-via / five-oracle-via count match and the pour board's zero, not
  proved by a via-size log line; the patched engine's new skip line on the next routed bench board is the proof.
- edge-margin-patch.test.ts was not run by this reviewer (possible __pycache__ writes into .tools/krt).


Re-review, fix round 1

Scope: fix diff 9f8e9177..64edc9cb (one commit, 64edc9cb: tests and docs only) and the implementer's "Fix round 1"
section. Controller rulings taken as given: R32c (the pour's missing floor stays as it is; it goes to the owner only if
a pour lays a via below the floor) and m-2, m-3 parked (they would change the patch, and so the engine identity, while
the size search runs). Read-only again. The size search, .tools/krt and size-search* were not touched. All python was
run with -B. `git diff --stat 9f8e9177 64edc9cb -- drafted krt.pin tools build circuits boards` is empty, and
.tools/krt's `git status` is unchanged.

VERDICTS

SPEC COMPLIANCE: PASS.
TASK QUALITY: PASS.
Open findings: 0 Critical, 0 Important, 0 Minor that are new or unresolved. m-2 and m-3 remain open and are parked by
the controller's ruling; decisions.md now records both as the next edit when the patch is touched again.

I-1: RESOLVED. The false sentence is replaced. The record now says that the tier tables are overridden in the ROUTE
step, and a new paragraph says the pour step is not covered, with the reason. It cites run-layout.ts:176,
route_planes.py:4247's help text and the escalation rungs. The proof run figures are measured and agree with the pour
log I read: 0 new vias, 107 through-hole and 48 B.Cu surface-mount pads, no via below 0.8 in poured.kicad_pcb. The
paragraph states R32c and its cost if wrong. The route-step paragraph also adds the fab_floor_ladder sources (net_rescue,
plane_pad_tap, single_ended_routing), and these match section 3 of this review.

I-2: RESOLVED. The probe's wiring check is now an AST check (via-floor-probe.py ladder_report). It checks every `for`
loop over a tuple literal that holds (0.45, 0.2). Within the first three statements of the loop body there must be an
`if` that calls _via_rung_below_fab_floor with the loop's own two names as arguments 2 and 3, and the body of that `if`
must end in `continue`. The test also asserts that `unguarded` is []. I re-ran the mutations on scratch copies, loading
the committed probe's ladder_report by file path (scratchpad/mutate2.py):
  - patched source: 2 ladders, 2 guarded, unguarded [].
  - mutation A (main ladder guard ends in `pass`): 2 guarded -> 1, unguarded [2163]. Caught.
  - mutation B (exact-fill guard tests vs, vd): 1 guarded, unguarded [1885]. Caught.
  - extra C (main ladder arguments swapped to vd, vs): 1 guarded, unguarded [2163]. Caught.
  - extra D (both guards replaced by `if False:`): 0 guarded. Caught.
  - the pinned commit's unpatched kicad_oracle.py (from `git show`, written to scratchpad): 2 ladders, 0 guarded,
    unguarded [2137, 1864]. Caught.
Limit, not a finding: the check proves the wiring and the `continue`. It does not prove that the guard runs before the
rung's work. That is covered structurally, because the guard has to be among the first three statements and the rung's
work comes after the size check. End-to-end evidence still waits on a routed board, as before.

m-1: RESOLVED. Both island-trace margin ladders are named, :799 and :2009 (patched numbering), and both line numbers
are correct against the engine source.

m-4: RESOLVED. The duplicate apply test is removed from edge-margin-patch.test.ts, and a comment there points to
via-floor-patch.test.ts as the one apply test. The removed test's two quench.py assertions (the new margin line
present and max() absent after applying) are not carried over. The remaining evidence covers them: the edge test's
first test checks that the patch text holds the +/- lines, and the apply test checks that the patch applies cleanly.
Nothing is lost that matters.

m-5: RESOLVED. tests/krt/probe-json.ts (24 lines) adds isRecord, isRecordOf and parseProbe. parseProbe parses to
`unknown`, narrows it with a guard, and if the guard fails it throws an error naming the probe and printing the output.
Both tests now read their probe through full shape guards (isProbeOut, isProbeCase, isPose, isGap, isFloorCase). There
is no `as`, no any and no @ts-ignore, and imports are relative .ts. `bun run typecheck` is clean.

New defects in the touched lines: none found. Both probes now run with -B, which closes the bytecode-write concern from
the first review. -B is a command-line flag, so -I does not suppress it. With that fixed I ran both test files this
time: `bun test tests/krt/via-floor-patch.test.ts tests/krt/edge-margin-patch.test.ts` gave 6 pass, 0 fail, and
.tools/krt was unchanged afterwards. File sizes: via-floor-patch.test.ts 136, edge-margin-patch.test.ts 151,
via-floor-probe.py 108, probe-json.ts 24.
