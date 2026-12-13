Task 10 diagnosis: the two findings that do not move with board size (h7 Seed bench board)

Scope: read-only diagnosis. Nothing in the repository was edited, committed or pushed; the size search (pid 36342) was not
touched; no placer was run. Scratch scripts are under
/private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/edge-diag/
(measure.py: pcbnew courtyard-to-outline measure; unseated.py and notes.py: log tallies; gate_probe.py: the engine's own
edge gate at --clearance 2.0 and 0.25 on a placed board). "MEASURED" below means I ran it; "READ" means I read the code or
file at the cited line; "INFERRED" means a conclusion I did not test.

Runs covered: 150x108 seeds 1-4 and 155x108 seeds 1-4 (the eight complete runs). 160x108 runs had no place-seed result yet.

---------------------------------------------------------------------------------------------------------------------
FINDING 1. edge_connector, J22-J37 always 2.00 mm from the edge. STRUCTURAL: no board size clears it.
---------------------------------------------------------------------------------------------------------------------

Q1. Why exactly 2.00 mm.

Cause: the engine uses the placer's single --clearance as its BOARD-EDGE margin too, and the policy requires 2.0.

- READ .tools/krt/py_placer/placement/quench.py:424-433:
      margin = max(clearance, board_edge_clearance)
      self.usable = (bounds + margin ...)
      self.edge_gate = BoardOutlineGate(pcb_data.board_info, margin)
  The seeder builds its state through pose_score.make_state (py_placer/pose_score.py:56-73), which is this QuenchState.
- READ placement-policy.json operations.place.required: `--clearance 2.0` (G315). The log confirms it reached the engine:
  size-search/*/runs/*/logs/place-seed.log line 1 "--clearance 2.0" and "legality at clearance 2.0 (cli), edge 0.5 (board
  constraint)". So the seeder's edge gate margin is max(2.0, 0.5) = 2.0.
- READ seeder.py:808 and :1019, the edge seat target: overhang = (min + max) / 2 = (0 + 0) / 2 = 0 for every J22-J37 band.
  _edge_correct (seeder.py:684) walks the pose until rect_outside_amount == target, and rect_outside_amount
  (legality.py:567) is 0 only when the courtyard stands at least `margin` inside the outline. Target 0 at margin 2.0 puts
  the courtyard exactly 2.0 mm in. edge_seat_ok (seeder.py:727) then accepts only amount within [min-0.02, max+0.02] =
  [-0.02, 0.02], i.e. courtyard-to-edge >= 1.98 mm.
- The junctions are then locked for the polish (place_seed.py:427-440, "Locked via --lock: J19, J22 ... J37" in every
  place-seed.log), so nothing later moves them.

It is NOT --board-edge-clearance (forbidden by the policy and not passed; the log shows edge 0.5 from the board), and not
a fault in the seat computation itself: the seat does exactly what it is told against a 2.0 gate.

What the grade measures (READ floorplan.py:866-944, legality.py:626-648, check_floorplan.py:170-181):
- The grader builds its own gate at clearance 0.25 (board netclass) and edge 0.5 (board constraint), so margin 0.5
  ("grading at clearance 0.25 (board netclass), edge 0.5" in every final-grade.log).
- overhang = rect_outside_amount(courtyard bbox) at margin 0.5; the band {0, 0} requires that to be 0, i.e. courtyard
  >= 0.5 mm inside the outline.
- setback = edge_clearance(courtyard bbox): the distance from the courtyard rect to the nearest outline edge (on this
  rectangular board the gate is inactive, so it is the raw outline bbox, legality.py:644-648). It must be <= 1.5.
- So the grade's acceptable set is courtyard-to-edge in [0.5, 1.5] mm.

MEASURED with pcbnew on size-search/155x108/runs/3/final/h7-seed-bench.kicad_pcb (measure.py): all 16 of J22-J37 at
rotation -90 have courtyard-bbox-to-Edge.Cuts-bbox 1.980 mm, i.e. 2.000 mm to the Edge.Cuts line centre (the bbox
includes the 0.05 mm line width). J19 overhangs 3.03 mm (its declared band). The grade's 2.00 is the courtyard, measured
as described.

MEASURED with the engine's own gate (gate_probe.py on 155x108/runs/3/placement): moving J23, J27, J30, J22 outward
0.5 / 1.0 / 1.5 mm (to 1.5 / 1.0 / 0.5 mm from the edge):
- at --clearance 2.0: gate margin 2.0, amount 0.5 / 1.0 / 1.5, edge_seat_ok False at every in-band pose; only the
  2.0 mm pose is accepted.
- at --clearance 0.25: gate margin 0.5, amount 0 at every pose, edge_seat_ok True at all of them.
So under the required --clearance 2.0 the placer's acceptable set (>= 1.98 mm) and the grade's ([0.5, 1.5] mm) are
disjoint. That holds at every outline: the margin is a constant, not a function of size.

