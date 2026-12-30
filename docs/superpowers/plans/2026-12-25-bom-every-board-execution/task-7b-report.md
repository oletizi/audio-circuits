Task 7b report: R35, R43, R127 bought above 1/4 W, per G381

Status: DONE_WITH_CONCERNS. The concern is that I changed tools/bom, which the brief did not foresee (concern 1).

Commits (both pushed to feature/digital-pedal-platform)
- 2406e27a: tools/bom: a bounded part may claim its own, higher rating (`PartBound.rated`)
- 111588d1: the bounds, two catalog entries, the bom.json choices, regenerated BOM.md and upload files, and the lead-span DIVERGENT entries

Concern 1: the brief's premise did not hold, and I changed tools/
- With the 50 mA bound in place, `make bom` for audio-out did not report an unmet line. It refused at the conditions,
  in tools/bom/rail-bound.ts `assertBoundedFigureFits`: "dissipates up to 0.25 W, which requiredResistorWatts doubles to
  0.5 W - above the 0.25 W the board claims for every resistor". io's R127 had refused the same way. A rail-bound board
  claims one rating (`ratedWatts`, 0.25 on the stack) for every resistor, so a bounded part that needs more than that
  refuses whatever part is chosen. Choosing a 0.6 W part could never clear it.
- The ways the refusal itself offers:
  - raise the board-wide `ratedWatts`. That would claim 0.6 W for every resistor on the board, which is false.
  - tighten the bound. G381 rules that out.
  - change the part.
  None of them can express what G381 rules. So I added `rated?: { watts, basis }` to `PartBound` (rail-bound.ts and the
  validator in conditions.ts). A bounded part's figure is checked against its own claim instead of the board's, using
  the same doubling rule. It still refuses when the figure is over even that claim. A part rating that is not above the
  board claim is refused. The line's minWatts is unchanged: it is still the doubled figure from the bound, so the fit
  check holds the chosen part to the arithmetic, not to the claim. The code names no circuit, board or footprint.
