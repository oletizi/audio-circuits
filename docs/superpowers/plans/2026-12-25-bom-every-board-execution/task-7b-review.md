Task 7b review: R35, R43, R127 bought above 1/4 W, per G381 (ce6cb0bc..111588d1)

Reviewer: task reviewer, read-only. Read: brief, report, review package diff, docs/known-gaps.md G381, and on disk
tools/bom/fit.ts, tools/bom/ratings.ts, tools/bom/line-input.ts, tools/bom/rail-bound.ts (pot and resistor paths),
circuits/h7-seed-bench/parts.ts, circuits/h7-seed-bench/blocks/io.ts (MIDI_VALUES).

SPEC COMPLIANCE

- Step 1, bounds: ✅ audio-out r_s is now 50 mA (SLOS190H 6.1 IO +/-50 mA), and the text cites G381 instead of
  "pending the owner". io_r_rc's value is unchanged and its text cites G381. The added `rated` field on both goes
  beyond "change only the text" for io. It is needed (see 1 below), and the report says so.
- Step 2, parts: ✅ two new files, neither overwriting an existing one. Both are at Digi-Key and Mouser with stock,
  stock: true, and both have evidence for every spec fit.ts checks.
- Step 3, choices: ✅ one bom.json line for each board, keyed on the model's own line key.
- Step 4, io's other lines: ✅ the report says nothing else misfit. The regenerated io BOM.md has every line chosen
  and both upload files written.
- Step 5, regenerate: ✅ io and audio-out are complete. The set is incomplete only on audio-in C10/C15, as expected.
- Step 6, checks: ✅ as reported (I did not re-run them; see "Cannot verify").
- Constraints: ✅ tools/ names no board, footprint library or project. There is no `any`, no `as`, no ts-ignore.
  Imports are relative .ts paths. Every touched file is under 500 lines (rail-bound.ts 353, conditions.ts 302).
  Refusals name what is missing, where to fix it and why.

1. PartBound.rated: needed, and it does not let a part pass that should not

- Needed: yes. `assertBoundedFigureFits` (tools/bom/rail-bound.ts:202-217) compared every bound with the board-wide
  `ratedWatts`, which is a claim "for every resistor". No part choice could clear that check. The refusal's three
  remedies were to raise the claim for every resistor (a false claim), to tighten the bound (ruled out by G381), or
  to change the part (no effect). The brief assumed fit.ts alone would gate the part, and it did not.
- The four ways it could let a part through:
  - A `rated` claim with no catalog part of that rating: harmless. fit.ts:228 still checks
    `checkAtLeast("watts", line.minWatts, specs.watts)`. `minWatts` is `requiredResistorWatts(dissipation)`
    (line-input.ts:118), and `dissipation` is the bound's arithmetic, not `rated` (rail-bound.ts:247-249). An
    overstated `rated` therefore only relaxes a consistency check; the chosen part is still held to the doubled figure.
  - A `rated` value below the doubled need: refused, by the same `required <= claim.watts` comparison.
    Test: rail-bound.test.ts, "a bound over even the part's own rating refuses" (0.17325 A, 10 ohm, 0.6 W).
  - `rated` used to lower the line minimum: it cannot. The returned figure is the dissipation, and the test asserts
    0.25 W for the 50 mA / 100 ohm case, which would fail if `rated` leaked into the map.
  - `rated` at or below the board claim: refused (`assertPartRatingsRaiseTheClaim`). The test covers both 0.25, the
    boundary, and 0.125.
- The tests could fail:
  - test 1 would throw if `rated` were ignored;
  - test 2 pins the message and quotes the basis;
  - test 3 pins the boundary;
  - conditions.test.ts pins the parse, the missing basis and a zero wattage.
- The Task 2 pin ("a bound whose result exceeds ratedWatts refuses") is untouched.

2. R127 at 1 W

- The figure is right: 3.3 x 1.05 = 3.465 V, divided by (10 + 10) ohm is 0.17325 A. Squared and multiplied by
  10 ohm that is 0.300155 W, and doubled it is 0.60031 W.
- fit.ts:63 is `found >= needed`, so a 0.6 W part fails. The rail-bound claim check would refuse 0.6 W as well.
- It is within G381: the reading recorded there is "rated at least 0.6 W that fit the boards' footprints". CPF1 has a
  2.29 x 6.10 mm body, inside R_Axial_DIN0207's D2.5 / L6.3.
- Catalog evidence as recorded:

