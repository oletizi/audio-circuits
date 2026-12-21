G355 fix round 1: scoped re-review

Scope: commit 7f7723f3 (diff e8bc971b..HEAD), the "Fix round 1" section of g355-fix-report.md, and the re-published fit-report-digikey.md. Read-only; only this file was written.

I did not re-run the tests. I rely on the coordinator's run (225 pass, 0 fail, typecheck clean). I re-derived every stack I quote here from tools/cad/tolerance.ts and the rows as published.

Files touched stay within size (fit-board 177, fit-modes 372, drill 279, fit-height 114 lines). The commit carries no AI attribution.

---

## Verdicts

**Spec compliance (the earlier findings fixed as described): PASS.** I1, I4, I5 and M1-M10 are fixed as described. I2 and I3 are fixed in what they set out to do, but the I3 fix brings in two new defects (N1, N2).

**Quality: FAIL (changes requested).** 0 Critical, 2 Important, 3 Minor new findings.
- N1: the 0.001-component rule puts the whole board-height stack back on every lateral wall row through the wall's 2-degree draft. That one rule makes 8 previously passing rows FAIL.
- N2: the board's "play" is set to 0 in every direction by a bushing that is already colliding. That is a fault of the model, not a property of the board.

The headline still stands. Every control FAILS on both templates, and none of the mounting margins below moves because of N1 or N2.

---

## The earlier findings, one by one

**I1: FIXED.** `fit-modes.ts:119-167`, `:262-283`.
- Body on the face, jack clearance: inner-face-to-lid-side stack (0.05 + 1 + 0.2 + 0.1), plus the jack pin (0.1) and the pot's seat (0.2), gives **1.65**. Board thickness is gone, and hole position is applied only where the vector has a lateral component. POT1 to J5 now reads 0.606 against 1.65, margin -1.044, which matches my recomputation of ≈ -1.04.
- Two-nut lifts are now treated as set against the board: no board-height stack, and the rows are not marked as moving with board height. That is consistent with `clearLifts`.
- The clear lift is S = 0.163 + 0.2 + 0.1 = 0.463, giving lift 1.176. The cleared jack's row is "clear by construction" and is no longer judged against S again. Minor residue in N4.

**I2: FIXED, and the implementer's correction (a) is right.**
- (a) On the proposal, POT1's nearest pair is (-29.911, 44.38, 35.68) to (-30.193, 44.38, 35.69): purely lateral, at Z 35.7, 1.3 below the face's inner surface, against the side wall. A pot axis at x -21.438 plus a can of about 8.25-8.5 mm radius (Ø16.5 can per Alpha p.3, plus the bracket) reaches about -29.9. So the near point is the pot's can, not its bushing in its hole. **My I2 example was misattributed for the proposal.**
- What I2 said about the original template still held there: the pots were touching, inside their holes. The jacks' noses at their side-hole rims were also misclassed (dz 0.44 against dxy 0.74). Both now take the own-hole path, J2/J4/J5/J9 with a stack of 1.325 (`ownHole`, `fit-board.ts:86-98`).
- The outer pots' cans standing 0.229-0.287 mm off the side walls is a real new near-miss. It fails on the known contributors even at the corrected stack (about 1.0, see N1).

**I3: the fix is partly sound. Two new defects (N1, N2).**
- Sound: parts now take `pcbway-hole-position` and only the pcb takes the outline. The play and `tayda-drill-diameter` (missing) are in the stack.

**I4: FIXED.** "against a missing limit" no longer appears anywhere in the report. The mounting phrase now reads "FAIL: no way of holding it fits (two nuts at lift 0: fail, lower nut … 1.32 against 3.613: margin -2.293, …)", from `resolveModes` through `mounting.summary` to `rowPhrase`.

**I5: FIXED.** The `parts-digikey.json` G351 gloss now says that, seated, the jack pins enter POT1's and POT3's cans: a board finding no drill line changes. Only with a pot lifted to the face does the clearance move with the side holes. The owner quote is unchanged.