Conflict, stated:
  criterion A: floorplan-intent.json edge_connectors J22-J37, overhang_mm {min 0, max 0}, max_setback_mm 1.5, graded at
               the board's 0.5 mm edge clearance  -> courtyard 0.5..1.5 mm from its edge
  vs criterion C: placement-policy.json operations.place.required `--clearance 2.0` (G315, placement-rules.json
               separation.part_to_part min_gap_mm 2.0, which is part-to-part only)
  joined by mechanism B: .tools/krt/py_placer/placement/quench.py:424 `margin = max(clearance, board_edge_clearance)`
               = 2.0, used as the seeder's edge gate -> courtyard >= 1.98 mm from its edge.
A and C do not conflict as written: C is a part-to-part spacing. B is what turns C into an edge setback. Note that
placement-policy.json and placement-rules.json both describe the placer's --clearance as "both its courtyard gap and its
different-net pad clearance"; neither mentions this third role, so the approved text does not show the coupling.
The brief mentions placement-rules.json edge_zones: READ, that file has no edge_zones key (keys: separation, faces,
proximity, junctions, usb_receptacle, orientations, seed, anchors).

Q3 (finding 1). Would a larger board ever clear it? NO. The 2.0 margin and the {0,0}/1.5 band are both size-independent;
the probe shows no in-band pose is accepted by the seeder at any position. MEASURED: 16 of 16, 2.00 mm, in all 8 runs.

Box version (READ only): drafted/h7-seed-prototype/h7-seed-prototype/floorplan-intent.json has edge_connectors [] and
context.no_edge_connectors: "Every part that mates with a wall is an anchor at layout B's pose ... locked; ... nothing the
placer moves mates with a wall", so the edge_connector rule was SKIPPED there (its task-7 report: "7 rules ran, 2 skipped
(edge_connector, envelope)"). Its placement-policy.json required `--clearance 0.25` (R25, G326), so its engine edge
margin was max(0.25, 0.5) = 0.5, equal to the grade's. The bench differs on both counts: it declares 16 placer-moved edge
receptacles graded by the rule, and it requires --clearance 2.0, which lifts the engine's edge margin to 2.0. The box
version never exercised this path.

---------------------------------------------------------------------------------------------------------------------
FINDING 2. legality (oob_count, oob_amount). SIZE-DEPENDENT: it falls with width, but no run is near the budget.
---------------------------------------------------------------------------------------------------------------------

Q2. Which parts leave the outline, by how much, why.

