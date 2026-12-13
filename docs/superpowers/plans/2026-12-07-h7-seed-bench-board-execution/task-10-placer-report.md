Task 10, ruling R33: placer and routing-order fixes - implementer's report

STATUS: DONE. All five items implemented, committed and pushed; both proof runs complete. The box-version seeding comparison
(R33a) was launched and had NOT finished when this report was written (see Concerns, Box).

COMMITS (branch feature/digital-pedal-platform, pushed)
- 5d9d7e4c krt: a committed placer patch that seats every bound decap within its limit (place-seed-decaps.patch, tests, pin,
  invocations.json re-recorded)
- 47f9dac7 pcb: a layout run routes the fine-pitch parts' nets first, then every net (tools/pcb/route-order.ts, run-layout.ts,
  tests/pcb/route-order.test.ts)
- de90b340 krt: placer patches for edge zones, exclusive zones and the zone search (three patches, pin, acquire.ts fix, tests,
  invocations.json re-recorded)
- 81afbd4a h7 Seed bench: record the R33 placer patches and the routing order (docs/h7-seed-bench/decisions.md)
`git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype
docs/h7-seed-prototype` held before every commit. h7-seed-prototype.kicad_pro (modified in the tree before this task) was never
touched or staged. No approved criteria file, known-gaps.md, or size-search* path was edited.

WHAT WAS DONE (detail in decisions.md, the five CR-BENCH entries)
1. place-seed-decaps.patch (seeder.py, place_seed.py, new placement/decap_seat.py). Every bound decap is planned against a chip by
   the grade's own definitions - read in floorplan.py:947-973 rule_decap_distance -> groups.py:206-278 decap_tethers ->
   chip_boundary.py:27-67 build_chip_list(min_pads=4) less groups.py:177 _pads_are_collinear; rail = non-ground nets of a two-net
   cap; distance = cap pad centroid to chip pad bbox + 0.5 mm; nearest rail-carrying chip. decap_seat.py calls build_chip_list and
   _pads_are_collinear itself. Own-block chips first; per (rail, chip set) caps go to sites round-robin in ascending value (hf
   first, nearest). A zone's planned chips are packed first and each chip's caps seated immediately, within max_distance_mm
   (max_disp) inside the cap's zone. A miss is a "DECAP LIMIT:" note plus JSON_SUMMARY decap_misses; an untetherable bound cap is
   named. place_seed's post-polish re-seat also re-seats a planned cap the polish walked past the limit.
2. place-edge-zones.patch (seeder stage 1): zoned edge connectors laid along their zone's stretch of the edge, equal courtyard
   gaps; zoneless ones keep the old whole-edge split; the edge seat/band (R31 0.5 mm) unchanged.
3. place-exclusive-zones.patch: narrow #797 backport - a pose_ok conjunct (courtyard overlap with a non-member exclusive block's
   rect > legality.EPS refuses, side-filtered as rule_zone_exclusive), armed by arm_exclusive_zones at seed_from_intent (so
   reseat_scope), repair_placement and place_seed's post-polish re-seat, which also re-seats intruders now. Tolerance answer:
   before, the 0.5 mm zone tolerance did let a part stand inside an exclusive zone (R119); after, the conjunct has no tolerance,
   so it is closed for exclusive zones only; own-zone containment tolerance unchanged.
4. place-zone-search.patch (_try_place): at each clearance level, after the rings, a zone-constrained unbounded search sweeps its
   whole zone (1 mm lattice, nearest first, all rotations) before reducing clearance.
5. Routing order (tooling): route-order.ts measures pad pitch per footprint from the board; fine-pitch = pitch < the approved fab
   floor's via_diameter (0.8 mm; refused by name if absent; reason in the module comment). First route.py pass --nets <those
   parts' nets less the pour net and single-pad nets>, second pass "--nets *" on its output. Policy: route.allowed lists --nets,
   route.required --fab-overrides; every argv goes through checkArgv. Selected on the bench: U8, U12, U15 (0.65), 29 nets.
