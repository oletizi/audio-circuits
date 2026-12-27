Task 7c report: the owner's G382 choices (R127 PR01, C10/C15 KEMET, U2 LM2940CT-12 by substitution)

Status: DONE. Commits 79a16d61 (tool change and tests) and 353555a1 (parts and choices), both pushed to
feature/digital-pedal-platform.

1. Tool change (79a16d61)

Shape, in a board's bom.json (optional; absent means none):

  "substitutions": { "<line key>": { "standIn": "<part number>", "why": "<the person's reason>" } }

- tools/bom/board-bom.ts: `Substitution { standIn, why }`, `BoardBom.substitutions`. The parser refuses an
  array, a non-object entry, an unknown field, a missing or empty standIn and a missing or empty why (the
  message says a swap without a why is silent). Same shape and style as `allowances`.
- tools/bom/fit.ts: `typeBinds(line)` exported (the existing TYPE_BINDING_KINDS / TYPE_BINDING_PHYSICALS rule,
  unchanged). `misfits(line, entry, allowance?, substitution?)`: under a substitution the type check compares
  specs.type with standIn instead of the model's partType; a misfit then reads "needed REG-12 (bom.json
  substitution for REG-12/X)". Every other check is unchanged.
- tools/bom/substitution.ts (new): `checkSubstitutions(lines, bom, where)` refuses, each with a teaching message:
  a key that is no line of the circuit (refused, not reported as removed, per the brief); a line the board
  excludes; a line not matched on its part number (passives etc.); a line with no model part number; a standIn
  equal to the model's part. Also SUBSTITUTION_HEADER / SUBSTITUTION_NOTE / substitutionCells for rendering.
- tools/bom/report.ts and tools/bom/run.ts call checkSubstitutions next to checkAllowances (run.ts first, with
  the real bom.json path) and pass the substitution to misfits.
- tools/bom/render.ts and render-set.ts: a "## Substitutions" section (after Body allowances) with one sentence
  saying the part is bought under a different part number from the model's, standing in for it, then a table:
  Designators | Model part | Bought as | Why (the set adds Board).
- Nothing in tools/ names a board, project, footprint library or part.
- Tests: tests/bom/substitution.test.ts (12 tests): the stand-in fits (misfits and compareBom complete);
  without the record it misfits on type; under the record the model's own part misfits naming the
  substitution; other checks still apply (pins); refusals for a missing line, empty/missing why, missing
  standIn, unknown field, array, stand-in equal to the model's part, a passive line, an excluded line; board
  and set BOM.md show the section and omit it when none. Five existing fixtures gained `substitutions: {}`.

2. Parts (353555a1)

- resistor-10r-metal-film-1w-0207-pr01 - Vishay / BC Components PR01000101009JR500. 10 ohm, 5 %, 1 W (P70, R >= 1
  ohm), DIN 0207, D max 2.5 mm, L1 max 6.5 mm, L2 max 8.0 mm, axial Cu 0.58 mm, R5 = 52 mm taped reel (datasheet
  doc 28729 rev. 08-Jul-2025, read from the PDF). Mouser 594-5073NW10R00J, stock 36598, 1+ 0.28 USD; Digi-Key
  56-PR01000101009JR500CT-ND (cut tape), stock 16763, 1+ 0.28 USD. stock: true. The 1 W rating meets the
  0.60031 W need, so PartBound.rated (1 W) stays as is. Fit: package 0207 matches the 0207 axial line; the body
  (6.5 x 2.5 max) is the same maximum the MBB0207 and VR25 entries already fit to R_Axial_DIN0207_L6.3mm_D2.5mm.
  Lead span: the floor does not move (8.0 + 2 x 0.8 = 9.6 mm, 4 steps, 5 holes); a PR01 DIVERGENT record
  replaces the CPF1 one in tests/kicad/lead-span-parts.test.ts, ceiling unverified (taped, no lead length).
  In the io order the tool buys 2 (the 100 bulk buy is dropped to keep each supplier within the 50 % overage).