**M1-M10: FIXED.** Margins recomputed by hand:
- seated mounting face against the inner face: 1.713 (pots), 1.813 (toggles);
- lower nut: 3.613 (pots), 3.483 (toggles);
- thread above the face: 4.213 (pots), 4.143 (toggles);
- body-on-the-face pins: 1.65 (pots), 1.75 (toggles).

All of these match the published rows.
- `a5165-general-0.0/2` resolves to half, and a missing entry stays missing through `/2` (`tolerance.ts:111-114`, with a test).
- The float and `ferrule_shank_dia` are merged ("stops 120 rows").
- The row is renamed.
- The monotonicity argument is stated in the ranges text.
- Each template's boxed bodies are named.
- The LED row names the jack's unstated height over the pads as missing, instead of applying ISO to the gap.

---

## The coordinator's questions

**(a) Was the I2 example the outer pots' cans against the side walls?** Yes, on the proposal; the geometry is above. On the original template the pots' rows were contacts inside their own holes, and they now take the own-hole path.

**(b) Is the board's lateral play really 0 on both templates?**
- It is 0 on both, but **as an artefact**, and the cause the implementer gives is not the one the published report names.
- The published original-template rows say "before **POT1** meets its hole's wall" (30 rows). On that template the pots sit 1.36-1.38 mm off their 8.0 holes' centres against a 0.5 radial play, so they are colliding. On the proposal it is SW1: 0.36 mm3 into its hole wall.
- `boardPlay` (`fit-board.ts:58-78`) returns 0 in **every** direction as soon as any bushing is at or past its wall (`if (e2 >= play * play) return [{ mm: 0 }]`).
- A bushing touching one side of its hole stops travel only in directions that push it further in (e·u ≥ 0). In the other directions the board can move until that bushing, or another, meets the far wall.
- So the 0 comes from the minimax fit leaving a collision in place, not from the board being held. It **under-states** the play, and in this check that makes a pass easier: the limit is play + stack. → N2.

**(c) Own-hole wall rows: kept, carrying the hole's stack, double-counting check 1. Honest, or a muddle in the counts?**
- Honest as rows: each one says checks 2, 3 and 5 own the fit, and none can pass on the missing drilled diameter.
- **But they are counted as separate fails for the same physical contact.** On the original template, each pot and toggle in its hole now appears as a check-1 overlap fail, an own-hole wall fail (0 against 0.575) and a check-2 fail: 9 contacts, each counted at least twice. On the proposal it is SW1-3.
- The "59 fail / 50 fail" totals therefore include duplicates the owner cannot see as duplicates. → N3.

**(d) The pass count fell from 36 to 8. Real, or an over-count back in another form?**
- **Both.** The 8 remaining passes are the two LED-to-jack rows and the six pins-to-pads rows. No wall row passes now.
- **Legitimate:** the lateral wall rows that became "not run". Their stack now carries `tayda-drill-diameter`, which is missing, and the board's play does depend on the drilled diameters. Under "refuse, never default" these rows cannot pass until Tayda states a diameter tolerance. The owner should be told that this one missing figure now blocks every lateral wall row.
- **Over-count:** the eight that became FAIL (C1, C2, C3, D1, R21, U1, J6, J7). That is N1.

---

## New findings

### Important

**N1. The 0.001-component rule adds the full board-height stack to every lateral wall row through the wall's draft.** `tools/cad/fit-board.ts:106-112` (`vertical = touching || dz > EPS`, `EPS = 1e-3`; and `towardFace` picks the inner-face/face-side stack).

Evidence, from the published rows ("dz along the face axis / dxy across it"):

| row | dz / dxy | measured / limit | verdict |
| --- | --- | --- | --- |
| C1 | 0.071 / 2.027 | 2.029 against 2.188 | FAIL |
| J7 | 0.049 / 1.402 | 1.403 against 2.388 | FAIL |
| daisy-seed | 0.016 / 0.450 | 0.45 against 2.388 | FAIL |
| pcb | 0.019 / 0.539 | 0.539 against 2.213 | FAIL |

