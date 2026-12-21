G355 fix round 3: scoped re-review

Scope: commit d74d438d (diff 10df14b6..HEAD), the "Fix round 3" section of g355-fix-report.md, and the re-published fit-report-digikey.md. Read-only; only this file was written.

I did not re-run the tests. I rely on the implementer's run (228 pass, typecheck clean). The commit carries no AI attribution.

## Verdicts

**Spec compliance (R1-R3 fixed as asked): PASS.**

**Quality: PASS.** 0 Critical, 0 Important, 0 Minor new findings.

The counts reconcile:
- original template: 191 counted + 9 uncounted own-hole rows = 200;
- proposal: 189 counted + 5 uncounted = 194.

Every control still FAILS on both templates, and the drill template is unchanged.

## R1: per-body tags. FIXED.

`tools/cad/tolerance.ts` (`@<tag>`). The weight is stripped first, then the tag, then `/2`, then `:nominal`. A missing contributor stays missing under its untagged name, and `missingReason` strips both `*` and `@`.

**Published check.** "POT2 to the nearest jack it does not touch (J9), seated (two nuts)" now carries four terms:
- `pcbway-hole-position@POT2` 0.075
- `pcbway-hole-position@J9` 0.075
- `iso2768m:30.7@POT2` 0.3
- `iso2768m:26.53@J9` 0.2

That totals **0.65**, which matches the row.

**Can a tag double-count one body's dimension?** No. With the Set removed, I checked every stack this diff builds for two entries naming the same dimension of the same body.

- **Wall rows:**
  - across the face: Tayda face position, the cavity's casting tagged `@the cavity`, and the body's own hole position (tagged `@body`), or the outline for the pcb;
  - along the face axis: L/2, Tayda side, the axis height, M (inner face only) and the board's thickness (face side only);
  - the body's extent, tagged `@body`;
  - the drilled diameter, missing.

  Every entry is a distinct dimension. The cavity's width (`a5165-general-0.0@the cavity`) and the face's thickness M (untagged `a5165-general-0.0`) are now two terms where they used to collapse. That is correct: they are different dimensions.
- **Jack clearances:**
  - along the face axis: board thickness or the height stack, the jack's pin length, and the control's seat terms;
  - across the face: two hole positions and two extents, each tagged with a different body (the control and the jack are never the same body).

  The pot's seat term iso(10.7) is vertical. Its largest-extent term is lateral and is weighted by the lateral cosine. These are separate directions by the stated rule, not the same dimension counted twice.
- **Other stacks:** the stacks that still contain identical untagged names (for example the toggle's iso(8.89) for its body height and again for its thread length in the thread rows) are two real dimensions. This diff does not touch them.

## R2: own-hole rows. FIXED.

`resolveOwned` (`tools/cad/fit-board.ts`), applied in `judgeFit` after `resolveModes`.
- A row stays uncounted only where a counted fail of the owning check already covers the same contact: either a check-1 collision of the body with the enclosure body, or the body's check-2 row on the same hole.
- The note names that owner, and the report's verdict cell reads "fail (not counted)" (9 rows on the original template).
- J2, J4, J5 and J9 have no failing owner, because their check-2 row is not run. They are counted again as fails (0.843-0.886 against 1.325) and they bear on lines 15-18, which other rows already hold.

The new-fail rule cannot be tripped by a row moving between counted and uncounted: `failedBefore` is built from every failing row, counted or not.

## R3: weighted sizes. FIXED, and both weightings are sound and stated.

**Wall rows: the larger of the two cosines.** Sound, and conservative.
- The axis the largest extent lies along is not resolved, so the true projection onto the distance is the cosine of some single axis.
- Any lateral axis projects at most by the combined lateral cosine, and the face axis by the vertical cosine.
- So max(lateral cosine, vertical cosine) bounds the true value from above. C1 is unchanged at 0.819 (lateral cosine 1).

**Jack clearances: the lateral cosine only.** Sound.
- Along the face axis, the sizes that act on a pin-tip-to-underside distance are the jack's pin length (iso(pin)) and the control's underside depth (iso of the seat height, standing in for it). Both are already in the vertical family, weighted by the vertical cosine.
- Adding the extent there too would count the same bodies' vertical sizes twice.
- A purely vertical jack row therefore carries no extent term, and that omission is correct.

Both weightings are stated as an agent's choice in "What the model assumes, and leaves out" (`tools/cad/report-mounting.ts`).

## New findings

None.
