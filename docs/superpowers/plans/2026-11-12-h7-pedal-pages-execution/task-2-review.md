### Spec Compliance

- ✅ Spec compliant. Every file the brief lists has its hunk: `circuits/h7-platform/pedal-parts.ts` (new, 249 lines), `circuits/h7-platform/h7-platform.kicad_sym` (11 project symbols added), `tests/circuits/h7-pedal-parts.test.ts` (new). The four Step 1 tests are present: symbol vs table by name, number and type (h7-pedal-parts.test.ts:53-64, 28 parts); the U_CRST control (:76-85); multi-unit `symbolPins` covering every unit (:87-104); provenance citing a document/revision/page or a docs/h7-platform line (:106-118). CR-PEDAL-KINDS, the pot `ccw` ruling with its cost, and one ruling per stand-in or project symbol are in decisions.md (diff 3387-3568).
- Extra files (`pedal-pin-tables.ts`, `tests/circuits/h7-pedal-symbols.ts`, `h7-pedal-project-symbols.ts`, `h7-pedal-project-symbol-draw.test.ts`, the writer under `docs/superpowers/plans/.../task-2/`) are not scope creep: the tables split keeps pedal-parts.ts under the size limit, and the draw test is spec C4's "builder first shows copperhead can draw one" precondition.
- Deviation, ruled acceptable by the controller: SN74LVC3G34 is a project symbol, not the stock `74xGxx:74LVC3G34` the brief expected, because the stock gate pins are unnamed (verified on disk: pins 1,2,3,5,6,7 carry name ""; types match).
- ⚠️ Cannot verify from diff: that the tables for the parts read from LCSC mirrors (Nexperia, ST, Kingbright, Epson SGxxxxCAN, Murata) match those documents; I fetched only TI documents. The SG-210STF brief itself has no revision; the revisioned source behind that table is the LCSC copy of SGxxxxCAN_E_Ver2.16 (pedal-pin-tables.ts:3326-3331), which falls under the mirror ruling.

### Checks run, one per named risk

1. **Project symbols vs the cited data sheet page.** I fetched SBOS724A, SCES366L, SBVS050N, SLVSES2J and SLAS533B from ti.com into the scratchpad. The revisions printed on the documents match the citations (REVISED JUNE 2022, OCTOBER 2015, AUGUST 2026, MAY 2021, MARCH 2008). I then read the committed library's pins with a script:
   - OPA1688xD: units 1 (1 OUT A output, 2 -IN A input, 3 +IN A input), 2 (5, 6, 7), 3 (4 V- power_in, 8 V+ power_in). This agrees with SBOS724A p. 3 Table 6-1, D (SOIC) column, pin for pin.
   - SN74LVC3G34DCT: 1 1A, 7 1Y / 2 3Y, 6 3A / 3 2A, 5 2Y / 4 GND, 8 VCC, with I and O as typed. This agrees with SCES366L p. 3 Pin Functions.
   - TPS3808G01DBV: 1 ~{RESET} open_collector, 2 GND, 3 ~{MR} input, 4 CT input, 5 SENSE input, 6 VDD power_in. This agrees with SBVS050N p. 4 Table 5-1 ("RESET is an open-drain output").
   - TLV803E: p. 5 Table 6-1, "DCK, DBZ" column, gives GND 1 and RESET 2. p. 26 reads "TLV803EA29DBZR is open-drain, active-low ... Pin 1 = GND". Both confirmed.
   - TPS7A4901DGN: NR/SS 6 passive, DNC 7 no_connect, NC 3 free, and the hidden PowerPAD 9 passive is stacked under GND 4.
   - PCM3060: pin 27 is "MS/ADR/IFMD", and pin 21 VCOM has I/O "–" (SLAS533B Table 1).

   **The tests do read the symbol from the library file.** `unitPinsOf` (h7-pedal-symbols.ts:4132-4140) parses `PROJECT_SYMBOL_LIBRARY`, or the installed library for stock ids. It does not restate the table. The match is circular for a project symbol, because the symbol is generated from the same table. The independent check is the "differs from its stock base only where the data sheet does" test (h7-pedal-parts.test.ts:1730-1761), which pins every difference against KiCad's own transcription. That is a real cross-check.
