# G374 scratch placements of the I/O board (2026-12-18, criteria drafter)

Scratch only. No board, run or approval was written. The scripts are in `g374-scratch/`:

- `run.ts.txt` (a TypeScript script, kept as .txt like `via-test/driver.ts.txt`; run as `bun run.ts <seed>` after renaming): for each seed, copies the preview run's `runs/<n>/seed-input`, resolves the G374
  `floorplan-intent.json` against it, and runs `place_seed.py`. The argv is the one `runs/<n>/run.json` recorded, with
  only the input, output and `--intent` paths replaced (`--force --seed <n> --clearance 0.25` unchanged). It then stages
  the seeded board beside the board's project and grades it with `tools/pcb/grade-cli.ts`.
- `rects.py`: prints the engine's own courtyard rects for the named parts.

The intent was the working tree's, identical to the one committed with this file. The engine was the pinned build.

## Results

| seed | C87 (x, y, rot); courtyard | grade errors | decap_distance | zone_containment / zone_exclusive |
| --- | --- | --- | --- | --- |
| 1 | 55.7, 91.9, 90; [43.64, 85.4, 62.2, 98.4] | 0 | - | - |
| 2 | 55.7, 91.9, 90; [43.64, 85.4, 62.2, 98.4] | 1 | C86 17.50 from U19 | - |
| 3 | 54.7, 91.9, 90; [42.64, 85.4, 61.2, 98.4] | 1 | C86 13.50 | - |
| 4 | 51.7, 91.9, 270; [45.2, 85.4, 63.76, 98.4] | 3 | C86 17.50 | U18 1.55 past midi_out's east edge; U18 11.76 mm2 into usb_shield_cap |
| 5 | 54.66, 91.89, 90; [42.6, 85.39, 61.16, 98.39] | 1 | C86 17.50 | - |
| 6 | 51.7, 91.9, 270; [45.2, 85.4, 63.76, 98.4] | 1 | C86 20.53 | - |
| 7 | 55.7, 91.9, 90; [43.64, 85.4, 62.2, 98.4] | 0 | - | - |
| 8 | 51.7, 91.9, 270; [45.2, 85.4, 63.76, 98.4] | 1 | C86 16.50 | - |

- **rules_run:** 7 on every seed. The grade on the anchored, unplaced board with the G374 intent also gives 7 (zone_exclusive
  is added), and it reports no intent-level finding.
- **C87:** in its pocket on all eight seeds, with no zone_containment finding. In the preview runs it was outside the usb
  zone on seeds 1, 2, 3, 5, 6, 7 and 8 (their `logs/placement-grade.log`).
- **C86:** beyond 10 from U19 on six seeds (2, 3, 4, 5, 6, 8). The preview runs had four (1, 4, 5, 6). The G374 change
  does not touch midi_in, so the seeds' random states differ and C86 is not fixed by it.
