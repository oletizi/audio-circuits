# Brief: draft the compact revision of the h7 Seed bench board's criteria (G344)

## Where this fits

The h7 Seed bench board (plan docs/superpowers/plans/2026-12-07-h7-seed-bench-board.md, Task 10) has a routed
layout at 180 x 108 mm (size search result, CR-BENCH-OUTLINE-SEARCH; runs/1, committed). The owner kept it as the
fallback and asked for a more compact revision. Their words (docs/known-gaps.md G344, verbatim):

> "It looks fine. There's definitely room to reduce the size. the headers on the left of the board can be rotated 90
> degrees to take up less room. there's also a fairly large vertical gap in the middle of the board that can probably
> be collapsed. We should keep this layout in our back pocket while we try to make a more compact revision"

Look at drafted/h7-seed-bench/h7-seed-bench/runs/1/render/bench-view.png first (the picture the owner saw; x is the
depth behind the panel, the panel is the WEST/left edge, height 108 is fixed).

## What the controller has established (verify, do not trust)

- "The headers on the left" are the west-edge junctions in floorplan-intent.json edge_connectors with edge "west":
  J23, J24 (input path), J35 (centre_west, expression), J25, J26 (output path). In the bench view they are the five
  rectangles against the left edge whose long side runs across the depth (east-west). Rotated 90 degrees their long
  side would run along the edge (north-south).
- "The vertical gap in the middle": the intent's zones (context.outline_derivation.zones) split the height into a
  north band (0..44.5 mm), a middle band (44.5..63.5) and a south band (63.5..108). In the middle band, centre_west
  covers x 0..0.406W, seed_side covers W-81.5..W-51.5, the seed W-51.5..W. The span 0.406W .. W-81.5 in the middle
  band belongs to no zone (at 180: x 73..98.5). That is the empty area in the middle of the bench view. seed_side also
  holds only 6 parts in a 30 x 19 mm zone. If you read the owner's words differently after looking at the picture,
  say so in the report with the reason; do not silently pick.

## Your job

1. Find every place that fixes the west junctions' rotation or their footprint's orientation: floorplan-intent.json
   (edge_connectors class edge_receptacle, max_setback_mm), placement-rules.json (orientation rules; the run reports
   "17 part(s) at their required rotation"), the project footprint library h7_seed_bench (Junction_* footprints:
   which side the wire pads face), circuits/h7-seed-bench/layout/zone-fit.ts (each edge zone's wire-pad run), and any
   test. Say what rotating them 90 degrees changes: the depth they take, the edge length they need along the west edge
   (five groups plus the 108 mm limit and the mounting-hole keep-outs at the corners), and whether "edge_receptacle"
   still describes them.
2. Draft a re-apportioning of the zones that removes the unassigned middle-band span, so that the blocks that need
   room get it and the depth can shrink. Keep every approved condition that is not about these two changes: the Seed
   pose (CR-BENCH-SEED-POSE), J19, the panel on the west, the 0 mm part gap (G341), top-face only, the block membership.
3. Measure, with the repository's own tools, the new first-fit depth (circuits/h7-seed-bench/layout/zone-fit.ts
   firstFitDepth; tests/circuits/h7-seed-bench-zone-fit.test.ts) and say which condition binds. Also look at why 175
   failed placement (drafted/h7-seed-bench/h7-seed-bench/size-search-records/175x108/*/run.json, placement-grade) and
   say whether the revision addresses that cause. Report figures, not hopes; say what is not measured.
4. Write the drafted criteria to a PROPOSAL directory, not over the approved files:
   drafted/h7-seed-bench/h7-seed-bench/proposed-compact/ (floorplan-intent.json, placement-rules.json and any other
   criteria file that changes, each a full file, plus CHANGES.md listing every changed field, old -> new, and why).
   The approved files in drafted/h7-seed-bench/h7-seed-bench/ must stay byte-identical: LAYOUT-APPROVAL.md binds them
   for the fallback layout. Render the proposal's board-plan picture the way intent.png was made (find the tool that
   made drafted/h7-seed-bench/h7-seed-bench/renders/intent.png or the approved intent picture; APPROVAL.md names it),
   against a scratch copy of the board directory if the tool reads the board directory, and put it at
   proposed-compact/intent.png.
5. Commit proposed-compact/ with explicit paths and push. Do not run the placer or router; do not change
   OUTLINE_SIZE; do not change code unless the drafting cannot be done without a tool change, and if so, stop and
   report what change is needed instead of making it.

## Hard constraints

- NEVER touch drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro (owner's uncommitted edits);
  never stage it. Never edit circuits/h7-seed-prototype, drafted/h7-seed-prototype, boards/h7-seed-prototype,
  docs/h7-seed-prototype; before committing run
  `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype`.
- Do not edit the approved files in drafted/h7-seed-bench/h7-seed-bench/ (floorplan-intent.json, placement-rules.json,
  placement-policy.json, route-fab-floor.txt, h7-seed-bench.kicad_dru, APPROVAL.md, LAYOUT-APPROVAL.md, the
  .kicad_pcb), docs/known-gaps.md, size-search.json or size-search-records.
- The .tools/krt git remote URL holds a credential: never run `git remote -v` there, never print it.
- No git hooks, never --no-verify. No Claude/AI attribution lines in commits. No memory files.
- Never put `#` inside Bash heredocs or multi-line quoted args; write files with the Write tool. No sed writes. Prefer
  a script file over a long one-liner. Never type control-character escapes into tool params. The shell is zsh: a
  quoted variable holding several paths is ONE argument; use a bash script with an array.
- TypeScript, if you write any scratch code: no any, no `as` casts, no @ts-ignore.
- Do not dispatch subagents. Never call anything "production-ready". Do not describe any drawing with the words
  better, best, good, clean, readable, legible (EVALUATING-DRAWINGS.md); state what is on it.

## Report

Write the full report with the Write tool to
/Users/orion/work/audio-circuits-work/digital-pedal-platform/.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-compact-report.md:
the render path at the top, then what fixes the junctions' rotation, the drafted changes, the measured first fit and
its binding condition, the 175 failure cause, what is not measured, the commit hash, concerns. Return only: status
(DONE / DONE_WITH_CONCERNS / BLOCKED / NEEDS_CONTEXT), commit hash, the new first-fit figure, concerns.
