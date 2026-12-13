Task 8 report: outline, mounting holes and the locked Seed pose

STATUS: DONE. Commit dd7b8ec4 "h7 Seed bench board: outline, mounting holes and the Seed pose locked", pushed (BASE 0c9dd02e).

FILES
- new circuits/h7-seed-bench/layout/board-geometry.ts: MOUNTING_HOLE_FOOTPRINT, MOUNTING_HOLE_INSET (5.0), benchGeometry(w, h),
  candidateInputs(w, h), CANDIDATE_INPUTS_FOR_SIZE = { bench: candidateInputs }, BOARD_GEOMETRY_SOURCE.bench.
- new circuits/h7-seed-bench/layout/outline-size.ts: EURORACK_PANEL_SIDE_MM 108, EURORACK_MAX_DEPTH_MM 406.4, DEPTH_STEP_MM 5,
  courtyardArea, outlineLowerBound (refuses past 406.4 by name), OUTLINE_SIZE = 90 x 108, source "provisional, for the criteria render: ...".
- new circuits/h7-seed-bench/layout/seed-pose.ts: seedPose(w, h) = J1 at (w - 1.429, h/2 - 7.649), 270, top. (A third file the
  brief did not list: seedPose is needed by both layout-data.ts and board-geometry.ts, and board-geometry.ts imports layout-data.ts.)
- new circuits/h7-seed-bench/footprints.pretty/MountingHole_3.2mm_M3.kicad_mod: KiCad's stock file byte for byte (sha256 b83ec844...,
  equal to /Applications/KiCad/.../MountingHole.pretty/MountingHole_3.2mm_M3.kicad_mod; a test holds it equal). Needed because the
  geometry writer takes board-only footprints only from a library in pcb-board.json's projectLibraries.
- circuits/h7-seed-bench/layout/layout-data.ts: LAYOUT_DATA_SOURCE.bench = benchLayoutData(seedPose(OUTLINE_SIZE)). Placed here, not in
  board-geometry.ts, to avoid an import cycle (TDZ on BENCH_FRAME); a test holds it equal to candidateInputs(OUTLINE_SIZE).layoutData.
  Header comment updated (the "until Task 8" text superseded).
- drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_pcb: make pcb-geometry run: outline 4-vertex rectangle, J1/J2 anchored and
  locked, 317 parts parked, 0 rule areas, 0 routed holes, 0 cut-outs, 4 board-only footprints. Second run byte-identical (sha256 42b1d258...).
- drafted/h7-seed-bench/h7-seed-bench/RECORD.md: board paragraph now says the geometry step was run and adds it to the re-populate recipe.
  replay.sh does not reference the .kicad_pcb; not affected.
- tests/circuits/h7-seed-bench-geometry.test.ts (new, 11 tests).
- tests/circuits/h7-seed-bench-board.test.ts: m-3 carry. The refs assertion now expects REFS + MH1-MH4 and checks those four are
  board-only with the hole fpid, each one unnumbered pad on no net; the heights assertion compares heights against non-board-only
  fpids (the height check reports holes as hardware and asks no height). Stale "no outline until Task 8" comment updated.
- docs/h7-seed-bench/decisions.md: CR-BENCH-SEED-POSE and CR-BENCH-MOUNTING, each "Controller ruling (the owner may override)" with cost.

RED: bun test tests/circuits/h7-seed-bench-geometry.test.ts -> "error: Cannot find module '../../circuits/h7-seed-bench/layout/board-geometry.ts'",
0 pass 1 fail 1 error. After implementation, before pcb-geometry: 9 pass, 1 fail (committed board test: J1/J2/MH not yet on the board).
After pcb-geometry, h7-seed-bench-board.test.ts failed exactly the two m-3 assertions (refs +4; heights list -1), then updated.
GREEN: geometry + board tests 19 pass 0 fail; geometry + isolation 16 pass 0 fail.

CHECKS
- bun run typecheck: clean.
- bun test (full, before one fix): 5016 pass, 17 fail, 5033 tests / 439 files. The 17th was new and mine:
  h7-seed-bench-isolation ("the import graph reaches circuits/h7-seed-prototype/footprint-library.ts") because the geometry test imported
  tests/kicad/footprint-library.ts. Fixed by resolving the KiCad footprint root from lib/kicad (install.ts + netlist.ts) directly;
  isolation and geometry files re-run green. The full suite was NOT re-run after that fix; expected 5017 pass / 16 fail.
  The 16 are the known baseline, same per-file counts as Task 7's report: h7-seed-prototype-intent (5), -board (2), -geometry (4),
  -tall-parts (2), tests/pcb/anchors-check (1), tests/pcb/run-layout (2: R30 and "declares every role"). All box-version board; none new.
- make check: exit 2 with only the three known .vrt failures (pt2399-core, transistor-preamp-lab, transistor-preamp-loop).
- Sheets: all 14 .kicad_sch sha256s match RECORD.md; no .kicad_sch changed.
- Box check: git diff --quiet 62f46517 HEAD -- the four box paths: exit 0. The prototype .kicad_pro left dirty and untouched.
- height-check (bun tools/pcb/height-check.ts drafted/h7-seed-bench/h7-seed-bench): "heights: pass (6 finding(s); 2 fit); not judged:
  face rooms (no enclosure, G333); the Seed against the back plate (no enclosure, G333)". It no longer refuses for LAYOUT_DATA_SOURCE.
  The 6 are J1/J2 fit + MH1-4 hardware; the 317 parked parts off the board are not among the findings, so this pass judges only the pair.

