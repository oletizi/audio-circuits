# Task 10b report: boards/h7-seed-stack-power

Commit a0c49539 (pushed). Both freeze guards exited 0 before the commit. `bun test tests/bom tests/suppliers` 579 pass, 0 fail; `bun run typecheck` clean; `loadCatalog("parts")` loads.

## Per-line table (candidates Digi-Key / Mouser, before -> after)

| Line | Requirement | Qty | Before | After | Cheapest at 100 |
|---|---|---|---|---|---|
| capacitor 10uF CP_Radial_D5.0mm_P2.00mm | supply | 4 | 1/1 | 1/1 | unchanged (not in scope) |
| capacitor .1uF C_Disc... | supply | 3 | 1/1 | 1/1 | unchanged |
| capacitor 100uF CP_Radial_D8.0mm_P3.50mm | supply, ESR 0.1 to 1 ohm | 1 | 0/0 | 2/2 | ESL107M050AGMAA: Mouser 0.159, Digi-Key 0.1642 |
| diode 1N5819RLG | envelope 1N5819 | 2 | 1/1 | 1/1 | unchanged |
| connector ESQ-114-14-G-D, ESQ-132-14-G-D | envelope | 1 each | 0/0 | 0/0 | owner excluded both lines in bom.json (own modules); not researched |
| resistor 0R | supply | 4 | 0/0 | 0/1 | MFR-25FRF52-0R: Mouser 0.039 |
| resistors 2.2K, 100K, 10K | | | 1/1 | 1/1 | unchanged |
| connector 5001 loop | envelope | 4 | 1/1 | 1/1 | unchanged |
| ic R-78E3.3-0.5 | envelope | 1 | 1/1 | 1/1 | unchanged |
| ic LM2940CT-12/NOPB (u_va) | envelope LM2940-12 + tier-2 parameters | 1 | 0/0 | 2/0 | LM2940CT-12/NOPB Digi-Key 1.5042 at 135 (no 100 break; 45+ is 1.6287) |
| opamp TLC2272ACP | envelope | 1 | 1/1 | 1/1 | unchanged |

Lines with zero candidates after: the two ESQ connectors (excluded by the owner), and the 0R line at Digi-Key; LM2940 at Mouser (see below).

## Entries added

