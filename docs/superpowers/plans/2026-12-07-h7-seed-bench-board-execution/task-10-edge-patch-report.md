Engine edge-margin fix (Task 10, ruling R31) - report

STATUS: DONE, with the proof run LAUNCHED and not finished (pid 72886, see section 6). The pinned engine, as this repository builds it,
now keeps a part's courtyard off the board edge by the board edge clearance alone; part-to-part clearance is unchanged.

COMMITS (all pushed to feature/digital-pedal-platform)
- b9e84e3d krt: a committed engine patch so the board edge clearance alone sets the part edge margin
           (tools/krt/patches/place-edge-margin.patch, krt.pin, tests/krt/edge-margin-patch.test.ts, tests/krt/edge-margin-probe.py,
           tests/krt/acquire-patches.test.ts)
- 4732c8de krt: invocation record re-proved on the edge-margin patched engine (build/krt/invocations.json; only engineCommit changed)
- 9145fd92 pcb: the settled-geometry engine test follows the edge-margin patch (tests/pcb/settled-geometry.test.ts, make/pcb.mk)
- 4dc1b852 h7 Seed bench: record CR-BENCH-ENGINE-EDGE-MARGIN (docs/h7-seed-bench/decisions.md)
Box-version guard (`git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype
docs/h7-seed-prototype`) held before every commit. drafted/h7-seed-prototype/.../h7-seed-prototype.kicad_pro (pre-existing working-tree
modification) untouched and uncommitted. No approved criteria file, known-gaps.md or size-search* path was touched.

1. UPSTREAM CHECK (read-only; the existing bare clone scratchpad/krt-upstream.git, the public URL)
- `git ls-remote`: newest tag still v0.24.18 (e63874df); default branch head has moved to 713b37c1 (was 75b90af5), fetched into the bare
  clone as refs/heads/upstream-head.
- At v0.24.18 and at 713b37c1: py_placer/placement/quench.py:1276 `margin = max(clearance, board_edge_clearance)`, and
  fanout_clearance.py:1369 the same; fanout_clearance.py:5490 `edge_margin = clearance if _edge_m is None else max(clearance, _edge_m)`.
  No release and not the default branch separates the two. Not re-pinned.

2. THE PATCH
- tools/krt/patches/place-edge-margin.patch: one file (py_placer/placement/quench.py), one site, +14/-1. QuenchState.__init__:
  `margin = board_edge_clearance` in place of `max(clearance, board_edge_clearance)`, with a ValueError if board_edge_clearance is not a
  finite, non-negative number (message says it sets the courtyard margin from the outline and is not derived from part clearance).
  `math` was already imported. The ValueError text does not contain "Edge.Cuts", so render_placement's no-outline fallback (which
  catches ValueError only when it names Edge.Cuts) re-raises it.