CONCERNS
1. CR-BENCH-SEED-POSE's free coordinate: the plan fixes the edge and orientation but not the position along the right edge. I chose the
   height centre and recorded it as part of the ruling with its cost.
2. Hole keep-outs: none beyond the footprint's 3.45 mm courtyard. "no keep-outs other than the holes'" was read as "the holes'
   courtyards"; no copper keep-out under a standoff head was invented. If Task 9's criteria want one, it is a rule area to add.
3. Silkscreen: the stock footprint's reference text sits 4.15 above the origin; at a 5.0 inset it is ~0.35 mm from the top edge
   (pt2399-core's mounting-hardware-forms.ts records silk_edge_clearance on that footprint at a 4.0 inset). DRC at Task 10 may report it.
4. Lower bound counts every part footprint (319; the board-codec variant fits all), not the Seed's plan beyond its sockets' courtyards,
   so 90 mm is low; Task 10's search steps upward from it. The figure is re-measured by a test from the committed board.
5. parkOrigin is (width, 0): parked parts sit to the right, which is inside the USB plug volume's plan past the edge. Pre-placement only.

Fix round 1

STATUS: DONE. Commit fcb5bb67 "h7 Seed bench board, Task 8 fix round 1: washer keep-outs, two-face lower bound, R12", pushed.

I1 (G312 washer keep-outs): benchGeometry now writes one keep-out per hole, "MH<n> washer keep-out": a 32-gon circumscribing the
7.0 mm circle, layers F.Cu/B.Cu/F.Courtyard/B.Courtyard, forbids copper/vias/footprints, aroundHoleOn "top". This follows the box
version's standoff keep-outs, which I read but did not import. WASHER_KEEPOUT_DIAMETER = 7.0 is exported. The writer emits 8 rule
areas: a copper half on both faces and a bottom-footprint half for each hole. Tested at three sizes and on the committed board's
zones. CR-BENCH-MOUNTING is amended and cites G312.
I2 (two-face lower bound): outline-size.ts adds lowerBoundAreas(bodies), which sorts the parts into top-face only and either-face.
Either-face means a codec-path part (CODEC_PATH_IDS through DESIGNATORS) with no through-hole pad; its 7 THT test pads stay top.
A top-only part found on the bottom face is refused with the reason (spec ruling 6). outlineLowerBound(areas) =
ceil5(max(topOnly/108, total/216)). Measured: 236 top-only parts, 8596.6 mm^2; 83 either-face parts, 720.0 mm^2; max(79.60, 43.13),
which rounds up to 80. OUTLINE_SIZE is now 80 x 108, still provisional. The CR-BENCH-OUTLINE-SEARCH implementation note is added
to decisions.md.
I3: CR-BENCH-SEED-POSE now says the Task 8 implementer proposed centring and the controller adopted it as R12 (the owner may
override), with the reasons and the cost. seed-pose.ts and the test comment now cite R12.
Minors done: m2, a test reads the committed board's Edge.Cuts gr_poly and its keep-out zones; m3, the vacuous assertion is
removed; m4, the refusal quotes SEED.board's figures; m5, parkOrigin is (0, height), so the parts park below the board. Measured:
317 parked, minimum courtyard y 108.029, none on the board.
Minors not done: m1 (moving the hole labels is not one line), the m4 hole-vs-Seed guard for small heights, and m6 (Task 10's).

RED: bun test tests/circuits/h7-seed-bench-geometry.test.ts gave "SyntaxError: Export named 'WASHER_KEEPOUT_DIAMETER' not found in
module '.../layout/board-geometry.ts'", 0 pass 1 fail. That was before outline-size.ts (lowerBoundAreas, the new outlineLowerBound
signature) and board-geometry.ts changed.
GREEN: geometry + board + isolation 28 pass 0 fail; every bench test file (bun test tests/circuits/h7-seed-bench) 504 pass 0 fail,
25 files.

Commands and output:
- bun run typecheck: clean.
- make -C drafted/h7-seed-bench/h7-seed-bench pcb-geometry: "anchored and locked: 2 (J1, J2)", "parked off the board, unlocked:
  317", "outline: a 4-vertex polygon (replaced 1 Edge.Cuts shape(s))", "rule areas: 8; routed holes: 0; cut-outs: 0; board-only
  footprints: 4". It ran twice and both runs gave sha256 daad0a97..., byte-identical.
- bun tools/pcb/height-check.ts drafted/h7-seed-bench/h7-seed-bench: "heights: pass (6 finding(s); 2 fit); not judged: face rooms
  (no enclosure, G333); the Seed against the back plate (no enclosure, G333)".
- Sheets: all 14 .kicad_sch sha256s are found in RECORD.md (14 ok).
- Box check: git diff --quiet 62f46517 HEAD over the four box paths exits 0.
- Full bun test and make check were not re-run in this round.

Concerns:
1. On the top face, a part's courtyard can come 0.05 mm nearer the hole than G312's 3.5 mm. The stock footprint's courtyard is
   3.45 mm, and a top-side footprint ban in the rule area would reject the hole itself. Closing the gap needs a 7.0 mm-courtyard
   footprint, which departs from ruling 14's stock part. This is recorded in CR-BENCH-MOUNTING.
2. Silkscreen under the washer is not kept out (rule areas do not cover silk). The m1 label-near-edge question remains for DRC
   at Task 10.
