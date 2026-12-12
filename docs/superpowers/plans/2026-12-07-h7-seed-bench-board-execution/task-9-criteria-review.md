Task 9 criteria review: h7 Seed bench board intent, rules, policy and fab floor
===============================================================================

Reviewer: independent; not the drafter and not the Task 10 agent. Range reviewed: fcb5bb67..672b46a9.
Files read: the brief, the drafter's report, the diff, the four criteria files, pcb-board.json, renders/intent.png,
the spec (all of it), docs/known-gaps.md G312 G315 G316 G326 G327 G332-G336, docs/standards/pcbway-fab-rules.md,
docs/h7-seed-bench/decisions.md, the plan's rulings and Task 10, the box version's approved criteria (read only).
Nothing in the repository was edited. The measurements below came from one scratch script
(scratchpad review.sh and geom.py); writes went only to the scratchpad and build/.

What I ran, and what it gave
----------------------------
- `bun test` on tests/pcb/zone-bounds, tests/circuits/h7-seed-bench-intent, tests/pcb/resolve-intent-zones,
  tests/pcb/panel-intent, tests/pcb/mechanical-profile (the box-profile golden), tests/pcb/layout-checks-profile:
  55 pass, 0 fail.
- The box resolver, before and after: I resolved the box board's approved intent
  (drafted/h7-seed-prototype/h7-seed-prototype) with the fcb5bb67 copies of resolve-intent-zones.ts and
  resolved-intent.ts, and again with HEAD's. **The two resolved files are byte-identical.** So the tools/pcb change
  leaves the box version's resolution unchanged, and the golden test passes. (A pt2399-core comparison did not run,
  because I gave it the wrong board path. I am not claiming it.)
- tests/circuits/h7-seed-prototype-intent.test.ts: 5 pass, 5 fail, the same five the drafter names (zone membership,
  top-face height, open heights, the seed-zone volume, the fit figures). I did NOT re-run it at fcb5bb67, so the
  "pre-existing" claim is RELAYED from the drafter. The byte-identical resolution supports it.
- **The working tree has an uncommitted change to the box version's
  drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro** (+278/-7; it looks like a KiCad re-save
  with its defaults expanded). It was already there when this session started, it is not in the reviewed commits, and
  I did not make it. It must not be committed under the bench's work (spec anti-goal 1). Someone should find what
  wrote it. It is also a candidate cause of some of the five box-test failures above; I did not check that.
- `make pcb-resolve` and `make pcb-grade` on the bench board: these reproduce the drafter's report (size bounds
  checked, panel edge west, decap tethers to parked ICs).
- Junction footprint courtyards, read from circuits/h7-seed-bench/footprints.pretty. Footprint frame: x is across the
  pads, y runs along them.
  - 4-pad POS junction: 7.32 x 12.49
  - 2-pad SW-GND junction: 6.32 x 7.41
  - T-S: 4.32 x 7.41
  - T-S-TN: 5.32 x 9.95
  - T-R-S-RN: 5.32 x 12.49
- **Rotations on the committed board: J19 and every junction J22-J37 are at rotation 0.**
- The test pads' nets and their intent blocks are listed under requirement 5.
- All 319 board parts are in exactly one block. No ref is missing.

Per-requirement verdicts
------------------------

