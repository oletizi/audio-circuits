Task 10 text-angle tool change: independent review (1b50009c..e121d403)

Spec verdict: PASS (✅)
Quality verdict: approved (Minor findings only)
Findings: Critical 0, Important 0, Minor 8

Reviewer's position: I read the brief, the implementer's report, the review package, and CLAUDE.md and CONSTITUTION.md at
HEAD. I edited no repository file and made no commit. Scratch work is under the session scratchpad (rv-uuid-compare.py).

## What I ran

- `bun test --timeout 60000 tests/pcb/orientation.test.ts tests/circuits/h7-seed-bench-zone-fit.test.ts`, with
  kicad-cli on PATH: 16 pass, 0 fail. The zone-fit run printed `first fit: 137.3 mm deep (binding: centre_west and
  seed_side overlap by 0.06 mm2 on one face (intent_zone_overlap))`.
- A line-by-line comparison of the implementer's kept seed inputs (scratchpad before1/before2/after1/after2.kicad_pcb)
  in rv-uuid-compare.py. Results are in section 2.
- The implementer's text-overlap.py, run on after1.kicad_pcb (the approved seed input after the change) for J25 and J26.
  It reproduces the report's approved-criteria figures exactly: OUT L is 0.1873 mm2 outside its courtyard, OUT R is
  0.2158 mm2, and no text sits over its own pads.
- footprint-orientations.py `read` on after1 for J19, J22, J23, J27 and J35. Every junction is unlocked at 270 with
  text drawn at 270. J19 is locked at 90 and has no text rule.
- `bun drafted/h7-seed-bench/h7-seed-bench/proposed-compact/measure-first-fit.ts`. It now throws in firstFitDepth
  (see m-6).
- `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype
  docs/h7-seed-prototype`: no differences.
- `git diff --stat 1b50009c HEAD -- drafted/h7-seed-bench docs/known-gaps.md`: empty. No criteria file and nothing in
  proposed-compact/ changed.
- git grep for `"orientations"` across every JSON file: only the bench's placement-rules.json, the proposal's, and the
  bench's run records carry it.

## 1. Does a part required at R with text T now leave the orientations step at R and T? Is the check unchanged?

Yes, for every unlocked part.

- tools/pcb/orientation.ts:118-157 `setOrientations` sends `textAngle`. It also sends `textUpright: false` whenever a text
  angle is stated, so keep-upright is always cleared first.
- tools/pcb/footprint-orientations.py:66-69 then sets the angle of every text in `texts(fp)` whose drawn angle is
  wrong. `texts(fp)` is the same set `read` reports and the check grades: Reference, Value and the footprint's own
  PCB_TEXT items, each only if it is on a silkscreen layer and visible.
- The post-write re-check (orientation.ts:151, `orientationFindings(out, todo)`) is unchanged. So a write that misses
  still refuses before seeding.
- The new test (tests/pcb/orientation.test.ts:73-83) requires J27 at 0/270 and asserts rotation 0 with no findings.
  `orientationFindings` requires every one of those texts to be drawn at 270, so the test checks both halves.

The grading check is unchanged:
- `orientationFindings` (orientation.ts:98-111) has no diff.
- footprint-orientations.py `read` and `texts` have no diff.
- run-checks-layout.ts is untouched.
- The only changes in orientation.ts are to `setOrientations`, the spec it writes, and doc comments.

The locked case is not covered. See m-2.

## 2. Are the approved behaviour and the box version truly unchanged?

### Approved bench criteria

The uuid-masked equality argument is sound, and I checked a stronger form of it. In the four kept files, which all have
58224 lines:

- before1 and before2 differ on 36 lines, and after1 and after2 differ on 36 lines. Every one of those lines differs
  only inside `(uuid "...")`.
- Every before/after pair also differs on 36 lines, and none of those differs outside a uuid.
- The lines where before1 and after1 differ fall wholly inside the set of lines that already vary between two runs of
  the same code. 0 lines fall outside that set, and the set has 36 lines.

So the change does not merely leave the file equal under a mask over all 5375 uuids. Its output differs from the old
output only at the 36 places where the old code differs from itself.

The code path agrees with this. For a junction at 270/270, clearing keep-upright and turning the part already draws the
text at 270. The new `if` (footprint-orientations.py:68) is therefore never true, and `SetTextAngleDegrees` is never
called.

Two things limit what this establishes:
- I did not regenerate the "before" files myself. I relied on the implementer's kept files and their stated provenance:
  two runs of `prepareSeedInput` at 1b50009c.
- The proof is a scratch measurement and not a committed test (m-3).

firstFitDepth: the zone-fit test at HEAD prints 137.3 with the binding the report gives. tests/pcb/size-search.test.ts
holds the CLI's lower bound equal to firstFitDepth. I did not re-measure the proposal's 161.2.

### Box version

