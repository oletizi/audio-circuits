Task 10 text-angle tool change: implementer report

Status: DONE_WITH_CONCERNS (concerns at the end)

Instructions check: CLAUDE.md at HEAD was compared with the injected copy by section and paragraph-head sequence
(Practices' 30 bold paragraph heads, the section list) and by eight distinctive passages. No disagreement was found. This
was a structural comparison, not a byte diff of every sentence. CONSTITUTION.md at HEAD has eight principles, the eighth
being "A template is drawn, judged, measured, then reused unchanged". CLAUDE.md's opening summary lists seven. That is a
gap inside the repository, not drift between my copy and disk.

## 1. The runner sets the required silkscreen text angle

Where the check reads: run-checks-layout.ts `orientations` calls orientation.ts `orientationFindings`. That calls
footprint-orientations.py `read`, which reads `texts(fp)`: the Reference field, the Value field and the footprint's own
PCB_TEXT items, each only if it is on F/B.SilkS and visible. It compares each text's DRAWN angle
(`GetDrawRotation`) with `silkscreen_text_angle`.

Change:
- tools/pcb/footprint-orientations.py `write`: the spec gains `textAngle` (number or null). After
  `SetOrientationDegrees`, for every text in the same `texts(fp)` whose drawn angle is not `textAngle`, it calls
  `SetTextAngleDegrees(textAngle)`. This turns the text about its own anchor and leaves its position alone. A text
  already drawn at the angle is not touched. Keep-upright is still cleared first, as before.
- tools/pcb/orientation.ts `setOrientations`: passes `textAngle` (null when the rule states none). Doc comments updated.
  The post-write re-check (orientationFindings, and the check that nothing moved, flipped or changed lock) is unchanged.
- tests/pcb/orientation.test.ts: new test. J27 is required at rotation 0 with text 270. It leaves setOrientations with
  rotation 0 and no findings, so every text is drawn at 270. Written first, and it failed on the old code with the
  refusal "J27: silkscreen text ... drawn at 0, required 270" (5 texts: POS1 GND NODE VREF BTN).

Byte-identity on the approved criteria (every junction 270/270): the script is
scratchpad seed-sha.ts. It runs `prepareSeedInput` on drafted/h7-seed-bench/h7-seed-bench, which does the owner locks,
the sides and setOrientations, and prints the sha256 of the seed input it writes.
- The raw sha256 is NOT stable from run to run, even on unchanged code. Two runs at HEAD 1b50009c differed in exactly 36
  `(uuid "...")` values (MH2 and other footprints' properties) and in nothing else. KiCad assigns fresh uuids on save.
  So raw bytes cannot carry the proof.
- The comparison is therefore made on the file with every `(uuid "...")` masked (5375 masked):
  - before (HEAD 1b50009c, two runs): e35f7f021a7633401d86befa269e3b010057d515a7db31291a110ca813370955
  - after (6a2454b6, two runs): e35f7f021a7633401d86befa269e3b010057d515a7db31291a110ca813370955
  - same length (1137153 bytes)
- A diff of a before file against an after file shows only uuid lines (0 non-uuid lines).

## 2. zone-fit reads each junction's rotation from the rules

- circuits/h7-seed-bench/layout/zone-fit.ts: `JUNCTION_ROTATION = 270` is removed.
  - `FitBody` gains an optional `requiredRotation`.
  - New `withRequiredRotations(bodies, rules, rulesPath)` reads orientations.required through orientation.ts
    `declaredOrientations` and attaches each rotation to its body. It refuses a rule that names a part not on the board.
  - `alongEdge` measures a wire pad group's run at its `requiredRotation`. A body with none is refused by name: "Jxx
    runs along the <edge> edge and has no required rotation ... not defaulted".
- Callers updated:
  - circuits/h7-seed-bench/layout/board-geometry.ts (OUTLINE_SEARCH.bench.lowerBound, which reads the rules
    pcb-board.json names)
  - docs/h7-seed-bench/intent-render/intent.ts (not run, so no drawing changed)
  - tests/circuits/h7-seed-bench-zone-fit.test.ts, tests/circuits/h7-seed-bench-intent.test.ts and
    tests/pcb/size-search.test.ts
- New test in the zone-fit test, written first; it failed on the missing export. It checks that J23 is read at 270 and
  J19 at 90, that raw bodies are refused, that J27 at 0 gives a shorter north run than at 270, and that a rule naming
  J99 is refused.
- `bun run typecheck` passes.

firstFitDepth, measured by scratchpad fit.ts. HEAD's zone-fit.ts was copied beside the new one for the "before" figure,
then deleted.

| Criteria | zone-fit | firstFitDepth | Binding just below it |
| --- | --- | --- | --- |
| Approved | HEAD (fixed 270) | 137.3 | centre_west and seed_side overlap by 0.06 mm2 on one face (intent_zone_overlap) |
| Approved | new (rules) | 137.3 | the same |
| Proposal | new (rules; five west junctions at 0) | 161.2 | controls_north: its 4 wire pad groups need 44.84 mm along the north edge and the zone has 44.82 |
| Proposal | HEAD (fixed 270), for comparison | 161.2 | the same |

- At 161.1 the proposal also fails controls_south: 44.84 needed, 44.82 available.
- At 161.2 and at 165 the proposal has no findings.
- This agrees with the drafter's 161.2, binding controls_north's wire pad groups. The rotation of the west five does
  not move the figure, as CHANGES.md says.

## 3. Text against its own pads and courtyard: the five at rotation 0 / text 270

The board is the seed input, `prepareSeedInput`, made in a scratch copy of the board directory. The copy was
drafted/h7-seed-bench/zz-scratch-proposal-seed: the top-level files, with the proposal's floorplan-intent.json and
placement-rules.json over them. It was deleted after the run. Neither the seeder's search nor the router was run.
- The runner accepted the proposal: it turned 17 parts with no refusal. Before this change it refused here.
- The texts are footprint-local, so where the part sits does not matter.
- Measurement: scratchpad text-overlap.py, with pcbnew.
  - Each text's glyph polygon (TransformTextToPolySet) is intersected with each of its own pads' copper polygons.
  - It is also subtracted from the part's F.CrtYd courtyard.
  - These are copper shapes, not solder-mask openings. With mask expansion the overlaps would be at least as large.

| Part | Text | Over its own pads (mm2) | Outside its courtyard (mm2) |
| --- | --- | --- | --- |
| J23 | IN L | none (bbox reaches y 160.098; pad T starts at 159.975) | 0.3538 |
| J23 | T | pad T 0.0094 | 0 |
| J23 | S | none | 0 |
| J24 | IN R | none | 0.3826 |
| J24 | T | pad T 0.0094 | 0 |
| J24 | S, TN | none | 0 |
| J35 | EXP | none | 0.3433 |
| J35 | T | pad T 0.0094 | 0 |
| J35 | R | pad R 0.0005 | 0 |
| J35 | S | none | 0 |
| J35 | RN | pad RN 0.0005 | 0.1880 |
| J25 | OUT L | pad T 0.2374 | 0.5977 |
| J25 | T | pad T 0.0094 | 0 |
| J25 | S | none | 0 |
| J26 | OUT R | pad T 0.3614 | 0.6120 |
| J26 | T | pad T 0.0094 | 0 |
| J26 | S | none | 0 |

So it OVERLAPS:
- Every item name (IN L, IN R, EXP, OUT L, OUT R) runs north from its anchor at local (0, -2.4) past the courtyard's
  north side.
- OUT L and OUT R also run south onto pad T (0.24 and 0.36 mm2).
- Every "T" pin name overlaps pad T slightly (0.0094 mm2). J35's R and RN touch their pads (0.0005 mm2), and RN leaves
  the courtyard's south side (0.188 mm2).

For comparison, the same five on the approved seed input (rotation 270, text 270):
- no text over any of its own pads;
- OUT L and OUT R already leave the courtyard, by 0.1873 and 0.2158 mm2.

As the brief directs, this is reported and not fixed.

## 4. Test suite

`bun test --timeout 60000`, with kicad-cli on PATH, at e121d403: 5165 pass, 16 fail, 5181 tests across 469 files,
583 s.

The 16 failures, by file, are exactly the known pre-existing set:
- h7-seed-prototype-board: 2
- h7-seed-prototype-geometry: 4
- h7-seed-prototype-intent: 5
- h7-seed-prototype-tall-parts: 2
- anchors-check: 1, "anchors survive the run"
- run-layout.test.ts: 2, the R30 "seed input locks J1 and J2" and the input set's "declares every role" (that test
  lives in run-layout.test.ts)

There are no new failures. The targeted files all pass: orientation (7), zone-fit, intent and size-search (30).

## 5. Commits

- 6a2454b6 h7 Seed bench: the runner sets a required silkscreen text angle, not only keep-upright (G345)
- e121d403 h7 Seed bench: zone-fit reads each junction's rotation from the rules (G345, review M-5)

Before each commit, `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype
boards/h7-seed-prototype docs/h7-seed-prototype` passed. The owner's uncommitted h7-seed-prototype.kicad_pro was not
staged. No criteria file was edited.

## Concerns

1. The proposal's own scripts now refuse. proposed-compact/measure-first-fit.ts and render-intent.ts pass raw
   `readBoardBodies` output to firstFitDepth. They now refuse at J23 ("runs along the west edge and has no required
   rotation"), where before they silently measured every junction at 270. They still typecheck. They are in
   proposed-compact/, which I may not edit. Whoever owns the proposal should wrap the bodies in
   `withRequiredRotations(bodies, rules, rulesPath)`.
2. Text overlap at rotation 0 / text 270 (section 3). With this runner the proposal runs, but its item names cross
   the courtyard's north side and OUT L / OUT R sit on pad T. Whether that matters, and what to do about it, is open:
   the review's options 1 and 3, or moving the text anchor, which is a footprint/library change.
3. Raw sha256 of a seed input is not reproducible run to run, because KiCad regenerates 36 uuids on save. Any future
   byte-identity claim on a written board needs the uuid mask, or it will report a change that is not there.
