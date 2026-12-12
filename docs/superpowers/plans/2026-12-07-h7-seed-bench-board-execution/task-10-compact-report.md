Task 10 compact revision (G344): report

Render: drafted/h7-seed-bench/h7-seed-bench/proposed-compact/intent.png (sha256 47a593298a67b96fe0cc1278033307989505103da92f4329fa233e1b22a7adc8), drawn by proposed-compact/render-intent.ts. That script is a copy of docs/h7-seed-bench/intent-render/intent.ts. It reads the proposal's files, reads the committed board read-only, and writes only into proposed-compact/. The picture has not been shown to the owner. It shows two panels: 165 x 108 and 406.4 x 108.

Status: DONE_WITH_CONCERNS. Commit 7fcf029b, pushed. The approved files were verified byte-identical by sha256 before and after. The prototype guard diff passed, and the h7-seed-prototype .kicad_pro was not staged. tsc --noEmit is clean.

Snapshot note: I read CLAUDE.md as it was injected into my context. I did not diff it against HEAD.

## What fixes the junctions' rotation

- placement-rules.json orientations.required: J22-J37 at rotation 270 with silkscreen_text_angle 270. The runner sets these (tools/pcb/orientation.ts, footprint-orientations.py), and the run's orientations check holds them. The run's "17 parts" are these 16 plus J19.
- circuits/h7-seed-bench/layout/zone-fit.ts: the constant JUNCTION_ROTATION = 270 applies to every junction (alongEdge). It cannot model per-junction rotations.
- The footprints (circuits/h7-seed-bench/footprints.pretty Junction_*):
  - The pads sit in one row along local y at x 0, with pin names at local +x (x 1.3).
  - The courtyard runs from local x -1.77 to 2.55 (two pads) or 3.55 (three or four), and from y -3.1 to the last pad + 1.77.
  - At rotation 270 the west five's pad rows run into the board, 7.40, 9.94 or 12.48 deep. The north- and south-edge junctions at 270 already run along their edge.
- floorplan-intent.json: edge_connectors (class edge_receptacle, overhang 0, max_setback_mm 1.5) and its context.edge_connectors text.
- tests/pcb/orientation.test.ts uses J27 at 270 as its fixture. No test fixes the west five specifically.

What a 90-degree turn (to 0) changes:
- Depth taken by each west junction: 7.40 becomes 4.31, 9.94 becomes 5.31, 12.48 becomes 5.31.
- Run along the west edge: input 17.34 (room 36.55), J35 12.48 (room 20.00), output 14.80 (room 36.55). The five together need 44.62 of the 91.1 mm between the corner reserves. Nothing binds.
- The engine's edge test measures the courtyard's distance to the edge, independent of rotation. edge_receptacle and the 0.5 to 1.5 band therefore still apply. With the row along the edge, every pad is 1.77 mm in from the courtyard's west side.
- Rotation 0 was chosen over 180: the pads are nearer the edge, the names inboard, and T is at the north end.

BLOCKER for running the proposal: the runner sets no text angle. At rotation 0 the text is drawn at 0 (tests/pcb/orientation.test.ts measured this for J27), so the orientations check would fail every candidate on these five.
- I kept silkscreen_text_angle 270, the approved requirement, and did not change any tools.
- Options: a footprint variant with its text at local 270; a runner that sets the text angle; or an owner ruling on which way these five read.
- Not measured: whether text drawn at 270 at rotation 0 overlaps the pads.

## Drafted changes (full list in proposed-compact/CHANGES.md)

- Column fractions change from 0.406 / 0.743 to 0.441 / 0.713.
- centre_west.x1 changes from 0.406 to {from east 81.5}, which meets seed_side.
  - The top-face zones now tile the whole board at every depth over 81.5. No area is unzoned, and the centre_west/seed_side overlap bound is gone.
  - Cost: centre_west no longer holds the relay driver to the relays' column. The zone contains that column only from 145.8 mm up. Its note says so.
- The west five junctions are at rotation 0 in a second orientations entry.
- The status texts and the texts that named the old fractions or rotation are updated.
- The Seed pose, J19, the panel on the west edge, the 0 mm gap, top-face placement, block membership, the envelope, edge_connectors, seed_side's 30 mm, the row bounds, decaps and the legality budget are all unchanged.

