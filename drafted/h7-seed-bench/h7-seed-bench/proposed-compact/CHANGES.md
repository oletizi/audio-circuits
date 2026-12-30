# Compact revision of the h7 Seed bench criteria: PROPOSAL (G344)

**Not approved, and no run reads it.** The approved criteria in the directory above are unchanged byte for byte. They
still bind the 180 x 108 fallback layout (APPROVAL.md, LAYOUT-APPROVAL.md). The owner, G344, verbatim:

> "It looks fine. There's definitely room to reduce the size. the headers on the left of the board can be rotated 90
> degrees to take up less room. there's also a fairly large vertical gap in the middle of the board that can probably
> be collapsed. We should keep this layout in our back pocket while we try to make a more compact revision"

**Revised in fix round 1** (independent review `.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-compact-review.md`;
the controller's rulings): the centre_west widening is dropped; the rotation blocker's wording is corrected; the size
search's failures are split by kind; and the two derivations are set side by side.

## Files here

| File | What it is |
| --- | --- |
| `floorplan-intent.json`, `placement-rules.json` | The proposed criteria, each a full file |
| `intent.png`, `intent.svg` | The board-plan picture |
| `render-intent.ts` | Draws the picture. It is a copy of `docs/h7-seed-bench/intent-render/intent.ts` that reads this directory's files and writes here |
| `measure-first-fit.ts` | Produces every figure below |

These criteria files are unchanged and not copied here: `placement-policy.json`, `route-fab-floor.txt`, `h7-seed-bench.kicad_dru`.

To re-run the figures: `bun drafted/h7-seed-bench/h7-seed-bench/proposed-compact/measure-first-fit.ts`.
To redraw the picture: `bun drafted/h7-seed-bench/h7-seed-bench/proposed-compact/render-intent.ts`.

## Where the depth reduction comes from

The proposal's columns sum to 161.15 mm. The approved 180 layout's columns are 73.08, 60.66 and 46.26 mm. The 18.85 mm
saved comes from three places:

| Column | Saving | What supports it |
| --- | --- | --- |
| Controls | about 16.8 mm | No placement: it is the necessary condition alone |
| West | about 2.0 mm | One failure in the size search, a cross-row one (see below) |
| East | 0 | Unchanged |

Turning the west junctions does not move the first-fit figure.

## How the owner's words were read

- **"The headers on the left"** are the five west-edge junctions: J23 and J24 (input), J35 (expression), J25 and J26
  (output). At rotation 270 each one's row of pads runs into the board. The north- and south-edge junctions at 270
  already have their rows along their edges, so turning the west five a quarter matches them.
- **"The vertical gap in the middle"** is the empty middle of the 180 layout (runs/1). It has two parts:
  - (a) The Seed's row between the west column and seed_side is in no zone.
  - (b) The controls zones are the least loaded on the board. Each holds 966 mm2 of courtyards in 2,699 mm2. Their
    parts end at y 41.1 and start again at y 69.5.
- The proposal collapses (b) by narrowing the controls column. That also shrinks (a) from 25.42 x 19 mm to 10.73 x 19 mm
  at 165.
- (a) is not given to any block. Widening centre_west would take the relay driver out of the relays' column. The
  approved text declined this widening for that reason, and the controller's ruling I-1 keeps it declined.

## floorplan-intent.json

| Field | Approved | Proposed | Why |
| --- | --- | --- | --- |
| `zones.input_path.x1`, `zones.centre_west.x1`, `zones.output_path.x1` | 0.406 | 0.441 | The west column's width, from the size search (below) |
| `zones.controls_north.x0` / `x1` | 0.406 / 0.743 | 0.441 / 0.713 | The controls column narrowed to its wire-pad run need |
| `zones.controls_south.x0` / `x1` | 0.406 / 0.743 | 0.441 / 0.713 | Same |
| `zones.power.x0`, `zones.rear_io.x0` | 0.743 | 0.713 | The east column's width, from the size search |
| `context.status` | approved status | PROPOSAL status | Says what this file is |
| `blocks[centre_west].note` | west column 0.406 | west column 0.441; the reason is the approved one | Follows the fraction |
| `context.outline_derivation.what` | 0.406 / 0.743; overlap below 137.2 | 0.441 / 0.713; the unzoned area is smaller; overlap below 145.8 | Follows the zones |
| `why_each_zone` (all but seed and seed_side) | approved fractions | proposed fractions, each with its approved figure | Follows the zones |
| `why_these_fractions` | R18 derivation and its G343 re-derivation | the derivation below; the approved one is pointed at, not repeated | New measure |
| `context.ground_loops` | 0.406 / 0.743 | 0.441 / 0.713 | The quadrants still hold: the columns fall on either side of 0.50 |
| `context.edge_connectors` | "Each junction is also turned to rotation 270" | west five at 0, the rest at 270; says why the edge band and `edge_receptacle` stand | Follows the rotation |

These fields are unchanged on purpose:

- the envelope (width floor 80.48);
- the blocks and their membership;
- `edge_connectors`: edge, class, overhang 0, `max_setback_mm` 1.5;
- the seed and seed_side bounds (51.5 and 81.5 from the east edge) and the row bounds (44.5);
- decaps, `must_lock`, the legality budget and severities.

## placement-rules.json

| Field | Approved | Proposed | Why |
| --- | --- | --- | --- |
| `orientations.required[0]` refs and `why` | J22-J37 (16); "Every junction group" | J22, J27-J34, J36, J37 (11); "These eleven", naming the five that left | The west five move to their own entry |
| `orientations.required[1]` (new) | none | J23 J24 J25 J26 J35: rotation 0, `silkscreen_text_angle` 270 | G344: pad rows along the west edge (see below for 0 rather than 180) |
| `junctions.silkscreen_reads_from_front.what`, `.why`, `.enforced_by` | rotation 270 throughout | adds the five at 0, and the tool change they need | Follows the rotation |
| `status` | approved status | PROPOSAL status | Says what this file is |

Why rotation 0 and not 180: at 0 the pads sit 1.77 mm in from the courtyard's west side, the pin names sit east of
them, and pin 1 (T) is at the north end.

**With the current runner, no run of this proposal can start.**

- The five keep `silkscreen_text_angle` 270. That is the approved requirement that text reads from the front edge, and
  it is unchanged.
- The runner turns a footprint and clears keep-upright, but it sets no text angle (`tools/pcb/footprint-orientations.py`).
- The junction footprints draw their text at local 0. At rotation 0 that text is therefore drawn at 0. This was
  measured for J27 in `integration/pcb/orientation.test.ts`.
- `setOrientations` (`tools/pcb/orientation.ts`) re-checks the written seed input and refuses before seeding. The review
  measured 18 findings: every text of the five, drawn at 0 where 270 is required.
- A runner that sets the text angle is **required before any run**. It is a separate, reviewed tool change and is not
  made here.
- **Not yet measured:** whether a text turned to 270 about its anchor collides with the pads or leaves the courtyard.
  The item name sits at local (0, -2.4) on the pad row's axis. Pad T's edge is at -0.85 and the courtyard's north side
  is at -3.1.

`circuits/h7-seed-bench/layout/zone-fit.ts` holds every junction at 270 (`JUNCTION_ROTATION`). It therefore measures
the west-edge runs at the old rotation. That run does not bind at either rotation (below). The fix belongs with the
text-angle tool change, and this proposal does not make it.

## The evidence: the size search on the approved intent

The size search placed the approved intent at 165, 170, 175 and 180 mm, on four seeds each
(`size-search-records/<size>/<seed>/run.json`, `placementGrade`). All four seeds passed the placement grade at 180.
Every failure from 165 to 175 was zone_containment, and at 165 all four seeds also had J37 inside the MH3 washer
keep-out.

The part-by-part lines are in each run's `logs/placement-grade.log`. Those logs are under the gitignored `size-search/`
directory; the committed run.json carries only the exit code. The zone_containment failures are of two kinds:

| Depth | West-edge overflow (a part pushed out of its zone's west side) | North-edge, cross-row excursion (a part pulled toward the Seed's row) |
| --- | --- | --- |
| 175 | seeds 1, 2, 3: rear_io (C87 4.18 and 1.88; R125 6.24, R126 2.84) | seed 4: rear_io R122 22.80 |
| 170 | seeds 1, 2: rear_io (C87 7.76; R124 1.21, R127 5.82) | seed 3: output_path R41 17.97; seed 4: rear_io R122 32.51 |
| 165 | rear_io R132 9.74, R134 9.14, R120 7.21; power R1 5.81 and 7.91 | seed 3: rear_io R129 33.21; seed 4: rear_io R122 22.90 |

**The west figure rests on one failure, and it is a cross-row one.**

- At 170 the west column was 69.02 mm wide. Its only failure was 170 seed 3: output_path's R41, pulled 17.97 mm north.
- No zone in the west column ever overflowed its east side at any size searched.
- So 71.05 mm is the narrowest width seen holding, not a width shown to be too narrow below it.

The east figure rests on overflow. At 175 (44.97 mm wide) rear_io overflowed its west side on three seeds.

**The J37 keep-out failure at 165 is not addressed by this proposal, and the proposal's effect on it is not measured.**
Under the proposal rear_io at 165 is 47.36 mm wide, against 42.41 mm approved.

## Two derivations

**This proposal (placement-evidence widths).**

| Column | Width | Source |
| --- | --- | --- |
| West | 71.05 mm | 175 x 0.406: narrowest width at which all four seeds held |
| East | 46.26 mm | 180 x 0.257: narrowest width at which all four seeds held |
| Controls | 43.84 mm | Necessary condition: controls_north's four wire pad groups' 44.84 mm run, less the zone's two 0.5 tolerances |

- The widths sum to 161.15 mm, giving fractions 0.441 and 0.713.
- Measured with `zone-fit.ts`: first fit 161.2 mm. The bound just below it is controls_north's wire pads: 44.84 mm
  needed, 44.82 mm available at 161.1.
- A search would start at 165. zoneFindings at 165 reports none.

**R18's necessary-condition method at G341's 0 mm.**

- The approved text gives this method's fractions as 0.341 / 0.418 / 0.241, column bounds 0.341 and 0.759, "for the
  owner, not applied".
- Measured with `zone-fit.ts` on the approved intent with those bounds, centre_west in the west column, nothing else
  changed: first fit 123.7 mm.
- The bound just below it is the overlap of centre_west and seed_side, which occurs below 81.5 / (1 - 0.341) = 123.7 mm.
  The column needs alone fit lower; the approved text gives about 104.85.
- A search would start at 125, with columns 42.63 / 52.25 / 30.13 mm.
- Courtyard over zone area at 165:

  | Zone | Ratio |
  | --- | --- |
  | input_path | 0.641 |
  | output_path | 0.667 |
  | centre_west | 0.598 |
  | controls | 0.315 |
  | power | 0.542 |
  | rear_io | 0.621 |

## Zones at 165 under the proposal

The ratio is courtyard area over zone area. It describes the zone; it is not a criterion.

| Zone | Width | Ratio |
| --- | --- | --- |
| input_path | 72.77 | 0.496 |
| output_path | 72.77 | 0.516 |
| centre_west | 72.77 | 0.462 |
| controls (each) | 44.88 | 0.484 |
| power | 47.36 | 0.455 |
| rear_io | 47.36 | 0.521 |
| seed_side | 30.00 | 0.298 |

The zones cover 17,616 of the 17,820 mm2. The 204 mm2 left is the unzoned area in the Seed's row.

## The west junctions

Turning a junction changes its shape, not its area. These figures come from the footprints' courtyards, worked out in
`measure-first-fit.ts`.

| Ref | Footprint | Depth x along the edge at 270 | At 0 |
| --- | --- | --- | --- |
| J23, J25, J26 | Junction_1x02 T-S | 7.40 x 4.31 | 4.31 x 7.40 |
| J24 | Junction_1x03 T-S-TN | 9.94 x 5.31 | 5.31 x 9.94 |
| J35 | Junction_1x04 T-R-S-RN | 12.48 x 5.31 | 5.31 x 12.48 |

Run along the west edge at rotation 0, against each zone's room there:

| Zone | Run | Room |
| --- | --- | --- |
| input_path | 17.34 | 36.55 |
| centre_west | 12.48 | 20.00 |
| output_path | 14.80 | 36.55 |

None of these binds.

## The picture

`intent.png` draws the five west groups at rotation 0 on both panels, each with its courtyard and pads, 0.5 mm in from
the edge. Where each sits along the edge is the placer's to decide. The page centres each zone's groups and says so in
its legend.

## What this does not measure

- **Whether the placer places the proposal.** The widths the search held are evidence about the placer on the approved
  intent, not on this one. No run has placed a controls zone narrower than 55.61 mm, and this proposal's are 44.88 mm
  at 165. The placer was not run.
- **Routing.** At 180, seed 2 failed routing (`outline-size.ts` OUTLINE_SIZE.source).
- **The text at rotation 0 turned to 270** (above).
- **The J37 keep-out at 165** (above).