2. **CR-PEDAL-PIN-MATCH soundness.** `pinMismatches` (h7-pedal-symbols.ts:4155-4168) compares the type exactly, and it reports a pin missing on either side. `symbolUnitPins` refuses a pin number that appears twice, across units as well as within one (lib/kicad/symbol-library.ts:296-346), so the merge in `pinTableOf` cannot silently overwrite a pin. Open-drain maps to open_collector, and supplies map to power_in. A wrong type cannot pass the comparison. It can pass only if the table itself is wrong, and the stock-base difference test is the guard against that. Two soft spots are listed under Minor.
3. **U_CRST control.** On disk, `Power_Supervisor:TPS3839DBZ` has 1 GND power_in, 2 ~{RESET} output and 3 VDD power_in, against the table's 2 open_collector. The test asserts that the mismatch list is exactly `["2: type output, data sheet open_collector"]` (h7-pedal-parts.test.ts:82-83). It also reads parts.md, where line 102 confirms the part is TLV803EA29DBZR. The control is real.
4. **Multi-unit symbolPins shape.** `lib/kicad/unit-pins.ts:71-118` reads `symbolPins[<model unit name>][<pin>]` plus `package`. OPA1688 (pedal-parts.ts:2931-2935) uses A/B with in+/in-/out and package v+/v-, which fits that shape. SN74LVC3G34 (:2942-2947) uses "1"/"2"/"3" with A/Y and package GND/VCC, which also fits, provided Task 6 names the ic units "1", "2", "3". The test (h7-pedal-parts.test.ts:87-104) checks that each entry's pin set equals one symbol unit's pin set, and that no number repeats. It does not check the key names against a model; that is Task 6's to exercise.
5. **decisions.md entries.** All 19 new `### CR-PEDAL-*` entries carry "Controller ruling (the owner may override)" and a "Costs if wrong" line; CR-PEDAL-SYMBOL-PROJECT defers its cost to the per-part entries. Facts cite a document page or a docs line. One count is untraceable (Minor 1).
6. **Sizes and typing.** The largest new file is 249 lines. A grep of the new TS files for `as <Type>`, `any` and `@ts-ignore` finds only prose matches in comments.

All cited `docs/h7-platform/parts.md` provenance lines were read: each names the part it is cited for (e.g. :61 and :123 for AO3400A, :102 for TLV803EA29DBZR, :62 for AOD4185).

### Strengths

- The stock-base difference test (h7-pedal-parts.test.ts:1730-1761) turns KiCad's librarians into an independent second transcription. That is the right answer to the risk that the agent authors the table it is checked against.
- The whole-library scan has positive controls (`74xGxx:SN74LVC2G14DBV`, `Oscillator:SG-5032CAN`), so "no stock symbol matches" cannot be produced by a scan that finds nothing at all.
- The draw test drafts each project symbol through the real copperhead and exports it with the real kicad-cli, and it does not skip. It also measured the space-to-underscore behaviour in `pinfunction` rather than assuming it.
- Inferred pin numbers for the AO and Diodes Inc./Kingbright parts are labelled as inferences and carry their costs, rather than being stated as read.
- Refusals in `perSymbol` (pedal-parts.ts:3102-3123) and `projectSymbolText` name what is missing and where to fix it.

### Issues

#### Critical (Must Fix)

None.

#### Important (Should Fix)

None.

#### Minor (Nice to Have)

1. decisions.md CR-PEDAL-SYMBOL-AO3400A, "Costs if wrong" (diff 3549): "six N-MOSFETs" is wrong. parts.md:61 and :123 give five AO3400A parts (Q_PFG, Q_PFR, Q_VDIS, Q_MSWD, Q_BYP), which is also the count in pedal-parts.ts:2998. This is a count stated without a source.
2. The type rule's text in pedal-pin-tables.ts:3146-3153 and decisions.md CR-PEDAL-PIN-MATCH (diff 3409) says "in this order: a supply or ground pin is power_in ..." and lists the discrete-part rule last. Taken in that order, USBLC6-2SC6's GND (pin 2) would be power_in, but the table types it passive (pedal-pin-tables.ts:3310), as the stock symbol does. Move the discrete-part clause ahead of the supply clause, so that the rule predicts the table.
3. `pinMismatches` does not compare a pin's hidden flag. A stock stand-in with a hidden `power_in` pin, which KiCad treats as an implicit global net, would pass. None of the stock symbols I read for this review hide a pin. The only hidden pin is TPS7A4901's passive PowerPAD. This matters for future parts more than for these.
4. The provenance test's revision regex (h7-pedal-parts.test.ts:1707) matches "Rev", "rev", "Ver" or "v.<digit>" anywhere before any "p. N", so a word such as "Review" would satisfy it. The line-existence check (:1712-1715) checks only that the cited line number exists, not that the line names the part. I did that check by hand above.
5. CR-PEDAL-SYMBOL-SN74LVC1G34 and -SN74LVC1G07 have identical "Decides" text (diff 3458 and 3467). Each should state only its own part.
6. CR-PEDAL-PIN-MATCH says "Set by: the controller", but the implementer's report (task-2-report.md:89) says "The type rule is mine". This is the rule the implementer's own symbols are judged by. The controller should adopt it explicitly, which this review supports on the merits, or the entry should say who drafted it.
7. RESISTOR and CAPACITOR are given as provenance rows for specific parts, R_PFT1 (parts.md:67) and C_PFS (parts.md:70), for what are generic specs. This is harmless, but it does not show where the generic part comes from.

### Assessment

**Task quality:** Approved

**Reasoning:** Spot-checks of four project symbols, plus the TLV803E stand-in, against the fetched TI pages agree pin for pin by name, number and type. The tests read the committed library and cross-check each project symbol against KiCad's own stock transcription, and the TPS3839DBZ control fails on exactly pin 2's type. The remaining issues are wording and test looseness, with no wrong pin data.
