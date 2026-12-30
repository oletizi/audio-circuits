# Task 10b report: boards/h7-seed-stack-bypass

Commit b5ab6e61 (pushed). Both freeze guards exited 0. `bun test tests/bom tests/suppliers` 579 pass, 0 fail; `bun run typecheck` clean; `loadCatalog("parts")` loads 135 entries. Script: scratchpad/by/lines.ts (before.txt, after.txt).

## Per-line table (candidates Digi-Key / Mouser, before -> after)

| Line | Qty | Before | After | Cheapest at 100 |
|---|---|---|---|---|
| diode 1N4148 [envelope 1N4148] (D_BF_IN, D_BF_OUT) | 2 | 1/1 | 5/5 | Diotec 1N4148 Digi-Key CT 0.0306; onsemi 1N4148-T26A Mouser 0.032, DK 0.0311 (fitted Vishay 1N4148-TAP is 0.098 / 0.0972) |
| diode 1N5242B [envelope 1N5242B] (D_BZ_IN, D_BZ_OUT) | 2 | 1/1 | 4/3 | onsemi 1N5242B bulk Mouser 0.064 / DK 0.0656; onsemi 1N5242BTR 0.063 / 0.0656 |
| ic G6K-2P-Y-DC3 relay [envelope, audio path] | 2 | 1/1 | 1/1 | Mouser 3.58 / DK 3.7738 (no second source exists) |
| ic TN0702N3-G [envelope TN0702] | 1 | 1/1 | 1/1 | 1.14 / 1.14 (no second source exists) |
| resistor 3.9K [control tol<=1%] | 1 | 1/1 | 2/2 | MFR-25FRF52-3K9 Mouser 0.027 (at 100), DK 0.0268 |
| resistor 15K [control tol<=1%] | 1 | 2/2 | 2/2 | unchanged (FBF52 and FRF52) |
| connector ESQ-114 / ESQ-132 | 1 each | 0/0 | 0/0 | excluded by the owner in bom.json, not researched |

## Relay, MOSFET, and tier-2 search

- Both are tier 1 envelopes with no parameters, so no tier 2 part is admitted for either (relay audio path would also need a check).
- G6K-2P-Y DC3: the only 3 V DPDT through-hole G6K variants are G6K-2P-Y-DC3 (the fitted one, Aratas, formerly Omron), G6K-2P-Y-T1 DC3 and G6KU-2P-Y-T1 DC3 (and TRS surface-mount variants, different footprint). The T1 variants are stock 0 at both sites (Mouser 500+ only, Digi-Key 500+ only) and not normally stocked, so none qualifies. No other maker sells this device. Not written.
- TN0702N3-G: Microchip only. Mouser's TN0702N3 and TN0702N3-G P002 state no stock (unknown status; Digi-Key does not list P002). DXTN07025BFG-7 (Diodes Inc., 0.38 at 100) is not a TN0702: different device, not admitted. Not written.

## Entries added (each source written by `bun run parts source`; status as the tool wrote it)