Also: tools/krt/acquire.ts now deletes files a patch creates before re-applying (git reset --hard leaves untracked
decap_seat.py, and the second `make krt` refused "already exists"); test added.

TESTS
- bun test tests/pcb tests/krt --timeout 60000: 511 pass, 3 fail - exactly the 3 known box failures (anchors-check "anchors survive
  the run", run-layout R30 "seed input locks J1 and J2", input-set "declares every role"). bun run typecheck clean.
- tests/krt/placer-patches.test.ts runs the real place_seed.py on throwaway boards (tests/krt/placer_fixture.py, placer-probe.py).
  Each case measured failing on the engine without its patch (engine at v0.21.3 + the three floor patches): decaps (C1 seated for
  regulator U1, 50.71 mm; C2 15.70 mm), edge_zones (J2 8.55 mm off edge), exclusive (7 and 12 zone_exclusive errors, seeds 1/2),
  wide_zone (6 reduced-clearance seats, 2 out of zone). tests/pcb/route-order.test.ts for the threshold, net selection, refusal
  and fnmatch escaping.

PROOF RUNS (405 x 108 seed 1, staged like size-search.ts stageCandidate, run-layout-cli, nohup, one at a time; scratch dirs
.../scratchpad/placer-fix/run-step1 and run-final) vs baseline size-search/405x108/runs/1
| | baseline | after step 1 (decaps) | after all five |
| --- | --- | --- | --- |
| grade errors (placement / final) | 41 / 41 | 4 / 4 | 0 / 0 |
| decap_distance | 32 | 0 | 0 |
| zone_containment | 8 | 3 (J27, J30, J31) | 0 |
| zone_exclusive | 0 | 0 | 0 |
| edge_connector | 1 (J35) | 1 (J35) | 0 |
| reduced-clearance seats | 21 | 25 | 0 |
| drc-routed errors (courtyards_overlap) | 48 (48) | 68 (68) | 1 (0; the 1 is a router clearance) |
| unconnected items | 25 | 22 | 16 |
| open pad pairs after routing | 18 | - | 10 (fine pass left 7) |
| kept-parts findings | 94 | 91 | 96 |
| unseated / decap_misses | 0 / - | 0 / [] | 0 / [] |
Checks after all five: PASS grade, policy, isolated-copper, pour, model, fab-floor-not-relaxed, engine-project-fab-standard,
routed-survey, anchors-unmoved, heights, volumes, faces, orientations; FAIL drc-routed, drc-unrouted, engine-drc, engine-connected,
kept-parts, model-parity-drc; REFUSED schematic-parity (199 excused; R44 binds it to model-parity-drc). Verdict fail.
After step 1: as the baseline except decap figures above (grade/policy still fail on the 4 junction findings; engine-drc pass).

CONCERNS
- engine-drc now FAILS on the final run (passed on baseline): one router copper clearance, a Net-(U8-MC/SCL/FMT) via 0.228 mm from
  a /CODEC_RST_N track at U8 (0.25 required), also the single drc-routed error. It is the router's, in the codec escape the
  fine-pitch pass now reaches; not diagnosed.
- Routing at the codec is still open: 10 pad pairs (/3V3_CODEC, /5V_A_CODEC, /DOUT_CODEC, /GND, /LRCK_CODEC, /VOUTR+/-,
  Net-(U8-BCK1), Net-(U8-LRCK1), Net-(U8-V_{COM})). R2 (--grid-step) is an approved-file change, not done.
- One seed, one size only; other seeds/sizes unmeasured. The size search was not started.
- Decap choice when a rail is shared: a cap is held to the chip the grade measures, which may not be the one its schematic pairs it
  with (e.g. round-robin can put a U5 cap at U4 when both are in one block); the grade accepts it, an electrical review might not.
- C3/C4 are bound by the intent but tethered by no chip (their rail Net-(U1-OUT) is on no 4+-pad part); named in notes, ungraded.
- The "polish walked ..." note wording (diagnosis observation) was extended, not corrected; it can still name parts stage 1 placed.
- Box (R33a): NOT YET MEASURED. A box seeding A/B is running detached: the box's committed board staged UNPREPARED in scratch
  (prepareSeedInput refuses today at the known R30 failure, so the comparison is engine against engine on the same input, not a
  box layout run), `place_seed.py <board> <out> --intent <resolved> --seed 1 --clearance 0.25 --force` then check_floorplan
  --json, on the engine without the four placer patches (pid 14952, scratch engine-base, out .../scratchpad/placer-fix/box-base/)
  and with them (pid 16717, scratch engine, out .../scratchpad/placer-fix/box-new/); each writes place-seed.log and grade.log
  ending in DONE, grade.json. Both had run 65-77 min without finishing. The STOP condition (a box criterion met before and
  violated after) is therefore unchecked by measurement; by reading: the box declares no edge_connectors (edge-zones inert), its
  exclusive seed zone and 10 mm decaps are moved toward, and the zone search searches at its own 0.25 clearance before reducing.
  The controller should compare box-base/grade.json and box-new/grade.json by rule before relying on R33a.

=====================================================================================================================
FIX ROUND 1 (review task-10-placer-review.md: I1-I3, M1-M7)
=====================================================================================================================

STATUS: DONE for I1, I2, M1-M7. I3 is OPEN: the box comparison has not finished. Proof run: placement half measured; routing
still running (pid 36942, log .../scratchpad/placer-fix/run-fix1.log, run dir .../scratchpad/placer-fix/run-fix1/runs/1). The
machine is shared with eight other sessions' bun processes (load about 45 on 10 cores), so every run here runs at about 25% CPU.

COMMITS (pushed; the box guard passed before each one): 9e4f8c37 (krt patches, acquire.ts, tests, route-order comment, pin,
invocations.json); 62fa1b5f (decisions.md: decaps corrections, the R33a-open statement, the FIX ROUND 1 block); 5b48832d
(decisions.md: fix-round proof placement figures).

THE FIXES
- I1: decap_seat.cap_farads reads ".1uF", ".047uF", ".01uF", "10uF", "100uF", "2200pF", "100n", "10 uF", RKM "4u7" (every cap
  Value on the bench and box boards, census taken), and raises a ValueError naming the cap, its value, the forms read and where
  to fix it. Fixture: the hf cap C2 is ".1uF", named after its 10uF partner C1; a test asserts C2 is seated first and no farther,
  and a case with Value "TBD" asserts the refusal. Module comment and CR-BENCH-ENGINE-DECAPS corrected (the earlier claim was
  false for run-final, recorded as such).
- I2: acquire.ts runs `git cat-file -e <commit>:<path>` for each path a patch creates, after the checkout: tracked -> refused by
  name, unstamped; otherwise `git clean -f -- <path>` (untracked only). Two tests (order of checkout/cat-file/clean/apply; the
  tracked case refuses, cleans nothing, applies nothing, stamps nothing).
- M1: groups.decap_bbox_distance is the expression lifted unchanged out of decap_tethers (the decaps patch now touches
  groups.py for that alone); decap_seat.graded_distance calls groups._centroid, chip_boundary.build_chip_list and it on the parts
  at their current poses. Test: probe prints decap_tethers' distance beside the seeder's for every tethered cap; held equal.
- M2: decap_misses includes post-polish misses, once (a cap the seed already missed is not re-tried); decap_untethered added.
- M3: route-order.ts comment corrected (J19 is not fine-pitch: through-hole, 0.85 mm).
- M4: edge-zones notes a positive gap below the part clearance.
- M5: exclusive_blockers() shared by pose_ok and _seat_edge's on_board; an unseated stranger to an exclusive zone gets a note.
- M6: no key guard; post-polish re-seats extracted (decap_seat.reseat_walked, seeder.reseat_zone_violators), called by place_seed,
  and tested by the probe's `reseat` mode (C2 walked 13.9 mm -> re-seated 3.3 mm; F1 6.8 mm2 into the exclusive zone -> 0).
- M7: zone_kw (constraint + tol) only with a zone; the zoneless eviction context uses floorplan.DEFAULT_ZONE_TOLERANCE_MM.

TESTS: bun test tests/krt: 46 pass, 0 fail. bun test tests/pcb: 470 pass, 3 fail (the 3 known box failures only). Typecheck clean.

PROOF (405 x 108 seed 1), baseline / run-final (before fixes) / fix round 1:
| | baseline | run-final | fix round 1 |
| --- | --- | --- | --- |
| placement grade errors | 41 | 0 | 0 |
| decap_distance / zone_containment / zone_exclusive / edge_connector | 32/8/0/1 | 0/0/0/0 | 0/0/0/0 |
| reduced-clearance seats | 21 | 0 | 0 |
| unseated / decap_misses | 0 / - | 0 / [] | 0 / [] (untethered C3, C4) |
| final grade, DRC, unconnected, kept-parts, checks | see above | see above | ROUTING STILL RUNNING |
| bound decaps held to a chip other than the schematic's | - | 13 of 32 | 9 of 32 |
hf-first now holds: U3 C7 (.1uF) 5.75 then C8 6.52, C5 7.25 mm; U4 C19 5.55, C20 6.00. All 32 within 3.50-7.25 mm.
Fix-round-1 mismatches (designators.ts): C5 (U3, forced: U2 is no chip), C37 (U9), C39 (U10), C43 (U10), C44 (U8), C45 (U13),
C47 (U9), C56 (U15), C86 (U18).

CONCERNS
- I3 OPEN: box-base (pid 14952) and box-new (pid 16717) still seeding after 2h40+ at ~25% CPU; no grade.json. box-new is the
  four patches AS FIRST COMMITTED, not the fix-round engine. The record says R33a is unmeasured. Not killed.
- The fix-round proof run's routing half and its checks are not yet known.
- A refused cap Value surfaces as a place_seed traceback (exit 1) whose last line is the named refusal, not a clean CLI refusal.
- Schematic pairing: 9 of 32 still mismatched; a schematic-sheet preference (groups._sheet_of) would reduce it; not done (the
  criterion binds by distance; pairing is the owner's call).
- run-final's router clearance (via 0.228 mm at U8) remains undiagnosed.

=====================================================================================================================
FIX ROUND 2 (re-review R1, M-a, M-c; ruling R33c) - STOPPED on R33c
=====================================================================================================================

COMMITS: 6a00f718 (R33c second-pass exclusions in route-order.ts / run-layout.ts; M-a seed refusal in place-seed-decaps.patch,
run-stage.ts, run-layout.ts; M-c probe; tests; invocations.json re-proved), 67d2aed6 (decisions.md: CR-BENCH-ROUTE-ORDER struck
and corrected, R33c stated with cost; run-fix1 routed half corrected: drc-routed FAILED on 28, 16 of them /3V3_CODEC, broken
sets 6 and 4, /VINL added), d4363bb8 (decisions.md: the R33c proof and the stop). Box guard passed before each.

R33c CHOICE: exclude only first-pass nets the first pass FULLY connected, read from its own JSON_SUMMARY_MIN (not in
failed_single, open_single or pad_pairs_open.nets); a net it left open or partly routed stays in the second pass (excluding it
would freeze an unfinished net as an obstacle). route.py reads a "!"-negated --nets name as hands-off (not routed, not a rip
candidate). --nets is route.allowed. Tests in tests/pcb/route-order.test.ts.

R33c PROOF (routing only, --from-placement run-fix1's placed board, scratchpad/placer-fix/run-fix2): 23 exclusions, 6 open nets
kept. vs run-fix1: unconnected 13 (28); DRC errors 1 (0) = a /GND track 0.127 mm (track_width); kept-parts 70 (41); routed-survey
FAIL (PASS) on that track; engine-drc PASS; grade, policy PASS; engine-connected, drc-unrouted, drc-routed, model-parity-drc
FAIL; schematic-parity refused. IMPROVEMENT GATE: "broke 3 previously-connected net(s) ... /VIN_9V, /XO_OUT, Net-(U8-BCK1)" -
all three EXCLUDED nets. Cause: the in-run /GND plane finalize's pad repair (U8 pad 8) rips blockers on its own authority, not
reading --nets exclusions ("blocked by /XO_OUT - ripping ... restored 1/3 ripped net(s) FAILED"). The tooling cannot reach it
within the policy -> STOPPED per R33c. The 0.127 mm /GND track is the same repair laying copper below the fab floor (R29 class).

M-a: done (one-line "place_seed: REFUSED:", exit 2; runner records it as stoppedAt). M-c: done. M-b parked.
TESTS: tests/krt 46 pass 0 fail; tests/pcb 474 pass 3 fail (the 3 known); typecheck clean.
I3: box-base (pid 14952) and box-new on the fix-round engine (pid 71237/71242) still seeding; no grade.json yet.

=====================================================================================================================
FIX ROUND 3 (rulings R33d, R33e)
=====================================================================================================================

COMMITS: 2c929357 (route-hands-off.patch, via-pad-bridge-floor.patch, krt.pin, probes, route-hands-off-patch.test.ts,
via-floor apply-test buffer, decisions CR-BENCH-ENGINE-HANDS-OFF / -BRIDGE-FLOOR + kept-parts explanation, invocations.json),
422988e9 and the follow-up (decisions: fix-round-3 proof). Box guard before each.

UPSTREAM (git show only): R33d's class is fixed upstream in b2466d57d (#1620/#1621), first v0.23.9; v0.24.18 and default branch
edefed320 carry hands_off_nets. R33e is NOT fixed upstream (pcb_modification.py:791 still `or 0.127`).

R33d PATCH: hands-off set resolved once in batch_route (negations + handed down), stashed on pcb_data, forwarded to reconcile
sub-runs (new param hands_off_nets); excluded from pre-existing candidacy, --rip-existing-nets matches, the reconcile self-grant,
and repair_planes' blocker rip-up; untapped pad named ("HANDS-OFF: pad ..."), walled route named ("HANDS-OFF: <net> is walled
in ..."). Found while testing: the finalize's join sub-run and the reconcile hint filter (which used the EXPANDED list, so no
"!" survived) were further doors; both closed.
R33e PATCH: via->pad graze bridge width = config width, else active tier nominal (fab_floors), never a literal; a bridge narrower
than fab_floor_for_param('track_width') is not laid and is named.
TESTS: route-hands-off-patch.test.ts (real route_planes.py + route.py on a ringed-pad board; real close_soft_joints under a 0.25
floor), both measured failing on the engine without the patches. tests/krt 49 pass 0 fail; tests/pcb 474 pass 3 fail (the 3
known); typecheck clean.

KEPT-PARTS 41 -> 70 (run-fix2), counted: 48 of 70 are ONE /GND island (Q2.1, Q2.2) reported from each of 46 kept ground pads
plus the two; the other 22 on 8 nets. Per-pad unit, not 29 more open connections.

PROOF (routing only, run-fix1 placed board, scratchpad/placer-fix/run-fix3) vs run-fix2:
| | run-fix2 | run-fix3 |
| unconnected items | 13 | 11 |
| DRC errors | 1 (0.127 track) | 0 |
| kept-parts | 70 (48 /GND island) | 69 (48 /GND island U8.8+C44.2+C71.2) |
| routed-survey | FAIL | PASS |
| improvement gate | broke 3 (/VIN_9V, /XO_OUT, Net-(U8-BCK1)) | broke 0 ("lost": [], no human line printed) |
Other checks: pass grade, policy, engine-drc, drc-unrouted, isolated-copper, pour, model, fab-floor-not-relaxed,
engine-project-fab-standard, anchors-unmoved, heights, volumes, faces, orientations; fail drc-routed (11 unconnected),
engine-connected, kept-parts, model-parity-drc; schematic-parity refused.
I3: box-base and box-new still seeding.

=====================================================================================================================
FIX ROUND 4 (re-review 2: R2-1, M2-1, M2-2, M2-3; M2-4 parked)
=====================================================================================================================

COMMIT: e650d828 (pushed; box guard passed).
- R2-1: decisions.md run-fix3 paragraph corrected: three separately floating /GND pads (U8.8; C44.2 = U10's 3.3 V decap; C71.2 =
  U16's bulk decap), each "not joined to 159 of 159"; nets that ended open listed from drc.json (/GND x3, /CODEC_OUT_L,
  Net-(U16A-+IN_A), Net-(U8-DOUT), Net-(U8-LRCK1), Net-(U8-MD/SDA/DEMP), /VOUTL+, /VOUTR+, /VOUTR-); HANDS-OFF lines named 20 nets,
  of which 12 ENDED CONNECTED by my measure (controller and re-review say 13; I count against the final DRC's open set and the
  gate's gained list, both give 12); Net-(U16A-+IN_A) ended open with no HANDS-OFF line; /EXPR_TIP and /POS1 examples withdrawn;
  run-fix2 island statement kept.
- M2-1: firstPassVerdict reads terminal_restores_broken as open; refuses by name on failures without pad_pairs_open, on a missing
  terminal_restores_broken, and on a capped ("+N more") list. Tests added in tests/pcb/route-order.test.ts.
- M2-2: wall line now "HANDS-OFF: <net> is blocked here by hands-off net(s) ... (the step's --nets excludes them; they are never
  ripped)"; probe test updated.
- M2-3: bridge floor None -> RuntimeError by name.
- M2-4: recorded in CR-BENCH-ENGINE-HANDS-OFF's cost line as unreachable from this CLI (fresh board per step).
No proof run: no routing behaviour change on the bench (lists present and uncapped in every proof; raise unreachable; text).
TESTS: tests/krt + tests/pcb 525 pass, 3 fail (the 3 known); typecheck clean. invocations.json re-recorded (patch hashes changed).
I3: box-base (pid 14952) and box-new (pid 71237/71242) still seeding; no grade.json.

=====================================================================================================================
FIX ROUND 5 AND HAND-OFF
=====================================================================================================================

COMMIT 37f304ea (record only, pushed; box guard passed): M3-1 residue stated (the missing-pad_pairs_open refusal does not catch
an EMPTY list from route.py's silently failing pad-pairs block); M3-2 12-versus-13 parenthetical dropped.

I3 / R33a HANDED TO THE CONTROLLER. Runs left running: box-base wrapper (bash box-seed.sh) with place_seed pid 14952; box-new
wrapper pid 71237 with place_seed pid 71242. Base dir S = /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-
pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/placer-fix.
- Outputs: S/box-base/{seeded.kicad_pcb, place-seed.log, grade.json, grade.log} and S/box-new/{same}; grade.log ends "DONE".
- Compare: python3 S/box-compare.py S/box-base S/box-new (per-rule error counts, refs only-in-base / only-in-new, a REGRESSION
  line for a rule at 0 in base and >0 in new, seed summaries, reduced-clearance seat counts). Untested on a real grade.json;
  its loader assumes a top-level "violations" list with "rule", "ref", "severity" keys and prints the top-level keys first.
- Staging: S/box-prepare.ts staged the box's COMMITTED board UNPREPARED (prepareSeedInput refuses today, R30: J1/J2 not
  locked, no sides/orientations set) into S/box/seed-input/, and resolved the box intent against it into
  S/box/resolved-intent.json. Each run: place_seed.py <that board> <out>/seeded.kicad_pcb --intent <resolved> --seed 1
  --clearance 0.25 --force, then py_tools/check_floorplan.py <seeded> --intent <resolved> --require-rules 1 --json grade.json
  (S/box-seed.sh). box-base ran in S/engine-base (v0.21.3 + the three floor patches); box-new in S/engine (branch fix1c: the
  four placer patches as of fix round 1, identical to .tools/krt's placer files at that time; WITHOUT fix round 2's
  UnreadableCapValue CLI refusal, which only changes the refusal path, and without the router patches, which place_seed does
  not use). S/box-new-prefix-killed/ is the stopped pre-fix-round run's partial output; ignore it.