The box is not touched:
- tools/pcb/orientation.ts and footprint-orientations.py are reached only through `setOrientations`, which is called
  with `orientationsOf(config.rules)`.
- The box's rules carry no `orientations` block, so `declaredOrientations` returns [] and `setOrientations` returns
  before writing anything (`todo.length === 0`).
- zone-fit.ts and board-geometry.ts are under circuits/h7-seed-bench. Nothing on the box side imports them.
- The box-directory diff against 62f46517 is empty.

## 3. Does zone-fit's per-junction rotation replace the constant without a silent default? Every caller

Yes.
- `JUNCTION_ROTATION` is gone.
- `alongEdge` (circuits/h7-seed-bench/layout/zone-fit.ts:111-126) throws by name when `requiredRotation` is undefined,
  and throws when the required rotation is not a quarter turn.
- `withRequiredRotations` (zone-fit.ts:60-67) reads the rules through `declaredOrientations`, which refuses a malformed
  entry or a duplicate. It also refuses a rule that names a ref not on the board.

Every caller of firstFitDepth, zoneFindings and widthFloor (git grep):
- circuits/h7-seed-bench/layout/board-geometry.ts:57-63 (`OUTLINE_SEARCH.bench.lowerBound`): wrapped. It reads the rules
  file that pcb-board.json names, which is the same file `partGapMm` reads.
- docs/h7-seed-bench/intent-render/intent.ts:45: wrapped, with the same RULES object it already used for the gap.
  rulesPath is the label "placement-rules.json". That only appears in messages, and it matches the label already used
  on line 44.
- tests/circuits/h7-seed-bench-zone-fit.test.ts: every call uses the wrapped `BODIES`, except the deliberate
  `RAW_BODIES` refusal case (line 125).
- tests/circuits/h7-seed-bench-intent.test.ts:135-137: wrapped.
- tests/pcb/size-search.test.ts:57-63: wrapped.
- circuits/h7-seed-bench/layout/outline-size.ts:129: prose only.
- drafted/h7-seed-bench/h7-seed-bench/proposed-compact/measure-first-fit.ts and render-intent.ts: NOT wrapped, and they
  now throw at J23 (confirmed by running measure-first-fit.ts). This is loud, not silent, and these files may not be
  edited under this task. See m-6.

## 4. The text-overlap measurement (report concern 2)

### What it does

text-overlap.py takes three steps for each visible silkscreen text of each named part. That is the same set the
orientations check reads.
- It builds the glyph's stroke polygon (`TransformTextToPolySet`, clearance 0, max error 0.005 mm, ERROR_INSIDE).
- It intersects that polygon with each of the part's own pads, using the copper shape on F.Cu.
- It subtracts the part's F.CrtYd courtyard from the polygon.

This is sound for what it claims, for three reasons:
- It uses the glyph strokes, not a bounding box.
- The texts are footprint-local, so measuring on the seed input before placement is valid for a part's own pads and
  courtyard.
- The board's `pad_to_mask_clearance` is 0, so the copper shape is the mask opening the board itself declares.

I reproduced the approved-criteria rows exactly.

Small biases:
- ERROR_INSIDE on both polygons makes the areas slightly low, by the order of the 0.005 mm error. That does not matter
  at these magnitudes. It could matter for the 0.0005 mm2 "touch" rows on J35's R and RN, which are at the resolution
  of the method.

### What it does not establish

1. Overlap with OTHER parts' pads, silkscreen or courtyards. Under G341, courtyards may touch, so text that leaves its
   own courtyard (0.34-0.61 mm2 for every item name at 0/270) can land on a touching neighbour's pads or text. That
   depends on placement and is only known after the placer runs.
2. Overlap with the part's own silkscreen graphics, which KiCad reports as `silk_overlap`.
3. What KiCad DRC would report. DRC measures silk against the solder-mask opening with its own clearance. This method
   measures geometric intersection at 0 clearance.
4. What a fab does with silk over exposed copper. It usually clips it, so part of OUT L / OUT R would not print.
5. Whether this matters. That is the owner's judgement, and the measurement does not touch it.

### Would any criterion refuse a board with this overlap?

No. No criterion in this repository refuses it.

- drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_dru has one silk rule, "no silkscreen under a washer"
  (`silk_clearance` 1.9 mm). Its condition is `B.Pad_Type == 'NPTH, mechanical'`, so it applies only to the NPTH holes
  MH1-MH4, not to junction pads.
- h7-seed-bench.kicad_pro `board.design_settings.rule_severities` sets only `courtyards_overlap`, `items_not_allowed`
  and `missing_courtyard` (all error). `silk_over_copper`, `silk_overlap` and `silk_edge_clearance` therefore take
  KiCad's defaults, which are warnings.