- ceramic-47nf-25v-c0g-radial-2.54mm-c315 - KEMET C315C473J3G5TA. 47 nF, C0G, 5 %, 25 V (only voltage offered
  at 473 in C31X, Table 1A), lead spacing 2.54 mm, body 3.81 mm max length (recorded as diameterMm), 2.54 mm
  max thickness, non-polar (KEMET C1049, 8/5/2025, read from the PDF). Mouser 80-C315C473J3G5TA, stock 216,
  1+ 0.74 USD (100+ 0.342). Digi-Key C315C473J3G5TA-ND: stock 0, only a 13000+ break, so no Digi-Key source;
  the why says Mouser only. Chosen for audio-in "capacitor .047uF FG16C0G1H473JNT00
  C_Disc_D5.0mm_W2.5mm_P2.50mm" (C10, C15); no other audio-in line touched. Fits without an allowance.
- ic-lm2940ct-12-to220 - TI LM2940CT-12, specs.type LM2940CT-12, TO-220, 3 pins. Digi-Key LM2940CT-12-ND,
  tube, stock 9553, 1+ 2.42 USD. Mouser 926-LM2940CT-12: no stock, no price, so no Mouser source. The entry
  says honestly: TI's current orderable addendum (SNVS769J, fetched 2026-12-26) lists only LM2940CT-12/NOPB
  (lead finish SN) for this package and voltage, not this code, so the lead finish (possibly tin-lead) and TI
  status are unconfirmed; the NRND claim is one third party's (Radiolocman), unconfirmed. stock: false.
  Chosen for power U2 with the substitution record in boards/h7-seed-stack-power/bom.json citing G382 and
  quoting the owner verbatim.
- Deleted (nothing else used them): parts/resistor-10r-metal-film-1w-0207-cpf1.json with its CPF1 lead-span
  record, and parts/ic-lm2940ct-12-nopb-to220.json.
- Not touched: parts/ceramic-47nf-50v-c0g-radial-2.5mm-tdk-fg16.json (the model's TDK part) is now chosen by no
  board; the brief did not ask for its removal, so it stays. Worth a decision (supersede means delete).

3. Board and set results (make bom)

- io: complete. Totals Digi-Key 38.94 USD, Mouser 36.80 USD.
- audio-in: complete (upload files now written for the first time). Totals Digi-Key 55.61 USD, Mouser 58.78 USD.
  Digi-Key upload lacks C12/C17 and C10/C15 (Mouser-only parts).
- power: complete. Totals Digi-Key 43.92 USD, Mouser 39.12 USD; BOM.md has the Substitutions section for U2.
- Set (boards/h7-seed-stack-set): every member complete; upload files written for the first time.
  - Digi-Key: digikey-upload.csv, 58 items, 189.33 USD. Not carried there: audio-in C12, C17 (C326 160 pF);
    audio-in C10, C15 (C315 47 nF); audio-out C26, C30 (22 uF electrolytic); seed J1, J2 (801-43-020 strips).
  - Mouser: mouser-upload.csv, 61 items, 212.53 USD. Not carried there: power U2 (LM2940CT-12).
  Each file is the whole order at that supplier (as BOM.md states), so no single supplier covers the set: a
  full build needs both sites or an order split by hand. The set BOM.md shows the U2 substitution.

4. Checks

- bun test tests/bom: 342 pass, 0 fail (23 files).
- bun test tests/kicad/lead-span-parts.test.ts: 3 pass, 0 fail.
- bun run typecheck: clean.
- make check: power exit 0, seed exit 0, io exit 0, audio-in exit 0, audio-out exit 0, bypass exit 0, set exit 0;
  each ends "BOM.md and upload files are current."
- bun run test (unit tier): 4678 pass, 6 skip, 2 fail. The fails are the known baseline: h7-seed-bench
  isolation (timeout) and the h7-seed-stack-controls root round-trip. print-pdf passed this run. No new
  failure.
- Both freeze guards exited 0 before each commit.
- Note: the unit-tier run rewrote the date/tool lines of the six tests/fixtures/h7-seed-stack-*.net files
  (a side effect of the test run, not of this task); they were restored with git checkout and not committed.

5. Concerns

- No single supplier carries the whole set (above).
- LM2940CT-12's lead finish and TI status are unconfirmed; the substitution and the entry say so.
- The TDK FG16 catalog entry is now unreferenced.
- The R127 Needs cell shows "min 0.6 W" for a 0.60031 W need (needs-text rounding, unchanged by this task).
