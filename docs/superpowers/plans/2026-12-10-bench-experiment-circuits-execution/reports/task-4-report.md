Task 4 report: vco-current-drive figures, parts, network

Status: DONE_WITH_CONCERNS. Commit 55186bde "vco-current-drive: figures, parts and the network".

Implemented
- circuits/vco-current-drive/datasheet.ts (101 lines): TLC2272, TRANSISTOR_2N3904, MOSFET_2N7000, DIODE_1N4148, ACTIVE_REGION_VCE_MIN, SUPPLY, TOLERANCE, `fig()` form.
- circuits/vco-current-drive/parts.ts (131): OPAMP_DUAL (symbolPins per brief), NFET_SWITCH, NFET_PADS, SIGNAL_DIODE, SMALL_SIGNAL_NPN, PANEL_POT, RESISTOR, PRECISION_RESISTOR, NON_POLARIZED_CAP, ELECTROLYTIC, PIN_NUMBERS (resistor, capacitor, potentiometer, bjt, diode), panelPotDivider/Rheostat, diode, npn2N3904, nfet2N7000. All declared locally.
- circuits/vco-current-drive/vco-current-drive.ts (135): all 19 rows of the parts table, four ports, DESIGNATORS, SUMMING_NET, SENSE_NET, assertBlockingDiode (exported; also called by vcoCurrentDrive()).
- tests/circuits/vco-current-drive.test.ts (192): 13 tests, every block in the brief including the three comment-only ones.

Verification of sources (data sheets downloaded to the scratchpad and read, not taken from memory)
All four PDFs hash to the prefixes in the brief (e6890fdf, 712eb463, b9cfecc7, aefe8540); full hashes are in the source strings.
Pages, PDF index: TLC2272 VDD range and VICR p. 5 (6.3); VOM+ at -1 mA and VOM- at 500 uA p. 8; pin functions p. 4. 2N3904 hFE, VBE(sat) p. 2. 2N7000 VGS(th) PDF p. 3; pin assignment (1 Source, 2 Gate, 3 Drain) is printed p. 1 = PDF p. 2, because onsemi's file has a cover sheet as p. 1. 1N4148 VF and IR p. 2. KiCad on disk: Diode:1N4148 is K=1, A=2; Q_NPN_EBC is E=1, B=2, C=3; 2N7000 symbol is S=1, G=2, D=3.

Differences from the brief, stated
1. The brief's "FILM_CAP / CERAMIC_CAP" specs are not exported: per the ruling, two specs that genuinely differ are NON_POLARIZED_CAP (C8, C9, C11) and ELECTROLYTIC (C10, Device:C_Polarized, a on VCC).
2. TOLERANCE omits `pot`. Nothing consumes it (RV5/RV6 sit at the rail; RANGE's worst case is zero ohms). Declared: resistor5pct 0.05, resistor1pct 0.01, filmCap 0.1 (the spec's C11 -10 % shortest corner), all sourced as allocations. SUPPLY: nominal 5, tolerance 0.05, lowestBenchRail 4.5, all sourced as allocations. Tasks 5 and 6 should consume these or they should be deleted; I could not check that from here.
3. 2N7000 page cited as PDF p. 2 / p. 3, not "p. 1" (see above).
4. The model has no tolerance field, so "R9 at 1 %" is carried by spec: PRECISION_RESISTOR, mpn MFR-25FBF52-1K2 (the 1 % metal-film series already used in h7-seed-bench). The test asserts R9 is the only part using it and every other resistor uses RESISTOR.

TDD evidence
RED: `bun test tests/circuits/vco-current-drive.test.ts` -> "error: Cannot find module '../../circuits/vco-current-drive/vco-current-drive.ts' ... 0 pass 1 fail 1 error". Expected: the module did not exist.
GREEN: same command -> "13 pass 0 fail 88 expect() calls". `bun run typecheck` (tsc --noEmit) clean.
The D2 test runs assertBlockingDiode on two mutated networks (D2 removed; D2 with anode and cathode nets exchanged) and expects the NOT STATED / maximum-current wording, DATASHEET.md and the file to fix.

KiCad sweeps
`bun test tests/kicad/symbol-names.test.ts tests/kicad/footprint-names.test.ts`: symbol sweep passes. Footprint sweep fails with exactly one finding, `h7_seed_bench:Junction_ (tests/circuits/h7-seed-bench-intent.test.ts)`, the pre-existing one; no name of mine is reported. No exception added.

Self-review
- Every row of the parts table has its value, pins, designator; four ports; CV_IN has one pin (asserted).
- Each figure cites its own page; ACTIVE_REGION_VCE_MIN and supply and tolerance entries say they are allocations.
- Comment on C11's non-polarized spec and at the call site gives the reason (gate below ground on power-down, D1 clamps).
- Fixed my own wrong startup-hold comment before committing.
- No `any`, no `as`, no `@/`, no import from tests/ or across circuit directories. All files under 300 lines.

Concerns
- vicrBelowTop, hfeMinAt1mA, hfeTestVce, reverseAmps* and vddMaxSingleSupply are in the brief's lists, but I know of no consumer in Tasks 5/6. I kept them because the brief lists them; the reviewer may prefer to delete any that stay unread.
- ELECTROLYTIC footprint (CP_Radial_D5.0mm_P2.50mm) passed the name sweep, but the lead pitch and can size are a bench choice, not a transcribed one.