MEASURED, every run: oob_count = (seeder's unseated count) + 3.
  150x108: 46+3=49, 40+3=43, 43+3=46, 44+3=47
  155x108: 38+3=41, 37+3=40, 35+3=38, 37+3=40
(unseated from the JSON_SUMMARY in place-seed.log; oob from final-grade.log; placement-grade.log gives the same figures.)

- The 3 are the declared anchors, MEASURED on 155x108/3 final: J1 and J2 (Seed sockets, courtyard 0.361 mm past the
  outline) and J19 (3.03 mm past, by design). The budget (floorplan-intent.json legality_budget oob_count 3, oob_amount
  5.3) is exactly these three. INFERRED arithmetic at the grader's 0.5 margin: 0.861 + 0.861 + 3.53 = 5.25 <= 5.3. So the
  budget has no room for a single other part.
- The rest (35 on 155x108/3) are parts the seeder could not seat: each has "no legal pose inside zone '<zone>'" then
  "no legal pose anywhere on the board" in place-seed.log, and they stay in the parking block below the board. MEASURED:
  their final positions are y 110-238 mm on a 108 mm board, essentially their seed-input poses (R126 seed-input
  (11.07, 237.72) -> final (14.1, 237.7); C22 (34.76, 121.38) -> (34.8, 120.4)), 5 to 131 mm past the edge. That is why
  oob_amount is in the thousands.
- By zone (notes.py, MEASURED): input_path 9-14, output_path 9-12, rear_io 10-12, power 4-9, codec_pads 0-4, centre_west
  1-4, seed_side 1-3 per run. codec_pads failures disappear at 155. rear_io's are blocked mostly by U18: "no legal pose,
  and lifting U18 would free 64 -- not evicted (--evict-depth 0)", 8-11 per run.
- Same set every run? NO. unseated.py, MEASURED: intersection over the 8 runs is 5 parts (R20, R122, R125, R126, R132);
  union is 103. R122/R125/R126/R132 are rear_io parts blocked by U18; R20 is input_path.

Why the seeder cannot seat them (INFERRED from the notes, not tested): the zones are fixed-height (44.5 or 19 mm bands
of a 108 mm board) and scale only with width, and every part needs 2.0 mm courtyard clearance to every other. A second
contributor is the mechanism from finding 1: the 2.0 mm engine edge margin removes 1.5 mm per side more than the zone-fit
width floor assumes. circuits/h7-seed-bench/layout/zone-fit.ts:10-14 and :149-160 derive the floor (140.61) with parts
reaching to the board's 0.5 mm edge clearance; the placer holds them 2.0 mm off. At 155x108 that is a usable rectangle of
151x104 against 154x107, about 4.7% less area, concentrated in the zones that touch the outline (all but seed_side,
codec_pads and codec_path). I did not measure how many unseated parts that accounts for.

Q3 (finding 2). Would a larger board ever clear it? PROBABLY, not shown. Nothing structural forces a part off-board:
MEASURED, the unseated count falls with width (mean 43.25 at 150, 36.75 at 155) and the codec_pads failures vanish at 155.
But the budget allows zero unseated parts, and no run is near zero; whether some size up to 406.4 reaches zero is what
the running search will show. The 5 parts unseated in every run, four blocked by U18 in rear_io, are the ones to watch:
if they persist as width grows, the cause is local packing around U18 at 2 mm, not area.

---------------------------------------------------------------------------------------------------------------------
Q4. Options
---------------------------------------------------------------------------------------------------------------------

Finding 1 (structural):

1a. Engine patch, edge margin decoupled from part clearance: quench.py:424 uses board_edge_clearance (0.5 here) for the
    edge gate and `usable`, and --clearance only for part-to-part and pad clearance. Changes NON-CRITERIA code: the pinned
    engine under .tools/krt, carried as a patch the way route-finalize-strap-floor.patch is (run.json engineCommit), plus
    re-proving the krt invocation record. Touches no criterion file. Effects: every part may then sit 0.5 mm from the
    edge (what the grade and the zone-fit floor already assume), which also helps finding 2. The box version is unaffected
    (its max(0.25, 0.5) is already 0.5). Risk to check: _edge_correct converges to within 0.02 mm while the grader's
    overhang test uses EPS 1e-6 (legality.py:37, floorplan.py:891), so a seat landing 0.01 mm inside the 0.5 margin would
    grade as "overhangs past the declared maximum 0.00". On this rectangular board the current runs land exactly (2.000),
    so INFERRED low risk, but it should be measured after the patch.

1b. Narrower engine patch: only the edge-seat code (seeder.py _edge_pose/_edge_correct/edge_seat_ok and stage 1 at
    :1019-1052, _seat_edge at :800-860) measures against a gate at board_edge_clearance; the rest of the engine keeps the
    2.0 margin. NON-CRITERIA code (.tools/krt patch). Touches no criterion. Narrower blast radius, but leaves the engine
    with two edge margins, and the later stages (quench polish locks the junctions; --repair, place_optimize) still see a
    seated junction as 1.5 mm inside their own margin and would charge it. Does nothing for finding 2.

1c. Widen the band: floorplan-intent.json edge_connectors J22-J37 max_setback_mm to >= 2.0 (with the seat tolerance,
    about 2.02). CHANGES AN APPROVED FILE (floorplan-intent.json) -> owner. Also a physical question for the owner:
    whether a wire junction whose courtyard is 2 mm in from the panel/side edge is acceptable.

1d. Lower the placer clearance: placement-policy.json operations.place `--clearance` below 2.0. CHANGES AN APPROVED FILE
    and breaks G315 (placement-rules.json separation.part_to_part) -> owner; not viable as stated.

1e. Do what the box version did: make J22-J37 locked anchors at derived poses (must_lock plus a geometry-step pose, edge
    connector entries removed or kept as graded bands). CHANGES APPROVED FILES (floorplan-intent.json must_lock and
    edge_connectors; placement-rules.json if their poses are stated there) plus non-criteria geometry code -> owner.

1f. A post-seat step in the repository's runner (tools/pcb/run-layout.ts / run-stage.ts) that slides J22-J37 outward
    0.5-1.5 mm after place_seed and before the later stages. NON-CRITERIA code, no criterion file touched; but it is a
    second placer outside the engine, the allowed --no-polish would be needed to keep the polish from running on the
    unmoved seat, and a moved junction must be re-checked against its neighbours at 2 mm. Listed for completeness; weakest
    of the code-only options.

Options that touch no criterion: 1a, 1b, 1f.

Finding 2 (size-dependent):

2a. Let the size search continue: larger outlines (no file change). The search is doing this.
2b. 1a above: returns 1.5 mm per side to every edge-touching zone. Non-criteria engine code; no criterion.
2c. A second pass with `--repair` over the unseated parts: `--repair` is in placement-policy.json place.allowed, so this
    is a runner change only (tools/pcb/run-layout.ts), no criterion file. INFERRED: whether --repair can seat parts the
    seeder found no pose for at all is untested.
2d. `--evict-depth 1` (the U18 notes say lifting U18 would free 64 poses): NOT in place.allowed, so adding it CHANGES AN
    APPROVED FILE (placement-policy.json) -> owner.
2e. Resize or reshape zones (rear_io, input_path, output_path): CHANGES AN APPROVED FILE (floorplan-intent.json
    blocks / outline_derivation) -> owner.
2f. Raise the legality budget: CHANGES AN APPROVED FILE (floorplan-intent.json legality_budget) -> owner; it would also
    pass a board with parts parked off it, which is what the budget exists to refuse.

Options that touch no criterion: 2a, 2b, 2c.

No option above is recommended. 1a/1b/1f and 2a/2b/2c change no approved file.