| Part | Rating | Body | Lead spacing | Mouser SKU | Digi-Key SKU |
| --- | --- | --- | --- | --- | --- |
| MBB02070C1000FRP00 | 0.6 W P70, "Power" mode; Standard 0.4 W disclosed (doc 28766 p. 2). 0.6 W >= 0.5 W need | 0207, Dmax 2.5, Lmax 6.5 (p. 13) | none recorded (axial, bent to pitch) | 594-MBB02070C1000FRP | BC100ZCT-ND |
| CPF110R000FKEE6 | 1 W at 70 C (doc 31021) | L 6.10 +/- 0.51, D 2.29 +/- 0.20 mm | none recorded (axial, bent to pitch) | 71-CPF110R000FKEE6 | CPF10.0CCT-ND |

  Every spec fit.ts checks has an evidence entry citing a datasheet page or a supplier API record. My own knowledge of
  both series agrees: MBB0207 is 0.6 W in Power mode and 0.4 W in Standard mode, and CPF1 is 1 W at 70 C in a
  0.24 in body.

3. "MFR-25FBF52-10R" on R127's line

- This is expected. circuits/h7-seed-bench/parts.ts:140 gives every stack resistor `mpn: MFR-25FBF52-${code}`.
  line-input.ts uses `component.part?.mpn` in the line key and in the Needs text. It is the model's own part type,
  not a mismatch in the chosen part. The same applies to R35/R43's "MFR-25FBF52-100R".

4. Lead-span additions

- The arithmetic is right:
  - MBB: 6.5 + 1.6 = 8.1 mm, which is 4 steps and 5 holes.
  - CPF1: 7.87 + 1.6 = 9.47 mm, which is 3.73 pitches, rounded up to 4 steps and 5 holes.
  The floor does not move. The ceiling is honestly marked unverified (taped packaging, no lead length recorded).
- The matching is right: "MBB02070C1000FRP00".startsWith("MBB0207") and "CPF110R000FKEE6".startsWith("CPF1"). The
  manufacturer strings match the part files.
- The count "five" agrees with the five DIVERGENT entries (lines 136, 146, 158, 171, 182). The guard that catches a
  sixth series is intact.

FINDINGS

Critical: none.

Important: none.

Minor:

- M1, cost against what the owner was told. G381 records that he was told 0.6 W parts "cost a few cents more".
  R127's CPF1 is 1.32 USD at quantity 2 at each supplier, against about 0.10 USD for the part it replaces. Small in
  absolute terms, but it differs from the premise of his answer. Relay it with the PR01 5% alternative from the report
  (PR01000101009JR500, about 0.12 USD), since a 10 ohm MIDI current-limit resistor gains nothing from 1%. Do not
  re-ask the 0.6 W question.
- M2, the display hides why 0.6 W is refused. boards/h7-seed-stack-io/BOM.md shows R127 as "min 0.6 W" (tools/bom/
  needs-text.ts:82, `wattsText` rounding), while the real need is 0.6003 W and a 0.6 W part is refused. A reader
  comparing the BOM with G381's "0.6 W" will see a 1 W part where a 0.6 W one looks sufficient. The reason is recorded
  in io.ts `RC_RATED_W` and in the part's `why`, but not on the page. This is pre-existing tool rounding and outside
  the task; worth a later look.
- M3, a vacuous `rated` is allowed. A `rated` above the board claim on a bound whose doubled figure is already within
  the board claim (for example rated 1 W on a 0.1 W need) is accepted silently. It is harmless, since fit.ts still
  holds the part to the arithmetic, but it is a claim that says nothing. Optional: refuse `rated` when the board claim
  already covers the bound.
- M4, `rated` also reaches potentiometers. boundedPotWatts calls the same `assertBoundedFigureFits`
  (rail-bound.ts:310), so a pot bound may carry `rated` too. Neither the module comment nor any test mentions pots.
  It is not wrong, but it is unexercised.
- M5, the model still names a 1/4 W part on three lines. circuits/h7-seed-bench/parts.ts still declares MFR-25FBF52
  (1/4 W) for R35/R43/R127, and each line's Needs column names a part that would fail its own line. That is consistent
  with the freeze, since the model may not change in this task, but it is a known divergence between model and BOM.
  It is worth one sentence in the plan's execution record.

CANNOT VERIFY FROM DIFF

- That the datasheet page figures are as quoted (doc 28766 p. 2, 6 and 13; doc 31021 p. 1-2, including CPF1 L1 max
  7.87 mm). I did not fetch the PDFs.
- Supplier stock counts and price breaks on 2026-12-26, and that the Digi-Key SKUs BC100ZCT-ND and CPF10.0CCT-ND
  resolve to these MPNs.
- The reported test, typecheck and `make check` results (331 pass; 27 pass; clean; exit 0 on both boards). I did not
  re-run them.
- That both freeze guards exited 0 before each commit.
- That the regenerated BOM.md and CSV files match what `make bom` would write now. The report says `make check`
  confirmed "BOM.md and upload files are current" on io and audio-out.

VERDICT

APPROVED, with minor findings. The unplanned tool change is needed and correctly shaped: it relaxes only the
conditions' consistency check, never the line minimum or the fit check, and its refusals are tested at the boundary.
The controller should accept the tools/ widening explicitly, since the brief did not foresee it, and relay M1 to the
owner.
