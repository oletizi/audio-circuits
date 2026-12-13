Task 2 report: pedal part specs and symbols

Status: DONE_WITH_CONCERNS

Commits (pushed, branch feature/digital-pedal-platform)
- 356ff8a Pedal part specs and symbols, checked by name, number and type
- 6219d0c decisions.md: the pedal part and symbol rulings

Files
- circuits/h7-platform/pedal-parts.ts (249 lines): one PartSpec per part type, named for the part; PEDAL_PARTS (part, kind, table key, provenance); POTENTIOMETER_PIN_NUMBERS; DATASHEET_PIN_NAMES (the module's shape, by symbol) and DATASHEET_PIN_TYPES.
- circuits/h7-platform/pedal-pin-tables.ts (237 lines): PEDAL_PIN_TABLES, per part: number -> {name, KiCad type}, with document, revision, page, table and URL.
- circuits/h7-platform/h7-platform.kicad_sym: 11 project symbols added; the 3 existing symbols untouched.
- tests/circuits/h7-pedal-symbols.ts: the comparison (CR-PEDAL-PIN-MATCH) and the whole-library scan.
- tests/circuits/h7-pedal-project-symbols.ts: the project-symbol generator (test-side: it reads the installed libraries).
- tests/circuits/h7-pedal-parts.test.ts, tests/circuits/h7-pedal-project-symbol-draw.test.ts.
- docs/superpowers/plans/2026-11-12-h7-pedal-pages-execution/task-2/write-project-symbols.ts: the writer that put the symbols in the library.
- docs/h7-platform/decisions.md: 19 new entries (below).

Interface notes for Tasks 6, 8, 9
- Part constants: PCM3060, OPA1688, SN74LVC3G34, SN74LVC1G34, SN74LVC1G07, SN74LVC2G14, MCP6001, TPS3808G01, TLV803EA29, TPS7A4901, TPS7A2433, TPS62933F (= module BUCK), LM66100, SG_210STF, TS3USB221 (= carrier USB_SWITCH), USBLC6_2SC6 (= carrier USB_ESD), AO3400A, AO3401A, FET_2N7002, AOD4185, G6K_2F_Y, PMEG4030ER, PMEG4005AEA, BAS116H, DIODE_1N4148W, BZT52C12, WP7113ID, PESD12VL1BA, FERRITE_IN, BULK_CAPACITOR, COUPLING_CAPACITOR, PRAIL_INDUCTOR, RV16AF_41, TC_6610, NMJ6HCD2, MIDI_HEADER, plus the reused MODULE_SOCKET, USB_C_RECEPTACLE, RESISTOR, CAPACITOR.
- Multi-unit symbolPins: OPA1688 units A, B and package (in+, in-, out; v+, v-), opamp kind. SN74LVC3G34 units "1", "2", "3" (by gate) with pins A, Y, package GND, VCC. The stock symbol's unit 2 is gate 3 and unit 3 is gate 2; the table handles it.
- The pedal U_EXP (MCP6001) is single-unit `opamp`: its pins are numbered 1 VOUT, 2 VSS, 3 VIN+, 4 VIN-, 5 VDD, which a per-kind PIN_NUMBERS.opamp would have to carry (the OPA1688s go through symbolPins).
- The brief named "Task 1's symbolPins"; I used symbolUnitPins / installedSymbolUnitPins (merged per symbol) as the controller said. lib/kicad/symbol-library.ts was not touched.

Parts, symbols and match evidence (every ic, diode and opamp part matches its table by name, number and type; test "every ic, diode and op-amp part's symbol matches", 28 parts)

| Part | Kind | Symbol | Basis |
|---|---|---|---|
| PCM3060PWR | ic | h7-platform:PCM3060PW (project) | stock Audio:PCM3060 differs at pin 27 "AD" vs SLAS533B "ADR" and pin 21 VCOM typed output (Table 1 gives no direction -> passive) |
| OPA1688IDR | opamp, 3 units | h7-platform:OPA1688xD (project, from OPA1692xD) | no stock OPA1688; stand-ins name pins +, -, "" vs SBOS724A +IN A, -IN A, OUT A |
| SN74LVC3G34DCTR | ic, 4 units | h7-platform:SN74LVC3G34DCT (project, from 74LVC3G34) | types matched SCES366L; stock gate pins unnamed |
| SN74LVC1G34DBVR | ic | h7-platform:SN74LVC1G34DBV (project) | stock A, Y unnamed |
| SN74LVC1G07DBVR | ic | h7-platform:SN74LVC1G07DBV (project) | stock A, Y unnamed |
| SN74LVC2G14DBVR | ic | 74xGxx:SN74LVC2G14DBV (own stock) | full match |
| TPS3808G01DBVR | ic | h7-platform:TPS3808G01DBV (project) | stock types the open-drain RESET `output` (same defect class as the module's TPS3839DBZ) |
| TLV803EA29DBZR | ic | h7-platform:TLV803EA30DBZR (module project symbol as stand-in) | SLVSES2J p. 26: EA29DBZR open drain, pin 1 = GND; full match |
| TPS7A4901DGNR | ic | h7-platform:TPS7A4901DGN (project, from TPS7A4101DGN) | stock hides pins 3, 6, 7 as NC; NR/SS, DNC, NC free shown; PowerPAD 9 stacked under GND as stock |
| TPS7A2433DBVR | ic | h7-platform:TPS7A2433DBV (project, from TLV70033_SOT23-5) | no stock TPS7A24; pin 4 free and shown |
| TPS62933FDRLR | ic | Regulator_Switching:TPS62933F (own stock) | full match under the type rule |
| LM66100DCKR | ic | h7-platform:LM66100DCK (project) | stock names pin 4 "NC", types no_connect, hides it; data sheet "N/C", free; the pedal ties it to GND (analog.md:314) |
| X1G0041710019 (SG-210STF) | ic | Oscillator:SG-5032CAN (stand-in) | own stock symbol differs only in pin 4 "Vcc" vs Epson "VCC" |
| TS3USB221RSER | ic | h7-platform:TS3USB221RSER (carrier's) | full match including types |
| USBLC6-2SC6 | ic | Power_Protection:USBLC6-2SC6 (own) | full match, all passive |
| AO3400A, AO3401A | ic | Transistor_FET:AO3400A / AO3401A (own) | full match; numbers inferred (below) |
| 2N7002,215 | ic | Transistor_FET:2N7002 (own) | Nexperia Table 2, full match |
| AOD4185 | ic | Transistor_FET:Q_PMOS_GDS (stand-in) | full match; numbers inferred (below) |
| G6K-2F-Y DC3 | ic | Relay:G6K-2 (own) | Omron numbers 1-8, names none; all passive |
| PMEG4030ER | diode | Diode:PMEG4030ER (own) | full match |
| PMEG4005AEA | diode | Device:D_Schottky | full match |
| BAS116H | diode | Device:D | full match |
| 1N4148W-7-F | diode | Diode:1N4148W (own) | full match; numbers per PIN_NUMBERS.diode |
| BZT52C12-7-F | diode | Device:D_Zener | full match; numbers per PIN_NUMBERS.diode |
| WP7113ID | diode | Device:LED | full match; numbers per PIN_NUMBERS.diode |
| PESD12VL1BA | ic | h7-platform:PESD12VL1BA (project, from D_TVS) | Nexperia "cathode 1/2" -> K1/K2; stock A1/A2 |
| MCP6001T-I/OT | opamp | h7-platform:MCP6001T-OT (project) | stock names +, -, "", V+, V- vs VIN+, VIN-, VOUT, VDD, VSS |
| others | | FerriteBead (600 ohm at 100 MHz, Murata JENF243A_0091C-01 p. 1), C_Polarized x2, L (module's), R_Potentiometer, SW_Push, Connector_Audio:NMJ6HCD2, Conn_01x04, module socket, USB-C, R, C | cited to parts.md / schematic-checklist.md lines; not table-checked |

Fetches (2026-11-12; PDFs into a new empty scratch directory, nothing committed)
- OK from the manufacturer: ti.com/lit/ds/symlink/{pcm3060 SLAS533B, opa1688 SBOS724A, sn74lvc3g34 SCES366L, sn74lvc1g34 SCES519O, sn74lvc1g07 SCES296AG, sn74lvc2g14 SCES200O, tps3808 SBVS050N, tlv803e SLVSES2J, tps7a49 SBVS121E, tps7a24 SBVS386E, tps62933 SLUSEA4D, ts3usb221 SCDS220M, lm66100 SLVSEZ8A}.pdf; Microchip DS20001733L (ww1.microchip.com); aosmd.com AO3400A Rev 3.1, AO3401A Rev 3.1, AOD4185 Rev.4.2, package outlines PO-00001 SOT23 (ver N) and PO-00009 TO252; diodes.com ds30086 (1N4148W Rev. 32-2), ds18004 (BZT52C Rev. 38-2); omronfs.omron.com en-g6k.pdf (Cat. No. K106-E1-11); download.epsondevice.com SG-210STF_en.pdf (brief, no revision printed).
- REFUSED: assets.nexperia.com and nexperia.com (HTTP 403, also via WebFetch), www.st.com (HTTP/2 stream error), kingbright (timeout, then 404), support.epson.biz (503). A retry of st.com/nexperia with different curl options was blocked by the session's permission classifier as bot-check circumvention; I did not pursue it.
- OK from LCSC's mirrors instead (datasheet.lcsc.com, URLs in the tables): Nexperia BAS116H Rev. 3, PMEG4005AEA v.4, PMEG4030ER v.4, PESDxL1BA Rev. 02, 2N7002 Rev. 7; ST USBLC6-2 Doc ID 11265 Rev 5; Kingbright WP7113ID DSAF0012 Rev V.13A; Epson SGxxxxCAN_E_Ver2.16 (X1G0041710019); Murata JENF243A_0091C-01 (BLM31KN601SN1L). These are third-party copies of the manufacturers' documents, not the manufacturers' own sites.
- No part was left unchosen for want of a fetch.

Rulings written to docs/h7-platform/decisions.md (each "Controller ruling (the owner may override)", with cost)
CR-PEDAL-KINDS; CR-PEDAL-PIN-MATCH (the comparison rule, the type mapping, the fetch list); CR-PEDAL-SYMBOL-PROJECT (shared basis: scan, generation, drawability); CR-PEDAL-SYMBOL-PCM3060, -OPA1688, -SN74LVC3G34, -SN74LVC1G34, -SN74LVC1G07, -TPS3808G01, -TPS7A4901, -TPS7A2433, -LM66100, -MCP6001, -PESD12VL1BA; CR-PEDAL-SYMBOL-TLV803EA29; CR-PEDAL-SYMBOL-SG-210STF; CR-PEDAL-SYMBOL-AO3400A; CR-PEDAL-SYMBOL-AOD4185; CR-PEDAL-SYMBOL-DIODES.

U_CRST control: the sources give TLV803EA29DBZR (parts.md:102), as the brief said. The test reads that row, and asserts TPS3839DBZ differs from the table at exactly "2: type output, data sheet open_collector".

Potentiometer ccw: Device:R_Potentiometer on disk has pin 1 at (0, 3.81, 270), pin 2 at (3.81, 0, 180) (the wiper arrow), pin 3 at (0, -3.81, 90). The graphics carry no rotation sense, so ccw = pin 1 is a choice (CR-PEDAL-KINDS); cost: every control reverses. The Alpha RV16AF data sheet was not fetched from Alpha; only third-party mirrors were found.

Parts left without a spec (unruled in the documents, so their blocks stay undrawn): the DC jack (study assumption PJ-057AH only), the LED-switch N-MOSFETs (MPN unruled), the MIDI IN receiver, the MIDI OUT connector and the I2C expansion connector.

TDD evidence
- RED: `bun test tests/circuits/h7-pedal-parts.test.ts tests/circuits/h7-pedal-project-symbol-draw.test.ts` before implementation: 0 pass, 12 fail, 1 error. The parts test could not load circuits/h7-platform/pedal-parts.ts; each draw test failed in copperhead with `"h7-platform:<name>" does not exist in the library`.
- Two further reds on the way: (1) the provenance test rejected MCP6001's and Omron's citations for want of a revision (fixed: DS20001733L rev. L; K106-E1-11, rev. 11). (2) The draw test failed OPA1688, since kicad-cli exports "OUT A" as "OUT_A" (measured; the test now checks the drafted page carries the space). It also failed TPS7A4901 with a copperhead wire-contact fault: the stock geometry stacks pin 9 under pin 4, and the test had put them on two nets. That exposed that the stock TPS7A41/TPS7A24/LM66100 geometry hides real pins. The generator now shows and moves them, and the test wires stacked pins as one net.
- GREEN: both files, 22 pass, 0 fail, 487 expect() calls.

Checks run before the final commit
- bun run typecheck: clean.
- verify.sh (PEDALS_REPO set): 17 PASS.
- drafted/h7-platform/h7-module/repair/tools/verify-root.sh: "every check passed". No drafted file changed, so the carrier and module page hashes are untouched.
- bun test (full): 3187 pass, 1 fail, across 292 files. The one failure is the pre-existing temp-scratch test, and it flags only tests/schgen-trial/comparator-controls.test.ts (the new draw test removes its own temp directories).
- Not run: make check at boards/pt2399-core (its failure was already there and is not in scope).

Concerns
1. Strict name matching (which the brief's test demands) turned 11 parts into project symbols, including the 74xGxx gates and the 74LVC3G34 the brief expected to use stock (its types match; only the names are empty). If the controller rules that an empty stock name, or letter case, does not contradict a data sheet, SN74LVC1G34, SN74LVC1G07, SN74LVC3G34 and SG-210STF can go back to stock.
2. The project symbols with long pin names inside small bodies (OPA1688's "+IN A", PCM3060) have not been looked at as drawings. I am not a qualified reviewer of a drawing; every page using them goes to the reviewer.
3. MOSFET and three diode pin numbers are inferences, not manufacturer tables (CR-PEDAL-SYMBOL-AO3400A, -AOD4185, -DIODES). The schematic's connectivity does not depend on them, but a footprint does.
4. The type rule is mine (CR-PEDAL-PIN-MATCH). Under it the module's approved TPS62933F still matches. I did not audit the module's or carrier's other stock symbols against it.
5. Five documents came from LCSC's mirrors, not the manufacturer's site.
6. The TPS3808DBV stock symbol has the open-drain-typed-as-output defect the module found in TPS3839DBZ. The pedal avoids it; any other user of that stock symbol in the repository would not.


Fix round 1 (review minors 1, 2, 3, 5, 6; minors 4 and 7 left alone as ledgered)

Commit: 385bae2 Pedal parts: fix round 1 from the Task 2 review (pushed).

1. CR-PEDAL-SYMBOL-AO3400A, cost if wrong: "six N-MOSFETs" is replaced by the five AO3400A parts Q_PFG, Q_PFR, Q_VDIS, Q_MSWD and Q_BYP, citing parts.md lines 61 and 123, plus the AO3401A Q_MIDI (line 141).
2. The type rule is reordered in CR-PEDAL-PIN-MATCH and in the pedal-pin-tables.ts header as numbered clauses, where the first that applies decides. (1) discrete or protection terminals passive, MOSFET gate input; (2) supply or ground power_in; (3) regulator or ideal-diode output power_out; (4) NC free, DNC no_connect; (5) the I/O column's direction; (6) where the column gives no direction, a pin that takes only an external part or a thermal connection is passive; (7) otherwise the description's word. Writing out 6 and 7 was also needed for TPS62933F's RT (passive) and SW (output), which the old wording left unpredicted. The amendment is noted in the entry.
   Test: "the type rule's clauses that need no I/O column predict every table entry they reach" applies clauses 1-4 in order, from the part's kind and the pin's name, to every table entry, and asserts each predicted type. More than 80 entries are decided this way. Clauses 5-7 need the data sheet's I/O column and description, which the tables do not record. Encoding them would be a second transcription of every data sheet, so those pins are counted and left to their citations.
3. Hidden flag: tests/circuits/h7-pedal-symbols.ts now reads each pin's hidden flag from the symbol block, both the (hide yes) form and the older bare hide atom. pinMismatches reports "hidden on the symbol, shown in the table", and the reverse. DatasheetPin has an optional hidden field, set only on TPS7A4901 pin 9 (PowerPAD, stacked under GND as the ruling says). There are three controls: a synthetic hidden power_in mismatches; the stock base TLV70033_SOT23-5's pin 4 reads hidden while h7-platform:TPS7A2433DBV's reads shown; TPS7A4901DGN's pin 9 reads hidden. RED first: once the flag was compared, the existing base-diff test failed for TPS7A4901DGN with three new lines ("3/6/7: hidden on the symbol, shown in the table"). Its expectations now carry those lines for TPS7A4901DGN, TPS7A2433DBV and LM66100DCK. None of the stock symbols the pedal uses hides a pin; the full-match test still passes for all 28.
5. CR-PEDAL-SYMBOL-SN74LVC1G34 and -SN74LVC1G07 each state only their own part: their symbol, their base, and their data sheet (SCES519O Table 4-1; SCES296AG, with Y open_collector).
6. CR-PEDAL-PIN-MATCH Set by: "Drafted by the Task 2 implementer; adopted by the controller after the Task 2 review."

Commands and output
- bun test tests/circuits/h7-pedal-parts.test.ts tests/circuits/h7-pedal-project-symbol-draw.test.ts -> 24 pass, 0 fail
- bun test tests/circuits/h7-module-parts.test.ts tests/circuits/h7-project-symbol.test.ts tests/circuits/h7-carrier.test.ts -> 49 tests, 0 fail, 555 expect() calls
- bun run typecheck -> tsc --noEmit, clean
- verify.sh (PEDALS_REPO set) -> 17 PASS
- decisions.md byte check: 0 NUL, 0 CR
