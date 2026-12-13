Task 10 diagnosis: why the bench board fails at 405 x 108 (h7 Seed bench board)

Scope: read-only diagnosis. Nothing in the repository was edited, committed or pushed; no layout or size search was
started; .tools/krt was not modified; the approved criteria, docs/known-gaps.md and the box version were only read.
Scratch scripts and experiments are under
/private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/diag405/
(grade_tab.py, decap_notes.py, reduced.py, route_tab.py, drc_tab.py: log tallies; poses.py, pads.py, zone_area.py:
pcbnew measures, run with KiCad's python; routetest/: two router experiments on COPIES of run 1's boards, one router
process at a time, run with -B).

Labels: MEASURED = I ran it and quote the figure; READ = I read the code or file at the cited line; INFERRED = a
conclusion I did not test.

Runs: size-search/405x108/runs/1-4, all complete. All four failed with 0 unseated parts, legality inside its budget.

=====================================================================================================================
SUMMARY
=====================================================================================================================

| Failure | Count | Structural or size-dependent | Cause in one line |
| --- | --- | --- | --- |
| decap_distance | 31-32 | structural | the seeder seats one cap per supply pin (the second cap of each hf/bulk pair goes to the board centre), seats the rest after the zone pack has filled round the ICs, and seats regulator caps by a pin the grader does not count |
| zone_containment | 8-9 | structural (J31: size-dependent) | 5-6 are the surplus decaps at the board centre; J27, J30, J31 are spread along their edge with no reference to their zone, and the polish re-seat reaches only 30 mm |
| edge_connector | 1 (J35, 11.50 mm) | structural | stage 1 puts J35 at 5/6 of the west edge, and the re-seat moves it into its zone by nearest pose, off the edge |
| zone_exclusive | 0-1 (R119, seed 3) | seed-dependent, size-independent | the seeder lets a part stand 0.5 past its own zone and knows nothing of exclusive zones |
| legality | passes | - | oob 3 / 5.192 against a budget of 3 / 5.3: J1, J2, J19 only |
| drc-routed errors | 41-63 | size-dependent, worse as the board grows | every error is courtyards_overlap (2 mm rule): 17-23 parts per seed seated at reduced clearance because the zone search window is a fixed 60 mm |
| routing (unconnected 21-25, engine-connected, kept-parts) | 12-18 open pad pairs | structural | fine-pitch codec pads cannot escape on the 0.1 mm main grid; the fine-grid rescue runs after the board is congested |
| schematic-parity "refused" | 199 excused | not structural by itself | KiCad's 199 cap triggers R44, which passes only when model-parity-drc passes, and that fails on the same DRC as drc-routed |

=====================================================================================================================
Q1. decap_distance
=====================================================================================================================

WHICH CAPS, WHICH ICS, HOW FAR (MEASURED, grade_tab.py over the four final-grade.log files)

- 32, 32, 31 and 31 findings. All 34 bound caps (floorplan-intent.json decaps, exempt list leaves 34) except the regulator
  caps C3 and C4 fail in at least one seed. 9 (cap, IC) pairs fail in all four seeds and 61 pairs appear in the union.
  The CAP set is nearly the same every seed; the IC it is graded against is not. For example, C38 is graded against U10
  in seeds 1 and 3 and against U13 in seeds 2 and 4.
- The distances fall into two groups:
  - 10.6 to 32.1 mm, from the cap to an IC in its own block. These are caps the seeder seated as decaps (see below).
  - 56 to 97 mm, always graded against U16. These are caps that were never seated as decaps.
- READ the grader (.tools/krt/py_placer/placement/floorplan.py:947-973, groups.py:206-278). Its "the IC it decouples"
  is the nearest part with 4 or more non-collinear pads that carries the cap's rail, measured on the final board. A cap
  left near the board centre therefore names U16, the nearest VA_PROTO IC to (202.5, 54). The IC name is a consequence
  of where the cap landed. The rule is not naming the wrong IC.

