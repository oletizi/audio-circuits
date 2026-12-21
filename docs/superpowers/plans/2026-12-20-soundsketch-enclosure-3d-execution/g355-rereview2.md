G355 fix round 2: scoped re-review

Scope: commit 10df14b6 (diff 7f7723f3..HEAD), the "Fix round 2" section of g355-fix-report.md, and the re-published fit-report-digikey.md. Read-only; only this file was written.

I did not re-run the tests. I rely on the implementer's run (227 pass, typecheck clean). I re-derived stacks from the published rows and tools/cad/tolerance.ts. The commit carries no AI attribution.

## Verdicts

**Spec compliance (N1-N5 fixed as asked): PASS, with one gap.** N1, N2 and N4 are fixed. N3 is fixed, with a residue (R2). N5 is only partly delivered: its second hole-position term is lost to a de-duplication (R1).

**Quality: PASS with minor findings.** 0 Critical, 0 Important, 3 Minor. No verdict in the published report changes because of any of them. Every control still FAILS on both templates. The real wall fails stand:
- daisy-seed 0.45 against 1.019;
- pcb 0.539 against 0.849;
- on the proposal, the outer pots' cans against the side walls.

## N1-N5

**N1: FIXED.**
- The direction cosine is dz/d along the face axis and dxy/d across it, rounded up to 0.001 (`fit-board.ts` `cosine`, `weigh`).
- The tolerance form `<name>*<w>` refuses a weight w outside 0 to 1, keeps a missing contributor missing, and composes correctly with `/2` and `:nominal` (the `*` is stripped first).
- C1, worked by hand: the across-face terms in full (0.5 + 0.1 + 0.075 = 0.675), the outer/lid height stack × 0.035 (0.044), and ISO(2) 0.1, total **0.819**. That matches the published row.
- The eight round-1 artefact FAILs (C1-C3, D1, R21, U1, J6, J7) are now not run, against 0.819-1.019.
- The inner-face stack is used only for a real face contact (p2 within 0.01 of the face's inner surface). Board thickness is counted only from above the lid-side surface. The vertical rows (R20 etc., 13.706 against 1.45) use the inner/lid stack, 1.35, plus ISO(2): correct, since those parts' nearest point is below the lid-side surface.

**Is the weighting applied consistently, to every family?**
- Height (vertical) and position (lateral) families: yes, in both the wall rows and the jack clearances.
- **The size family (ISO 2768-m on the largest extent) is never weighted.**
  - In the wall rows it is added in full whatever the direction.
  - In the jack clearances it is added in full when the lateral cosine is above 0, and dropped entirely when it is 0.
  - This is conservative and changes no verdict, but it is the one family outside the rule (R3).

**N2: FIXED.**
- `boardPlay` returns "not defined" and names each face control past its wall (more than 0.001 beyond its play). The row names the play as missing instead of taking 0.
- The original-template report names POT1-POT6 (1.355-1.381 off against 0.5) and SW1-SW3 (0.125-0.173 off against 0.111). That corrects the round-1 attribution to SW1.

**N3: FIXED, with a residue (R2).**
- Own-hole wall rows carry `ownedBy`. They are judged but not counted, not placed on a drill line, and excluded from the new-fail rule and the re-run diff (`counted()`).
- The count line states 15 on the original template and 11 on the proposal. That reconciles: 200 - 15 = 185 and 194 - 11 = 183.

**N4: FIXED.** The "clear by construction" row is used only when dxy ≤ 0.001 and |measured - S| ≤ 0.002. Otherwise it is judged normally.

**N5: PARTLY.** The lateral family now carries ISO on both bodies' extents. But the two `pcbway-hole-position` terms collapse to one (R1).

## The coordinator's checks

**Does "board play missing" (30 rows) over-reach?** No.
- I listed every wall row on the original template with its components and cosines. All 30 rows carrying the play are lateral rows (across-face cosine 1, draft-only vertical cosine 0.035): pcb, daisy-seed, J6, J7, the C/D/R/U/K/Q parts toward the side walls.
- None of the purely vertical rows (C5-C9, R1-R6, R9, U2, U3, U7, etc.: dz 13.706, dxy 0, cosine across 0) carries it.
- Every board-borne body moves with the board across the face, so every one of the 30 does depend on the play.
- In this run the play is never decisive: each of these rows is already stopped by `tayda-drill-diameter`, which is missing and unweighted, unless it fails on what is known (pcb and daisy-seed do).

**Is it real geometry that the toggles collide with their holes on the proposal?** Yes, two ways:
- **Measured:** the proposal's own mode rows show SW1, SW2 and SW3 x enclosure-body at 0.357/0.356/0.357 mm3, seated and on the face. That is a solid overlap.
- **Forced by the template:** the template's own spacing disagrees with the board's by 0.286 mm for SW3 against SW1/SW2 along the length. The proposal does not change lines 11-13, so the spacing finding stands there. No common board offset can then bring every toggle within 0.143 of its hole centre, so at least one toggle sits more than 0.143 off against 0.111 of play (bushing at its class-2A maximum major diameter, 6.32714, in a 6.55 hole).

So "not defined" on the proposal is a property of the drilling, not an artefact.

## New findings (code this diff touched)

### Minor

**R1. De-duplication by name collapses distinct contributors.**
- Where: `tools/cad/fit-modes.ts` (`[...new Set([...vertical, ...lateral])]` in the jack-clearance limit) and `tools/cad/fit-board.ts` (`[...new Set([...lateral, ...vertical, ...size])]` in `wallRows`).
- `weigh(["pcbway-hole-position", "pcbway-hole-position"], wl)` produces two identical strings, so the Set keeps one. The published "POT2 to the nearest jack it does not touch (J9), seated (two nuts)" row lists a single `pcbway-hole-position +/-0.075` in its 0.575 stack (with ISO 30.7 at 0.3 and ISO 26.53 at 0.2). N5's second term is not there.
- The same collapse would merge the lateral casting term `a5165-general-0.0*w` with the inner-face `a5165-general-0.0*w` (the face wall M) whenever the two cosines are equal, or in a touching row where both are 1. Those are two different dimensions.
- Effect: under-counts by 0.075 (or 0.1). No verdict changes; every affected row has 2.4 mm or more of margin.
- Fix: de-duplicate on the source dimension and not the string, for example by tagging each body's term (`pcbway-hole-position@POT2`), or drop the Set and avoid real duplicates where they are built.

**R2. Own-hole rows for the jacks are left uncounted while the check that "owns" them reaches no verdict.**
- Where: `tools/cad/fit-board.ts` (`ownedBy: "checks 1, 2, 3 and 5"`).
- For the pots and toggles the owning rows are counted fails: check-1 overlaps and check 2.
- For J2/J4/J5/J9, though, the own-hole row fails on the known contributors (for example J4 0.859 against 1.325, nose against its side-hole rim). The rows that "own" it do not reach a verdict on that contact:
  - check 2 "J4 axis to hole 15" is not run (ferrule shank missing);
  - check 5 judges the body front, not the nose in the hole.
- So a fail measured from the model's own nose geometry has been turned into an uncounted row.
- Lines 15-18 are held by other rows (W4 and others), so no drill decision changes. Only the count and the visibility do: in the check-1 table the row reads "fail", and only its note says it is not counted.
- Fix: count an own-hole row unless a counted owning row already fails on the same contact. Or mark it in the table's subject/verdict column, as `resultsTable` already does with "(not counted: …)".

**R3. The size family is not weighted by the direction cosine.**
- Where: `fit-board.ts` (`size = extentTol(...)`, unweighted) and `fit-modes.ts` (`...extentTol(c, ref), ...extentTol(c, near.a)`, unweighted and only when the lateral cosine is above 0).
- Conservative in the wall rows. In a jack clearance with a lateral cosine of exactly 0 the bodies' size terms vanish altogether. There they are partly covered by the pin and seat terms.
- No verdict changes.
- Fix: weight the size term like the other families, or state the exception in the "What the model assumes" section, which already lists the ISO-on-extent choice.

## Counts

- N1, N2 and N4 fixed. N3 fixed with residue R2. N5 partly fixed (R1).
- New: 0 Critical, 0 Important, 3 Minor (R1, R2, R3).
