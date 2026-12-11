# Compact revision of the h7 Seed bench criteria: PROPOSAL (G344)

**Not approved, and no run reads it.** The approved criteria in the directory above stay byte-identical and still bind
the 180 x 108 fallback layout (APPROVAL.md, LAYOUT-APPROVAL.md). The owner, G344, verbatim:

> "It looks fine. There's definitely room to reduce the size. the headers on the left of the board can be rotated 90
> degrees to take up less room. there's also a fairly large vertical gap in the middle of the board that can probably
> be collapsed. We should keep this layout in our back pocket while we try to make a more compact revision"

Files here: `floorplan-intent.json` and `placement-rules.json` (each a full file); `intent.png` / `intent.svg` (the
board-plan picture, drawn by `render-intent.ts`, a copy of `docs/h7-seed-bench/intent-render/intent.ts` that reads
this directory's files and writes here); `measure-first-fit.ts` (the figures below). Unchanged and not copied:
`placement-policy.json`, `route-fab-floor.txt`, `h7-seed-bench.kicad_dru`.

Re-run the figures: `bun drafted/h7-seed-bench/h7-seed-bench/proposed-compact/measure-first-fit.ts`.
Redraw the picture: `bun drafted/h7-seed-bench/h7-seed-bench/proposed-compact/render-intent.ts`.

## How the owner's words were read

- **"The headers on the left"**: the five west-edge junctions J23 J24 (input), J35 (expression), J25 J26 (output).
  At rotation 270 each one's row of pads runs into the board; north- and south-edge junctions at 270 already have
  their rows along their edges. Turned a quarter, the west five match them.
- **"The vertical gap in the middle"**: on the 180 layout (runs/1) the empty area is the middle of the board between
  the controls rows. Measured on the placed board: controls_north's parts end at y 41.1 and controls_south's start at
  y 69.5, across x 76.2 to 130.6, and in that band only seed_side's six parts (x 98.0 to 126.4) sit. Two things make
  it: (a) the Seed's row from x 73.08 to 98.5 is in no zone (it held codec_pads until G343); (b) the controls zones
  are the least loaded on the board, courtyards 966 mm2 in 2,699 mm2 each (ratio 0.358, against 0.46 to 0.53 for
  every other area zone), and their wire pads pull their parts to the north and south edges. The controller's brief
  named (a); this reading adds (b). Both are addressed below.

## floorplan-intent.json

| Field | Approved | Proposed | Why |
| --- | --- | --- | --- |
| `context.outline_derivation.zones.input_path.x1` | 0.406 | 0.441 | West column sized by the width it held in the size search (below) |
| `zones.output_path.x1` | 0.406 | 0.441 | Same |
| `zones.controls_north.x0` / `x1` | 0.406 / 0.743 | 0.441 / 0.713 | Controls column narrowed to its wire-pad run need: (b) above |
| `zones.controls_south.x0` / `x1` | 0.406 / 0.743 | 0.441 / 0.713 | Same |
| `zones.power.x0` | 0.743 | 0.713 | East column sized by the width it held in the size search |
| `zones.rear_io.x0` | 0.743 | 0.713 | Same |
| `zones.centre_west.x1` | 0.406 | `{ from: east, mm: 81.5 }` (meets seed_side) | Removes the unzoned span, (a) above; centre_west and seed_side then share a bound, so they cannot overlap at any depth over 81.5 |
| `context.status` | approved status | PROPOSAL status | Says what this file is |
| `blocks[centre_west].note` | "the same west column (0.406)", relay driver "in the column that holds both relays" | the zone runs to seed_side; it contains the relays' column from 145.8 mm | The zone is no longer the west column alone; **it no longer holds the relay driver to the relays' column** |
| `context.outline_derivation.what` | fractions 0.406 / 0.743; one area in no zone | 0.441 / 0.713; zones tile the board with nothing left over | Follows the zones |
| `why_each_zone` input_path, output_path, controls_north, controls_south, power, rear_io, centre_west | approved fractions | proposed fractions, each with its approved figure | Follows the zones |
| `why_these_fractions` | the R18 derivation and its G343 re-derivation | the derivation below; the approved one is pointed at, not repeated | New measure |
| `context.ground_loops` | 0.406 / 0.743 | 0.441 / 0.713 | Quadrants still hold: both sides of 0.50 |
| `context.edge_connectors` | "Each junction is also turned to rotation 270" | west five at 0, the rest at 270; why the edge band and `edge_receptacle` stand | Follows the rotation |

Unchanged on purpose: the envelope (width floor 80.48; its runs are the north and south edges, which the rotation does
not touch), blocks and membership, `edge_connectors` (edge, class, overhang 0, `max_setback_mm` 1.5), seed and
seed_side bounds (51.5 and 81.5 from the east edge), row bounds (44.5), decaps, `must_lock`, legality budget,
severities.

## placement-rules.json

| Field | Approved | Proposed | Why |
| --- | --- | --- | --- |
| `orientations.required[0].refs` | J22-J37 (16) | J22 J27-J34 J36 J37 (11), rotation 270, text 270 | The west five leave this entry |
| `orientations.required` new entry | none | J23 J24 J25 J26 J35, rotation 0, `silkscreen_text_angle` 270 | G344: pad rows along the west edge. 0, not 180: the pads sit 1.77 mm in from the courtyard's west side, the pin names east of them, pin 1 (T) at the north end |
| `junctions.silkscreen_reads_from_front.what` | rotation 270 | adds the proposed west five at 0 | Follows the rotation |
| `junctions.silkscreen_reads_from_front.enforced_by` | J22-J37 at 270 | 270, but 0 for the west five | Same |
| `status` | approved status | PROPOSAL status | Says what this file is |

**THE PROPOSED ROTATION CANNOT PASS THE RUN'S ORIENTATIONS CHECK WITH THE TOOLS AS THEY ARE.** The runner turns the
footprint and clears keep-upright, and sets no text angle (`tools/pcb/footprint-orientations.py`). The junction
footprints' text is at local 0, so at rotation 0 it is drawn at 0 (measured for J27, `tests/pcb/orientation.test.ts`:
"silkscreen text "GND" drawn at 0"). That reads from the south edge, not the panel edge, and the check fails every
candidate on these five. Three ways out, and all three are the owner's call or a tool change, which this step did not
make:

