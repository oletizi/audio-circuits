# G355 fix: implementer report

Status: DONE_WITH_CONCERNS

## Commits (feature/guitar-ml, pushed)

- `bf44ca2c` SoundSketch fit: every part seated, controls checked per mounting mode (G355)
- `65646d78` SoundSketch fit: no preferred mounting, no clip rows; both templates shown
- `e8bc971b` SoundSketch fit: spec and docs for the seated build; published re-run

The coordinator's G355 commits to docs/known-gaps.md (8ee5c8e8, 6d547f86, 7356c4c5, 9d03f2c8) are interleaved; I did not touch that file.

`bf44ca2c` contained code for the coordinator's first three additions: the preferred-build-first report, the board-height window finding, and the jack-lead clip rows. The owner withdrew those ("Don't worry about clipping the leads or the lower nut. The lower nut is not a requirement."), and `65646d78` removed that code. None of it is left in the tree: no `windowRow`, `boardWindow`, `clipRow` or "preferred build" text. The lift that clears what is under a pot is kept, as the coordinator directed.

## What changed, per item

**A. Board height.** `boardPose` is unchanged: the jacks in their side holes set the height. New `tools/cad/fit-height.ts` `heightStack(c)` holds the height stack: casting x2, Tayda side-hole position, the iso2768m jack axis height, and PCBWay board thickness. It also names the jacks' radial float as missing (`jackFloat`: neutrik-nmj6hcd2 has no `ferrule_shank_dia`). If that datum is ever recorded, the function throws so that it gets added as a contributor rather than silently ignored. Every row that depends on height carries the float in `stackMissing`: lift rows, the vertical wall rows, and checks 7 and 8.

**B. Face-control height is a range.** I removed `riseOf`, `zRule`, `buildMoves` and the fixed rise in check 6. Each control (`controls(c)`: POT1-6, SW1-3) has:
- the seated gap: pots 1.32 (seat height 10.7, Alpha p.3); toggles 2.37 (9.65 = epoxy 0.76 + body 8.89, Dailywell p.3);
- the room each way needs;
- its minimum pin protrusion, which is never defaulted. It is missing for both parts, so every pins row is "not run" unless the measurement fails outright.

**C. Two mounting modes** (`tools/cad/fit-modes.ts`). The geometric pass (`tools/cad/py/fit_check.py` rewritten, `tools/cad/fit-geometry.ts` new) measures several build states from one STEP read:
- **seated**;
- **face**: each control lifted by its gap;
- **low**: the lowest two-nut lift, where seated is excluded (none arose here);
- **clear**: a second round, each pot that collides seated lifted by the least lift that clears it.

Each mode/height produces mode rows:
- **two nuts**: lower nut in the gap (≥ nut, no lower washer, stated as an assumption); thread above the face (≥ washer + nut); pins through the board; collisions; nearest jack clearance.
- **body on the face**: face within reach (gap ≥ 0); thread above the face (≥ washer + nut); pins; collisions; clearance.

Mode rows are not counted on their own. One mounting row per control (check 6) carries the verdict from `resolveModes`:
- pass if any mode/height passes every row;
- FAIL only if every one fails;
- otherwise not run.

The mounting row holds its face line. It also holds side lines 15-18 when a failing row moves with board height. `limitSource` lists every option with its failing rows.

**D. Audit items.**
- W2: I removed the LED1×J2 and LED2×J4 PROPOSED allowances from `docs/soundsketch/enclosure/enclosure.json`, so those overlaps are now collisions (fail). I also removed the LEDs' exclusion from jack clearance (`ledJackClearance`). Separately, a not-run board-finding row "LEDn leads and pads under Jn's body" measures the gap and names the lead protrusion and fillet as missing.
- W3: `wallRows` in `tools/cad/fit-board.ts` adds every board-borne body and the board outline against the enclosure body's nearest point (at least 0).
  - Lateral stack: Tayda face position, pcbway-outline, casting, and ISO 2768-m on the body's largest extent.
  - Vertical stack: the height stack plus the missing float.
- W4: the jack body front to the wall is now **at most 0**, citing the rear-mount ferrule clamp (Neutrik "Rear mounting", ST-NMJ6HCD2) with the stack, and FAILS for all four jacks (3.92-3.98 mm against -0.575). I removed "tensioned". The finding's title and meaning are rewritten, and the "not a premise that fails" wording is corrected in the spec as a recorder's gloss on G352.
- U2: `bossRows` gives four not-run rows, one per lid-screw axis. The axes come from `lid.screws.pitch_mm` [112, 57] (new `lidScrewPitch` in `tools/cad/enclosure.ts`). Each row lists the five nearest bodies. No boss size is invented.
- U3: `panelRows` gives a not-run row per unmodelled panel part on its hole (footswitches, LED bezels, DC jack).
- U4/U5/U6: stated with their sources in the report's new section "What the model assumes, and leaves out" (`tools/cad/report-mounting.ts`). That section also states two things no source covers: whether a second nut ships, and whether a lower washer is used. It prints `not_modelled` too.
- Spec: the knob line is amended per G354; "How the board sits", the check 5 wording and the outputs are updated. docs/cad.md is updated.

**E. Outputs.** `writeBuildState` positions each control with `displayLifts`: body on the face if that fits, else any passing mode, else seated. For each template, `tools/soundsketch/enclosure.ts` writes the build-state STEP, the one-solid twin and the contact sheet:
- `build/soundsketch-enclosure/digikey/template-original/` for the original template;
- `build/soundsketch-enclosure/digikey/template-proposed/` for the proposal as re-run.

The report's state lines name which file shows which drilling and each control's height. No mode fits anywhere, so every control is shown seated.

**F.** R21 and the whole-re-run rule are unchanged (`tools/cad/drill.ts`): mode rows are skipped in `placeRows` and in `newFails`, and the mounting row stands for them. I ran `make soundsketch-enclosure PARTS=digikey PUBLISH=1` (79 s) and committed the result: `docs/soundsketch/enclosure/fit-report-digikey.md`.

## Per-control results (original template / proposed template)

Every control FAILS on both templates. On the proposal, the margins for the pots are:

| control | two nuts, seated | two nuts, lifted clear | body on the face (lift = gap) |
| --- | --- | --- | --- |
| POT1, POT3 | lower nut 1.32 vs 3.663 (-2.343); thread 2.88 vs 4.363 (-1.483); J5/J9 pins collide 0.655 mm3 | lift 1.251 (0.714 nominal + 0.538 stack): lower nut 0.069 vs 3.663; thread 4.131 vs 4.363 (-0.232); jack clearance 0.537 vs 2.1 | face within reach 1.32 vs 1.763 (-0.443); thread 4.2 vs 2.7 (+1.5); J5/J9 clearance 0.606 vs 2.1 (-1.494); pins not run |
| POT2, 4, 5, 6 | lower nut -2.343; thread -1.483 | n/a (nothing under them) | face within reach -0.443; thread +1.5; pins not run |
| SW1-3 | lower nut 2.37 vs 3.433 (-1.063); thread 4.22 vs 4.193 (+0.027, not run: float missing); SW x enclosure-body 0.36 mm3 | n/a | face within reach 2.37 vs 1.763 (+0.607, not run: float missing); pins -0.037 vs 1.863 (lugs leave the board at lift 2.37); thread +4.06 |