- dz/dxy is about tan 2°. The vertical component is the drafted wall's normal, not a diagonal contact.
- Each of these rows gets the 1.513 inner/face height stack: Tayda side ±1, axis 0.2, M, L/2, and the board thickness.
- Moving the board vertically by δ changes a distance to a 2° wall by only about δ·sin 2° ≈ 0.035δ, so about 0.05 of that 1.513 belongs.

Corrected stacks (lateral: Tayda face 0.5, casting 0.1, hole position 0.075, ISO on the extent, about 0.05 from the draft; drilled diameter missing):

| row | measured | corrected stack | verdict |
| --- | --- | --- | --- |
| C1, C2, C3 | 2.029 | about 0.83 | not run |
| D1 | 1.764 | about 0.83 | not run |
| R21 | 1.803 | about 0.83 | not run |
| U1 | 2.068 | about 0.93 | not run |
| J6, J7 | 1.403-1.423 | about 1.03 | not run |
| daisy-seed | 0.45 | about 1.03 | FAIL (real) |
| pcb | 0.539 | about 0.85 | FAIL (real) |
| outer pots' cans (proposal) | 0.229-0.287 | about 1.0 | FAIL (real) |

So the eight new FAILs in (d) come from the over-count, not from the geometry. This is the I3-era over-count back in another form.

Fix: weight each family by the direction cosine of the nearest-point vector (a vertical shift δ contributes δ·|dz|/d, a lateral one δ·dxy/d). Or classify by angle (for example, vertical only above some stated angle, and state it as an agent choice), with the draft term named explicitly. Choose the inner or outer height stack only when the vertical component is a real contact, not the draft.

**N2. `boardPlay` reads a colliding bushing as holding the board in every direction.** `tools/cad/fit-board.ts:71-72`.

Evidence: (b) above. The play reported as "0 … before POT1 [or SW1] meets its hole's wall" comes from an overlap the minimax fit leaves in place.

- For directions where e·u < 0, the travel is -e·u + √((e·u)² - |e|² + P²) whenever that is real, and is not 0.
- Because a smaller play lowers the limit, this errs toward passing. Today it is masked by the missing drilled diameter.
- The report's statement that the play is 0 because SW1 grazes is a property of the model's collision, not of the board.

Fix: compute the per-direction travel for bushings past their wall too (0 only when e·u ≥ 0). Or, where the fit leaves any face control colliding, name the play as not defined (missing) instead of 0. Correct the report wording so it does not say SW1 is the cause on the original template, where it is POT1.

### Minor

**N3. Own-hole wall rows are counted on top of the check-1 overlap and check-2 rows for the same contact.** `fit-board.ts:100-104`. They inflate the fail totals: by 9 on the original template and 3 on the proposal. Fix: mark own-hole wall rows as not counted, as mode rows already are ("judged under checks 2/3/5"), or drop them where a check-1 overlap or check-2 row already exists for that part and hole. Say so in the count line.

**N4. The "clear by construction" row passes on any positive nominal distance with an empty stack.** `fit-modes.ts:146-157`.
- It is correct today: 0.462 measured against the 0.463 S it was built from. Strictly that is -0.001 at worst case, from rounding the lift; read it as margin 0.
- But if the clear pass's nearest point turned out lateral, or another body intervened, the row would still pass at nominal with no stack.
- Fix: assert that the measured value equals S (within rounding) and that the vector is vertical. Otherwise judge the row normally.

**N5. Pure-lateral two-nut jack clearances count one hole position for two parts placed by their own holes, and no size tolerance.** `fit-modes.ts:140` (`lateral = ["pcbway-hole-position"]`).
- Example: POT2 to J9 seated, 2.986 against 0.075.
- Two parts each placed by their own holes contribute two position terms, and each body's extent has a size tolerance.
- No verdict changes (the margins are 2.9-8.7 mm).

---

## Counts

- Earlier findings: I1, I4, I5 and M1-M10 fixed; I2 and I3 fixed as intended, with defects N1 and N2 introduced by the I3 fix.
- New: 0 Critical, 2 Important (N1, N2), 3 Minor (N3, N4, N5).