- tools/pcb/drc-policy.ts:5-18 (the policy table) fails a DRC report on any error-severity violation, on
  `schematic_parity`, and on REQUIRED_ACTIVE_CHECKS (`items_not_allowed`, `courtyards_overlap`, `missing_courtyard`) at
  any severity. Warnings are "counted and reported, not failed".
- docs/h7-seed-bench/decisions.md:1518, 1574 and 1821 record bench runs passing DRC policy with 104-116
  `silk_over_copper` and 199 `silk_overlap` warnings.
- No check in tools/pcb/run-checks.ts or run-checks-layout.ts reads silkscreen-to-pad geometry. The `orientations` check
  reads only angles.
- Text leaving a courtyard is no criterion at all. The courtyard check is courtyard against courtyard.

The nearest written statement is decisions.md:56, "The courtyard covers pads and text". It is prose about the generated
footprint, not a check, and the approved board already contradicts it (m-7).

## 5. Findings

m-1 (Minor) tools/pcb/run-stage.ts:19-20. The module comment still says each part is turned with "its silkscreen
keep-upright cleared when the rule states a text angle". It does not say the runner now also sets the text angle.
orientation.ts's comments were updated; this one was missed.

m-2 (Minor) tools/pcb/orientation.ts:124-127 and tools/pcb/footprint-orientations.py:60-64. A LOCKED part already at
its required rotation is skipped (`continue`) before the text step. A locked part with a `silkscreen_text_angle` whose
text is not drawn there therefore leaves the orientations step without T, and it is not re-checked at seed time (the
post-write check covers only `todo`). This behaviour predates the change, and the grading check would still name it, so
it is loud late rather than silent. But the brief's property holds only for unlocked parts. No bench or proposal part is
in this case today: J19 is the only locked required part, and it has no text rule (measured on after1).

m-3 (Minor) No committed test holds the approved behaviour unchanged. The byte-identity evidence is a scratch
measurement (seed-sha.ts plus kept files). The new orientation test asserts the rotation and no findings, but not that
each text's position (anchor) is unchanged; "about its own anchor" rests on the pcbnew API's behaviour. A regression
test would close both: seed the approved rules, and compare the junctions' text (at ...) positions and angles against
the old seed input.

m-4 (Minor) tools/pcb/footprint-orientations.py:66-69. The script accepts `textAngle` with `textUpright` not false. In
that case it would set the angle with keep-upright still on, which can draw the text 180 degrees away. orientation.ts
never sends that combination, and the TS re-check would refuse it, so this is a latent contract gap in the script, not
a live defect. A one-line refusal in the script would close it.

m-5 (Minor) tests/circuits/h7-seed-bench-zone-fit.test.ts:146-157, `orientationEntries`. It re-implements parsing that
`declaredOrientations` already does, and `refs.map(String)` coerces a non-string ref silently. That is harmless in a
test fixture read from the approved file, but it is a second, laxer parser beside the real one.

m-6 (Minor for this change; a follow-up for the controller) Three proposal files are now stale or refuse:
- drafted/h7-seed-bench/h7-seed-bench/proposed-compact/measure-first-fit.ts:46 and render-intent.ts:47 pass raw
  `readBoardBodies` output to firstFitDepth and now throw at J23.
- measure-first-fit.ts:14 and CHANGES.md:106 say zone-fit holds every junction at 270 (`JUNCTION_ROTATION`), which is
  no longer true.
The task's constraints forbid editing proposed-compact/, so the implementer correctly reported this and did not fix it.
It must be settled before the proposal's figures are reproduced or the proposal is promoted.

m-7 (Minor, predates this change; record only) docs/h7-seed-bench/decisions.md:56 says "The courtyard covers pads and
text". On the approved seed input, J25's OUT L text is 0.1873 mm2 outside its courtyard and J26's OUT R is 0.2158 mm2
outside. I reproduced both with text-overlap.py on after1.kicad_pcb. The written claim is false today, and at the
proposal's 0/270 every item name breaks it.

m-8 (Minor, process) Report lines 5-9: the implementer's instruction check was a structural comparison by paragraph
heads plus eight passages, "not a byte diff". CLAUDE.md's "DO NOT CHECK THIS BY EYE - DIFF THE PASSAGE AGAINST HEAD"
asks for the mechanical comparison. Its observation that CONSTITUTION.md has eight principles while CLAUDE.md's opening
lists seven is a real repository gap worth passing to the owner.

## Other checks with nothing to report

- TypeScript: the diff has no `any`, no `as` cast and no @ts-ignore. Imports are relative with .ts. Line counts:
  zone-fit.ts 294, orientation.ts 157, board-geometry.ts 162, zone-fit test 143.
- Refusal messages name what is missing, where to fix it and why it is not defaulted (zone-fit.ts:114, 62).
- Tests came first per the report. I did not re-establish the red state myself.
- No criteria file, size-search file, run record or known-gaps entry changed in the range.