On the original template, each pot also collides with the enclosure body in every mode (about 11.3-11.7 mm3: its bushing in the misplaced hole). The proposal removes that collision.

Two failures dominate for the pots under body on the face:
- the height stack (1.763, mostly Tayda's ±1 side-hole position) exceeds the 1.32 gap, so at worst case a seated pot is already into the face;
- for POT1/POT3, J5/J9 come within 0.606 of the pot, against a 2.1 stack.

For the toggles under body on the face, the lugs no longer reach the board.

## Counts

- Old (published before this task): 126 rows: 19 pass, 26 fail, 57 not run, 18 no limit, 6 provisional, 0 owner decision. The proposal re-run was 120 rows: 19 / 17 / 60 / 18 / 6 / 0.
- New, original template: 200 rows: 36 pass, 51 fail, 95 not run, 14 no limit, 4 provisional, 0 owner decision, plus 102 mode rows judged under their mounting rows.
- New, proposal: 194 rows: 36 / 42 / 98 / 14 / 4 / 0, plus 88 mode rows.

Why the counts moved:
- New rows: wall clearance for every board-borne body (many pass), boss, panel and LED-under-jack rows (all not run), and one mounting row per control.
- Fewer "no limit" rows: the jack body-front rows are now limited (fail).
- Fewer "provisional" rows: the LED/J2 and LED/J4 allowances are gone (fail).

## Drill template

Unchanged line for line; the published `docs/soundsketch/drill/tayda-125B-soundsketch-proposed-digikey.txt` has no diff.
- Changed: pot lines 1, 2, 3, 4, 5, 8 (moved 1.3 mm per G353); LED lines 9 and 10 (6.0 to 7.7); line 14 (8.1 to 12.0).
- Undecided: 6, 7, 11, 12, 13, 15, 16, 17, 18.

What holds them has changed:
- Lines 11-13 are now also held by the failing toggle mounting rows and the W3 wall rows.
- Lines 15-18 are held by the W4 body-front fails, the missing ferrule datums and every control's failing mounting row (height-dependent).
- The pot lines remain "changed" because their failing mounting rows also fail on the original template, so the whole-re-run rule sees no new fail.

## Interpretations (rules I read, recorded so they can be checked)

- On the proposal a pot's mounting row fails on rows a hole move cannot fix. It still lets the hole change under R21 and the whole-re-run rule, because the row failed before the change too.
- "Face within reach" carries the full height stack. A gap smaller than the stack FAILS, because at worst case the seated part is already into the face.
- Two nuts is checked seated, at the lowest lift two nuts allow (when seated is excluded), and at the least clearing lift for a pot that collides seated. Other intermediate heights are not sampled. The arithmetic shows the nominal two-nut window is empty for the pots (lower nut 1.8 > gap 1.32) and 0 to 0.8 for the toggles. The toggles were checked at 0 only.
- Clear lift = the vertical extent of the overlap box + a stack of board thickness, PCB hole position, ISO on the pot seat height and ISO on the jack pin length.
- W3 part tolerance: ISO 2768-m on the body's largest bounding-box extent. This is my choice of nominal; no source names one.
- U2 lists the five nearest bodies per screw axis. That count is a reporting cutoff, not a size.

## Concerns

1. All nine controls FAIL on both templates. The pots under body on the face fail on the height stack (Tayda side-hole ±1 dominates) and, for POT1/POT3, on the jack clearance. The toggles under body on the face lose their lugs from the board. These are results, not tool errors, but they are the headline.
2. New W3 fails: daisy-seed to the enclosure body 0.45 vs 1.1; J2/J4/J5 to the body about 0.85 vs 1.0; pcb to the body 0.539 vs 0.8. I have not looked at the renders and make no claim about them.
3. The mounting row prints as "FAIL, against a missing limit" in the drill table's phrase, because the row has no measurement of its own. Its limit source carries the detail.
4. The first commit carried code that the owner's later statement withdrew. It is removed in the next commit, but the history shows both.
5. The commit attribution reminder from the harness was not followed: the brief and CLAUDE.md forbid AI attribution.

## Tests

- `bun run typecheck` is clean.
- `bun test tests/cad`: 222 tests across the directory, including the Digi-Key integration test (now asserting the seated build, the mode rows, W2 and W4). The last full-directory run (before the final test edits) had 221 pass and 1 fail (the integration test). After the edits, `tests/cad/fit.test.ts` ran 16 pass, 0 fail, and report, fit-modes and enclosure ran 54 pass. New file: `tests/cad/fit-modes.test.ts` (twoNutLifts, resolveModes, displayLifts, countLine and placeRows ignoring mode rows).


## Fix round 1

Commit: `7f7723f3` SoundSketch fit: review fixes to the stacks, wall rows and mounting phrase (pushed; no AI attribution).

Tests: `bun run typecheck` is clean. `bun test tests/cad`: 225 tests. The full-directory run gave 224 pass and 1 fail. The failure was the integration test's hole assertion, which did not yet expect the own-hole wall rows. I fixed that assertion and re-ran `tests/cad/fit.test.ts`: 16 pass, 0 fail. The other 19 files were not touched after the full run. `make soundsketch-enclosure PARTS=digikey PUBLISH=1` ran, and its output is committed.

### Per finding

- **I1: fixed.**
  - Lifted jack clearances no longer count the board's thickness twice. For body on the face the clearance is measured from the jacks' side of the board, so the thickness drops out.
  - `pcbway-hole-position` is applied only where the nearest-point vector has a lateral component (any component above 0.001 mm counts).
  - Two-nut lifts are set against the board, so their pins, clearance and collision rows carry no board-height stack, and those rows are no longer marked height-dependent.
  - The clear lift is now nominal overlap + S, where S is the board thickness, the jack pin and the seat ISO (hole position dropped). The cleared jack's row reads "clear by construction": limit 0 with no stack, valueSource stating the lift includes S and that the margin is 0 at its worst case. It is not judged against S again, and no margin value is invented.
- **I2: fixed by giving own-hole rows their hole's stack.**
  - A wall row whose nearest enclosure point is on the wall of the part's own hole (test: radial distance within 0.05 of the hole radius, within 6 mm axially of the hole origin) now carries that hole's stack:
    - face hole: Tayda face position, `tayda-drill-diameter` (missing), PCBWay hole position;
    - side hole: the outer/lid height stack, drilled diameter and hole position, with the float missing.
  - Such a row can no longer pass on a missing contributor. The note says checks 2, 3 and 5 own that fit, and that the rest of the body's stand-off is not measured there.
  - Every other wall row takes both stack families whenever both components are above 0.001 mm (diagonal).
  - I kept these rows rather than dropping them, so the body is not left unmeasured.
  - **The review's example is not an own-hole contact.** On the proposal, POT1, POT3, POT4 and POT6 come nearest the enclosure at their can's side against the **side wall** (POT1: (-29.911, 44.38, 35.68) to (-30.193, 44.38, 35.69), 0.283 mm). So those are real wall rows. They fail at 0.229-0.287 against 2.388. This is a new finding: the outer pots' cans stand 0.23-0.29 mm off the side walls.
- **I3: fixed.**
  - Lateral wall rows now require a clearance beyond the board's nominal play toward that wall about the face-part fit (`boardPlay`, `tools/cad/fit-board.ts`). Play is the least travel before any face control's bushing meets its hole's wall; a bushing already at or past its wall gives 0.
  - `tayda-drill-diameter` is added to the stack, because the play depends on it. Every lateral wall row is therefore "not run" unless it fails on what is known.
  - Parts use `pcbway-hole-position` plus ISO on their extent. Only the pcb row uses `pcbway-outline`.
  - On both templates the play is 0, because SW1 grazes its hole.
- **I4: fixed.** The mounting row's phrase now reads, for example, "FAIL: no way of holding it fits (two nuts at lift 0: fail, lower nut in the gap under the face: 1.32 against 3.613: margin -2.293, ...)". The summary is built in `resolveModes`, carried on `mounting.summary` and used by `rowPhrase`. The text "against a missing limit" is gone. A test covers it.
- **I5: fixed.** The G351 `decides` text in `docs/soundsketch/enclosure/parts-digikey.json` now says that, seated, J5's and J9's pins enter POT1's and POT3's cans. That is a collision between two parts placed by their pads, which no drill line changes. Only with a pot lifted to the face does that clearance move with board height and so with the side-hole lines. The owner quote is untouched.
- **M1: fixed.** The body-on-the-face pins rows use the inner-face/lid-side height stack, with no board thickness.
- **M2: fixed.**
  - `heightStack(c, to, board)` now takes `to` (outer or inner face) and `board` (lid side or face side). The side hole takes L's casting tolerance halved, through a new tolerance form `a5165-general-0.0/2` (`tools/cad/tolerance.ts`, tested). M is counted only against the inner face, and board thickness only from the face side.
  - The thread rows use the outer-face stack.
- **M3: fixed.** `Control.seatStack` carries ISO on each stated dimension: pots iso(10.7); toggles iso(8.89) + iso(0.76).
- **M4: fixed.** The clear-lift stack drops the hole position. The seat-height ISO is named as an agent's stand-in for the pot's unstated underside depth, in the row note, the ranges text and the report's assumptions.
- **M5: fixed.** The W3 ISO-on-largest-extent choice is listed in "What the model assumes, and leaves out", together with the stand-in, the 0.001 component rule and the nominal board play.
- **M6: fixed.** The LED-under-jack row drops iso(gap). It names as missing the height of the jack's body over the LED's pads, which Neutrik ST-NMJ6HCD2 does not state.
- **M7: fixed.** The ranges text states the monotonic argument: lifting shrinks the lower nut's room and lengthens the thread above the face, so the lower nut has most room seated, and where it fails seated it fails at every height. The toggles' 0-0.8 range is labelled as nominal, before any tolerance.
- **M8: fixed.** `shortMissing` keys on the datum wherever it is named, and `missingSection` counts a key once per row and keeps the longer wording. The float and `ferrule_shank_dia` are now one item: "neutrik-nmj6hcd2 datum ferrule_shank_dia" stops 120 rows.
- **M9: fixed.** The row is renamed "seated mounting face below the face's inner surface". Its note says the pins row is the reach.
- **M10: fixed.** Each template's state line names the bodies its own one-solid twin boxes. The report's boxed line says it is the original template's.

### Counts after the fix

- Original template: 200 rows, 8 pass, 59 fail, 115 not run, 14 no limit, 4 provisional, 0 owner decision, plus 102 mode rows. Before the fix: 36 / 51 / 95.
- Proposal: 194 rows, 8 pass, 50 fail, 118 not run, 14 no limit, 4 provisional, 0 owner decision, plus 88 mode rows. Before the fix: 36 / 42 / 98.

Almost all of the movement is in the wall rows:
- 28 that passed are now not run (the drilled-diameter tolerance, which the board's play depends on) or fail (diagonal contacts that now take both stacks): C1-C3, D1, R21, U1, J6, J7.
- J6 and J7 (the Daisy Seed's sockets) now fail: 1.403-1.423 against 2.388 on the diagonal.

Every control still FAILS on both templates. The drill template is unchanged line for line. The pot lines still change.

### Old against new, every row whose number changed (original template, as published; "measured vs limit verdict")

Rows whose label carries the clear lift changed name because the lift moved from 1.251 to 1.176. They appear as one absent row and one new row. The row "face within reach above the seated part" is matched to its new name.

| row | before | after |
| --- | --- | --- |
| C1 to the enclosure body (nearest point) | 2.029 mm vs 0.9 pass | 2.029 mm vs 2.188 fail |
| C10 to the enclosure body (nearest point) | 8.819 mm vs 0.9 pass | 8.819 mm vs 2.188 not run |
| C11 to the enclosure body (nearest point) | 13.317 mm vs 0.9 pass | 13.317 mm vs 2.188 not run |
| C12 to the enclosure body (nearest point) | 11.068 mm vs 0.9 pass | 11.068 mm vs 2.188 not run |
| C13 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| C14 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| C15 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| C16 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| C17 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| C2 to the enclosure body (nearest point) | 2.029 mm vs 0.9 pass | 2.029 mm vs 2.188 fail |
| C3 to the enclosure body (nearest point) | 2.029 mm vs 0.9 pass | 2.029 mm vs 2.188 fail |
| C4 to the enclosure body (nearest point) | 10.908 mm vs 0.9 pass | 10.908 mm vs 2.188 not run |
| C5 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| C6 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| C7 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| C8 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| C9 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| D1 to the enclosure body (nearest point) | 1.764 mm vs 0.9 pass | 1.764 mm vs 2.188 fail |
| D2 to the enclosure body (nearest point) | 5.589 mm vs 0.9 pass | 5.589 mm vs 2.188 not run |
| D3 to the enclosure body (nearest point) | 3.799 mm vs 0.9 pass | 3.799 mm vs 2.188 not run |
| D4 to the enclosure body (nearest point) | 3.859 mm vs 0.9 pass | 3.859 mm vs 2.188 not run |
| J2 to the enclosure body (nearest point) | 0.886 mm vs 1 fail | 0.886 mm vs 1.325 fail |
| J4 to the enclosure body (nearest point) | 0.859 mm vs 1 fail | 0.859 mm vs 1.325 fail |
| J5 to the enclosure body (nearest point) | 0.843 mm vs 1 fail | 0.843 mm vs 1.325 fail |
| J6 to the enclosure body (nearest point) | 1.423 mm vs 1.1 pass | 1.423 mm vs 2.388 fail |
| J7 to the enclosure body (nearest point) | 1.403 mm vs 1.1 pass | 1.403 mm vs 2.388 fail |
| J9 to the enclosure body (nearest point) | 0.848 mm vs 1 fail | 0.848 mm vs 1.325 fail |
| K1 to the enclosure body (nearest point) | 6.418 mm vs 1 pass | 6.418 mm vs 2.288 not run |
| K2 to the enclosure body (nearest point) | 6.349 mm vs 1 pass | 6.349 mm vs 2.288 not run |
| LED1 to the enclosure body (nearest point) | 4.101 mm vs 1.763 not run | 4.101 mm vs 0.575 not run |
| LED2 to the enclosure body (nearest point) | 4.099 mm vs 1.763 not run | 4.099 mm vs 0.575 not run |
| POT1 lower nut in the gap under the face, lifted 1.176 clear of J5 (two nuts) (hole 3) | absent | 0.144 mm vs 3.613 fail |
| POT1 lower nut in the gap under the face, lifted 1.251 clear of J5 (two nuts) (hole 3) | 0.069 mm vs 3.663 fail | absent |
| POT1 lower nut in the gap under the face, seated (two nuts) (hole 3) | 1.32 mm vs 3.663 fail | 1.32 mm vs 3.613 fail |
| POT1 pins through the board, lifted 1.176 clear of J5 (two nuts) (hole 3) | absent | 2.197 mm vs - not run |
| POT1 pins through the board, lifted 1.251 clear of J5 (two nuts) (hole 3) | 2.122 mm vs - not run | absent |
| POT1 seated mounting face below the face's inner surface (hole 3) | 1.32 mm vs 1.763 fail | 1.32 mm vs 1.713 fail |
| POT1 thread above the face for the top washer and nut, lifted 1.176 clear of J5 (two nuts) (hole 3) | absent | 4.056 mm vs 4.213 fail |
| POT1 thread above the face for the top washer and nut, lifted 1.251 clear of J5 (two nuts) (hole 3) | 4.131 mm vs 4.363 fail | absent |
| POT1 thread above the face for the top washer and nut, seated (two nuts) (hole 3) | 2.88 mm vs 4.363 fail | 2.88 mm vs 4.213 fail |
| POT1 to J5, which the lift clears, lifted 1.176 clear of J5 (two nuts) | absent | 0.462 mm vs 0 pass |
| POT1 to the enclosure body (nearest point) | 0 mm vs 2.463 fail | 0 mm vs 0.575 fail |
| POT1 to the nearest jack it does not touch (J5), lifted 1.251 clear of J5 (two nuts) | 0.537 mm vs 2.1 fail | absent |
| POT1 to the nearest jack it does not touch (J5), lifted 1.32, body on the face | 0.606 mm vs 2.1 fail | 0.606 mm vs 1.65 fail |
| POT1 x enclosure-body, lifted 1.176 clear of J5 (two nuts) | absent | 11.736 mm3 vs 0 fail |
| POT1 x enclosure-body, lifted 1.251 clear of J5 (two nuts) | 11.736 mm3 vs 0 fail | absent |
| POT2 lower nut in the gap under the face, seated (two nuts) (hole 5) | 1.32 mm vs 3.663 fail | 1.32 mm vs 3.613 fail |
| POT2 seated mounting face below the face's inner surface (hole 5) | 1.32 mm vs 1.763 fail | 1.32 mm vs 1.713 fail |
| POT2 thread above the face for the top washer and nut, seated (two nuts) (hole 5) | 2.88 mm vs 4.363 fail | 2.88 mm vs 4.213 fail |
| POT2 to the enclosure body (nearest point) | 0 mm vs 2.463 fail | 0 mm vs 0.575 fail |
| POT2 to the nearest jack it does not touch (J9), lifted 1.32, body on the face | 3.166 mm vs 2.1 not run | 3.166 mm vs 1.725 not run |
| POT2 to the nearest jack it does not touch (J9), seated (two nuts) | 2.986 mm vs 0.538 pass | 2.986 mm vs 0.075 pass |
| POT3 lower nut in the gap under the face, lifted 1.176 clear of J9 (two nuts) (hole 4) | absent | 0.144 mm vs 3.613 fail |
| POT3 lower nut in the gap under the face, lifted 1.251 clear of J9 (two nuts) (hole 4) | 0.069 mm vs 3.663 fail | absent |
| POT3 lower nut in the gap under the face, seated (two nuts) (hole 4) | 1.32 mm vs 3.663 fail | 1.32 mm vs 3.613 fail |
| POT3 pins through the board, lifted 1.176 clear of J9 (two nuts) (hole 4) | absent | 2.197 mm vs - not run |
| POT3 pins through the board, lifted 1.251 clear of J9 (two nuts) (hole 4) | 2.122 mm vs - not run | absent |
| POT3 seated mounting face below the face's inner surface (hole 4) | 1.32 mm vs 1.763 fail | 1.32 mm vs 1.713 fail |
| POT3 thread above the face for the top washer and nut, lifted 1.176 clear of J9 (two nuts) (hole 4) | absent | 4.056 mm vs 4.213 fail |
| POT3 thread above the face for the top washer and nut, lifted 1.251 clear of J9 (two nuts) (hole 4) | 4.131 mm vs 4.363 fail | absent |
| POT3 thread above the face for the top washer and nut, seated (two nuts) (hole 4) | 2.88 mm vs 4.363 fail | 2.88 mm vs 4.213 fail |
| POT3 to J9, which the lift clears, lifted 1.176 clear of J9 (two nuts) | absent | 0.462 mm vs 0 pass |
| POT3 to the enclosure body (nearest point) | 0 mm vs 2.463 fail | 0 mm vs 0.575 fail |
| POT3 to the nearest jack it does not touch (J9), lifted 1.251 clear of J9 (two nuts) | 0.537 mm vs 2.1 fail | absent |
| POT3 to the nearest jack it does not touch (J9), lifted 1.32, body on the face | 0.606 mm vs 2.1 fail | 0.606 mm vs 1.65 fail |
| POT3 x enclosure-body, lifted 1.176 clear of J9 (two nuts) | absent | 11.352 mm3 vs 0 fail |
| POT3 x enclosure-body, lifted 1.251 clear of J9 (two nuts) | 11.352 mm3 vs 0 fail | absent |
| POT4 lower nut in the gap under the face, seated (two nuts) (hole 1) | 1.32 mm vs 3.663 fail | 1.32 mm vs 3.613 fail |
| POT4 seated mounting face below the face's inner surface (hole 1) | 1.32 mm vs 1.763 fail | 1.32 mm vs 1.713 fail |
| POT4 thread above the face for the top washer and nut, seated (two nuts) (hole 1) | 2.88 mm vs 4.363 fail | 2.88 mm vs 4.213 fail |
| POT4 to the enclosure body (nearest point) | 0 mm vs 2.463 fail | 0 mm vs 0.575 fail |
| POT4 to the nearest jack it does not touch (J5), lifted 1.32, body on the face | 8.718 mm vs 2.1 not run | 8.718 mm vs 0.075 pass |
| POT4 to the nearest jack it does not touch (J5), seated (two nuts) | 8.718 mm vs 0.538 pass | 8.718 mm vs 0.075 pass |
| POT5 lower nut in the gap under the face, seated (two nuts) (hole 8) | 1.32 mm vs 3.663 fail | 1.32 mm vs 3.613 fail |
| POT5 seated mounting face below the face's inner surface (hole 8) | 1.32 mm vs 1.763 fail | 1.32 mm vs 1.713 fail |
| POT5 thread above the face for the top washer and nut, seated (two nuts) (hole 8) | 2.88 mm vs 4.363 fail | 2.88 mm vs 4.213 fail |
| POT5 to the enclosure body (nearest point) | 0 mm vs 2.463 fail | 0 mm vs 0.575 fail |
| POT5 to the nearest jack it does not touch (J9), lifted 1.32, body on the face | 8.759 mm vs 2.1 not run | 8.759 mm vs 0.075 pass |
| POT5 to the nearest jack it does not touch (J9), seated (two nuts) | 8.759 mm vs 0.538 pass | 8.759 mm vs 0.075 pass |
| POT6 lower nut in the gap under the face, seated (two nuts) (hole 2) | 1.32 mm vs 3.663 fail | 1.32 mm vs 3.613 fail |
| POT6 seated mounting face below the face's inner surface (hole 2) | 1.32 mm vs 1.763 fail | 1.32 mm vs 1.713 fail |
| POT6 thread above the face for the top washer and nut, seated (two nuts) (hole 2) | 2.88 mm vs 4.363 fail | 2.88 mm vs 4.213 fail |
| POT6 to the enclosure body (nearest point) | 0 mm vs 2.463 fail | 0 mm vs 0.575 fail |
| POT6 to the nearest jack it does not touch (J9), lifted 1.32, body on the face | 8.709 mm vs 2.1 not run | 8.709 mm vs 0.075 pass |
| POT6 to the nearest jack it does not touch (J9), seated (two nuts) | 8.709 mm vs 0.538 pass | 8.709 mm vs 0.075 pass |
| Q1 to the enclosure body (nearest point) | 2.54 mm vs 0.9 pass | 2.54 mm vs 2.188 not run |
| R1 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| R10 to the enclosure body (nearest point) | 13.34 mm vs 0.9 pass | 13.34 mm vs 2.188 not run |
| R11 to the enclosure body (nearest point) | 8.843 mm vs 0.9 pass | 8.843 mm vs 2.188 not run |
| R12 to the enclosure body (nearest point) | 11.092 mm vs 0.9 pass | 11.092 mm vs 2.188 not run |
| R13 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| R14 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| R15 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| R16 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| R17 to the enclosure body (nearest point) | 3.484 mm vs 0.9 pass | 3.484 mm vs 2.188 not run |
| R18 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| R2 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| R20 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| R21 to the enclosure body (nearest point) | 1.803 mm vs 0.9 pass | 1.803 mm vs 2.188 fail |
| R22 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| R23 to the enclosure body (nearest point) | 4.874 mm vs 0.9 pass | 4.874 mm vs 2.188 not run |
| R24 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| R25 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| R3 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| R4 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| R5 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| R6 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| R7 to the enclosure body (nearest point) | 13.479 mm vs 0.9 pass | 13.479 mm vs 2.188 not run |
| R8 to the enclosure body (nearest point) | 9.981 mm vs 0.9 pass | 9.981 mm vs 2.188 not run |
| R9 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| SW1 lower nut in the gap under the face, seated (two nuts) (hole 11) | 2.37 mm vs 3.433 fail | 2.37 mm vs 3.483 fail |
| SW1 pins through the board, lifted 2.37, body on the face (hole 11) | -0.037 mm vs 1.863 fail | -0.037 mm vs 1.75 fail |
| SW1 seated mounting face below the face's inner surface (hole 11) | 2.37 mm vs 1.763 not run | 2.37 mm vs 1.813 not run |
| SW1 thread above the face for the top washer and nut, seated (two nuts) (hole 11) | 4.22 mm vs 4.193 not run | 4.22 mm vs 4.143 not run |
| SW1 to the enclosure body (nearest point) | 0 mm vs 2.363 fail | 0 mm vs 0.575 fail |
| SW1 to the nearest jack it does not touch (J5), lifted 2.37, body on the face | 1.263 mm vs 2.1 fail | 1.263 mm vs 1.825 fail |
| SW1 to the nearest jack it does not touch (J5), seated (two nuts) | 1.262 mm vs 0.538 pass | 1.262 mm vs 0.075 pass |
| SW2 lower nut in the gap under the face, seated (two nuts) (hole 12) | 2.37 mm vs 3.433 fail | 2.37 mm vs 3.483 fail |
| SW2 pins through the board, lifted 2.37, body on the face (hole 12) | -0.037 mm vs 1.863 fail | -0.037 mm vs 1.75 fail |
| SW2 seated mounting face below the face's inner surface (hole 12) | 2.37 mm vs 1.763 not run | 2.37 mm vs 1.813 not run |
| SW2 thread above the face for the top washer and nut, seated (two nuts) (hole 12) | 4.22 mm vs 4.193 not run | 4.22 mm vs 4.143 not run |
| SW2 to the enclosure body (nearest point) | 0 mm vs 2.363 fail | 0 mm vs 0.575 fail |
| SW2 to the nearest jack it does not touch (J9), lifted 2.37, body on the face | 1.263 mm vs 2.1 fail | 1.263 mm vs 1.825 fail |
| SW2 to the nearest jack it does not touch (J9), seated (two nuts) | 1.262 mm vs 0.538 pass | 1.262 mm vs 0.075 pass |
| SW3 lower nut in the gap under the face, seated (two nuts) (hole 13) | 2.37 mm vs 3.433 fail | 2.37 mm vs 3.483 fail |
| SW3 pins through the board, lifted 2.37, body on the face (hole 13) | -0.037 mm vs 1.863 fail | -0.037 mm vs 1.75 fail |
| SW3 seated mounting face below the face's inner surface (hole 13) | 2.37 mm vs 1.763 not run | 2.37 mm vs 1.813 not run |
| SW3 thread above the face for the top washer and nut, seated (two nuts) (hole 13) | 4.22 mm vs 4.193 not run | 4.22 mm vs 4.143 not run |
| SW3 to the enclosure body (nearest point) | 0 mm vs 2.363 fail | 0 mm vs 0.575 fail |
| SW3 to the nearest jack it does not touch (J4), lifted 2.37, body on the face | 4.667 mm vs 2.1 not run | 4.667 mm vs 1.825 not run |
| SW3 to the nearest jack it does not touch (J4), seated (two nuts) | 2.887 mm vs 0.538 pass | 2.887 mm vs 0.638 pass |
| U1 to the enclosure body (nearest point) | 2.068 mm vs 1 pass | 2.068 mm vs 2.288 fail |
| U2 to the enclosure body (nearest point) | 13.706 mm vs 1.663 not run | 13.706 mm vs 1.788 not run |
| U3 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| U4 to the enclosure body (nearest point) | 10.581 mm vs 1 pass | 10.581 mm vs 2.288 not run |
| U5 to the enclosure body (nearest point) | 9.684 mm vs 1 pass | 9.684 mm vs 2.288 not run |
| U6 to the enclosure body (nearest point) | 4.735 mm vs 1 pass | 4.735 mm vs 2.288 not run |
| U7 to the enclosure body (nearest point) | 13.706 mm vs 1.563 not run | 13.706 mm vs 1.688 not run |
| daisy-seed to the enclosure body (nearest point) | 0.45 mm vs 1.1 fail | 0.45 mm vs 2.388 fail |
| pcb to the enclosure body (nearest point) | 0.539 mm vs 0.8 fail | 0.539 mm vs 2.213 fail |

Not in that table (the proposal's mode rows are not tabled in the published report), from the debug run on the proposal: POT1, POT3, POT4 and POT6 to the enclosure body are 0.283, 0.28, 0.287 and 0.229 against 2.388 (before: 1.1). Their nearest point is the can against the side wall, not their own hole.


## Fix round 2

Commit: `10df14b6` SoundSketch fit: direction-cosine stacks, undefined board play, own-hole rows not counted (pushed; no AI attribution).

Tests: `bun run typecheck` clean; the whole `bun test tests/cad` directory after the last edit: 227 pass, 0 fail. `make soundsketch-enclosure PARTS=digikey PUBLISH=1` re-run and committed.

### Per finding

- **N1: fixed, by direction-cosine weighting (the review's first option).**
  - Each tolerance in a clearance now acts by its direction cosine along the nearest-point vector. That cosine is dz/d along the face axis and dxy/d across it, rounded up to 0.001 so it is never under-stated.
  - New tolerance form `<name>*<w>`, in `tools/cad/tolerance.ts`. It is tested, and refuses a weight above 1. A missing contributor stays missing under its own unweighted name.
  - Applied to the wall rows (`tools/cad/fit-board.ts`) and to the jack clearances in the mounting modes (`tools/cad/fit-modes.ts`).
  - The inner-face height stack is chosen only when the nearest enclosure point is on the face's inner surface, within 0.01 mm: a real face contact. Anywhere else, including the drafted side walls and the rim, the outer stack applies, through the side holes.
  - Board thickness is counted only when the body's nearest point is above the board's lid-side surface.
  - No angle is chosen by an agent.
  - Effect: the eight FAILs the round-1 rule produced (C1-C3, D1, R21, U1, J6, J7) are now **not run** (0.819-1.019 against measured 1.4-2.1). They are blocked by the drilled-diameter tolerance and the board's play.
  - The real ones still FAIL: daisy-seed 0.45 against 1.019; pcb 0.539 against 0.849; and, on the proposal, the outer pots' cans against the side walls.
- **N2: fixed.** `boardPlay` now returns "not defined", naming each face control the fit leaves past its hole's wall, with how far off-centre it sits against its play. The lateral wall rows name the board's play as a missing contributor instead of taking 0 ("the board's play across the face", which stops 30 rows on the original template).
  - On the original template the colliding controls are POT1-POT6, about 1.36-1.38 off centre against 0.5 of play.
  - On the proposal they are the toggles, which graze their holes.
  - The round-1 wording that named SW1 as the cause on the original template is corrected: the report now lists the controls actually colliding. My round-1 report said SW1 for both templates; that was wrong for the original template, where the cause is the pots.
- **N3: fixed.** Own-hole wall rows carry `ownedBy` ("checks 1, 2, 3 and 5"). Like the mode rows, they are shown but not counted or placed on a drill line, and are excluded from the new-fail rule and the re-run diff (`counted()` in `tools/cad/fit.ts`).
  - Their note begins "NOT COUNTED".
  - The count line says how many there are: 15 on the original template, 11 on the proposal.
  - Tested.
- **N4: fixed.** The "clear by construction" row is used only when its premise holds: the pair is apart along the face axis alone (dxy at most 0.001), by the stack the lift was built with (within 0.002). Otherwise the row is judged like any clearance. Today the premise holds (0.462 against S = 0.463).
- **N5: fixed.** A jack clearance's lateral family now has two `pcbway-hole-position` terms (each body placed by its own holes) plus ISO on each body's largest extent, all weighted by the lateral cosine. No verdict changed.
  - Examples: POT2 to J9, seated, two nuts: 2.986 against 0.575 (was 0.075). POT1 to J9: 18.14 against 0.753 (was 0.538).

### Counts

- Original template: 185 rows: 8 pass, 38 fail, 121 not run, 14 no limit, 4 provisional, 0 owner decision. Also 102 mounting-mode rows and 15 own-hole wall rows, both shown but not counted. Round 1: 200 rows, 8 / 59 / 115.
- Proposal: 183 rows: 8 pass, 33 fail, 124 not run, 14 no limit, 4 provisional, 0 owner decision. Also 88 mode rows and 11 own-hole rows. Round 1: 194 rows, 8 / 50 / 118.
- Every pot and toggle still FAILS on both templates, and the drill template is unchanged line for line.
- No lateral wall row can pass while Tayda's drilled-diameter tolerance is missing.

### Every row whose number changed (original template, published; round 1 against round 2)

| row | round 1 | round 2 |
| --- | --- | --- |
| C1 to the enclosure body (nearest point) | 2.029 mm vs 2.188 fail | 2.029 mm vs 0.819 not run |
| C10 to the enclosure body (nearest point) | 8.819 mm vs 2.188 not run | 8.819 mm vs 0.819 not run |
| C11 to the enclosure body (nearest point) | 13.317 mm vs 2.188 not run | 13.317 mm vs 0.819 not run |
| C12 to the enclosure body (nearest point) | 11.068 mm vs 2.188 not run | 11.068 mm vs 0.819 not run |
| C13 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| C14 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| C15 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| C16 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| C17 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| C2 to the enclosure body (nearest point) | 2.029 mm vs 2.188 fail | 2.029 mm vs 0.819 not run |
| C3 to the enclosure body (nearest point) | 2.029 mm vs 2.188 fail | 2.029 mm vs 0.819 not run |
| C4 to the enclosure body (nearest point) | 10.908 mm vs 2.188 not run | 10.908 mm vs 0.819 not run |
| C5 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| C6 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| C7 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| C8 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| C9 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| D1 to the enclosure body (nearest point) | 1.764 mm vs 2.188 fail | 1.764 mm vs 0.819 not run |
| D2 to the enclosure body (nearest point) | 5.589 mm vs 2.188 not run | 5.589 mm vs 0.819 not run |
| D3 to the enclosure body (nearest point) | 3.799 mm vs 2.188 not run | 3.799 mm vs 0.819 not run |
| D4 to the enclosure body (nearest point) | 3.859 mm vs 2.188 not run | 3.859 mm vs 0.819 not run |
| J6 to the enclosure body (nearest point) | 1.423 mm vs 2.388 fail | 1.423 mm vs 1.019 not run |
| J7 to the enclosure body (nearest point) | 1.403 mm vs 2.388 fail | 1.403 mm vs 1.019 not run |
| K1 to the enclosure body (nearest point) | 6.418 mm vs 2.288 not run | 6.418 mm vs 0.919 not run |
| K2 to the enclosure body (nearest point) | 6.349 mm vs 2.288 not run | 6.349 mm vs 0.919 not run |
| POT1 to the nearest jack it does not touch (J9), seated (two nuts) | 18.14 mm vs 0.538 pass | 18.14 mm vs 0.753 pass |
| POT2 to the nearest jack it does not touch (J9), lifted 1.32, body on the face | 3.166 mm vs 1.725 not run | 3.166 mm vs 1.075 not run |
| POT2 to the nearest jack it does not touch (J9), seated (two nuts) | 2.986 mm vs 0.075 pass | 2.986 mm vs 0.575 pass |
| POT3 to the nearest jack it does not touch (J5), seated (two nuts) | 18.093 mm vs 0.538 pass | 18.093 mm vs 0.753 pass |
| POT4 to the nearest jack it does not touch (J5), lifted 1.32, body on the face | 8.718 mm vs 0.075 pass | 8.718 mm vs 0.575 pass |
| POT4 to the nearest jack it does not touch (J5), seated (two nuts) | 8.718 mm vs 0.075 pass | 8.718 mm vs 0.575 pass |
| POT5 to the nearest jack it does not touch (J9), lifted 1.32, body on the face | 8.759 mm vs 0.075 pass | 8.759 mm vs 0.575 pass |
| POT5 to the nearest jack it does not touch (J9), seated (two nuts) | 8.759 mm vs 0.075 pass | 8.759 mm vs 0.575 pass |
| POT6 to the nearest jack it does not touch (J9), lifted 1.32, body on the face | 8.709 mm vs 0.075 pass | 8.709 mm vs 0.575 pass |
| POT6 to the nearest jack it does not touch (J9), seated (two nuts) | 8.709 mm vs 0.075 pass | 8.709 mm vs 0.575 pass |
| Q1 to the enclosure body (nearest point) | 2.54 mm vs 2.188 not run | 2.54 mm vs 0.819 not run |
| R1 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| R10 to the enclosure body (nearest point) | 13.34 mm vs 2.188 not run | 13.34 mm vs 0.819 not run |
| R11 to the enclosure body (nearest point) | 8.843 mm vs 2.188 not run | 8.843 mm vs 0.819 not run |
| R12 to the enclosure body (nearest point) | 11.092 mm vs 2.188 not run | 11.092 mm vs 0.819 not run |
| R13 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| R14 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| R15 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| R16 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| R17 to the enclosure body (nearest point) | 3.484 mm vs 2.188 not run | 3.484 mm vs 0.819 not run |
| R18 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| R2 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| R20 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| R21 to the enclosure body (nearest point) | 1.803 mm vs 2.188 fail | 1.803 mm vs 0.819 not run |
| R22 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| R23 to the enclosure body (nearest point) | 4.874 mm vs 2.188 not run | 4.874 mm vs 0.819 not run |
| R24 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| R25 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| R3 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| R4 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| R5 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| R6 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| R7 to the enclosure body (nearest point) | 13.479 mm vs 2.188 not run | 13.479 mm vs 0.819 not run |
| R8 to the enclosure body (nearest point) | 9.981 mm vs 2.188 not run | 9.981 mm vs 0.819 not run |
| R9 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| SW1 to the nearest jack it does not touch (J5), lifted 2.37, body on the face | 1.263 mm vs 1.825 fail | 1.263 mm vs 0.554 not run |
| SW1 to the nearest jack it does not touch (J5), seated (two nuts) | 1.262 mm vs 0.075 pass | 1.262 mm vs 0.475 pass |
| SW2 to the nearest jack it does not touch (J9), lifted 2.37, body on the face | 1.263 mm vs 1.825 fail | 1.263 mm vs 0.554 not run |
| SW2 to the nearest jack it does not touch (J9), seated (two nuts) | 1.262 mm vs 0.075 pass | 1.262 mm vs 0.475 pass |
| SW3 to the nearest jack it does not touch (J4), lifted 2.37, body on the face | 4.667 mm vs 1.825 not run | 4.667 mm vs 1.947 not run |
| SW3 to the nearest jack it does not touch (J4), seated (two nuts) | 2.887 mm vs 0.638 pass | 2.887 mm vs 0.783 pass |
| U1 to the enclosure body (nearest point) | 2.068 mm vs 2.288 fail | 2.068 mm vs 0.919 not run |
| U2 to the enclosure body (nearest point) | 13.706 mm vs 1.788 not run | 13.706 mm vs 1.55 not run |
| U3 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| U4 to the enclosure body (nearest point) | 10.581 mm vs 2.288 not run | 10.581 mm vs 0.919 not run |
| U5 to the enclosure body (nearest point) | 9.684 mm vs 2.288 not run | 9.684 mm vs 0.919 not run |
| U6 to the enclosure body (nearest point) | 4.735 mm vs 2.288 not run | 4.735 mm vs 0.919 not run |
| U7 to the enclosure body (nearest point) | 13.706 mm vs 1.688 not run | 13.706 mm vs 1.45 not run |
| daisy-seed to the enclosure body (nearest point) | 0.45 mm vs 2.388 fail | 0.45 mm vs 1.019 fail |
| pcb to the enclosure body (nearest point) | 0.539 mm vs 2.213 fail | 0.539 mm vs 0.849 fail |


## Fix round 3

Commit: `d74d438d` SoundSketch fit: per-body tolerance terms, counted jack hole rows, weighted sizes (pushed; no AI attribution).

Tests: `bun run typecheck` is clean. The whole `bun test tests/cad` directory, run after the last edit: 228 pass, 0 fail. `make soundsketch-enclosure PARTS=digikey PUBLISH=1` was re-run and its output committed. The drill template is unchanged line for line.

### Per finding

- **R1: fixed.**
  - A tolerance name may now carry `@<tag>` naming whose dimension it is (`tools/cad/tolerance.ts`, tested). Examples: `pcbway-hole-position@POT2`, `pcbway-hole-position@J9`, and the cavity's casting term `a5165-general-0.0@the cavity`.
  - The stacks in the wall rows and the jack clearances are no longer de-duplicated by name. Two bodies' terms of one kind, or two dimensions sharing a tolerance class, now stay two terms.
  - Example: POT2 to J9, seated, two nuts is now 2.986 against 0.65 (was 0.575). It carries both hole positions.
- **R2: fixed, with the review's first option.**
  - An own-hole wall row is now left uncounted only where an already-counted row of the checks that own that contact fails on it. Those owning rows are a check-1 collision of the part with the enclosure, or the part's check-2 row on that hole (`resolveOwned`, `tools/cad/fit-board.ts`, applied in `judgeFit`; tested).
  - The jacks' nose-at-rim rows (J2/J4/J5/J9) are counted again. They fail: 0.843-0.886 against 1.325.
  - The LEDs' rows are counted too (not run).
  - An uncounted row's note names the failing owner row, and its verdict cell in the check tables reads "fail (not counted)".
- **R3: fixed.** The size term (ISO 2768-m on a body's largest extent) is now weighted by a direction cosine. Which axis that extent lies along is not resolved, so the two places use different cosines:
  - In a wall row, the larger of the two cosines. No published wall limit changed, because those rows are near-pure in one direction.
  - In a jack clearance, the lateral cosine, together with the hole positions. Along the face axis the pin length and seat height already count those bodies' sizes, and adding the extent there as well would count them twice. The vertical-only jack rows therefore carry no extent term, as before.
  - "What the model assumes" states both weights as an agent's choice.

### Counts

- Original template: 191 rows: 8 pass, 42 fail, 123 not run, 14 no limit, 4 provisional, 0 owner decision, besides 102 mode rows and 9 uncounted own-hole rows (POT1-6, SW1-3). Round 2: 185 rows: 8 / 38 / 121; 15 own-hole rows uncounted.
- Proposal: 189 rows: 8 pass, 37 fail, 126 not run, 14 no limit, 4 provisional, 0 owner decision, besides 88 mode rows and 5 uncounted own-hole rows. Round 2: 183 rows: 8 / 33 / 124; 11 uncounted.
- The 6 more counted rows per template are the 4 jack rows (fail) and the 2 LED rows (not run).

No mounting verdict changed: every pot and toggle still FAILS on both templates.

### Rows whose number or verdict changed (original template, published)

In this table "absent" for POT1-6 and SW1-3 is an artefact of the comparison script. Those rows are still in the report, with the verdict "fail (not counted)", and the script does not recognise that verdict text.

| row | round 2 | round 3 |
| --- | --- | --- |
| POT1 to the enclosure body (nearest point) | 0 mm vs 0.575 fail | absent |
| POT1 to the nearest jack it does not touch (J9), seated (two nuts) | 18.14 mm vs 0.753 pass | 18.14 mm vs 0.781 pass |
| POT2 to the enclosure body (nearest point) | 0 mm vs 0.575 fail | absent |
| POT2 to the nearest jack it does not touch (J9), lifted 1.32, body on the face | 3.166 mm vs 1.075 not run | 3.166 mm vs 1.123 not run |
| POT2 to the nearest jack it does not touch (J9), seated (two nuts) | 2.986 mm vs 0.575 pass | 2.986 mm vs 0.65 pass |
| POT3 to the enclosure body (nearest point) | 0 mm vs 0.575 fail | absent |
| POT3 to the nearest jack it does not touch (J5), seated (two nuts) | 18.093 mm vs 0.753 pass | 18.093 mm vs 0.781 pass |
| POT4 to the enclosure body (nearest point) | 0 mm vs 0.575 fail | absent |
| POT4 to the nearest jack it does not touch (J5), lifted 1.32, body on the face | 8.718 mm vs 0.575 pass | 8.718 mm vs 0.65 pass |
| POT4 to the nearest jack it does not touch (J5), seated (two nuts) | 8.718 mm vs 0.575 pass | 8.718 mm vs 0.65 pass |
| POT5 to the enclosure body (nearest point) | 0 mm vs 0.575 fail | absent |
| POT5 to the nearest jack it does not touch (J9), lifted 1.32, body on the face | 8.759 mm vs 0.575 pass | 8.759 mm vs 0.65 pass |
| POT5 to the nearest jack it does not touch (J9), seated (two nuts) | 8.759 mm vs 0.575 pass | 8.759 mm vs 0.65 pass |
| POT6 to the enclosure body (nearest point) | 0 mm vs 0.575 fail | absent |
| POT6 to the nearest jack it does not touch (J9), lifted 1.32, body on the face | 8.709 mm vs 0.575 pass | 8.709 mm vs 0.65 pass |
| POT6 to the nearest jack it does not touch (J9), seated (two nuts) | 8.709 mm vs 0.575 pass | 8.709 mm vs 0.65 pass |
| SW1 to the enclosure body (nearest point) | 0 mm vs 0.575 fail | absent |
| SW1 to the nearest jack it does not touch (J5), lifted 2.37, body on the face | 1.263 mm vs 0.554 not run | 1.263 mm vs 0.629 not run |
| SW1 to the nearest jack it does not touch (J5), seated (two nuts) | 1.262 mm vs 0.475 pass | 1.262 mm vs 0.55 pass |
| SW2 to the enclosure body (nearest point) | 0 mm vs 0.575 fail | absent |
| SW2 to the nearest jack it does not touch (J9), lifted 2.37, body on the face | 1.263 mm vs 0.554 not run | 1.263 mm vs 0.629 not run |
| SW2 to the nearest jack it does not touch (J9), seated (two nuts) | 1.262 mm vs 0.475 pass | 1.262 mm vs 0.55 pass |
| SW3 to the enclosure body (nearest point) | 0 mm vs 0.575 fail | absent |
| SW3 to the nearest jack it does not touch (J4), lifted 2.37, body on the face | 4.667 mm vs 1.947 not run | 4.667 mm vs 1.788 not run |
| SW3 to the nearest jack it does not touch (J4), seated (two nuts) | 2.887 mm vs 0.783 pass | 2.887 mm vs 0.773 pass |