- `diode-1n4148-onsemi-bulk-do35` (onsemi 1N4148 bulk; Mouser 512-1N4148 0.037 at 100, DK 1N4148FS-ND 0.0365; both active / normally-stocked). volts 100 from VRRM (onsemi's only reverse rating); the line needs 12.6 V.
- `diode-1n4148-t26a-onsemi-do35` (1N4148-T26A; Mouser 512-1N4148T26A 0.032, DK 1N4148-T26ACT-ND 0.0311; both active / normally-stocked).
- `diode-1n4148-ta-onsemi-do35` (1N4148TA; Mouser 512-1N4148TA 0.032, DK 1N4148TACT-ND 0.0336; both active / normally-stocked).
- `diode-1n4148-diotec-do35` (Diotec 1N4148; Mouser 637-1N4148 0.042, DK 4878-1N4148CT-ND 0.0306; both active / normally-stocked). volts 75 (VR, Diotec datasheet 2023-08-17).
- `zener-1n5242btr-12v-do35-onsemi` (1N5242BTR; Mouser 512-1N5242BTR 0.063, DK 1N5242BFSCT-ND 0.0656; both active / normally-stocked).
- `zener-1n5242b-a0g-12v-do35-tsc` (Taiwan Semiconductor 1N5242B A0G; DK 1801-1N5242BA0GCT-ND 0.079 active / normally-stocked; Mouser 821-1N5242BA0G 0.079 with lifecycle unknown / stocking unknown, stock 0, so it does not qualify at Mouser).
- `zener-1n5242b-tr-12v-do35-vishay` (Vishay 1N5242B-TR; Mouser 78-1N5242B 0.19, DK 1N5242BVSCT-ND 0.1898; both active / normally-stocked).
- `resistor-3k9-metal-film-frf52-0207` (Yageo MFR-25FRF52-3K9; Mouser 603-MFR-25FRF52-3K9 0.027, DK 13-MFR-25FRF52-3K9CT-ND 0.0268; both active / normally-stocked).
- Reused and refreshed (all sources unchanged / active / normally-stocked; the 1N4148-TAP Mouser stock text changed): relay-g6k-2p-y-dc3-dpdt, mosfet-tn0702n3-g-n-channel-to92, diode-1n4148-tap-do35, zener-1n5242b-12v-do35, resistor-3k9-metal-film-0207, resistor-15k-metal-film-0207, resistor-15k-metal-film-frf52-0207.
- Evidence: onsemi 1N914/D Rev 6 (ordering table lists 1N4148, 1N4148TA, 1N4148-T26A as DO-204AH (DO-35)); Diotec 1N4148 datasheet 2023-08-17; onsemi 1N5221B-D, Vishay 85588 and Taiwan Semiconductor H2301 zener datasheets (ordering codes, 12 V row, DO-35). All read from the manufacturer PDFs. The Yageo resistor evidence is the existing MFR datasheet rows.
- Lessons added to docs/parts/sourcing-notes.md (two bullets).

## Parts seen and rejected

- Rectron 1N4148-T (Mouser 0.027 at 100, DK not listed): the only datasheet found was a third-party mirror and a distributor listing; Rectron's own PDF was not readable here (HTML returned). Not written.
- Diodes Inc. 1N4148-T (Mouser stock not stated, DK stock 0), Vishay 1N4148-T (DK stock 0), Lumimax marketplace: not stocked or marketplace.
- Surface-mount 1N4148W/WS/WT: wrong package.
- 1N4148 Microchip (0.69 to 23 at 100): dear, not written. 1N5242B Microchip (2.07), Central (0.28 to 0.31), Vishay 1N5242B-TAP (0.30 Mouser, 0.1898 DK; same silicon as -TR): not written, dearer than three already written.
- 1N5242B Rectron (stock 0), Diodes Inc. T (stock 0), MCC TP, SMC, Comchip (stock 0 at Digi-Key): not stocked.
- Digi-Key Fairchild 1N5242BTR via Rochester Electronics: marketplace, `source` refuses.

## Lines with no candidate

Only the two ESQ connectors (owner excluded). The relay and MOSFET lines have one candidate per site and no obtainable second source.

## Specs not confirmed

- onsemi `volts` 100 is VRRM, not a stated DC rating (sheet states breakdown 75 V min at 5 mA). Said in each evidence note.
- No body height is recorded: the parts are axial, DO-35, and the HEIGHT rule concerns radial parts; not applicable.
- TSC and Vishay zener `package` rests on the datasheets' mechanical data text, `type`/`device` on ordering and electrical rows.

## Audio-path different-device candidates needing a check

None. The relay line is the audio path, but no tier 2 part exists (envelope has no parameters) and no tier 1 second source exists.

## Concerns

- The TSC zener entry's Mouser source qualifies nowhere (unknown lifecycle at stock 0); only its Digi-Key source counts.
- The relay stays the dearest line at 3.58 to 3.77 each at 100 with no alternative.