DOES THE PLACER KNOW THE RULE? Partly.

- READ: the seeder does read intent.decaps:
  - seeder.py:1121-1127: the scope is 2-pin C parts not on the exempt list.
  - seeder.py:1168-1275 (stage 2.5) seats each in-scope cap at a supply pin of a placed U-prefixed part.
  - It reads `max_distance_mm` only to test it is not None (seeder.py:1123). It never compares a landing against 10 mm.
  - The only record is the note "decap for <IC> pad(s) near (...) landed N mm".
- READ: the polish (quench.py) has no decap term. "decap" appears there only in comments (quench.py:19, :540).

WHY IT MISSES AT 405: three mechanisms, all measured from the logs

(a) One cap per supply pin. This sends 8 caps per seed to the board centre.

- MEASURED, decap_notes.py: in every seed exactly 8 failing caps have no "decap for" note, and in every case it is
  one cap of an hf/bulk pair whose partner was seated:
  - seed 1: C19, C21, C31, C33, C7, C71, C41, C59
  - seed 2: C19, C20, C31, C34, C5, C71, C40, C57
  - seed 3: C19, C22, C32, C33, C7, C70, C41, C59
  - seed 4: C20, C21, C31, C34, C8, C70, C41, C57
- The pairs come from circuits/h7-seed-bench/designators.ts:21-77:
  - power_c_vmid_hf/bulk C7/C8 (U3)
  - audio_in_c_uin_hf/bulk C19/C20 (U4) and c_ulvl C21/C22 (U5)
  - audio_out C31/C32 (U6) and C33/C34 (U7)
  - codec_c_vcom C40/C41 (U8 pin 21)
  - diff_c_uout C70/C71 (U16)
- READ seeder.py:1255-1273:
  - Pass 2 clusters a rail's remaining pins and then runs `for cluster, ref in zip(clusters, list(caps_r))`, so each
    pin cluster takes exactly one cap.
  - The comment at :1274: "caps no pin wanted, fall through to the generic stage".
  - A dual op-amp has one VA_PROTO pin and two caps, so one of the two is left over.
- READ seeder.py:1277-1300 and :871-905. Stage 3 targets `_partner_centroid` and drops nets owned by more than
  max_fanout=20 parts. If nothing is left it targets the board centre.
- MEASURED with poses.py on run 1's board: VA_PROTO is on 24 footprints and GND on 147, so both nets are dropped and
  the target is the centre (202.5, 54).
- MEASURED, run 1 final: C19 (196.3, 52.9), C21 (206.5, 49.8), C31 (205.0, 58.7), C33 (197.8, 47.9), C7 (197.2, 60.6),
  C71 (204.8, 54.5). All are within 6 mm of the board centre and 75-97 mm from any IC.
- These are also 5-6 of the zone_containment findings (Q2).

(b) Seated caps land 10.8-34.6 mm from their pin.

- MEASURED from the "landed" notes, every seed:
  - 23-24 caps are seated as decaps.
  - Only C3, C4 (U1, ungraded), C85 (seed 4) and C86 (seeds 3-4) pass.
  - Landing distances run 10.8 to 34.6 mm.
  - Graded distances track them, which shows the polish neither causes the miss nor repairs it.
- READ order of stages:
  - Stage 2 (seeder.py:1129-1166) packs every zone's non-decap members radially from the zone centre at 2.0 mm, and
    the ICs go first because `_order` sorts by pin count, descending (seeder.py:982-984).
  - Stage 2.5 runs only after that and asks `_try_place` for the nearest legal pose to the pin.
  - `_try_place` searches a ±30 mm square (SEARCH_RADIUS_MM 30, seeder.py:53).
- INFERRED, not measured on a pre-polish board: the ring round each IC is already occupied by the block's resistors
  and other parts at 2 mm, so the nearest free pose is 11-35 mm away. Nothing in the seeder checks the landing against
  the 10 mm limit.