1. **Placement (G332; decaps within the engine's distance; G315 2 mm): PARTLY MET.**
   - "Near the circuit" is held at zone granularity. The zones scale with depth. At 204 mm, input_path is
     91.8 x 44.5 mm; at 406.4 mm it is 182.9 x 44.5 mm.
   - Decap distance is held at 10.0 mm for every cap the engine can tether, with the cuts stated: C1 and C2 exempt, C3
     and C4 untethered.
   - G315's 2 mm is held only by the placer's `--clearance 2.0`. The grader cannot see it: legality budgets no
     overlap_area, and the engine would grade only overlap anyway, not a gap. KiCad's courtyards_overlap also catches
     only a gap of 0. The independent mechanism, the .kicad_dru, does not exist (finding I-1).

2. **Junction groups in edge zones near their circuits, silkscreen readable from the front edge: PARTLY MET.**
   - The edges and the zone pairings follow the brief exactly:
     - IN L, IN R, EXP, OUT L and OUT R on the west (panel) edge, beside their stages;
     - POS1-3 and FSW1 on the north edge; POS4-6 and FSW2 on the south edge;
     - MIDI on the south edge in rear_io;
     - 9V on the east edge in power.
   - The test checks every junction's edge against its zone at every depth.
   - The rotation that makes the silkscreen readable (270) is NOT ENFORCED, and the input rotation is 0. The seeder
     keeps a part's input rotation when it fits, and turns it to the 90-degree lattice only when it does not
     (.tools/krt/py_placer/placement/README.md, "Rotations"). So the default outcome breaks the requirement (I-2).
     The rotation itself I derived independently and agree with: at 270, footprint +x maps to screen south and the
     glyphs' up maps to east, so the text reads upright from the west edge.

3. **J19 in an edge zone with its mouth at the edge (spec ruling 4): PARTLY MET.**
   - The east-edge band of 3.41 to 3.61 holds the amount of overhang.
   - Nothing holds the direction. J19 is at rotation 0 on the board, which faces its mouth (local +y) SOUTH.
   - Nothing reserves room for the plug (C-1).

4. **Every fitted part on the top face; the codec path's side declared with a reason, by room: MET.**
   - Every block is side F except codec_path, which is side B with the room reason from ruling 6.
   - zone_side is at error, and the bench faces check (R6) runs in every run.
   - The seven through-hole codec test pads are kept on F, correctly.

5. **Test pads beside their stage; the four ground loops one per quadrant: PARTLY MET.**
   - Ground loops: MET.
     - TP10 is in input_path (north-west), TP11 in power (north-east), TP12 in output_path (south-west) and TP13 in
       rear_io (south-east).
     - input_path and output_path end at 0.45 of the depth, and power and rear_io start at 0.70.
     - The rows split at 44.5 and 63.5, either side of 54.
     - So each loop lies in its own quadrant at every depth, and the test checks it.
   - Pads beside their stage: held only at zone level. The worst cases:
     - TP14 (3V3_D) and TP15 (VREF_A), "beside the Seed", may sit anywhere in the centre row. That row is 152.5 mm
       long at 204 mm and 354.9 mm long at 406.4 mm.
     - TP24-TP30, "over the codec underside zone", may sit anywhere in the centre row too. The codec zone only starts
       at 0.30 of the depth, so they can sit west of it, over nothing of the codec path.
     - The relay driver (Q1, R9, R10), "between K1 and K2", has the same latitude.
   - The rail pads TP1-TP9 are in power with their regulators and links. The stage-output pads TP16-TP23 are in their
     path zones. (I-3)

6. **The envelope: 108 mm parallel to the panel, at most 406.4 mm deep, declared with its reason, the panel edge
   named: MET.**
   - The intent declares size_bounds_mm with height 108..108 and width ..406.4, and a full reason.
   - It names panel_edge west.
   - The resolver checks the bounds against each candidate (requireDeclaredSizeBounds).
   - Minor: nothing ties panel_edge to the 108 mm axis, and panel_edge is parsed but not used (m-1).

7. **The policy states its own pass/fail predicate; the fab floor is PCBWay's standard as on the prototype: MET.**
   - The acceptance predicate is explicit. It covers the exit code, the presence of the summary, rules_run of at
     least 8, errors of 0, and binding to the board's sha256. Checks outside the grader are listed.
   - The values in route-fab-floor.txt match the box version's floor line for line, and the "Project value" column of
     docs/standards/pcbway-fab-rules.md: clearance 0.25, track 0.25, via 0.8 on a 0.4 drill, annular ring 0.2, hole
     to hole 0.5 (applied to pad holes too), board edge 0.5. Only the comments differ.

8. **Copied flags (G327) only if the reviewer and the owner take them: MET as a procedure** (they are flagged
   PROPOSED). My position is given below.

9. **A one-line reason on every zone, rule and severity: MET.**
   - Every zone has a why_each_zone entry.
   - Every rule and severity has an every_rule_and_severity entry, the intent-level checks included.
   - Each rule in placement-rules.json has what, why and enforced_by.
   - The policy gives a reason on every flag.

Findings
--------

### Critical

**C-1. placement-rules.json usb_receptacle; floorplan-intent.json edge_connectors J19. J19's direction is unenforced,
and its input rotation points the mouth along the edge, not through it.**
- What is on the board:
  - The USB4085 footprint's mouth is local +y ("PCB Edge" mark at local y 6.10).
  - J19 is at rotation 0 on the committed board, so its mouth faces south.
  - Facing east needs rotation 90, by my derivation (KiCad's positive rotation is counter-clockwise on screen, and
    screen-down turned a quarter counter-clockwise is east). Verify that on a fixture before relying on it.
- Why that passes the grade: the seeder keeps the input rotation when it fits. The edge_connector band measures only
  how far the courtyard passes the usable area. So J19 sitting sideways with its long side 3.5 mm over the east edge
  satisfies edge_connector, legality (3 parts) and zone_containment.
- Consequence for the board: a candidate the grader passes has a USB receptacle that no plug can enter (spec
  ruling 4), with pads near or past the outline. At best routing or DRC fails it for a reason no criterion names. At
  worst it ships.
- What would settle it:
  - The criteria state J19's required rotation (mouth east) as a rule.
  - The policy names a check that fails a candidate whose J19 rotation differs, and puts that check in
    acceptance_predicate.outside_the_grader as required, not as an open question.
  - The runner sets J19's rotation before seeding, because the engine cannot express a rotation and its README says
    a load-bearing rotation must be locked or set.
  - The criteria (the expected angle) are authored and approved here. The Task 10 agent writes only the mechanism,
    against a value it did not choose.

### Important

**I-1. placement-rules.json separation.part_to_part; placement-policy.json custom_design_rules. G315 has no
independent mechanism.**
- With no .kicad_dru, nothing but the placer's own flag holds the 2 mm, on the agent-placed board this rule exists
  for. G316 withdrew the DRC rule only for a board the owner hand-laid, and kept it for a placer's output.
- Consequence: a refinement pass, a hand repair, or a placer defect that brings parts inside 2 mm passes every graded
  check and DRC. The owner's fingers are the first check.
- Position:
  - Generate it in Task 9, before APPROVAL.md is recorded, with `bun tools/pcb/courtyard-rule.ts
    drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_pcb drafted/h7-seed-bench/h7-seed-bench/placement-rules.json`.
  - Bind it in the run's input set, and in APPROVAL.md beside the four files or by an equal named row, so it is a
    reviewed, approved input and not one the Task 10 agent authors.
  - Then name DRC courtyards_overlap at 2 mm as a required check in the predicate's outside_the_grader.
  - The J1/J2 "exemption" in part_to_part.exempt is moot. Their courtyards are 11.7 mm apart, and no mechanism reads
    the exemption (m-3).

**I-2. placement-rules.json junctions.silkscreen_reads_from_front. A brief requirement whose default outcome breaks it,
with no check.**
- All 16 junctions are at rotation 0, and the seeder keeps rotation 0 wherever it fits. At rotation 0 the pin names
  read from the south edge, not the west.
- It also changes the geometry the size search sees. Rotation 270 puts each group's long axis along the north and
  south edges: four control groups need 3 x 12.49 + 7.41 + 3 x 2.0 = 50.9 mm of edge. At rotation 0 they need
  3 x 7.32 + 6.32 + 3 x 2.0 = 34.3 mm.
- So, unenforced, the search can pass a depth near 140 mm, where the controls zones hold their groups only because
  they are turned the wrong way. The approved readability rule is then broken on the winning candidate, and the
  board's size was decided by a placement the criteria forbid.
- What would settle it: the same shape as C-1. The criteria fix rotation 270 for J22-J37 (the derivation in
  requirement 2 agrees with the drafter's). The runner sets it before seeding. A named check refuses a candidate with
  any other rotation, and it is required in the predicate. If place_optimize may rotate parts, its refinement runs
  either carry `--no-rotate` (allowed in the policy with that reason) or the check catches it.

**I-3. floorplan-intent.json blocks centre, rear_io, power; placement-rules.json proximity.test_pads. "Beside" is held
by zones up to 355 mm long.**
- The notes and rules say three things the zones do not hold:
  - TP14 and TP15 "beside the Seed";
  - TP24-TP30 "over the codec path's underside zone";
  - Q1, R9 and R10 "between the two relays".
- Consequence: a passing candidate can put the Seed's rail pads at the west edge, 150 mm or more from the Seed, and
  the codec pads west of the codec zone. The reasons given to the owner then describe a placement the criteria do not
  require.
- What would settle it: the resolver's edge-distance form already lets the centre row be split into tiling top-face
  zones with no new tooling. For example:
  - a seed_side zone from 51.5 mm in from the east edge to a stated depth west of it, holding TP14, TP15, J21 and
    the HW_REV divider;
  - a codec_pads zone whose x0 is the codec zone's 0.30, holding TP24-TP30;
  - the expression parts and relay driver in the west part of the row.
- Otherwise, remove "beside", "over" and "between" from the notes and say "in the same row" to the owner. A stated
  property that does not hold is worse than a narrower true one.

**I-4. floorplan-intent.json context.outline_derivation.zones (the 0.45 and 0.70 splits). A fraction choice, not the
spec, sets a floor on the depth near 204 mm.**
- Answering the drafter's question 10 directly: the roughly 51 mm of edge per controls zone is real, given rotation
  270 and 2 mm spacing. I measured 50.9 mm from the footprints above.
- Writing that need as 0.25 of the depth is the drafter's choice. It makes every depth below 203.5 mm infeasible by
  construction, so the first candidate that can pass is 205 mm. The spec asks for "the shortest rectangle on which the
  placer and the router both succeed" (ruling 8). That rectangle is now bounded below by a split, not by the parts.
- The drafter's own area figures (a scratch sum, not re-run, so indicative only) give lower bounds at perfect packing
  of about:
  - 151 mm for the north row (6,740 mm2 / 44.5);
  - 158 mm for the south row (7,010 / 44.5);
  - 142 mm for the centre row (1,710 / 19 + 51.5).
- Whether the placer succeeds between those figures and 205 mm is the search's to find. With these splits it cannot
  look.
- There is also a cost: CR-BENCH-OUTLINE-SEARCH starts at 80 mm. With these splits, candidates 80 to 200 mm (25 sizes
  x 4 seeds) are certain failures, and a pinned-engine run on the prototype took over 80 minutes.
- What would settle it, either:
  - (a) state the controls columns, and if wanted the power and rear_io columns, in mm from the east edge (for example
    power and rear_io x0 `{from: east, mm: P}`, controls x0 `{from: east, mm: P + 52}`), so they keep their need at
    every depth and input_path, output_path and centre take the remainder; or
  - (b) keep the splits, say plainly that they fix the minimum depth near 205 mm, and have Task 10 start the search
    there, not at 80, with the reason recorded.
- (a) honours ruling 8. (b) is a deviation the owner should see in those words.

**I-5. placement-rules.json usb_receptacle ("room for J19's plug past the edge"). No volume for J19's plug.**
- The Seed's straight-plug volume permits J1 and J2 only. J19 can sit at y 63.5 in rear_io, directly beside the
  Seed's plug, which spans the Seed row.
- Consequence: two USB-C overmoulds may not fit side by side, and the bench user cannot plug both. Nothing fails.
- What would settle it: a "J19 plug (straight)" volume past the east edge, in front of J19's mouth, in the bench
  layout data, permitting J19 only, and checked by the volumes check. Its figures come from a cited plug drawing, as
  the Seed's do. The volume is a criterion and is authored here or by the controller, not by Task 10.

**I-6. placement-rules.json anchors.mounting_holes.silkscreen_under_the_washer. G312's "no ... silkscreen under the
washer" (docs/standards/pcbway-fab-rules.md:85-87) is unenforced.**
- Courtyards cover most silk (a junction's courtyard covers its text, CR-BENCH-JUNCTION-FOOTPRINTS). The residue is
  reference text outside a courtyard, which KiCad commonly places above a part.
- Consequence: silk under a washer can reach the gerbers.
- What would settle it, either:
  - a custom rule in the same .kicad_dru as I-1 that disallows text and graphic items inside the four washer rule
    areas, shown to fire on a fixture before it is relied on; or
  - a named gerber-time check in Task 11.
- Either way the criteria should name which one, not leave it as an open question past approval.

### Minor

- **m-1. tools/pcb/zone-bounds.ts declaredSizeBounds; floorplan-intent.json envelope.panel_edge.**
  - panel_edge is parsed and printed but not checked. Nothing asserts that the panel edge lies on the side that is
    108 mm (west and east edges span the height here, which is consistent).
  - A panel_edge declared without size_bounds_mm is silently ignored.
  - Consequence: an edit swapping width and height bounds would resolve without complaint.
- **m-2. The intent's envelope.why and decisions.md CR-BENCH-SEED-POSE cite "controller ruling R2", whose only text is
  in the gitignored progress.md.**
  - Record R2 as its own entry in docs/h7-seed-bench/decisions.md.
  - Likewise the bench readings not yet ruled: R29 carried over, the ground-loop placement, and the legality budget.
- **m-3. placement-rules.json separation.part_to_part.exempt (J1 vs J2) exempts a pair that does not need it**, and no
  mechanism reads it. Delete it or say it is moot.
- **m-4. floorplan-intent.json context.decap_rule and the C3/C4 note.**
  - The regulators' caps (C1-C4) are held only by the power zone, which is 61 x 44.5 mm at 204 mm deep. That is not
    "capacitors next to what they serve" (G332).
  - Acceptable as stated, since the engine counts no in-line regulator as an IC. The owner should see that sentence
    in plain words.
- **m-5. renders/intent.png, first panel.**
  - At 80 x 108 the two controls zones are 20 mm wide, which this intent makes infeasible (I-4). The page shows a
    board the criteria guarantee fails, labelled "provisional".
  - In the same panel, the label "CONTROLS 1-3, FOOTSWITCH 1, LED 1" runs to the boundary line between the controls
    zone and the power zone.
  - A reader can check both on the page.
- **m-6. The underside codec zone carries surface-mount parts up to 6.1 mm tall (CP_Elec_4x5.8, CR-BENCH-HEIGHTS-R8)
  under a board on bench standoffs.**
  - No rule records the standoff height that must clear them.
  - Not a placement criterion. It belongs in the build notes or a mounting ruling.

Positions on the drafter's open questions
-----------------------------------------

1. **.kicad_dru (G315's 2 mm).** Yes: as drafted, the 2 mm is held only by the placer. Task 9 should generate it from
   the reviewed rules before approval and bind it (I-1). It must not be left to Task 10, whose agent would then
   produce one of the inputs it is graded by.

2. **Unenforced items.**
   - Junction rotation: needs a rule value here and a check in the predicate (I-2).
   - J19's mouth direction: Critical (C-1).
   - J19's plug room: a volume (I-5).
   - Silk under washers: a .kicad_dru rule or a Task 11 check, named in the criteria (I-6).
   - None of these may stay an open question in an approved file. An approved rule marked NOT ENFORCED tells the
     owner a criterion holds when it does not.

3. **Legality budget (3 parts, 5.3) against moving the Seed pose inward.**
   - Accept the budget as drafted. It is derived per part, and the count of 3 is what makes it tight: J1 and J2 are
     always counted, J19 must be, and a fourth part fails.
   - Moving the pose 0.841 mm in would let the budget drop to J19 alone. The Seed's own receptacle overhangs its
     board by 1.30 mm (SM:66), so it would still stand 0.46 mm past the edge. That is a legitimate alternative, but
     it amends CR-BENCH-SEED-POSE, which the owner sees in this render.
   - Keep the pose. Record the budget as a bench ruling (m-2).
   - The sockets' copper is 0.58 mm inside the edge, which meets the 0.5 mm copper-to-edge rule.

4. **Decap exemptions and R29.**
   - The C1/C2 exemption is correct. Binding them would tether them to the underside codec LDO, U15, which they do
     not serve.
   - C3/C4 untethered is a true statement of the engine's limit. Accept it and put it to the owner plainly (m-4).
   - Carrying R29 (C40 and C41 at U8 VCOM, C60 at U15 NR) is right on G332's industry practice: reference and
     noise-reduction pins want their bypass at the pin. But it must become a bench ruling in decisions.md, not a
     citation of the box version's ruling (CR-BENCH-FORK).

5. **Ground loops: one per quadrant (the brief) against the power block (CR-BENCH-TEST-POINTS).**
   - The spec does not place them. Ruling 9 only says ground gets a few loops for a scope probe's clip, and goal 3
     puts test access ahead of compactness.
   - A scope ground clip wants ground near the point probed, which one per quadrant serves and four at the supply
     entry does not. So under the spec, the brief's spread is the reading that serves the stated goal, and it binds
     for placement.
   - CR-BENCH-TEST-POINTS's line was a Task 4 statement about which model block owns the pads. The controller should
     amend it to separate model membership (power) from placement (the intent, one per quadrant), so the record does
     not contradict the approved criteria. The amendment is a controller ruling the owner may override.

6. **G327 flags.**
   - Take them, subject to the owner. The mechanism G327 answered is identical here: route.py and route_planes.py
     rewrite the .kicad_pro unless told not to, and the fab-standard post-condition then fails every candidate. The
     flags tighten nothing away; they keep the standard.
   - G327 was asked about plan 2 only, so the owner must accept them for this board.
   - Ask in a separate message. Under EVALUATING-DRAWINGS.md, the render's message carries only its question, so the
     flag question cannot ride with it.
   - If declined, strike them from both `allowed` lists before APPROVAL.md is written, as the file says.

7. **The zone splits and the 51 mm.**
   - The 51 mm along each controls edge is real given rotation 270 and 2 mm: 50.9 mm measured from the footprints.
   - The ~204 mm floor is an artefact of writing that need as 0.25 of the depth.
   - The spec's ruling 8 wants the shortest successful rectangle. The drafter's area sums put the perfect-packing
     bounds at about 142-158 mm; those are not predictions.
   - With mm-anchored columns the search could find whatever the parts allow above those bounds. With these splits it
     can find nothing below 205 mm. See I-4 for the two ways to settle it.

8. **The render's second panel (406.4 mm).** Not a finding. The approved intent is size-parametric, so showing how
   its zones stretch is relevant to what the owner approves, and it is labelled as not a prediction. Whether to keep
   it is the controller's call. The first panel's issue is m-5.

tools/pcb change
----------------
- The four-fraction form's behaviour is preserved. The old fraction validation moved verbatim into zone-bounds.ts,
  and the inverted-zone check now runs on the resolved rect. That is equivalent except where rounding to 0.1 µm would
  collapse a zone, which no approved intent comes near.
- I verified it end to end: the box board's resolved intent is byte-identical before and after.
- The old-form error message now prints the resolved rect, not the fractions. No test depends on that text; the
  suites pass.
- New refusals:
  - an edge on the wrong axis;
  - a distance past the outline (not clamped);
  - unknown keys;
  - size_bounds_mm beside size_mm or a polygon;
  - min greater than max;
  - an empty side bound.
- Each refusal names its figure, and tests/pcb/zone-bounds.test.ts covers them.
- No box-version file is touched by the commits.

Verdict
-------
Not ready for the owner. One Critical (C-1) and six Important findings (I-1 to I-6) are open. C-1, I-1 and I-2 need
both a criterion value and a named required check before the files can honestly be approved. I-4 is a decision the
owner should see in plain words whichever way the controller goes.

Re-review 1
===========

Range reviewed: 672b46a9..9f999be9. That is three commits:
- c0294e53: orientation tooling;
- 2070ff88: the .kicad_dru as an approved criterion;
- 9f999be9: the criteria revised.

I read the drafter's "Fix round 1" section, R13-R17 and the three drafter's-reading entries in decisions.md, the
diffs of every criteria file and tool, the new tests, and the new render. Nothing in the repository was edited. My
scratch scripts are rereview.sh and silk-sev.sh in the session scratchpad; they wrote only there and under build/.

What I ran
----------
- 14 targeted suites: **110 pass, 0 fail.** They are:
  - zone-bounds and bench-intent;
  - bench-usb, bench-drc-rules and orientation;
  - approval-custom-rules, layout-checks-profile, and mechanical-profile (the box golden);
  - board-config, resolve-intent-zones and panel-intent;
  - bench-geometry, bench-board and place-anchors.
- tests/pcb/run-layout.test.ts: 6 pass, 2 fail. The failures are R30 "locks J1 and J2" and "the h7 Seed prototype's
  board declares every role". **The same two fail on a `git archive` of 672b46a9**, so the fix round did not cause
  them. I confirmed this myself; it is not relayed.
- Box resolver: the box board's approved intent, resolved with the fcb5bb67 copies of the resolver and with HEAD's,
  is **byte-identical**.
  - The box's pcb-board.json loads with customRules undefined and with zero orientations.required.
  - So approval-record.ts and run-stage.ts take their unchanged paths for it.
  - The new `orientations` check is only in BENCH_LAYOUT_CHECKS. TASK_9_CHECKS, the box list, is unchanged.
- `bun circuits/h7-seed-bench/layout/drc-rules.ts`: the committed .kicad_dru matches what the rules generate.
- Washer silk rule, checked independently. I moved J27 to (9.2, 7.0) on a scratch copy, as the test does, and ran
  kicad-cli DRC. It reports `silk_over_copper` at severity **error**: "rule 'no silkscreen under a washer' clearance
  1.9000 mm; actual 1.4194 mm". It also reports 2 x `silk_edge_clearance` at warning, which is J19's silk past the
  edge.
- The uncommitted box `.kicad_pro` change is still in the working tree, still unstaged.

Verdicts on the findings
------------------------

**C-1: ADDRESSED. A new Important finding comes with it (N-1).**
- J19 is now a locked anchor at rotation 90 (usb-receptacle.ts usbReceptaclePose, board-geometry.ts anchors).
- It is held in four places:
  - the intent's must_lock (J19);
  - placement-rules.json orientations.required (J19, 90);
  - the edge_connector band, which J19 still meets;
  - anchors-unmoved.
- The test holds the pose at every size. The drafter's pcbnew measurement (the courtyard 9.155 in front of the origin
  along +x) agrees with my derivation of 90.

**I-1: ADDRESSED.**
- h7-seed-bench.kicad_dru now carries G315's courtyard_clearance of 2 mm. It is the courtyard-rule.ts text, verified
  by generator.
- pcb-board.json declares it as `customRules`. approval-record.ts then requires an APPROVAL.md row for it
  (approval-custom-rules.test.ts).
- The policy's outside_the_grader makes drc-routed with this file REQUIRED.
- It is authored before approval, so the layout agent does not write it.

**I-2: ADDRESSED.**
- orientations.required holds J22-J37 at rotation 270, with silkscreen_text_angle 270.
- prepareSeedInput sets the rotations and clears keep-upright before seeding (run-stage.ts, orientation.ts
  setOrientations).
- The bench `orientations` check reads the final board with pcbnew. It names both a wrong rotation and a text drawn
  at any other angle.
- orientation.test.ts shows the check failing on the real committed board on both counts:
  - "J27: rotation 0, required 270";
  - "text "GND" drawn at 90, required 270" when the part is turned and keep-upright is left on.
- It also shows the check passing after setOrientations, and a locked part refusing to turn.
- The drafter's finding that keep-upright draws 270 as 90 is right. By the same reasoning as my original derivation,
  text drawn at 90 reads from the east edge and text at 270 from the west.

**I-3: ADDRESSED.**
- seed_side holds TP14, TP15, J21 and the HW_REV divider, from 81.5 to 51.5 mm in from the east edge, so within
  30 mm of the Seed.
- codec_pads holds TP24-TP30. It runs from 112 mm in from the west edge to 81.5 mm in from the east edge, wholly over
  codec_path, which also starts at 112 mm.
- centre_west keeps the relay driver in the same 112 mm column as K1 to its north and K2 to its south.
- The intent test holds all three at every depth.

**I-4: NOT ADDRESSED.** The floor moved from about 204 mm to 236.9 mm. It is now an approved refusal
(envelope.size_bounds_mm.width.min), and it still comes from the column layout. See "The floor" below and N-2.

**I-5: ADDRESSED.**
- The "J19 USB-C plug (straight)" volume is 12.85 x 7 x 35, in front of the mouth, and permits J19 only
  (layout-data.ts volumes).
- Its section figures cite the USB Type-C specification, as the Seed's plug volume does. Its z is a stated reading of
  the GCT drawing.
- The test holds it clear of the Seed's plug volume. Their centres are 17 mm apart, and the render shows a gap
  between the two dashed boxes.

**I-6: ADDRESSED.**
- The rule is `silk_clearance (min 1.9mm)` against `B.Pad_Type == 'NPTH, mechanical'`. That is (7.0 - 3.2) / 2 from
  the 3.2 mm NPTH pad edge, so silk stays outside the 3.5 mm washer radius.
- The test shows it firing with silk inside the radius and silent with silk clear, and that the board's only NPTH
  pads are MH1-MH4.
- I confirmed the violation is at **error**, so the DRC policy's error count fails on it.
- Minor (n-1): the test runs DRC with --severity-all and never asserts the severity. A KiCad change that reported it
  as a warning would pass the test while the DRC gate let the silk through. Assert `severity == "error"`.

The three areas I was asked to look at hardest
----------------------------------------------

### 1. The floor (I-4, R13): 236.9 mm is mostly an artefact of the layout. One part of it is real.

Where 236.9 comes from: it is 112 + 74 + 50.9.
- **112** (the west column) and **74** (rear_io) are area widths at **65% fill**. 65% is an assumed packing density,
  applied to the drafter's one-off scratch sums. No test re-runs those sums, and nothing measured the fill a placer
  achieves here. Finding that fill is what the size search is for.
- **50.9** is the controls junctions' run along the edge. **This part is real.** It is derived from the junction
  footprints' courtyards (3 x 12.49 + 7.41 + 3 x 2.0), with the rotation the brief requires (270) and G315's 2 mm.
  The intent test re-reads it from the footprints.

Why fixed widths are the wrong tool for area: a fixed-mm column never grows.
- If 112 mm is too small for the input or output path at 2 mm spacing, every depth up to 406.4 fails. The search's
  assumption that success is monotone in size breaks, and it spends 34 sizes x 4 seeds learning that.
- If 112 mm is more than needed, the board is longer than the parts require, and the width.min refuses the smaller
  board before any run. That contradicts spec ruling 8, "the shortest rectangle on which the placer and the router
  both succeed".
- The render's subtitle tells the owner "240 mm (the first depth these zones fit)". That presents the fill guess as a
  measured fact.

What a defensible floor rests on: only conditions that are necessary, and computed by something that re-runs.
- **Area: 80 mm.** This is Task 8's bound, tool-measured and re-run by the geometry test.
- **Edge length: about 95 mm.** This is my computation from the footprints, under the drafted edge assignment.
  - The south edge carries J30-J32 (3 x 12.49), J34 (7.41), J36 (9.95) and J37 (7.41): 62.24 mm, plus 5 gaps of
    2.0 mm, giving 72.24 mm.
  - Each end needs about 10.45 mm clear of the corner hole's courtyard: the hole sits 5.0 in, its courtyard has a
    3.45 radius, and G315 adds 2.0.
  - That totals about 93.1 mm, so 95 mm in 5 mm steps. The north edge needs about 72 mm.
- **So the smallest floor I can defend today is 95 mm.**
- A tighter bound would also be defensible once a tool computes it: the top-face area with each courtyard grown 1 mm
  a side. G315's 2 mm makes that a necessary condition. outline-size.ts already computes the ungrown version. By the
  drafter's unverified sums it would land near 150 mm. I give that only as an order of magnitude, not as a figure.
- Under the three-row tiling, no layout of zones can resolve feasible below the sum of each row's needs at FULL fill.
  The drafter's sums put that near 171 mm for the south row, with the controls zone at its 50.9 mm edge need. That is
  the most a zone-imposed floor can honestly be, and only once a test re-derives it. Everything between it and 236.9
  is the 65% assumption.

The change to the zones that would give this:
1. Write the **area-driven column boundaries as fractions** proportioned to each block's full-fill need, so every zone
   grows with depth.
   - By the drafter's sums, about 0.42 for the west column (input, output, centre_west), 0.30 for controls, and 0.28
     for power and rear_io.
   - At 0.30 the controls' 50.9 mm edge binds at 169.7 mm. That is under the rows' own area floor, so the junction
     edge no longer sets the depth.
   - Keep the edge-distance form (mm) only for what is geometric: the Seed (51.5), seed_side, and the row boundaries
     (44.5).
   - codec_pads x0 then follows the west column's fraction, as does codec_path's x0, so codec_pads stays wholly over
     the underside zone.
2. Set **width.min only to a bound a test re-derives** from footprints and G315: the edge bound (about 95), or the
   grown-area bound once outline-size.ts computes it. Never a width from a fill assumption.
3. Have the intent test **compute and report** the depth at which every zone's full-fill need and the controls' edge
   are first met. Do not declare it as an owner's refusal. Task 10 may start its search at that computed depth, with
   the reason recorded; the search decides everything above it.

That is a revision of R13's mechanism, not of its aim: R13 asked that the search can pass at the smallest depth the
parts allow. Whoever rules on it should know the trade. Fractions bring back the earlier risk that one zone is short
at a size where another has room; fixed widths bring the risk that no size helps. Only fractions keep the search able
to find a smaller board.

### 2. Rotations (C-1, I-2) and c0294e53

- On a real run, the check catches:
  - a wrong rotation;
  - a junction turned with keep-upright left on (text drawn at 90);
  - any visible silkscreen text (reference, value or a user text item) drawn at another angle.
- It reads ctx.final, the routed board, with pcbnew. It is independent of the tool that set the rotation, because it
  re-reads the file rather than trusting the setter.
- Residual risk, Minor (n-2): nothing in `bun test` passes a turned junction through the engine's own writer (seed,
  optimize, route). If the writer drops the cleared keep-upright or rewrites the text angles, every candidate would
  fail `orientations`. That would be loud, not a false pass, so it is a risk of the run being wasted, not of a bad
  candidate passing. `--no-rotate` on refinement is allowed, not required; the check covers that either way.
- The keep-upright flag lives only on the seed input; the junction library still sets it (CR-BENCH-JUNCTION-
  ORIENTATION). That is acceptable while the runner is the only path to a candidate, and the controller should rule
  on it.
- Box results are unchanged:
  - the box resolution is byte-identical;
  - the box declares no orientations, so setOrientations returns before writing anything;
  - the box check list is untouched;
  - the golden test passes.

### 3. J19 as an anchor, the silk rule, and 2070ff88

- **J19 anchor.** It meets C-1 and I-5 and is held by four mechanisms. But it departs from the spec (N-1 below).
- **Silk rule.** It does what G312 needs. It fires at error, measured independently above. Its condition depends on
  MH1-MH4 being the board's only NPTH pads, and the test holds that.
- **2070ff88.** It is right as far as it goes:
  - a declared `customRules` must be `<basename>.kicad_dru` beside the board, because KiCad reads no other;
  - it is bound like the four files;
  - a board declaring none is unaffected, and the box version's own .kicad_dru stays undeclared, which is the box's
    status before this commit.
- For Task 10, not a finding against this round: stageCandidate's copy list (plan Task 10) names "criteria files".
  The .kicad_dru must be among them, or a staged candidate's DRC runs without it. verifyApproval would catch a missing
  row, but not a missing file beside the staged board. The run's input set names kicad-dru, which the drafter says
  binds it.

New findings
------------

**N-1 (Important): placement-rules.json usb_receptacle; floorplan-intent.json must_lock and block usb_receptacle;
decisions.md CR-BENCH-USB-RECEPTACLE. J19 as a locked anchor departs from the owner-approved spec.**
- The spec's "The layout" says: *"No panel anchors. The engine places every part except the Seed socket pair, whose
  single pose the layout step chooses and locks first."* J19 is now a second pre-placed part.
- Its position, 17 mm below the Seed's centre line, was chosen by the drafter. It is recorded only as a "drafter's
  reading for the controller".
- The owner would see it in the render's legend ("USB-C socket J19 (locked, ...)"). But a verdict on a drawing whose
  message may carry only the question is not his acceptance of a spec change.
- Consequence: the criteria approval would silently amend the approved spec.
- What would settle it:
  - the controller rules on the anchor and its position, with the cost if wrong;
  - the departure from "The layout" is recorded as such;
  - it is put to the owner in words, separately from the render (as R17 does for the G327 flags).
- The alternative that keeps to the spec would need a plug-volume check that follows J19's final pose. No such check
  exists, so the anchor is the cheaper route, but it is the owner's to accept.

**N-2 (Important, part of I-4): floorplan-intent.json envelope.size_bounds_mm.width.min 236.9; why_these_widths;
renders/intent.png subtitle; outline-size.ts provisionalDepth.**
- A packing-density assumption (65%) is now an owner-facing refusal, and the render tells the owner it is "the first
  depth these zones fit".
- Combined with fixed columns, a too-small column makes every size fail, and a too-large one is never discovered.
- The committed board was also regenerated at 240 x 108 on this basis.
- Settled by the change under "The floor" above.

**Minor**
- **n-1:** the washer-silk test does not assert severity "error" (I-6 above).
- **n-2:** no test passes a turned junction through the engine's writer (area 2 above).
- **n-3:** J19's silkscreen reaches past the board edge (`silk_edge_clearance`, at warning). The DRC policy lets it
  through, and the fab will clip it. It should be said to the owner, not left to the warning list.
- **n-4:** R13's entry in decisions.md is headed "Controller ruling", but its widths (112, 66, 74) and the 65% are the
  drafter's. The entry says so in its body. The heading should not make the widths read as ruled.

Verdict (re-review 1)
---------------------
C-1, I-1, I-2, I-3, I-5 and I-6 are addressed. I-4 is not, and N-1 and N-2 are new Important findings. The criteria
are not ready for the owner until I-4/N-2 is resolved by a floor that rests on re-derivable conditions, and N-1 is
ruled and put to the owner as a spec departure.

Re-review 2
===========

Range reviewed: 9f999be9..94313a45, one commit. I read:
- the drafter's "Fix round 2" section, and R13 as reworded, R18 and R19 in decisions.md;
- circuits/h7-seed-bench/layout/zone-fit.ts and its test;
- the intent, rules and policy diffs;
- both renders.

Nothing in the repository was edited. My scratch script is floor.ts in the session scratchpad; it imports zone-fit.ts
and recomputes its figures.

What I ran
----------
- 11 suites: **81 pass, 0 fail.** They are zone-fit, bench-intent, bench-drc-rules, bench-geometry and bench-usb;
  zone-bounds; mechanical-profile (the box golden); orientation; approval-custom-rules; layout-checks-profile; and
  resolve-intent-zones.
- The zone-fit test prints the width floor and the first-fit depth:
  - "width floor: grown area 143.42 mm, south edge run 93.08 mm, north edge run 71.74 mm"
  - "first fit: 148.3 mm deep (binding: rear_io: ... need 1952.2 mm2 and the zone holds 1951.7)"
- My recomputation through the module agrees:
  - top-face grown courtyard area 15,489.3 mm2; 15,489.3 / 108 = 143.42;
  - either-face grown area 1,905.2 mm2;
  - first fit 148.3, binding rear_io.

Does zone-fit.ts compute what it claims?
----------------------------------------
- **grownArea.** For a convex courtyard it uses area + perimeter x r + pi r^2. That is the exact area of a convex shape
  grown by r, and the test checks it on a rectangle.
  - For a non-convex courtyard (the seven stepped ones) it uses (sqrt(A) + r sqrt(pi))^2. By the Brunn-Minkowski
    inequality this is never more than the true grown area, for any compact shape. So **for the stepped courtyards it
    never overstates.**
  - The convexity test looks at the turn direction at each vertex and skips collinear ones. That is right for simple
    rings.
  - A round courtyard reaches it as pcbnew's polygon (footprint-bodies.py, GetCourtyard). Any polygonisation error is
    a few micrometres.
- **Why grown courtyards may be summed.** G315's 2 mm between courtyards on one face makes the 1 mm-grown shapes
  disjoint on that face. Only the top face's parts are summed against the top face, and all parts against both faces.
  The 2 mm is enforced on every pair by the placer and the .kicad_dru, so the disjointness argument holds.
- **The wire-pad edge run.** The courtyards' along-edge extents at the required 270, with 2 mm gaps, plus a corner
  reserve of 5.0 + 3.45 + 2.0 at each end. It is necessary:
  - a wire-pad group sits at most 1.5 mm in from its edge;
  - so its courtyard band crosses the corner hole's courtyard circle at, or within 0.2 mm of, the circle's centre line;
  - so it must stand off the full 3.45 + 2.0 from the hole.
  - The worst case (a 4.32 mm-deep group at 0.5 mm setback) overstates by about 0.003 mm. That is immaterial.
- **The zone test** passes a zone when need <= (w + 3)(h + 3). That is the zone grown by its 0.5 mm tolerance and the
  1 mm growth, which is generous, so it stays a necessary condition. The edge room inside a zone is a0 - 0.5 to
  a1 + 0.5, also generous. **firstFitDepth is a necessary condition and does not overstate.**
- **widthFloor's area term overstates. See N-3.** It divides the grown top-face area by 108, the board's own height.
  - The grown shapes may reach past the outline. The legality check keeps a courtyard 0.5 mm inside the outline, and
    growing it by 1 mm takes it 0.5 mm past.
  - So the room the grown shapes share is (W + 1)(108 + 1), not W x 108.
  - J19's overhang, and J1's and J2's 0.341 mm, add a little more room.
  - The necessary bound is therefore W >= 15,489.3 / 109 - 1 = **141.10 mm**, slightly less with the three budgeted
    overhangs. **The declared 143.42 overstates by about 2.3 mm.**

Is the first-fit depth reported, and does anything present an underived floor?
------------------------------------------------------------------------------
- Yes, it is reported. The zone-fit test computes firstFitDepth from the committed board on every run and prints it.
  It asserts:
  - that the intent meets every condition at that depth and fails at 0.1 mm less;
  - that OUTLINE_SIZE (150) is the first 5 mm step at or above it;
  - that width.min equals widthFloor().value.
- The intent test walks 80 to 406.4 mm.
- No 65% figure, 112/66/74 width or 236.9 survives in the criteria. INTENT_WIDTH_MIN and provisionalDepth are deleted.
- One owner-facing sentence claims more than the computation shows (n-6). The intent render's subtitle says the
  search starts "at 148.3 mm, the first depth at which every zone can hold its parts 2 mm apart (computed from the
  parts)". 148.3 mm is where the zones first stop being too small, which is necessary but not sufficient. Something
  like "the first depth at which no zone is too small for its parts at 2 mm" says only what was computed.

Verdicts
--------

**I-4: ADDRESSED.**
- The area columns are fractions: 0.406 / 0.337 / 0.257. Each is that column's need (60.08, 49.88 and 38.10 mm) over
  their sum, so they all reach their need at about the same depth and all grow with the board. I checked the
  boundaries in the intent: 0.406 and 0.743 in both rows. codec_pads and codec_path both start at 0.406.
- Edge distances in mm remain only for the Seed, seed_side and the rows.
- Nothing fixes a column's width any more.
- The controls zone's wire-pad run no longer sets the depth: rear_io's area binds at 148.3.

**N-1: ADDRESSED as a procedure.**
- R19 records J19's anchor as a controller ruling. It names the spec sentence it departs from and the cost if wrong,
  and says the owner will be asked separately with usb-receptacle.png.
- The intent's usb_receptacle note and placement-rules.json usb_receptacle.spec_departure say the same in the criteria
  themselves.
- It is not settled until he answers. See "Ready?" below on the order.

**N-2: ADDRESSED.**
- The fill assumption is gone. width.min now rests on a re-derived bound, the grown area, as I asked in re-review 1.
- The derivation over-counts slightly, which is N-3.
- The render quotes the first-fit depth from the same function, with the wording caveat n-6.

**n-1: ADDRESSED.**
- washerFindings now returns "<severity>: <description>", and the test asserts that every finding is at error.
- That agrees with my own kicad-cli run in re-review 1.

New findings
------------

**N-3 (Important; a one-line fix): circuits/h7-seed-bench/layout/zone-fit.ts widthFloor, and floorplan-intent.json
envelope.size_bounds_mm.width.min 143.42. The declared floor is presented as a necessary condition and overstates it by
about 2.3 mm.**
- The area term is grown-area / 108. A courtyard may lie 0.5 mm inside the outline, so its 1 mm-grown shape reaches
  0.5 mm past it. The grown shapes share (W + 1)(H + 1), so the bound is grown-area / (H + 1) - 1 = 141.10 mm (a little
  less still with J1, J2 and J19's budgeted overhangs).
- The either-face term needs the same correction. It does not bind here.
- Consequence today: none on the 5 mm grid. 140 is refused under either figure, and the search starts at 150.
- But the approved file would refuse any outline between about 141.1 and 143.42 mm on a claim of necessity that is
  false. That is the failure the coordinator asked me to rule out.
- Fix: room = (W + 2 x 0.5)(H + 2 x 0.5) for the grown shapes, with the 0.5 read from the board's edge clearance
  rather than typed. Then re-derive width.min. A test that the bound does not exceed the corrected formula would hold
  it.

**Minor**
- **n-6:** the intent render's subtitle says every zone "can hold its parts" at 148.3 mm. The computation shows only
  that no zone is too small there. Owner-facing, so it is worth the reword above.
- **n-7:** in the 150 mm panel of intent.png, codec_pads is about 7.6 mm wide (0.406 x 150 = 60.9 mm to 150 - 81.5 =
  68.5 mm). Its label runs past the zone's right-hand line into seed_side. The drafter reports the same. In the
  406.4 mm panel the label sits inside its zone.

The renders, described
----------------------
- **intent.png, two panels.**
  - 150 x 108: three rows. The middle row holds the expression zone, the narrow codec-test-pad zone, the Seed test-pad
    zone and the Seed with its socket strips. The underside codec zone is drawn dashed under the inner columns.
  - J19 is a filled purple rectangle straddling the rear edge in the MIDI-and-USB zone. The two dashed plug spaces sit
    past the rear edge, one in front of the Seed and one in front of J19, with a gap between them.
  - The same zones are drawn again at 406.4 x 108, with the columns widened in proportion.
- **usb-receptacle.png.**
  - It shows the rear edge at large scale: the edge line, the two rear mounting holes with their washers, the Seed and
    its two strips, and the Seed's debug-cable space.
  - J19 is drawn straddling the edge, labelled "fixed in place, its opening at the rear edge, facing out", with its
    own plug space past the edge.
  - A dimension marks "17.0 mm between the two plugs' centres".
  - A footnote says the plug spaces are the largest straight USB-C plug the specification allows.

Ready for the owner?
--------------------
**Not yet, but close.** One Important finding is open: N-3, a one-line formula fix with a re-derived width.min. The
render subtitle (n-6) should be reworded in the same change. With those two done, I judge the four criteria files and
the .kicad_dru ready to go to the owner, on two conditions of order:
1. **Ask about R19 (J19 locked, a spec departure) before the criteria verdict, or in the same sitting.** If he
   declines, the intent (must_lock, the usb_receptacle block), placement-rules.json (usb_receptacle and orientations)
   and the layout data change. An approval recorded first would bind sha256s that then change.
2. **Ask about R17 (the G327 routing flags) before APPROVAL.md is written.** If he declines, the flags are struck from
   placement-policy.json and its sha256 changes.

What the owner should know, in plain words, beyond the render:
- **Board depth.** The board will be at least about 148 mm deep behind the panel. That is the smallest depth at which
  no zone is too small for its parts at his 2 mm spacing, and it is not a promise that it fits there. The size search
  tries 150 mm first and goes up in 5 mm steps to 406.4 mm. At 108 mm tall, the board is over the 100 x 100 mm price
  break whatever the depth.
- **The rear USB socket (J19)** is fixed in place before the automatic placement, 17 mm below the Seed's own USB
  socket. That differs from the design he approved, which said only the Seed's sockets are fixed. He is asked
  separately.
- **Wire-pad labels** are turned to read from the panel edge. Placement clears KiCad's "keep text upright" setting on
  them to do it, and a check fails any board where they read another way.
- **The two power-entry regulators' capacitors** (C1-C4) are kept only inside the power corner, not within a set
  distance of their regulators. The placement engine does not count a three-leg regulator as a chip it can measure to.
- **The four ground loops** sit one per quadrant (R16), not all by the power entry.
- **J19's silkscreen reaches past the board edge.** KiCad warns about it, the checks allow warnings, and the board
  maker trims it off.
- **The routing-program flags** copied from the box version (R17) need his yes for this board.
- **Things not covered by these criteria:**
  - no standoff height is set to clear the parts under the board (up to 6.1 mm);
  - the panel edge is named but not checked against the 108 mm side;
  - the junction footprint library still sets keep-upright, and only the placement run clears it.

Re-review 3
===========

Range reviewed: 94313a45..79444c78, one commit. I read:
- the drafter's "Fix round 3" section;
- the diffs of zone-fit.ts, its test, the intent, the intent test, decisions.md (R18) and the render script;
- the regenerated intent.png.

Nothing in the repository was edited. My scratch script is floor3.ts in the session scratchpad. It recomputes the
overhang credit independently: it takes the anchors' courtyards from the committed board through board-bodies.ts and
computes the exact area of each grown rectangle beyond the shared room by hand.

What I ran
----------
- 7 suites: **51 pass, 0 fail.** They are zone-fit, bench-intent, bench-geometry, zone-bounds, mechanical-profile (the
  box golden), bench-usb and bench-drc-rules.
- The zone-fit test prints "grown area 140.62 mm, south edge run 93.08, north edge run 71.74" and "first fit: 148.3 mm
  (binding: rear_io)".
- The intent declares width.min 140.61, which is 140.6156 rounded down.

My independent figures on the committed 150 mm board (shared room [-0.5, 150.5] x [-0.5, 108.5]):

| anchor | courtyard past the east edge | grown shape outside the room, exact | the module's bounding-box credit |
| --- | --- | --- | --- |
| J1 | 0.336 | 4.195 mm2 | 4.623 mm2 |
| J2 | 0.336 | 4.195 mm2 | 4.623 mm2 |
| J19 | 3.005 | 38.513 mm2 | 43.953 mm2 |

- Top-face grown area: 15,489.30 mm2.
- With no credit, the bound is 141.104 mm (my re-review 2 figure).
- With the bounding-box credit of 53.20 mm2, it is 140.616 mm, matching the module.
- With the exact credit of 46.90 mm2, it would be about 140.674 mm.

Does the overhang credit keep 140.61 a necessary bound that never overstates?
-----------------------------------------------------------------------------
**Yes.** Four things together make it hold.

1. **The direction is safe.**
   - Each anchor's grown shape lies inside its grown bounding box, so the bounding box's area outside the room is at
     least the shape's own outside area.
   - So the credit subtracts at least the true amount, the need is understated, and the bound can only come out lower
     than the exact one.
   - Measured: the module's 140.616 is about 0.06 mm under the exact-credit 140.674. Rounding down to 140.61 adds a
     little more margin.
2. **Only the three anchors may leave the room.**
   - The legality budget's oob_count of 3 is consumed exactly by J1, J2 and J19 (R14). Every other courtyard must stay
     inside the usable area, the outline inset by 0.5.
   - So every other grown shape is within [-0.5, W + 0.5] x [-0.5, H + 0.5], which is the room the formula uses.
   - The 0.5 is read from the .kicad_pro's min_copper_edge_clearance, not typed in.
3. **It is the same at every size.**
   - J1 is at (width - 1.429, height / 2 - ...) by seedPose. J2 follows from J1, and J19 follows from J1 by
     usbReceptaclePose.
   - So all three stand a fixed distance in from the east edge, at a y that depends only on the fixed 108 mm height.
   - Their overhang past [-g, W + g] is therefore the same at every candidate width. Measuring it once on the committed
     board is exact for every size. This is the drafter's argument, and I confirmed it against the pose functions.
4. **It cannot overstate even if the board width it is handed is wrong.**
   - widthFloor takes boardWidth from OUTLINE_SIZE, not from the board's own Edge.Cuts.
   - A width smaller than the committed board's would only raise the credit, lowering the bound.
   - A larger one would shrink the credit toward zero. The worst a mismatched width can do is drop the credit
     entirely, giving the no-credit 141.10. That overstates the exact-credit bound by about 0.43 mm.
   - It cannot happen while OUTLINE_SIZE and the committed board agree, and the geometry is written from OUTLINE_SIZE.
     The anchors on the committed board sit where a 150 mm width puts them: J1's courtyard ends at x 150.336.
   - Minor (n-8): reading the width from the board's own Edge.Cuts inside widthFloor would remove even that dependency.

Verdicts
--------

**N-3: ADDRESSED.**
- The room is (W + 2g)(H + 2g), with g = 1 - edge clearance = 0.5, and the clearance is read from the project file.
- The anchors' overhang credit only lowers the bound.
- The figure is rounded down.
- width.min is 140.61 in the intent and in R18, and the test holds it equal to widthFloor().value.
- The new test asserts that the corrected bound is below the uncorrected one, and that the declared figure is the
  bound rounded down by less than 0.01.

**n-6: ADDRESSED.** The 150 mm panel's subtitle now reads "starting at 148.3 mm, the first depth at which no zone is
too small for the area its parts need 2 mm apart (computed from the parts; necessary, not a guarantee they fit)".

**n-7: ADDRESSED.** In the 150 mm panel the codec-test-pad label now runs upward inside its own narrow zone, left of
the line that bounds the Seed-test-pad zone. In the 406.4 mm panel it sits inside its zone as before.

New findings
------------
No new Critical or Important finding.

Minor:
- **n-8:** widthFloor's boardWidth comes from OUTLINE_SIZE, not from the board's own Edge.Cuts (see point 4 above).
  This is harmless while the two agree.

Final position
--------------
Assume the owner's answers on R19 (J19 locked as an anchor, a departure from the spec) and on R17 (the G327 routing
flags) leave the files as they stand. Then, **in my judgement, the four criteria files (floorplan-intent.json,
placement-rules.json, placement-policy.json, route-fab-floor.txt) and h7-seed-bench.kicad_dru are ready to go to the
owner for approval.**
- Every finding from the review and from re-reviews 1 and 2 at Critical or Important is addressed.
- The open Minors are each stated in the files or in this review, and none changes what a candidate is judged by.

The order still matters. Put R19 and R17 to him before APPROVAL.md is written, because a "no" to either changes
sha256s it would bind. The plain-words list at the end of re-review 2 is what he should hear beside the render. Its
depth figure stands at about 148 mm, as a minimum that is not a promise. The only change is that the declared floor
under it is now 140.61 mm, not 143.42.
