Task 2 report: cmos-chaos-lfo, figures, parts and the network

Commit: df4501c0 "cmos-chaos-lfo: figures, parts and the three-oscillator network"

Implemented
- circuits/cmos-chaos-lfo/datasheet.ts: Figure, CD40106B (SCHS097F, full sha256 in the source string), SUPPLY, TOLERANCE.
- circuits/cmos-chaos-lfo/parts.ts: HEX_SCHMITT (4xxx:40106, DIP-14, symbolPins A..F + POWER), PANEL_POT, RESISTOR, FILM_CAP, CERAMIC_CAP, PIN_NUMBERS, panelPotDivider, panelPotRheostat (wiper strapped to cw), selector.
- circuits/cmos-chaos-lfo/cmos-chaos-lfo.ts: OSCILLATORS, UNUSED_INVERTERS, DESIGNATORS, assertRingClosed, cmosChaosLfo. All 21 table rows present with value, pins, designator; ports cv_out/vcc/gnd.
- tests/circuits/network-probes.ts: added unitPin (returns raw Connection).
- tests/circuits/cmos-chaos-lfo.test.ts: 12 tests.

Tests
- bun test tests/circuits/cmos-chaos-lfo.test.ts: 12 pass, 0 fail.
- bun run typecheck: clean (after fixing `.sort()` on a readonly array in my own test).

TDD evidence
- RED: `bun test tests/circuits/cmos-chaos-lfo.test.ts` -> "error: Cannot find module '../../circuits/cmos-chaos-lfo/cmos-chaos-lfo.ts'", 0 pass 1 fail. Expected: no module yet.
- GREEN: same command -> "12 pass 0 fail 110 expect() calls".

KiCad sweeps (bun test tests/kicad/symbol-names.test.ts tests/kicad/footprint-names.test.ts)
- Symbol sweep: pass. Every new name (4xxx:40106, Device:R_Potentiometer, Device:R, Device:C, Switch:SW_SP3T, Switch:SW_SPDT) resolves.
- Footprint sweep: 1 FAIL, not mine. Output: `h7_seed_bench:Junction_ (tests/circuits/h7-seed-bench-intent.test.ts)` is the only offender. None of my footprint names appear in it. I did not touch that file and did not add an exception.

Self-review findings
- Test count: the brief's block lists TEN tests, the task message says eleven. I wrote the ten plus two more (SW2 position/pin test; a DESIGNATORS completeness/uniqueness test) = 12.
- FILM_CAP and CERAMIC_CAP are identical objects ({symbol: "Device:C"}): the brief gives no footprint for caps and PartSpec has no field to tell film from ceramic. The film test therefore proves symbol and which constant each cap uses, not that the part is film. The distinction is documented in comments only.
- HEX_SCHMITT carries `value: "CD40106B"` and no mpn; the brief names none and I did not supply one from memory.
- SUPPLY.max = 5.25 V and TOLERANCE pot 0.20 / resistor 0.05 / filmCap 0.05 are allocations taken from the spec's worst-case table and the plan's WORST_CORNER (5.25, 0.20, 0.05, 0.05); their source strings say they are not data-sheet values. Task 3 should confirm these meet its needs.
- The brief gives no position names for SW1/SW2 or SW2's symbol-pin semantics beyond throws; I used "10u"/"100n"/"10n" and "square"/"smoothed".

Concerns
- C6 (10uF smoothing cap) is declared CERAMIC_CAP with the non-polarized Device:C because the brief offers only two cap specs and says nothing about it being film; a real 10uF part there is likely an electrolytic, which the brief did not model.
- The footprint sweep failure above is pre-existing and blocks a fully green sweep run.

Fix round 1

Finding 1: FILM_CAP and CERAMIC_CAP collapsed into one NON_POLARIZED_CAP in parts.ts. A comment at the declaration says C1-C5 must be film (leaky dielectric on a multi-megohm timing node shifts the starting asymptote), that the model cannot express it (part.value refused on a capacitor, PartSpec has no dielectric field), and that it binds at build time. The film test is replaced by "every capacitor is on the non-polarized symbol": it lists all seven capacitors by id and asserts each is on Device:C, so a polarized symbol on any of them fails it. Its comment says it does not establish film.

Finding 2: TOLERANCE.filmCap deleted. The three Static figures (inputCurrentMax, vohMinAt5V, volMaxAt5V) now cite p. 5-6. The datasheet PDF is not on disk, so that page comes from the design spec's own citation of the Static table ("Electrical Characteristics: Static, p. 5-6"), not from re-reading the PDF. TOLERANCE.pot and resistor quotes now use the spec's "×".

Commands: bun test tests/circuits/cmos-chaos-lfo.test.ts -> 12 pass, 0 fail, 106 expect() calls. bun run typecheck -> clean.

Fix round 2

Finding 1: every datasheet figure cites its own page, checked against out.txt (the page-split extraction of the PDF): VP min p. 5; VP typ p. 6 (its 2.9 V cell sits in the VPmax rows); VP max, VN min/typ/max p. 6; VH min/typ/max p. 7; IIN, VOH, VOL p. 8. I confirmed pages 5, 6, 7 and the p. 8 location of IIN/VOH/VOL by reading the extraction; VN's page rests on your statement.

Finding 2: inputCurrentFeatureListMax renamed inputCurrentMaxHot (1 uA, T_A = 85 and 125 C, p. 8 IIN max row). inputCurrentMax kept under its name (Task 3 consumes it), now citing p. 8 at T_A = -55, -40, 25 C. A comment at the declaration says the two are one specification over temperature, the room-temperature row governs a bench, and the plan's "disagreement" is not one. No other comment or test named the feature list as the source.

Commands: bun test tests/circuits/cmos-chaos-lfo.test.ts -> 12 pass, 0 fail. bun run typecheck -> clean.
