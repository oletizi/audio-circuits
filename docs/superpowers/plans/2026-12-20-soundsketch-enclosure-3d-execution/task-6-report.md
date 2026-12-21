Task 6 report: NEEDS_CONTEXT (parser done, enclosure not built)

Done: tools/cad/template.ts and tests/cad/template.test.ts (commit a24c625). Both tests pass; typecheck passes. RED was not run separately (the module was written with its test in one step).

Stopped at the side frames and enclosure dimensions. Tried once each:
- www.taydakits.com/box-tool: 404
- www.taydakits.com/faq/drill-templates: 404
- drill.taydakits.com: reachable, but returned only the title "Tayda Electronics Drill" (the app needs login; no docs)
- taydaelectronics.com enclosure-custom-drill-service page: 403
- taydaelectronics.com 125B-DrillTemplate_6Knob-1.pdf: fetched; vector art in compressed streams, no readable axes or dimensions (layers: Enclosure, Drill Marks, Guides)
- Web search: only says measurements are from the centre of each side, sides named A-E, mm. No axis direction or sign, and no wall, lid, inner radius or draft.

Missing, so not inferred:
1. Per side (A-E): x and y axis directions and the outward normal in 3D. Which physical side is which (README says A face, B top end, C and E long sides; D is not described).
2. Tayda 125B wall, lid thickness, inner radius, draft.
3. Hammond 1590N1 comparison was not recorded, since tayda-125B.json was not created (it needs item 2).

Possible next input from the owner: Tayda's Box Tool help page text or a drawing showing side axes, or the 125B drawing PDF from Tayda with dimensions.

## Update after R11 / R12

Viewed docs/soundsketch/drill/tayda-box-tool-125B-net.jpg: frames are derivable from the fold; not yet built.

Read Hammond 1590N1.pdf (downloaded to the scratchpad, sha256 b8362127891068e829f906070a5b4312277b26bc808b488c9235a36c658ca2b9, text and render read).
Stated by the drawing: outer top view 121.20 x 65.50; overall height 39.80; inside length 115.91, inside width 60.21, inside height 35.30; lid thickness 1.50 (lid side view); 1.60 at the inside floor (section B-B, not labelled as wall); 2.90 and 5.50 rim features; inside box 117.70 x 62.00 and 104.10 x 49.00 (at the screw bosses/gasket groove).
NOT stated: wall thickness as such (1.60 is an unlabelled floor/section dimension; (121.20-115.91)/2 = 2.645 is a derived figure at the opening and includes the draft and rim), inner corner radius (none shown), draft angle (none shown).
Per R12 ("stop if the drawing does not state one of the four values; do not infer"), stopped before writing tayda-125B.json, enclosure.py and enclosure.ts.
Hammond outer vs Tayda 122 x 66 x 39.5: -0.80, -0.50, +0.30 mm.

## Completion (after R11, R12 update, owner's Hammond STEP)