1. a west-edge junction footprint variant with its text at local 270 (a library and model change);
2. the runner setting a text angle as well as a rotation (a change to `tools/pcb/orientation.ts` and
   `footprint-orientations.py`);
3. the owner ruling that these five read from the south edge (text angle 0), which drops the brief's "readable from
   the front edge" for them.

Not measured either way: whether text drawn at 270 at rotation 0 runs into the pads (the item name sits 2.4 mm north
of pin 1, on the pad row's axis).

## The derivation, and the figures

The size search ran the approved intent at 165, 170, 175 and 180 on four seeds each
(`size-search-records/<size>/<seed>/run.json`, `placementGrade`). Every placement-grade failure from 165 to 175 was
zone_containment (plus J37 under the MH3 washer at 165), and it fell in the most loaded zones:

| Depth | Seeds failing the placement grade | Zones |
| --- | --- | --- |
| 165 | 4 of 4 | J37 keep-out on all four; rear_io; power |
| 170 | 4 of 4 | rear_io on three; output_path on one |
| 175 | 4 of 4 | rear_io on all four |
| 180 | 0 of 4 | none |

The part-by-part lines are in each run's `logs/placement-grade.log`, under the gitignored `size-search/` directory;
the committed `run.json` carries only the exit code.

So the west and east columns are sized by the narrowest width at which every one of their zones held on all four
seeds, and the controls column, which never failed, by its necessary condition:

- west 71.05 mm (175 x 0.406; at 170, 69.02, output_path failed one seed)
- east 46.26 mm (180 x 0.257; at 175, 44.97, rear_io failed all four)
- controls 43.84 mm (controls_north's four wire pad groups' 44.84 mm run less the zone's two 0.5 tolerances)

These sum to 161.15. Fractions: 0.441, and 0.441 + 0.272 = 0.713.

**Measured** with `circuits/h7-seed-bench/layout/zone-fit.ts` (`firstFitDepth`, `zoneFindings`), part gap 0:

| | Approved intent | Proposal |
| --- | --- | --- |
| First fit | 137.3 mm | **161.2 mm** |
| Bound just below it | centre_west / seed_side overlap | controls_north's wire pads: 44.84 needed, 44.82 available at 161.1 |
| Size search would start at | 140 | 165 |
| zoneFindings at 165 / 175 / 180 | none | none |

Zones at 165 under the proposal (courtyard area over zone area; a description, not a criterion): input_path 72.77
wide, 0.496; output_path 72.77, 0.516; controls 44.88, 0.484 each; power 47.36, 0.455; rear_io 47.36, 0.521;
centre_west 83.50, 0.403; seed_side 30.00, 0.298. The zones cover the whole 17,820 mm2.

The west junctions, from their courtyards. Rotation changes their shape, not their area. zone-fit.ts holds every
junction at 270 (`JUNCTION_ROTATION`), so it does not model the proposed rotation, and these runs are worked out in
`measure-first-fit.ts`:

| Ref | Footprint | Depth x along the edge at 270 | At 0 |
| --- | --- | --- | --- |
| J23, J25, J26 | Junction_1x02 T-S | 7.40 x 4.31 | 4.31 x 7.40 |
| J24 | Junction_1x03 T-S-TN | 9.94 x 5.31 | 5.31 x 9.94 |
| J35 | Junction_1x04 T-R-S-RN | 12.48 x 5.31 | 5.31 x 12.48 |

Run along the west edge at 0 against the zone's room there: input_path 17.34 of 36.55; centre_west 12.48 of 20.00;
output_path 14.80 of 36.55. None of them binds, so the first fit above holds at either rotation. Five groups need
44.62 mm of the 91.1 mm between the corner holes' reserves.

## What this does not measure

- **Whether the placer places it.** The size-search widths are evidence about the placer on the approved intent. This
  proposal has narrower controls zones (no run has placed a controls zone narrower than 55.61 mm), a wider
  centre_west, and the west junctions turned. The placer was not run (the brief forbids it), so 165 is where a search
  would start, not a depth known to pass.
- **The routing.** 180 seed 2 passed placement and failed routing (`outline-size.ts` OUTLINE_SIZE.source). A smaller
  board has less room for traces, and none of the figures here touch routing.
- **The silkscreen at rotation 0**: above.