- **NOT DIAGNOSED, seed 4:** U18 ends 1.55 past midi_out's east edge, 11.76 mm2 into the exclusive pocket. The placer's
  log does not name U18 among the parts its polish walked out of a zone and re-seated ("polish walked C86, J21, R119,
  R120, R122, R127, R129, U19"). So the post-polish re-seat did not catch it, although `seeder.py` pose_ok refuses a
  seat in another block's exclusive zone. The grade reports it loudly (zone_containment and zone_exclusive at error),
  so this candidate fails rather than passing silently.

## C86: options using criteria only (listed, not implemented, not decided)

Geometry is read from seed 1's placed board with pcbnew. midi_in is x 0 to 10, y 50.42 to 100, with the engine's 0.5
zone tolerance.

- U19 is a DIP-6. Its courtyard is 9.82 x 8.21. Its pad-centre box is 7.62 x 5.08, set about 1.1 in from the courtyard
  in x and 1.56 in y.
- C86's courtyard is 5.59 x 3.09.
- The other midi_in parts are D12 (9.81 x 2.59) and R128 and R129 (each 3.09 x 12.35, standing).
- decap_distance is measured from the cap's centroid to the IC's pad box, with a limit of 10.

U19 takes nearly the zone's whole width, so C86 can only lie north or south of it. Nothing in the zone bounds how far
away. The re-seat that walks C86 away (`seeder.py` reseat_zone_violators, diag372 part B) seats it nearest its seeded
pose, before U19, with no decap limit.

1. **A zone of its own for U19 and C86, short enough that every legal pose meets 10.** Put U19 at one end and C86 at the
   other, each 0.5 past the edge. The worst-case distance is H - 7.14, so a zone H <= 17.14 tall bounds C86 to 10 by
   geometry, whatever the engine's order. Packing needs H >= 8.12 + 0.25 + 3.0 = 11.37.
   - D12, R128 and R129 keep the rest of midi_in in a second, touching zone.
   - Cost: where the pair sits along y is a chosen figure. The north end, toward J39's MIDI columns, is one reasoned
     choice. Exclusivity is not needed for the bound, only to stop neighbours' 0.5 tolerance eating the room.
   - This is the only option here that guarantees the limit.
2. **Widen midi_in east so C86 can sit beside U19.** That needs about 9.73 + 0.25 + 3.0 = 12.98 wide.
   - The 10 gap that binds C85 and C86 to their own ICs (proximity.decoupling.binding (a)) would push midi_out east,
     and midi_out's east edge is fixed at J39's binding line 42.32. midi_out would shrink from 22.32 to about 19.3 wide.
     Its packing at that width is unmeasured.
   - It gives room but no bound. The re-seat can still land C86 a zone-length away, so on its own it is not enough.
3. **must_lock C86 and U19 at fixed poses** (owner-placed parts in the board geometry).
   - This guarantees the limit, but the poses are chosen.
   - It means editing `circuits/h7-seed-stack/layout/board-geometry.ts` and the intent's must_lock.
   - It removes those two parts from the placer's search.
4. **Shrink all of midi_in to bound C86.** This does not work: the five parts need about 20.7 or more of height in a 10
   wide zone, more than the 17.14 bound.

What these scratch placements show: the C87 change leaves C86 failing on six of eight seeds. A C86 criterion is
needed, and option 1 is the one that bounds it by geometry.

## G375: the same eight seeds with U19 and C86 in midi_in_opto (G374 + G375 intent)

G375 is the owner's option 1 above. U19 and C86 get a zone `midi_in_opto` of x 0 to 10, y 50.42 to 67.56.
`midi_in` keeps D12, R128 and R129 from y 67.56 to 100. These runs used the same `run.ts.txt` and the same argv.
C86's distance is the engine's own measure (`g374-scratch/decap.py`, `groups.decap_tethers` at the intent's
`search_radius_mm` 450; at the function's default radius of 5.0, a cap more than 5 away is simply left out of the
print).

| seed | C87 (x, y, rot) | C86 to U19 | C85 to U18 | grade errors |
| --- | --- | --- | --- | --- |
| 1 | 54.7, 91.9, 90 | 3.50 | 4.50 | 0 |
| 2 | 51.7, 91.9, 270 | 3.50 | 5.50 | 0 |
| 3 | 55.7, 91.9, 90 | 3.50 | 4.75 | 0 |
| 4 | 51.7, 91.9, 270 | 3.50 | 4.50 | 0 |
| 5 | 54.7, 91.9, 90 | 3.50 | 5.75 | 0 |
| 6 | 55.7, 91.9, 90 | 3.51 | 3.75 | 0 |
| 7 | 51.7, 91.9, 270 | 3.50 | 4.25 | 0 |
| 8 | 51.7, 91.9, 270 | 3.50 | 4.75 | 0 |

- **Grade:** every seed's placer and grade exit 0, rules_run 7, no violation of any rule.
- **Seed 4's U18 did not recur.** Its courtyard is x 31.24 to 40.97, west of the pocket's 42.32. The G374 run's
  intrusion is still not diagnosed; that board can be rebuilt with the G374 intent at a8cb6e13 and `run.ts.txt`.