(c) Regulator pins that the grader does not count.

- READ seeder.py:1193: stage 2.5 takes pins from any placed part whose ref starts with 'U', so U1 and U2 (3-pad
  regulators) are pin owners.
- READ groups.py:240-243: the grader counts as an IC only a part with 4 or more non-collinear pads, so U1 and U2 are
  not ICs to it. floorplan-intent.json context.decap_rule says the same.
- MEASURED: C5 or C7 is seated "for U2" in every seed and is then graded against U3:
  - seed 1: C5, 28.55 mm
  - seed 2: C7, 20.35 mm
  - seed 3: C5, 23.68 mm
  - seed 4: C7, 24.07 mm

What it is NOT

- Not zone assignment. READ floorplan-intent.json blocks: every bound cap is in the same block as the IC it serves:
  - input_path: C19-C22 with U4, U5
  - output_path: C31-C34 with U6, U7
  - power: C5, C7, C8 with U2, U3
  - codec_path: C36-C47, C56-C60, C70, C71 with U8-U16
  - rear_io: C85, C86 with U18, U19
- Not a fixed IC far from its zone. No IC is locked; must_lock is J1, J2 and J19 only.
- Not the rule naming the wrong pad. The rule measures the cap centroid to the IC's bounding box.

Conflicts, stated

- Criterion A: floorplan-intent.json decaps.max_distance_mm 10.0 over 34 bound caps, which include two caps per supply
  pin on U3, U4, U5, U6, U7, U16 and on U8's VCOM pin.
  vs mechanism B: seeder.py:1270 `zip(clusters, caps_r)`, one cap per pin cluster, with the surplus sent to
  seeder.py:1300 `_partner_centroid(...) or center` with max_fanout 20 (seeder.py:871). The surplus caps land
  56-97 mm away.
- Criterion A vs mechanism C: seeder.py:1129-1166 packs the zone before stage 2.5 seats the decaps (:1168), with no
  check of the landing against the limit. Seated caps land 10.8-34.6 mm away.