Reading of "the vertical gap": the empty area I measured includes the unzoned span (x 73 to 98.5 in the Seed's row). It also includes the slack in the controls zones:
- courtyard ratio 0.358, the lowest on the board;
- the controls parts end at y 41.1 and start again at y 69.5.

The controller's reading named only the unzoned span. This reading adds the controls slack, and the proposal narrows the controls column.

## Derivation, first fit and binding condition

Each column is sized by the narrowest width at which all four seeds held its zones in the size search:
- west 71.05 (175 x 0.406);
- east 46.26 (180 x 0.257);
- controls 43.84, its wire-pad run need (it never failed). The sum is 161.15.

Measured with zone-fit.ts firstFitDepth on the proposal: 161.2 mm. The binding condition is controls_north's four wire pad groups, which need 44.84 and have 44.82 at 161.1. The first 5 mm step is 165. zoneFindings reports none at 165, 175 and 180. The approved intent measures 137.3 (the overlap) in the same run.

## Why 175 failed

All four seeds at 175 failed the placement grade on zone_containment in rear_io: C87 on seeds 1 and 2, R125/R126 on seed 3, and R122 on seed 4. Source: size-search/175x108/runs/*/logs/placement-grade.log, which is gitignored. The committed run.json carries only exit 4.
- At 175, rear_io was 44.97 wide with a courtyard ratio of 0.549, and J19 also sits inside its rectangle.
- 170 failed on rear_io (three seeds) and output_path (one). 165 failed on the J37 keep-out (all four), rear_io and power. 180 passed all four.

Does the revision address this? At 165, rear_io is 47.36 wide (ratio 0.521), wider than the 46.26 that held at 180. Output is 72.77, wider than the 71.05 that held at 175.

## Not measured

- Whether the placer places the proposal. The narrowest controls zone any run has placed is 55.61; the proposal's is 44.88 at 165. centre_west is wider and the junctions are turned.
- Routing at the smaller size.
- Silkscreen at rotation 0.
- The fill ratios are descriptions, not criteria.

## Concerns

1. The rotation cannot pass the orientations check without a footprint or tool change, or an owner ruling on the silkscreen.
2. The controls width is a necessary condition only, and no placement has tested it.
3. Widening centre_west relaxes the relay driver's approved placement reason. The owner needs to see this.
4. The proposal derives fractions from the size search's placement results rather than from R18's necessary-condition needs. That is a change of method, and the owner needs to rule on it.


## Fix round 1

Commit: de082152, pushed. The approved files are still byte-identical by sha256. The prototype guard passed. The h7-seed-prototype .kicad_pro was not staged. tsc is clean.

Render: proposed-compact/intent.png (sha256 edc46b872749b8e8619cd60e84cf5d657183d220dd2d2177248ce7f2ac2a0cdc). It has not been shown to the owner.

Changes, by review finding:

- **I-1.** centre_west.x1 is back to 0.441 (the column fraction). Its block note and why_each_zone text are the approved reason, amended only for the fraction. outline_derivation.what again states the unzoned area: 10.73 x 19 mm at 165, and overlap below 145.8 mm.
  - Re-measured with zone-fit.ts: first fit 161.2 mm. The binding condition just below it is controls_north's 4 wire pad groups, 44.84 needed and 44.82 available at 161.1.
  - zoneFindings at 165: none. Zones cover 17,616 of 17,820 mm2.
- **I-3 / M-2.** The five junctions keep silkscreen_text_angle 270.
  - Wording corrected in rules orientations.required[1].why, junctions.silkscreen_reads_from_front.what/why, and CHANGES.md. It now says setOrientations refuses before seeding with the current runner.
  - It also says a runner that sets the text angle is required before any run (a separate tool change, not made here). Text collision at 270 about the anchor is not measured.
- **I-2.** why_these_fractions and CHANGES.md now split the failures into two kinds: west-edge overflow and north-edge cross-row excursions. Both state that the west figure rests on one cross-row failure: 170 seed 3, R41, 17.97 mm north.
- **I-4.** CHANGES.md and why_these_fractions now say where the reduction comes from:
  - controls about 16.8 mm, with no placement behind it;
  - west about 2.0 mm;
  - east 0.
  - The rotation does not move the first fit.
- **Method.** CHANGES.md has a "Two derivations" section with both methods' figures and no recommendation.
  - R18 at G341's 0 mm (bounds 0.341 / 0.759, centre_west in the west column), re-measured by measure-first-fit.ts: first fit 123.7 mm. The binding condition is the centre_west/seed_side overlap. The first step is 125.
- **M-1.** orientations.required[0].why ("These eleven") and silkscreen_reads_from_front.why are amended for the five.
- **M-3.** CHANGES.md has a line saying the 165 J37 keep-out failure is not addressed by the proposal and not measured.
- **M-4.** intent.png draws the five west groups' courtyards and pads at rotation 0 on both panels, 0.5 mm in from the edge. Each zone's groups are centred, and the legend says that the placer sets their position along the edge. The legend's "in no zone" line is restored.
- **M-5.** zone-fit.ts is untouched. CHANGES.md has a note that the fix goes with the text-angle tool change.


## Fix round 2

Commit: e934a398, pushed. This round changed only the picture; no criteria file was edited.

Change: render-intent.ts now starts each label in input_path, centre_west and output_path to the east of that zone's drawn west groups and their ref text. It does this on both panels. The groups' drawn positions are unchanged.

Check: a scratch script parsed intent.svg and compared each zone-label line's text box with each drawn group's rectangle.
- The new render has 0 overlaps.
- The previous render had 6, the same check run on the committed copy.

New intent.png: sha256 00e80cb84b57a167146cb58c8426a7a897faad7aab3f92ba3b27f6638bdce780. It has not been shown to the owner.