- `ic-lm2940ct-12-nopb-to220` (TI LM2940CT-12/NOPB, tier 1, specs.device LM2940-12, cout-* parameters with evidence). Digi-Key LM2940CT-12/NOPB-ND $2.52 at 1, active / normally-stocked (stock 0 on 2026-12-27). Mouser 926-LM2940CT-12/NOPB $2.54 at 1, lifecycle unknown / stocking unknown (stock 0, API gives no status), so it does not qualify.
- `ic-lm2940t-12-0-nopb-to220` (TI LM2940T-12.0/NOPB, the -40 to 125 C LM2940-N grade, tier 1). Digi-Key LM2940T-12.0/NOPB-ND $2.77 at 1, active / normally-stocked (stock 125). Mouser 926-LM2940T-12.0NOPB $2.64 at 1, unknown / unknown (stock 0).
- `electrolytic-100uf-50v-radial-8x11.5mm-3.5mm-esl-esr` (KEMET ESL107M050AGMAA, esrOhms 0.12 from the datasheet's ESR column, 100 kHz 20 C). Mouser 80-ESL107M050AGMAA $0.39 at 1, $0.159 at 100; Digi-Key 399-15742-ND $0.41 at 1, $0.1642 at 100; both active / normally-stocked.
- `electrolytic-100uf-63v-radial-8x16mm-3.5mm-esl-esr` (KEMET ESL107M063AG8AA, esrOhms 0.17). Mouser 80-ESL107M063AG8AA $0.60 at 1, $0.245 at 100; Digi-Key 399-15743-ND $0.60 / $0.245; both active / normally-stocked. Body is 8x16 mm.
- `resistor-0r-metal-film-1pct-0207` (Yageo MFR-25FRF52-0R). Mouser 603-MFR-25FRF52-0R $0.22 at 1, $0.039 at 100, active / normally-stocked. Digi-Key does not list this order code.
- Reused and refreshed: `ic-lm2940ct-12-to220` (LM2940CT-12). Digi-Key LM2940CT-12-ND is `obsolete` / `non-stocked` as the tool wrote it, so it no longer qualifies. It was left in place.
- Three Lessons added to docs/parts/sourcing-notes.md.

## Parts seen and rejected

- LM2940T-12.0 (no /NOPB), Digi-Key LM2940T-12.0-ND: obsolete / non-stocked (tool); Mouser lists no price for 926-LM2940T-120. Not written.
- MIC29150-12WT (tier 2, TO-220, IN-GND-OUT, $3.58 at 100): its datasheet DS20005685B states no output-capacitor ESR range, only "need not be an expensive low ESR type", so cout-esr-min and cout-esr-max cannot be stated. Not written. Also ~2.5x the LM2940 price.
- L7812CV, LM7812, LM340T-12: dropout about 2 V against the 0.2 V bound, and no stated ESR window. LM2990T-12: negative regulator.
- LM2940IMP-12, S and SX variants: SOT-223 / TO-263, not the TO-220 footprint.
- KEMET ESC107M035AG3EA, ESH107M035AG3AA, ESY107M035AG3AA, ESW107M050AG3AA: the datasheet column is impedance Z (ESH states no impedance or ESR column), although Digi-Key's parameter says "ESR 140 / 105 / 170 mOhm". Not ESR evidence under the rule; not written.
- Nichicon RL81V101MDN1KX (ESR 25 mOhm) and RR71C101MDN1 (7 mOhm): below the 0.1 ohm floor. Cornell Dubilier 107-series: ESR stated only at 120 Hz, 1.66 to 2.5 ohm, above 1 ohm; the 100 uF/35 V part is also 6.3 mm.
- Würth WCAP-ATG8/ATLL/ATLI: Digi-Key ESR "-"; Würth's datasheet host returned a captcha page, so no ESR could be read. The ATG parts are 6.3 mm at 2.5 mm pitch.
- Nichicon UPJ/UPS/UPV/UVR and Panasonic EEU-FC/HD (8 mm, 3.5 mm): datasheets state impedance or tan delta only.
- Vishay MAL211650101E3: 5 mm lead spacing.
- ESL 100 uF at 16/25/35 V: 5 or 6.3 mm bodies, pitch 2.0 / 2.5 mm, do not fit the footprint.

## Specs not confirmed

- `resistor-0r-metal-film-1pct-0207`: tolerance 1% rests on Mouser's listing and Yageo's F order code; the MFR datasheet says nothing about a 0 ohm value. Its current rating, which the power_r_link_* amps bounds depend on, is not stated in any document I could read. Said in the entry's `why`. The existing ZOR-25 jumper has no tolerancePercent (Digi-Key: "Jumper"), which is why it does not qualify for the supply role; I did not invent one.
- ESR figures in the two ESL entries are at 100 kHz, 20 C. The LM2940 datasheet does not state the frequency of its 0.1 to 1 ohm window, so the coupling reads the number as stated.
- LM2940CT-12/NOPB entry: Mouser has no lifecycle or stocking status from the API; recorded as the tool wrote it.

## Concerns for the controller

- The u_va line has qualifying candidates only at Digi-Key, and both are at stock 0 (CT-12/NOPB) or 125 (T-12.0/NOPB) on 2026-12-27. The older LM2940CT-12 with 9,553 in stock is obsolete / non-stocked per the tool, and the line's substitution in bom.json names it as the stand-in; the select step will have to take a /NOPB code. The bom.json stand-in "LM2940CT-12" may need the owner's attention.
- The 63 V ESL is 16 mm long against the 11.5 mm UPJ the board was laid out around; the fit check has no length field and bom.json has no allowance. The 50 V ESL is 11.5 mm and is the one to prefer. Confirm clearance before picking the 63 V one.
- The 0R line now has a Mouser-only candidate.

## Audio-path different-device candidates needing a check

None. power_u_va is `audioPath: false`, and both LM2940 candidates are tier 1 (device LM2940-12); no tier-2 candidate was written.