- Tests added:
  - tests/bom/rail-bound.test.ts: passes with its own rating; refuses above its own rating (the 0.6003 W case, quoting
    the rating's basis); refuses a rating not above the board's.
  - tests/bom/conditions.test.ts: parses `rated`; refuses a missing basis or a non-positive wattage.
- The Task 2 pin (a bound whose arithmetic exceeds the rating refuses) still holds and its test is untouched.
- This is a widening of a tool safety check. A reviewer should decide whether it is the right shape.

Concern 2: R127 is 1 W, not 0.6 W
- `make bom` reports R127's need as "min 0.6 W", but the exact figure is 2 x (3.465 / 20)^2 x 10 = 0.60030 W.
- fit.ts checks `found >= needed` (line 63), so a 0.6 W part fails. The rail-bound claim check would refuse 0.6 W too.
- G381 reads "rated at least 0.6 W", so I took the next rating up, 1 W. io.ts records why (`RC_RATED_W`).

1. Bounds
- circuits/h7-seed-stack/bom/audio-out.ts:
  - `TLC2272_SHORT_A = 0.03` is replaced by `TLC2272_MAX_OUT_A = 0.05` (SLOS190H p. 5 section 6.1, IO +/-50 mA).
  - The module comment and the basis now say the bound follows G381 instead of waiting on the owner.
  - Added `rated: { watts: 0.6 }` (`R_S_RATED_W`), with the G381 basis.
- circuits/h7-seed-stack/bom/io.ts:
  - The io_r_rc bound value is unchanged (3.465 V / 20 ohm = 0.1733 A).
  - The module comment, the RC_A comment and the basis now cite G381 instead of "refuses until the owner rules".
  - Added `rated: { watts: 1 }` (`RC_RATED_W`), whose basis states the 0.6003 W figure.
  - The brief said "change only the text" for io; the `rated` field is beyond that, and it is needed (concern 1).
- circuits/h7-seed-stack/bom/conditions.ts: `G381_RATED_BASIS` quotes the owner's question and his words verbatim. It
  is shared by both boards.
- bom/ is outside the freeze. Both freeze guards exited 0 before each commit.

2. Parts chosen (new files; no existing file was overwritten)
- parts/resistor-100r-metal-film-600mw-0207-mbb.json, for R35 and R43 (audio-out, needs 0.5 W)
  - Vishay Beyschlag MBB02070C1000FRP00: 100 ohm, 1%, 0.6 W, 0207 body (Dmax 2.5, Lmax 6.5 mm, doc 28766 p. 13).
  - The 0.6 W is P70 in "Power" operation mode; "Standard" mode is 0.4 W (doc 28766 p. 2). The evidence note says so.
    Both suppliers list 0.6 W, and 0.5 W is needed.
  - No lead spacing is recorded, because an axial part's leads are bent to the pitch (fit.ts). The footprint pitch is
    10.16 mm.
  - Mouser 594-MBB02070C1000FRP: stock 4796, 0.26 USD at 1, 0.108 USD at 100.
  - Digi-Key BC100ZCT-ND (cut tape): stock 4839, 0.26 USD at 1, 0.1073 USD at 100.
  - stock: true. It is bought at 100 (under the 0.15 USD cap).
- parts/resistor-10r-metal-film-1w-0207-cpf1.json, for R127 (io, needs 0.6003 W)
  - Vishay Dale CPF110R000FKEE6: 10 ohm, 1%, 1 W at 70 C (doc 31021 rev. 26-May-2025).
  - Body L 6.10 +/- 0.51, D 2.29 +/- 0.20 mm. It is recorded as package 0207; the evidence note says the datasheet names
    no DIN size and that the body is inside the footprint's L6.3/D2.5. No lead spacing is recorded (axial).
  - Mouser 71-CPF110R000FKEE6: stock 1316, 1.32 USD at 1, 0.662 USD at 100.
  - Digi-Key CPF10.0CCT-ND (cut tape): stock 956, 1.32 USD at 1, 0.60 USD at 100.
  - stock: true, but it is over the bulk cap, so the tool buys 2 at each supplier.
  - Alternatives:
    - Vishay PR01 (1 W, 0207, about 0.12 USD at 100) is at both suppliers only as 5% (PR01000101009JR500); its 1% codes
      are Mouser only. docs/parts/sourcing-notes.md says "1% unless the line says otherwise", so I chose CPF1.
    - If the owner would rather have 5% at about a tenth of the price, PR01000101009JR500 is the drop-in (Mouser
      594-5073NW10R00J, Digi-Key 56-PR01000101009JR500CT-ND).
    - Stackpole RSF1, Yageo MFR1WS and Vishay MBE0414 are larger than a 0207 body.
- tests/kicad/lead-span-parts.test.ts failed on both new files, because every 0207 part must be in DIVERGENT. I added
  two entries with their datasheets' figures:
  - MBB0207: the span table's own series and body. Its RP packaging is taped, which MBB0207's leadLengthBasis does not
    cover.
  - CPF1: the floor is unchanged even at L1 max 7.87 mm (9.47 mm, 5 holes). The packaging is taped (EE6), so the
    ceiling is unverified.
  No lead length is invented.

3. Choices
- boards/h7-seed-stack-audio-out/bom.json: "resistor 100R MFR-25FBF52-100R R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal" -> resistor-100r-metal-film-600mw-0207-mbb
- boards/h7-seed-stack-io/bom.json: "resistor 10R MFR-25FBF52-10R R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal" -> resistor-10r-metal-film-1w-0207-cpf1

4. io's other lines
- With R127 no longer refusing, `make -C boards/h7-seed-stack-io bom` reported R127 as the only unchosen line. It
  reported no misfit, so no other io line was changed.
- The report also lists 2 stale prices (ceramic-100nf at Mouser and Digi-Key, checked 2026-10-16) and bulk-cap
  information. Neither is a refusal, and I left both alone.

5. Regenerated
- io: complete. BOM.md, digikey-upload.csv and mouser-upload.csv were written; the upload files are new.
- audio-out: complete. BOM.md and both upload files were written; the upload files are new.
- set: incomplete, because audio-in's 47 nF line (C10, C15) is unchosen, as expected. Its upload files are withheld;
  BOM.md was regenerated. I did not touch audio-in.

6. Checks
- `bun test tests/bom`: 331 pass, 0 fail.
- `bun test tests/kicad/lead-span-parts.test.ts` (with lead-span.test.ts): 27 pass, 0 fail.
- `bun run typecheck`: clean.
- `make -C boards/h7-seed-stack-io check`: exit 0. The integration file passed 33/33, then "BOM.md and upload files are
  current."
- `make -C boards/h7-seed-stack-audio-out check`: exit 0. The integration file passed 13/13, then "BOM.md and upload
  files are current."
- Unit tier (`bun run test`): 4666 pass, 6 skip, 3 fail. The three failures are the baseline's: print-pdf, the
  bench-isolation timeout and the controls board round-trip. Nothing was added.
- `make check` rewrote the date and tool lines in tests/fixtures/h7-seed-stack-{io,audio-out}.net. That is churn from
  the local KiCad version; I restored both files and did not commit them.
- The owner's untracked fab folder was not touched.