- krt.pin: second `patch` line after the strap patch, with a comment saying why, the box-version consequence, the upstream check and the
  decision id. (My edit also took one space out of the `url` line's padding; the parser splits on whitespace, so nothing reads it.)
- acquire.ts unchanged (it already applies several). `make krt` re-acquired; stamp:
  749cfa8333765288a807f825064b68015fd10ea9+route-finalize-strap-floor.patch@sha256:68c8a28d...+place-edge-margin.patch@sha256:73581520106b198adaf49124c179c866d8680ec1d54ed551183a7797555c5ef1
- `make krt-preflight`: all 5 operations held on that identity; invocations.json re-recorded (engineCommit only).

EVERY PLACE THE PLACER PATH DERIVES AN EDGE MARGIN (v0.21.3 line numbers, read)
CHANGED
- py_placer/placement/quench.py:424 QuenchState margin -> self.usable (:425) and self.edge_gate (:433). This is the one site; every
  consumer below reads it and follows with no change of its own:
  - seeder: make_state at seeder.py:941 (seed), :1582 / :2116 (repair paths); the board-wide fallback sweep's state.usable (seeder.py:646);
    the edge seat: _edge_pose (:666), _edge_correct (:684, walks rect_outside_amount on state.edge_gate), edge_seat_ok (:727, :757-764),
    _seat_edge (:800-868, the report's "808"), stage 1 edge loop (:1019-1052); seeder.py:88 containment.
  - place_seed.py:472 (post-polish re-seat state) and the polish (quench.quench builds QuenchState at quench.py:1917).
  - quench.py candidate_valid (:1051 usable, :1056 gate), the overlap/board score (:988), graded oob (:1499), edge halo (:899-907), and the
    pad legality context (:516 hands edge_gate to LegalityContext.pad_oob_amount, legality.py:1641-1649: pad copper vs the same margin).
  - place_optimize.py (via quench.quench), perturb.py:143/:437/:286/:296, reconstruct.py:885, recovery.py:443, portfolio.py:140,
    converge.py:370, lock_advisor.py:286 (make_state default edge 0.55).
  - floorplan.grade's state (floorplan.py:1154, ctx.gate = state.edge_gate at :691) -> rule_edge_connector / legality inside place_seed
    (place_seed.py:324, seeder.py:1647). check_floorplan (the run's grade) calls it at 0.25/0.5, so max() and the patch agree there: the
    final grade is unchanged. floorplan.py:1263 (CLEARANCE 0.25 vs 0.55): unchanged value.
NOT CHANGED
- py_placer/placement/fanout_clearance.py:276-288 FanoutState, same max(). Only place_fanout_clearance.py builds it; no operation in
  placement-policy.json / build/krt/invocations.json / tools/pcb runs it. Left alone to keep the patch minimal; a future use of that tool on
  the bench would carry the 2.0 edge margin again.
- legality.py:1799-1800 grade_pad_legality: gate margin `edge_margin if not None else clearance`. Callers (place_seed.py:322,
  place_optimize.py:209/:296, seeder.py:1659, floorplan.py:1353, lock_advisor.py:261) never pass edge_margin, so this pad-copper census
  runs at --clearance. It is reporting here: place_seed's JSON_SUMMARY oob_pad_count_after, place_optimize's before/after WARNING; the
  seeder's repair census uses only pad_conflicts. Not changed because (a) it is pad copper, not a courtyard, and (b) passing the edge
  clearance would move the BOX version's figure (0.25 -> 0.5), which the dispatch forbids. Consequence: place_seed's oob_pad_count_after
  on the bench will count edge parts whose pad copper is < 2.0 mm from the edge - a printed figure, not a gate; worth knowing when reading
  the proof run's place-seed.log.
- legality.py:706 placement_out_of_board(margin from caller): no caller in py_placer or py_tools.
- lock_advisor.py:184 edge_margin: its own --lock-edge-margin knob (default 1.0), not clearance.
- labels.py:289: already config.board_edge_clearance.
- seeder.py:1750 / legality.py:1186, :1237 / placement_state.py:285: zero-margin gates, not clearance.
- quench.py:1701 neighbour radius `max(self.clearance, halo sum)`: part-to-part, untouched by design.
- seeder.py:607-661 relaxed-clearance ladder (full, full/2, 0.02): part-to-part, untouched.
- Router, outside the placer path: py_router/pcb_modification.py:3328, :3604, :4356, :4668 `_edge_clr = max(clearance,
  board_edge_clearance)` and check_drc.py:1882 - copper-to-edge at the ROUTER's copper clearance, not a courtyard. Untouched.

3. BOX VERSION
- drafted/h7-seed-prototype/h7-seed-prototype/placement-policy.json operations.place required --clearance 0.25 (line 106-107); the
  committed h7-seed-prototype.kicad_pro (HEAD) min_copper_edge_clearance 0.5 (line 23). max(0.25, 0.5) = 0.5 = patched value. The only
  changed site is that expression, so the box placer is unchanged. MEASURED on the throwaway fixture with the engine's own state: at
  clearance 0.25 / edge 0.5 the gate margin, usable inset, seat position and part-gap verdicts are identical before and after the patch.

4. TESTS
- tests/krt/edge-margin-patch.test.ts (4 tests, real engine, refuse - never skip - if the engine is not built with the pinned identity):
  krt.pin names [strap, edge] in order and the patch is one file, drops max(), touches no `self.clearance`; both patches `git apply` in
  order to the pinned commit's own route.py and quench.py (git archive from .tools/krt); at --clearance 2.0 / edge 0.5 the engine's gate
  margin is 0.5, edge_seat_ok accepts 0.5/1.0/1.5 mm setbacks and refuses 0.3, the seeder's own seat walk (_edge_pose + _edge_correct,
  band {0,0}) lands at 0.5, and a 1.0 mm courtyard gap is still refused (2.1 accepted); at 0.25 / 0.5 everything is as before.
  RED on the unpatched engine (patch reversed in .tools/krt, run, re-applied): the 2.0 test fails (margin 2.0, 0.5/1.0/1.5 refused, seat
  2.0); the other three pass. GREEN on the patched engine. Probe: tests/krt/edge-margin-probe.py on tools/krt/preflight-fixture.ts's board.
- tests/krt/acquire-patches.test.ts: the committed-pin test now checks the strap patch is FIRST rather than the only one.
- NEW FAILURE FOUND AND CLASSIFIED: tests/pcb/settled-geometry.test.ts "INTEGRATION, real engine: at --clearance 2.0 the ENGINE re-derives
  oob_count 4 and oob_amount 12.0" failed on the patched engine (received oob_count 0). Run alone: it asserted the very coupling R31
  removes (the file called it a known false positive and cited quench.py:424). Caused by this change, intended. Updated: the 2.0 mm
  cross-check of the TypeScript outsideAmount is kept, now asked with --board-edge-clearance 2.0 (still 4 holes, 12.0 mm, part by part,
  exit 4); a new test asserts --clearance 2.0 grades at edge 0.5 (board constraint), oob 0, exit 0. Header comment and make/pcb.mk's note
  on the same coupling updated. File is 497 lines.
- `bun test tests/pcb tests/krt`: 478 pass, 3 fail - exactly the 3 known box failures (anchors-check "anchors survive the run",
  run-layout R30, input-set "declares every role"). `bun run typecheck` clean.

5. make krt / make krt-preflight: done (section 2).

6. PROOF RUN - FINISHED (addendum, after hand-back; run.json written 12:37, about 4h44 wall; commit 18cfbe61 records the figures)
- MEASURED, patched engine, 160x108 seed 1 (runs/1 in the dir below):
  - J22-J37: 16 of 16 courtyard-to-edge 0.500 mm (pcbnew, centrelines). J19 -3.010 (declared overhang). edge_connector findings 0.
  - place-seed: unseated 21 (baseline 38), grade_errors 86. final grade: 86 violations {zone_containment 53, decap_distance 28,
    zone_exclusive 3, legality 2}, oob_count 24, oob_amount 1995.417 (baseline 114 / 41 / 3221.392).
  - checks: PASS isolated-copper, pour (B.Cu 22), model, fab-floor-not-relaxed, engine-project-fab-standard, anchors-unmoved, faces,
    orientations. FAIL grade, drc-routed/drc-unrouted/model-parity-drc (215 errors, 199 courtyards_overlap, 95 unconnected), engine-drc,
    engine-connected, kept-parts (160), heights (3 exceed, incl. J22 under the Seed), volumes (3), policy (86), and ROUTED-SURVEY (NEW
    vs baseline): five /GND vias at 0.45 mm / 0.2 mm drill, under the 0.8/0.4 floor. REFUSED schematic-parity (199). Verdict fail.
  - routed-survey cause (READ, not tested): py_router/kicad_oracle.py:2137 tries a hard-coded (0.45, 0.2) via rung after the config via
    when the KiCad-oracle recheck routes its forced /GND links (route.log: "8 oracle link(s) ... joining the final reconciliation",
    "#572 forced edges"); it ignores the fab via floor. Same class as the strap defect (R29). Not in the code this patch changes; the
    baseline placement did not reach that path. Not fixed - needs a ruling.
- The EPS concern below did not occur: all 16 landed at exactly 0.500 and edge_connector is 0.

6a. (original text) PROOF RUN - LAUNCHED
- Staged with stageCandidate at 160x108 (the way size-search.ts stages a candidate) by
  scratchpad/edge-patch/stage.ts into
  /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/edge-patch/proof/160x108
- Command: `nohup bun tools/pcb/run-layout-cli.ts <that dir> 1`, pid 72886 (place_seed.py child pid 72894), one process.
  Log: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/edge-patch/proof.log
  Run record when done: .../edge-patch/proof/160x108/runs/1/run.json (logs/ beside it).
  Launched 2026-12-10 ~07:53; the 155x108 seed 1 baseline took about 4h20 wall (03:21 -> 07:41, four seeds at once).
- To read it when done (both read-only scripts in scratchpad/edge-patch/):
  KiCad python (/Applications/KiCad/KiCad.app/Contents/Frameworks/Python.framework/Versions/Current/bin/python3)
    measure.py <run>/final/h7-seed-bench.kicad_pcb   -> J19, J22-J37 courtyard-to-edge (courtyard and Edge.Cuts centrelines)
  python3 -I summary.py <run>   -> unseated count, place-seed grade_errors, placement/final grade violations by rule, oob, every check.
- BASELINE, measured now with the same scripts on size-search/155x108/runs/1 (strap-patched engine, unpatched edge):
  - J22-J37: 16 of 16 courtyard-to-edge 2.000 mm (pcbnew, centrelines; pcbnew's GetCourtyard bbox reads 1.955 because it includes the
    stroke - centrelines are what the grade measures and it says 2.00). J19 -3.010 (its declared overhang).
  - place-seed: unseated 38, grade_errors 115. final grade: 114 violations {zone_containment 64, decap_distance 30, edge_connector 16,
    legality 2, zone_exclusive 2}, oob_count 41, oob_amount 3221.392.
  - checks: PASS isolated-copper, pour, model, fab-floor-not-relaxed, engine-project-fab-standard, routed-survey, anchors-unmoved, faces,
    orientations. FAIL grade, drc-routed, drc-unrouted, engine-drc, engine-connected, kept-parts (183), heights, volumes, policy (114),
    model-parity-drc. REFUSED schematic-parity (199). Verdict fail.
- The decision record says the proof was not finished when it was written; its figures should be added there when it is.

CONCERNS
1. Proof not finished: the J22-J37 setback on a real bench run, the edge_connector count and the unseated count on the patched engine are
   not yet measured. Expected from the fixture (INFERRED, not measured on the bench): the seat walk lands at exactly 0.5 mm, the band's
   lower edge. The grader's overhang test uses EPS 1e-6 and the seeder rounds poses to 0.001 mm (round(x, 3) in apply_move), so a
   courtyard coordinate that is not a multiple of 0.001 could land up to 0.0005 mm inside the 0.5 margin and grade as "overhangs past
   the declared maximum 0.00". The fixture landed exactly 0.5; the bench's 155x108 runs landed exactly 2.000, which suggests the same here.
2. Every engine-bound record changes identity again: size records made on the strap-only engine (including the stopped search's) will not
   resume. Intended (different engine).
3. fanout_clearance.py keeps max(); and grade_pad_legality's printed oob_pad_count still uses --clearance (section 2, NOT CHANGED).
4. Behaviour change for any caller passing a board_edge_clearance smaller than --clearance: parts may now sit at the edge clearance. In
   this repository the placer CLIs resolve it from the board (0.5 here) or a fixed 0.55, never 0; the patch refuses negative/non-finite.
5. No upstream issue or PR filed (outward-facing; not put to the owner).

=====================================================================================================================================
RULING R32 (via floor) - STOPPED BEFORE ANY CHANGE: the fix would change the box version's behaviour
=====================================================================================================================================

STATUS: STOPPED, as the ruling instructs ("if any change would differ for the box, STOP and report"). Nothing edited, committed or
built for R32. Review m-1 (edge_halo) was already in decisions.md (commit 13515896), so nothing to add there.

WHY IT STOPS (MEASURED / READ)
- The box version's fab floor is NOT below 0.45/0.2. drafted/h7-seed-prototype/h7-seed-prototype/route-fab-floor.txt (bound by
  pcb-board.json "fabFloor", handed to the router as --fab-overrides by its placement-policy.json line 137) sets via_diameter = 0.8 and
  via_drill = 0.4, exactly as the bench's file does. Both are the "Project value" of docs/standards/pcbway-fab-rules.md.
- So the patched rule "skip a via rung below the fab floor" skips the (0.45, 0.2) rung for the box too. Any box route that reaches either
  oracle ladder would then fail that link instead of laying a 0.45/0.2 via. That is a behaviour change for the box (towards its own
  approved floor, but a change), so I did not write the patch.
- Whether a box run has ever reached the ladder: unknown. Its committed board (h7-seed-prototype.kicad_pcb) has 0 vias of size 0.45; its
  run directories are not on disk to check.

WHAT I FOUND, read only, for whoever takes it next
- Where the router learns the fab floor: py_router/fab_tiers.py. Each CLI calls set_default_fab_tier(*fab_tier_from_args(args))
  (route.py:5802, route_planes.py:4417, repair_planes.py:3436, route_diff.py:2029, check_drc.py:3499). With --fab-overrides the ladder
  collapses to one hard rung (fab_floor_ladder, fab_tiers.py:101-143), so fab_floor_min(n_copper)['via_diameter'/'via_drill'] (or
  fab_floor_for_param('via_size' / 'via_drill', n), fab_tiers.py:185) is the floor, with no invented default - the same lookup the strap
  patch uses for track width.
- Sites that can lay copper below the floor through a hard-coded value (router path this repository runs: route.py, route_planes.py and
  route.py's in-run finalize):
  1. py_router/kicad_oracle.py:1864-1865 exact-fill tier via ladder `((config.via_size, config.via_drill), (0.45, 0.2))` - a
     hard-coded 0.45/0.2 rung, taken whenever 0.45 <= config.via_size. Would be changed (skip a rung below the floor).
  2. py_router/kicad_oracle.py:2137 main oracle link via ladder, same tuple. Would be changed. This is the one that laid the five /GND
     0.45/0.2 vias in the 160x108 proof run (route.log: "#572 forced edges").
  3. py_router/routing_defaults.py:283 REPAIR_MIN_TRACK_WIDTH 0.2 - already handled for the in-run finalize by
     route-finalize-strap-floor.patch (R29).
  Not copper / not below floor (no change needed):
  - kicad_oracle.py:778 `(max(clearance, 0.2) + 0.1, 0.2, 0.15)` - clearance ladder of _trace_real_island, an island flood used to pick
    an anchor point; lays no copper.
  - list_nets.py:409 / obstacle_map.py:1577 notes on old max(clearance, 0.20): comments, the code now reads the board's floor.
  - pcb_modification.py / obstacle_cache.py / bga_fanout `max(clearance, local_clearance)`: raise-only, cannot go below.
  - fab_tiers.py:44-58 tier tables (0.45/0.20 standard): overlaid by --fab-overrides, so they do not bind on either board.
  I grepped py_router/*.py for literal via/track tuples and `via_size=` / `via_drill=` / `track_width=` / `min_track_width=` keyword
  literals; only the two kicad_oracle ladders matched. That grep would not find a sub-floor value computed from a constant elsewhere;
  this survey is not exhaustive beyond it.

WHAT IS NEEDED TO PROCEED (controller/owner): a ruling that the box version's behaviour may change here - the change only stops it laying
vias below its own approved 0.8/0.4 floor - or another route. Then the patch is two edits in kicad_oracle.py plus the krt.pin line, tests
and record as R32 lays out.

=====================================================================================================================================
RULING R32a - STOPPED AGAIN, on the original dispatch's upstream rule: a newer upstream release already fixes this
=====================================================================================================================================

STATUS: STOPPED, no commit. The original dispatch (step 1, which R32 inherits) says: if a newer upstream release already fixes the
defect, say so and STOP before re-pinning, because a re-pin moves every other engine behaviour too.

READ (bare clone of the public repo, scratchpad/krt-upstream.git, tags v0.24.18 and the fetched default-branch head 713b37c1):
- Both oracle ladders no longer carry the literal. kicad_oracle.py:3359 (main link) and :3034 (exact-fill tier) iterate
  `oracle_via_rungs(config, pcb_data, net_id)` (kicad_oracle.py:2231, upstream #1170, whose docstring says it replaces "the literal").
- oracle_via_rungs appends one descent rung taken from fab_tiers.escalation_rungs(n), which walks fab_floor_ladder(n, tier, overrides).
  Under --fab-overrides that ladder is the single hard rung from the override file (0.8/0.4 on both h7 Seed boards), and the rung is
  appended only when it is smaller than config.via_size - so with our floor nothing below 0.8/0.4 is offered. Under `--escalation off`
  (a policy flag that does not exist at v0.21.3) it offers nothing.
- First tag containing oracle_via_rungs: v0.23.0 (`git log -S"def oracle_via_rungs"`, then `git tag --contains`); present in v0.23.1 and
  v0.24.18.
- INFERRED, not run: an upstream release therefore does not lay the 0.45/0.2 vias the proof run showed. A re-pin would also bring the
  rest of v0.21.3 -> v0.23.0+ (many hundreds of commits, new flags such as --escalation, the #1914 via hole-ring preference), and it would
  need the two existing patches re-made or dropped: the strap-floor patch was checked against v0.24.18 and is still needed; the
  edge-margin patch was checked (quench.py:1276 still takes max()) and is still needed.

THE PATCH IS READY if the controller rules to carry it rather than re-pin (written and import-checked, then set aside):
- scratchpad/edge-patch/oracle-via-floor.patch (py_router/kicad_oracle.py: a helper `_via_rung_below_fab_floor(pcb_data, vs, vd)` that
  reads fab_tiers.fab_floor_for_param('via_size'/'via_drill', copper layer count) and raises if the board declares no copper layers;
  both ladders `continue` past a rung below it, printing a line).
- scratchpad/edge-patch/krt.pin.with-oracle (krt.pin with the comment and the third `patch` line).
- Nothing of it is in the repository or the engine tree: the engine edit was reversed (`git apply -R`), so .tools/krt is again exactly the
  stamped identity (strap + edge-margin); krt.pin and tools/krt/patches are as committed. Tests, make krt, preflight and the decision
  record were not done.

NEEDS A RULING: carry the local patch on v0.21.3 (R32a as written) knowing upstream v0.23.0+ fixes it, or re-pin.

=====================================================================================================================================
RULING R32b - DONE: the local patch carried on v0.21.3
=====================================================================================================================================

COMMITS (pushed): a0c3c5a4 (patch, krt.pin line and comment incl. the upstream v0.23.0 #1170 backport note, tests/krt/via-floor-patch.test.ts
+ via-floor-probe.py, edge-margin test follows the third line); 85fd161a (invocations.json, engineCommit only); 9f8e9177
(CR-BENCH-ENGINE-VIA-FLOOR: defect, sites, R32a box reasoning, R32b no re-pin, tests, cost if wrong). Box guard held before each.
- Stamp: 749cfa83...+route-finalize-strap-floor.patch@sha256:68c8a28d...+place-edge-margin.patch@sha256:73581520...
  +oracle-via-floor.patch@sha256:8459df7de849ad8b06d34509ad9076c96b9a071a32e8db597b42b21e9e63e0c6. make krt-preflight: 5 operations held.
- Test RED on the unpatched engine (via patch reversed in .tools/krt: gate absent, the behaviour test fails; the two pin/apply tests pass),
  GREEN patched. `bun test tests/pcb tests/krt`: 498 pass, 3 fail (the 3 known box failures). typecheck clean.
- The behaviour test uses both boards' committed route-fab-floor.txt through the engine's own parse_fab_overrides, under the default tier
  as route.py's CLI installs it (the route log shows --fab-overrides and no --fab-tier).
CONCERNS: (1) the test does not drive oracle_reconnect end to end (it needs a kicad-cli report with unconnected links): it measures the
gate and that both ladders are guarded; the next routed size-search board is the first end-to-end evidence. (2) Links that only a 0.45 via
completed now stay unrouted and are reported. (3) Process slip: I renamed one test title in tests/krt/edge-margin-patch.test.ts with
`sed -i`, which the dispatch forbids; the change is that one string (verified by git diff) and is committed in a0c3c5a4.

=====================================================================================================================================
Fix round 1 (review task-10-via-floor-review.md) - tests and docs only; engine, patches, krt.pin, .tools/krt and size-search* untouched
=====================================================================================================================================
- I-1: CORRECTION to my R32 site list above: "fab_tiers.py:44-58 tier tables ... overlaid by --fab-overrides, so they do not bind on
  either board" is FALSE for the pour step. tools/pcb/run-layout.ts:176 runs route_planes.py without --fab-overrides, so its pad taps
  run on the tier ladder (route_planes.py:4247 help text). Proof run's pour: "New vias placed: 0". Recorded with ruling R32c in
  CR-BENCH-ENGINE-VIA-FLOOR (not changed: it would change placement-policy.json; to the owner only if a pour lays a sub-floor via).
  Also corrected: the five vias came from the oracle recheck's round 1 links, not the "#572 forced edges" leg I cited.
- I-2: tests/krt/via-floor-probe.py's text match replaced by an AST check (ladder_report): each For over a tuple literal holding
  (0.45, 0.2) must have, in its first three statements, an If calling _via_rung_below_fab_floor with the loop's own two target names
  as args 2 and 3, body ending in Continue. Probe runs with -B -I. MEASURED (scratchpad/edge-patch/mutate.py, copies written only to
  the scratchpad): patched source 2 ladders / 2 guarded -> passes; mutation 1 (main guard continue -> pass) 2 / 1, unguarded [2163] ->
  fails; mutation 2 (exact-fill guard tests vs, vd) 2 / 1, unguarded [1885] -> fails. The test also asserts unguarded == [].
- m-1: both island-trace ladders named, kicad_oracle.py:799 and :2009 (patched numbering).
- m-3: recorded as the next edit when the patch is next touched; m-2 noted as parked.
- m-4: the duplicate apply test removed from edge-margin-patch.test.ts; via-floor-patch.test.ts keeps the one, retitled "every
  committed patch applies...".
- m-5: tests/krt/probe-json.ts (isRecord, isRecordOf, parseProbe); both tests narrow the probe JSON with type guards; the edge probe
  also runs with -B.
- `bun test tests/krt`: 31 pass, 0 fail. typecheck clean. .tools/krt git status unchanged before/after; no .pyc newer than the
  12:44 build.