Implemented: manual vendor entry hammond-1590n1 (vendor.ts `manual`; missing cache throws with URL and cache path; test with fixture); tools/cad/py/box_measure.py (measured: outer 121.2 x 35.8 x 65.5, wall 1.75, floor 1.40, draft 1.5 deg, inner corner R3.5, outer corner R4.5, inside at floor 115.90 x 60.20); cad/enclosures/tayda-125B.json (frames folded from the net; Hammond values cited; `comparison`); tools/cad/enclosure.ts and py/enclosure.py (build + probe).
Tests: bun test tests/cad 114 pass 0 fail; typecheck clean.
RED: tests were written after the code. Mutation evidence instead: flipping side C's xAxis in the JSON made 2 frame tests fail (handedness; C/E depth), restored.
Deviations: spec gained floor_mm and outer_radius_mm (measured, not in the brief's interface). Lid is a flat 1.5 plate (body 38.0 deep). 
Concerns: (1) wall-panel origin z = 20.5 (middle of the body) is an assumption; the net's wall panels measure ~35.3 mm tall vs the 38.0 body, so jack/B hole heights may be off by about 1.4 mm. (2) Drawing's "inside height 35.30" does not match the STEP cavity depth 34.4; not asserted. (3) Hammond's box height is 35.8 (drawing section B-B), overall 39.8 includes lid; Tayda's 39.5 is used as overall.

## Fix round 1

Added required spec field wall_origin (status assumed; readings body-mid 20.5, shared-edge 21.85 = 39.5 - 35.3/2; chosen body-mid); loader refuses a spec without it or with wall frame z differing from the chosen reading; placeHole/buildEnclosure take a reading name (default chosen); cite.sides now says axes and outward only; frame_note points to wall_origin; comparison and lid_mm cites say hand-typed from the drawing. Owner decision needed: which reading (readings differ by 1.35 mm; the controller's "about 22.0" computes to 21.85).
RED: new tests failed before the code (module had no wallOriginZ/wall_origin: unhandled error, 0 pass). GREEN: tests/cad/enclosure.test.ts 12 pass; bun test tests/cad 118 pass 0 fail; typecheck clean.

## Follow-up R16/R17

Read TAYDA-A-5165 (sha256 6beb2d3c...1192b) myself; every expected reading verified: J 122.1, K 67, L 35.3, I 33, M 2.3, N 2.2, 92 deg, E 117.7, G 62.6, F 115.4, H 60.3, overall 39.3, lid screws 112 x 57, dia 3.2, R2.5, tolerance block. Consistency checked in tests: E = J - 2N; F and H follow from E, G over I with 2 deg draft (within 0.1).
Lid marks in B-B (my reading, flagged in cite for owner confirmation): 4 = lid top above the body rim (39.3 - 35.3); 5.8 = whole lid, so lip 1.8 (derived, not modelled). The sheet states no lid plate thickness.
Spec now: outer [67, 122.1, 39.3], wall 2.2, floor 2.3, lid_mm 4, draft 2 (inner wall only; outer walls straight, since the sheet dimensions the angle on the inner wall), tolerance block, drill_tolerance_mm {face 0.5, side 1}, lid block, not_modelled list (no corner radius on the sheet: sharp corners; screw bosses; lip). inner/outer radius fields removed. Hammond measured values kept in `comparison` only (not driving the build).
wall_origin: one confirmed reading "half-body-height" 21.65 (= 39.3 - 17.65), cited to the guide and datasheet L; mechanism kept with one reading (assemble --reading and place keep working). Wall frame origins now at +/-61.05 and +/-33.5.
Tests: RED first (5 new datasheet/wall_origin tests failed on the old spec), then GREEN. place.test two-reading test replaced by an unknown-reading refusal. bun test tests/cad: 156 pass, 0 fail; typecheck clean. The Task 8 tests print no residuals, so none to report.

## Follow-up R18

Outer walls now drafted 2 deg parallel to the inner (wall constant 2.2; J 122.1 and K 67 at the rim; outer at the face 119.635 x 64.535). Recorded under `not_dimensioned` and cite.outer_draft ("drawn geometry ... owner asked to confirm"). Side B-E frames: origin at the centre of the tilted face at mid-height (17.65 * tan 2 deg = 0.616 mm inboard of J/2, K/2), outward normal tilted 2 deg toward the face, in-plane axes along the slope; holes cut normal to the face. Side A unchanged. place.ts: the "axis along X" refusal now allows the draft tilt; innerHalfWidth unchanged (inner geometry unchanged), jack placement tests pass unchanged. Note: jack axes are modelled horizontal while the wall holes' axes are tilted 2 deg.
RED: 7 new/updated tests failed on the straight-outer spec (normal tilt, outer width at face, hole heights with cos 2 deg, frame origins, not_dimensioned). GREEN: bun test tests/cad 162 pass, 0 fail; typecheck clean. New tests also probe the built body: outer face 1 mm below the front panel is J/2 and K/2 less draft within 0.05.
The Task 8 tests print no residuals, so none to report.