- Criterion A (as the context's "engine counts only 4+-pad parts" cut) vs mechanism D: seeder.py:1193 uses any 'U'
  part's pins. C5 and C7 are seated by U2 and graded against U3.

Size: structural, INFERRED. None of the three mechanisms depends on width. The pack and search window are a fixed
±30 mm, the pairing rule is fixed, and the stage-3 target is the board centre at any width. Only 405 runs are on disk;
the 150/155 runs this task's earlier report covered have been replaced.

=====================================================================================================================
Q2. zone_containment and zone_exclusive
=====================================================================================================================

zone_containment: 8, 9, 8 and 8 findings. MEASURED, grade_tab.py.

(i) The surplus decaps of Q1(a) at the board centre: 5-6 per seed.

- C19, C20, C21, C22 are input_path members and sit 34-48 mm past its east edge.
- C31, C32, C33, C34 are output_path members and sit 37-50 mm past its east edge.
- C5, C7, C8 are power members and sit 91-109 mm past its west edge.
- TP10 in seed 2: its log has "TP10: no legal pose inside zone 'input_path'", then it went to stage 3.

(ii) J27, J30 and J31, at the same distances in every seed: 92.82, 115.96 and 58.11 mm past the west edge of
controls_north / controls_south.

- MEASURED, poses.py, seeds 1-4, identical poses:
  - J27 at (81.00, 2.27)
  - J30 at (57.86, 101.95)
  - J31 at (115.71, 101.95)
  - controls_north and controls_south start at x 164.43 (0.406 of 405).
- READ seeder.py:1012-1060 (stage 1). Each edge's declared connectors are sorted by ref and placed at fraction
  (k+1)/(n+1) along the edge (:1025). The part's zone is never consulted, and stage 1 runs no legality gate.
  - North edge (J27, J28, J29, J33): 0.2, 0.4, 0.6, 0.8, so J27 is at x 81.
  - South edge (J30, J31, J32, J34, J36, J37): k/7, so J30 at 57.86, J31 at 115.71, J32 at 173.57, J34 at 231.43,
    J36 at 289.29, J37 at 347.14.
  - These match the measured poses exactly: J32, J34 and J37 were never moved.
- READ place_seed.py:458-497, the post-polish re-seat. It re-seats each zone_containment violator with
  `seeder._try_place` targeted at its SEEDED pose and constrained to its zone, inside the ±30 mm window.
  - MEASURED, "polish walked ... re-seated" lines: J22, J25, J28, J33 and J36 are re-seated every seed.
  - J28 has to move ~12 mm, J33 26 mm and J36 18 mm.
  - J27 needs ~93 mm, J30 ~116 mm and J31 ~58 mm: no in-zone pose within 30 mm, so they stay.
  - The "polish walked" wording is misleading. The junctions are locked for the polish (place_seed.py:431-440), so
    stage 1 put them out of zone, not the polish.
- Size, INFERRED arithmetic. The stage-1 fractions and the zone bounds both scale with width.
  - J27 (0.2 vs 0.406) and J30 (0.143 vs 0.406) need a move of more than 30 mm at every width in 140.61..406.4:
    structural.
  - J31 (0.286) needs about 0.12·W + 9 mm, which is under 30 mm only below W ≈ 175: size-dependent.

zone_exclusive: 1 finding, seed 3 only. "R119 (not a member of 'seed') intrudes 1.23mm2".

- MEASURED, poses.py, run 3: R119's courtyard reaches x 353.94 (pcbnew bbox) against the seed zone's west bound of
  353.5. That is about 0.4 mm over its 3.04 mm height, which is 1.23 mm².
- READ:
  - The seeder's zone gate lets a courtyard stand `tol` past its own zone (seeder.py:133-140), and the default is
    DEFAULT_ZONE_TOLERANCE_MM 0.5 (floorplan.py:60). So R119 is "in" seed_side.
  - zone_exclusive (floorplan.py:806-828) has no tolerance at all.
  - "exclusive" appears nowhere in seeder.py, quench.py or pose_score.py, so nothing in placement keeps out of
    another block's exclusive zone.
  - The re-seat acts only on zone_containment (place_seed.py:467).
- In seeds 2 and 4, R118 and R119 were re-seated for containment and landed clear.
- Seed-dependent, and independent of size: the seed and seed_side zones are fixed mm from the east edge.

=====================================================================================================================
Q3. edge_connector: J35, 11.50 mm, every seed
=====================================================================================================================

MEASURED, poses.py, seeds 1-4, identical:
- J35 at (20.89, 60.00), courtyard 11.47..24.02 x 58.20..63.58 (pcbnew bbox). The grade reports 11.50 to the outline.
- J25 at (5.81, 65.00), courtyard 1.48..8.94 x 63.20..67.58.

Cause (READ, with the arithmetic checked against the measured poses):

1. Stage 1 (seeder.py:1025) spreads the five west-edge junctions in ref order (J23, J24, J25, J26, J35) at 1/6..5/6
   of 108 mm: y 18, 36, 54, 72, 90.
   - MEASURED: J23 is at y 18, J24 at 36 and J26 at 72, unmoved.
   - J35 lands at y 90, which is in output_path's rows. Its zone, centre_west, is y 44.5..63.5.
   - J25 lands at y 54, which is in centre_west, not its output_path.
2. The post-polish re-seat (place_seed.py:458-497) moves both by `_try_place`, nearest to the seeded pose, inside the
   zone.
   - For J25 that is the nearest output_path pose: y 65, still on the edge (1.48 mm).
   - For J35, the nearest centre_west pose to (~4.8, 90) is at the zone's south bound: y 60, with the courtyard to
     63.58.
   - There J25's courtyard (from y 63.20) overlaps it in y, so the 2 mm clearance pushes J35 east of J25 to x 20.89.
   - `_try_place` has no notion of the edge band, so nothing pulls J35 back to the edge.
3. The grade's band is courtyard-to-edge 0.5..1.5 mm (max_setback_mm 1.5). J35 is at 11.50.

Size: structural. The west edge is 108 mm at every candidate, so stage 1, the zone rows and the re-seat give the same
pose at every width. The earlier "J22-J37 all 2.00 mm" finding is gone at 405: the place-edge-margin patch (R31) is in
the engine commit, and every other junction is in band.

=====================================================================================================================
Q4. Routing
=====================================================================================================================

Which nets (MEASURED, route_tab.py from each route.log's merged JSON_SUMMARY_MIN):

- Open pad pairs per seed: 18, 18, 18, 12.
- Open in all four seeds: /VOUTL-, /VOUTR-, /XO_OUT, Net-(U15-NR/SS), Net-(U8-DOUT), Net-(U8-V_COM).
- Open in three: Net-(U15-FB), /VOUTL+, /VINR, Net-(U8-BCK1).
- Union: 24 nets.
- All but four belong to the board codec on the underside:
  - U8: TSSOP-28, 0.65 mm pitch.
  - U15: VSSOP-8, 0.65 mm pitch.
  - U12: SSOP-8.
  - U10: SG210 oscillator.
- The four exceptions are seed-specific nets at the Seed's sockets: /SEED_AUDIO_OUT_L on J1 pad 18 (seed 1), and
  /POS2, /EXPR_DETECT, /EXPR_TIP on J2 (seed 3). Those are pins under the Seed; I did not analyse them further.
- kept-parts names U8 16-19 times in every seed.

Pad geometry (MEASURED, pads.py, run 1):

| Part | Footprint | Pads | Pad-to-pad gap |
| --- | --- | --- | --- |
| U8 | TSSOP-28_4.4x9.7mm_P0.65mm | 1.475 x 0.4 | 0.25 |
| U15 | Texas_DGN0008D_VSSOP-8 | 1.45 x 0.5 | 0.15, at the floor of the G339 rule |
| U12 | SSOP-8 | 0.3 wide | 0.35 |

What the route log says (MEASURED, route.log, run 1):

- Every failing net is "boxed_in_static" with "no rippable blockers found".
- The main pass runs at "grid 0.1, clearance 0.25, track 0.3 mm". Typical: "backward cell (2871, 502) ... 6/8
  neighbors blocked ... Blocking obstacles: Net-(U8-MD/SDA/DEMP)(1 pad), Net-(U8-LRCK1)(1 pad)".
- The router treats U8 as a 14x2 "BGA" and warns "Under-pad: WARNING via 0.80mm is large for 0.65mm pitch". The
  via is the fab floor's 0.8/0.4.
- Terminal escalation goes to track 0.275 and then 0.25 (the floor's track_width) and is "unrecovered".
- min_clearance_used is 0.25 everywhere, so no net class or width rule is relaxed or violated.

Two router experiments (MEASURED, on copies, scratchpad diag405/routetest/):

1. Net-(U8-DOUT) alone, on run 1's placed board with and without the B.Cu GND pour (routetest/bare.log,
   poured.log).
   - The 0.1 mm main pass fails exactly as in the full run, with the same boxed-in cell.
   - The per-net rescue then routes it: "rescued a gap: grid 0.025, clearance 0.25, track 0.3 (4 segs, 1 vias)",
     "fully reconnected".
   - So the pad can be escaped at the approved floor. The 0.1 mm grid cannot do it, and the pour is not what blocks it.
2. The 24 codec nets routed FIRST, alone, on run 1's poured board (routetest/first.log).
   - 3 pad pairs stay open: Net-(U8-LRCK1), Net-(U8-MD/SDA/DEMP), Net-(U8-V_COM). The full run left 18.
   - The remaining three fail in terminal escalation at grid 0.1, each blocked by an adjacent U8 pin's pad or track.

Conclusion:

- MEASURED, the main cause is ordering. These pads cannot escape on the 0.1 mm main grid, so they are deferred to the
  fine-grid rescue. By then the rest of the board is routed round the codec, and the rescue's long searches find
  nothing; run 1's log shows "No route found after 687533 iterations" for U8-DOUT.
- INFERRED: the residue of about 3 is adjacent TSSOP pins competing at grid 0.1.
- Size: structural, INFERRED. The failure is local to the pad geometry and the codec cluster, and the codec_path pack
  is the same ±30 mm window at any width.

Is kept-parts a separate failure? No (MEASURED).

- Every kept-parts finding is "not joined by copper": 94, 98, 54 and 93 lines, each line a pad on a kept (not fitted)
  part (tools/pcb/kept-parts-check.ts).
- They are the same open nets seen per pad, plus a 3-pad B.Cu GND island (U8.8, U11.1, C56.2) in seeds 1, 2 and 4.
  That island is reported on each of 48 other B.Cu GND pads. U8 pad 8 is a GND pin in the boxed TSSOP row; /GND is
  in seeds 1 and 2's open pairs.
- engine-connected (check_connected.py) lists the same nets.
- The DRC's 21-25 unconnected items are the same pads.

=====================================================================================================================
DRC errors (drc-routed, drc-unrouted, model-parity-drc): 41-63
=====================================================================================================================

Not in the brief's list as a separate cause, but it is the bulk of drc-routed and decides Q5.

- MEASURED, drc_tab.py on runs 1 and 3 drc.json (the paths in run.json): every error is courtyards_overlap, 48 and 41.
  - That is KiCad's DRC with h7-seed-bench.kicad_dru carrying G315's 2 mm courtyard rule.
  - The grade cannot see it, because it grades legality at clearance 0.25 (overlap_area 0.0).
  - The footprints involved are almost all input_path, output_path and centre_west parts (C9-C35, R11-R46, TP10-TP23,
    D4/D6, RV1, U17, R113), plus J27, J30 and J31.
- MEASURED, reduced.py: each seed's place-seed.log has 17-23 "placed at reduced courtyard clearance 1 (or 0.02) (none
  at 2)". Every one is in input_path, output_path or centre_west.
- READ seeder.py:607-645. A zone-constrained `_try_place`:
  - searches only ±30 mm round its target;
  - skips the whole-board sweep when it has a constraint (:642);
  - drops the clearance 2.0 -> 1.0 -> 0.02 (:609) before it would look further.
- MEASURED, zone_area.py, run 1: courtyard area grown 1 mm a side against the 60 x 60 window clipped to each zone.

  | Zone | Fill of the window |
  | --- | --- |
  | input_path | 3120 / 2670 = 1.17 |
  | output_path | 3256 / 2670 = 1.22 |
  | centre_west | 1218 / 1140 = 1.07 |
  | every other zone | 0.62 or less, up to 0.75 |

  Exactly the three zones over 1.0 are the zones with reduced-clearance seats.
- Size: size-dependent, and it gets WORSE as the board grows (INFERRED arithmetic). The west column is 0.406·W wide.
  At W ≤ ~148 the window covers the whole zone; at 405 it covers 60 of 164 mm.

=====================================================================================================================
Q5. schematic-parity "refused"
=====================================================================================================================

READ tools/pcb/run-checks.ts:217-241 (R44, CR-SEED-PARITY-CAP), against run.json:

- KiCad's parity check stops at 199 findings per type (KICAD_PER_TYPE_CAP, :217).
- All 199 are excused by model parity. They are board-vs-model net-name pairings, for example "Net-(U1-OUT)" vs
  "power_3V3_PROTO" (parity-excused.txt), and 0 stand.
- Because a type came back at the cap, `applyParityCap` passes schematic-parity only if model-parity-drc passed on the
  same board (:236-241). Otherwise it marks it "refused ... judged by nothing (R44)".
- model-parity-drc fails on exactly the drc-routed figures: courtyards_overlap plus the unconnected items.

So it is not structurally refused. It is refused because model-parity-drc fails, and it would pass on a board whose
DRC is clean, provided model-parity-drc then passes (the "model" check already passes with no finding).

What is structural is the dependency. The excused net-name findings reach the 199 cap on every board, so R44 binds
schematic-parity to model-parity-drc on every run (INFERRED from the per-type count being exactly 199 in all four
seeds).

What makes it pass: fix the DRC causes (Q1-Q4 and the DRC section). No extra file is needed.

An optional alternative is to bring the board's net names into line with the model so the per-type count falls below
199. That would be repository tooling (board/schematic net naming), not a criterion. It is not needed and I did not
investigate it.

=====================================================================================================================
Q6. Options per failure (none recommended; criteria options flagged)
=====================================================================================================================

Key:
- ENGINE = a committed patch to the pinned engine under .tools/krt, carried like the three already in the engine
  commit, with the krt invocation record re-proved. No criterion touched.
- TOOLING = this repository's code (tools/pcb/...). No criterion touched.
- CRITERION = an approved file. It goes back to the owner.

decap_distance (structural)

| Option | Change | File / class | Criterion touched? |
| --- | --- | --- | --- |
| D1 | stage 2.5: let a pin cluster take every same-rail cap of the IC's own block; seat the hf cap nearest and the bulk next | ENGINE: seeder.py:1255-1275 | no |
| D2 | send a surplus decap-scope cap to its block's same-rail IC instead of `_partner_centroid or center` | ENGINE: seeder.py:1277-1300 | no |
| D3 | seat an IC's decaps before the rest of its zone is packed (IC, then its caps, then the others) | ENGINE: seeder.py:1129-1275 ordering | no |
| D4 | take stage-2.5 pin owners from the grader's own IC test (4+ non-collinear pads), so U1/U2 pins are not used for C5/C7 | ENGINE: seeder.py:1193 | no |
| D5 | a decap term in the polish | ENGINE: quench.py | no, but it is a new placement objective term, which the engine's own rules gate on A/B evidence |
| D6 | a second place_seed --repair pass, which policy allows | TOOLING: tools/pcb/run-layout.ts | no |
| D7 | exempt the bulk caps, raise max_distance_mm, or re-cut the rule | CRITERION: floorplan-intent.json | yes, goes to the owner |

D6 is INFERRED ineffective: repair re-seats a violator near its CURRENT pose inside its zone with a displacement
budget (seeder.py:1900-1945, the budget at :1934-1945). It does not move a cap to its IC.

zone_containment (structural; J31 size-dependent)

- For the surplus decaps: D1/D2/D3 above (ENGINE).
- Z1 (ENGINE, seeder.py:1012-1060): stage 1 takes each junction's along-edge position from its declared zone, as
  `_seat_edge` already does for repair (seeder.py:813-821, target = zone centre). No criterion.
- Z2 (TOOLING, tools/pcb/run-layout.ts): a place_seed --repair pass after the seed. --repair is in place.allowed.
  - Repair routes declared edge parts through `_seat_edge` with the zone centre as target (seeder.py:1840-1866).
  - INFERRED to fix J27, J30, J31 and J35. Untested.
  - Caution: `_seat_edge`'s conflict test is pad and hole only (seeder.py:839-853), not the 2 mm courtyard gap, so
    the DRC's courtyards_overlap must be re-measured after it.
  - No criterion.
- Z3 (ENGINE, place_seed.py:458-497): the post-polish re-seat uses `_seat_edge` (zone-centred) for declared edge parts
  instead of `_try_place`. No criterion.
- Z4 (CRITERION, floorplan-intent.json): change the zones or the edge declarations. Goes to the owner.

edge_connector J35 (structural)

- Z1, Z2 or Z3 above. Each places J35 on the west edge at centre_west's centre (y 54). No criterion.
- Z4 (CRITERION) as above. Goes to the owner.

zone_exclusive R119 (seed-dependent)

- E1 (ENGINE): the seeder's zone gate and the polish treat other blocks' exclusive zones as keep-outs for non-members
  (seeder.py:102-140, quench.py), or the re-seat also acts on zone_exclusive (place_seed.py:467). No criterion.
- E2 (CRITERION, floorplan-intent.json): a tolerance_mm of 0 on seed_side. Goes to the owner.
- A --repair pass is INFERRED ineffective here, because it uses the same 0.5 zone tolerance.
- Choosing another seed avoids it at 405; it is absent in 3 of 4.

courtyards_overlap in DRC (size-dependent, worse when larger)

- C1 (ENGINE, seeder.py:607-645): a zone-constrained `_try_place` widens its search to cover the whole constraint zone
  before it relaxes the clearance below 2.0. No criterion.
- C2: smaller outlines. INFERRED, at W ≤ ~150 the window covers the west column, though the earlier report measured
  many unseated parts there. No file.
- C3 (CRITERION, floorplan-intent.json): re-proportion the zones, giving the west column a fixed mm width. Goes to the
  owner.

routing (structural)

- R1 (TOOLING, tools/pcb/run-layout.ts / run-stage.ts): route in two passes with the allowed --nets. First the nets on
  U8/U15/U12/U10's fine-pitch pads, then --nets * on the result; route.py skips nets already routed ("Skipping 2
  already-routed net(s)" in route.log).
  - MEASURED in scratch: 18 open pad pairs became 3 on run 1's board for the first pass.
  - The full two-pass run is not tested. No criterion.
- R2 (CRITERION-ADJACENT, placement-policy.json route.allowed): add `--grid-step` for a finer main grid, scoped to the
  codec nets as the router's own hint suggests. It is aimed at the residue of 3.
  - G338 (docs/known-gaps.md) already gives the owner's permission to list routing-program options with reasons.
  - It still changes an approved file's sha256, so APPROVAL.md has to be re-bound.
- R3 (ENGINE, py_router): route fine-pitch escapes, or run the fine-grid rescue, before the main pass. No criterion.

kept-parts and engine-connected need nothing of their own: they are the routing failure seen per pad.

schematic-parity (dependent on DRC)

- Nothing of its own. It passes when drc-routed / model-parity-drc pass.
- Optional TOOLING: net naming, to get under KiCad's 199 cap. Not needed.

Options that touch no criterion: D1-D6, Z1-Z3, E1, C1, C2, R1, R3, and the schematic-parity tooling option.
Options that touch an approved file: D7, Z4, E2, C3, and R2 (pre-authorized in kind by G338, but still a change to
placement-policy.json and its APPROVAL.md binding).

=====================================================================================================================
Observations recorded, not diagnosed
=====================================================================================================================

- The re-seat note "polish walked X out of a declared zone" (place_seed.py:497) names junctions the polish never moved
  (they are locked for it, place_seed.py:431-440). Stage 1 put them out of zone. The note misattributes the cause.
- In the scratch router run on the bare placed board, route.py printed "In-run DRC floors (#650): lowered 1 value(s)
  in out.kicad_pro ... rules.min_hole_clearance: None -> 0.25 mm" although --no-fix-drc-settings was passed. This was
  in scratch only. The real runs' engine-project-fab-standard check passes, so I did not pursue it.
- The Seed-socket nets that are open in single seeds (/SEED_AUDIO_OUT_L on J1; /POS2, /EXPR_* on J2) were not
  analysed.
