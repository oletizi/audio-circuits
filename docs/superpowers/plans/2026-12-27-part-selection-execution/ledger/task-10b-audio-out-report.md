# Task 10b report: boards/h7-seed-stack-audio-out

Commit 82dc6118 (pushed). Both freeze guards exited 0 before the commit. `bun test tests/bom tests/suppliers` 579 pass, 0 fail; `bun run typecheck` clean; `loadCatalog("parts")` loads 127 entries. Script: scratchpad/ao/lines.ts (before/after in scratchpad/ao/before.txt, after.txt).

## Per-line table (candidates Digi-Key / Mouser, before -> after; every candidate active / normally-stocked per the tool)

| Line | Qty | Before | After | Cheapest at 100 |
|---|---|---|---|---|
| capacitor 10uF C_Radial_D8.0 H11.5 P3.5 [audio-coupling non-polar] (C_SO, C_OIN) | 4 | 1/1 | 1/1 | Nichicon UES1H100MPM: Mouser 0.262, DK 0.3314 (at 50) |
| capacitor 220pF C_Disc [audio-precision C0G] | 2 | 1/1 | 4/4 | TDK FG18C0G1H221JNT00: Mouser 0.084, DK 0.0834 |
| capacitor 22uF CP_Radial_D5.0 P2.0 [audio-coupling tol<=20%] (C_DC) | 2 | **0/0** | 6/6 | KEMET ESH226M025AC3AA: Mouser 0.068, DK 0.0701 |
| capacitor .1uF C_Disc [supply] | 2 | 1/1 | 3/3 | TDK FG18X7R1H104KNT00: Mouser 0.091, DK 0.0906 |
| capacitor 10uF CP_Radial_D5.0 [supply] | 3 | 1/1 | 2/3 | KEMET ESH106M035AC3AA: Mouser 0.063 (DK is box pack, stock 3, not recorded); DK ESH106M050AC3AA 0.075 |
| connector TSW-103 PinHeader_1x03 [footprint] | 2 | 1/1 | 3/2 | Sullins PRPC003SAAN-RC: DK 0.0433 (Mouser does not list it); Mouser Amphenol G800LR305018EU 0.133 |
| connectors ESQ-114 / ESQ-132 | 1 each | 0/0 | 0/0 | excluded by the owner in bom.json; not researched |
| resistor 1M [audio-coupling] | 6 | 2/2 | 2/2 | unchanged (existing + FRF52 from audio-in) |
| resistor 20K [audio-precision] | 2 | 1/1 | 2/2 | MFR-25FBF52 0.027-ish / DK 0.0268; new FRF52 0.029 / 0.0268 |
| resistor 36K [audio-precision] | 2 | 1/1 | 2/2 | FRF52 0.027 / 0.0268 |
| resistor 100K [audio-coupling] | 4 | 1/1 | 2/2 | FRF52 0.029 / 0.0268 |
| resistor 33K [precision-reference] | 1 | 1/1 | 2/2 | FRF52 0.027 / 0.0268 |
| resistor 24K [precision-reference] | 1 | 1/1 | 2/2 | FRF52 0.027 / 0.0268 |
| resistor 100R [audio-coupling], rated >= 0.5 W (G381 0.6 W) | 2 | 1/1 | 4/4 | **Yageo MF0207FRE52-100R: Mouser 0.030, DK 0.0291** (was MBB 0.108 / 0.1073) |
| potentiometer 20K PT6KV-203A2020 (envelope) | 2 | 1/1 | 1/1 | 0.378 / 0.3778; Piher is the only maker of this order code, no second tier-1 source exists |
| opamp TLC2272A envelope (TLC2272ACP) | 2 | 1/1 | 2/2 | ACP and AIP both Mouser 3.82, DK 3.9045 |

Lines with zero candidates after: only the two ESQ connectors (owner excluded). The 22uF line went 0/0 -> 6/6.

## Entries added (every source written by `bun run parts source`; every one active / normally-stocked as the tool wrote it)

- 100 ohm 0.6 W 0207: `resistor-100r-metal-film-600mw-0207-mf0-fre52` (Yageo MF0207FRE52-100R: Mouser 603-MF0207FRE52-100R 0.10 at 1 / 0.03 at 100; DK 13-MF0207FRE52-100RCT-ND 0.10 / 0.0291), `...-mf0-fte52` (MF0207FTE52-100R: 0.11 / 0.037; DK 0.10 / 0.0349), `...-te-lr1f` (TE LR1F100R: Mouser 279-LR1F100R 0.10 / 0.034; DK A105946CT-ND 0.10 / 0.0338). Evidence: Yageo MF0 datasheet V.4 (13-Jan-2026) order code, 0.6 W at 70 C, L 6.3 / D 2.4; TE LR datasheet (doc 1773241, chipdip.ru mirror) 0.6 W, L 6.2 / D 2.3 (+-0.2).
- 22 uF 5x11 mm, 2.0 mm pitch, `body-height-mm` 11 (nominal L): `electrolytic-22uf-25v-radial-5x11mm-2mm-esh` (KEMET ESH226M025AC3AA, Mouser 80-ESH226M025AC3AA 0.18 / 0.068; DK 399-6562-ND 0.18 / 0.0701), `-35v-...-esh` (ESH226M035AC3AA, 0.2 / 0.078; DK 399-6563-ND 0.19 / 0.0729), `-50v-...-esh` (ESH226M050AC3AA, 0.21 / 0.081; DK 399-6564-ND 0.21 / 0.0808), `-16v-...-eca` (Panasonic ECA-1CM220, Mouser 667-ECA-1CM220 0.24 / 0.105; DK P5135-ND 0.24 / 0.1048), `-25v-...-eca` (ECA-1EM220, 0.23 / 0.077; DK P5149-ND 0.23 / 0.099), `-35v-...-eca` (ECA-1VM220, 0.23 / 0.077; DK P5162-ND 0.23 / 0.099). ESH and ECA-1CM220 rows are printed in the datasheets (KEMET A4005_ESH 2026-06-30; Panasonic ABA0000C1218 01-Sep-25). ECA-1EM220 and ECA-1VM220 have no printed row in the Panasonic table, so their case and pitch rest on Digi-Key's parameters (said in the evidence notes).
- 10 uF 5x11 supply: `electrolytic-10uf-35v-radial-5x11mm-2mm-esh` (ESH106M035AC3AA, Mouser only: 0.16 / 0.063) and `electrolytic-10uf-50v-radial-5x11mm-2mm-esh` (ESH106M050AC3AA, Mouser 0.2 / 0.075; DK 399-6543-ND 0.2 / 0.075).
- `opamp-tlc2272aip-dip8` (TI TLC2272AIP, tier 1, device TLC2272A; Mouser 595-TLC2272AIP 6.01 / 3.82; DK 296-7112-5-ND 6.07 / 3.9045). TI SLOS190H orderable table: Active, PDIP, I-level (-40 to 125 C).
- Second-source 1 % 0207 resistors (Yageo MFR-25FRF52): `resistor-20k-`, `-36k-`, `-100k-`, `-33k-`, `-24k-metal-film-frf52-0207` (Mouser 0.027-0.029 at 100, DK cut tape 0.0268).
- 220 pF C0G radial 2.5 mm, `body-height-mm` set: `ceramic-220pf-50v-c0g-radial-2.5mm-tdk-fg18` (TDK FG18C0G1H221JNT00, Mouser 0.23 / 0.084; DK 445-181735-ND 0.23 / 0.0834), `...-tdk-fg18-t06` (JNT06, Mouser 0.25 / 0.088; DK 445-173183-1-ND 0.25 / 0.09), `...-k221-f53` (Vishay K221J15C0GF53L2 50 V bulk, 0.28 / 0.108; DK 0.28 / 0.1072).
- 100 nF X7R radial 2.5 mm: `ceramic-100nf-50v-x7r-radial-2.5mm-tdk-fg18` (FG18X7R1H104KNT00, Mouser 0.25 / 0.091; DK 0.25 / 0.0906), `...-k104-size10` (Vishay K104K10X7RF53L2, 0.26 / 0.098; DK BC5137-ND 0.26 / 0.0977; size 10 body 3.6 mm, seated 5.2 mm).
- 3-position headers: `pin-header-3position-2.54mm-sullins-prpc` (PRPC003SAAN-RC, DK only 0.10 / 0.0433), `...-amphenol-g800l` (G800LR305018EU, Mouser 0.18 / 0.133; DK 664-G800LR305018EU-ND bag 0.18 / 0.1328). Evidence is Digi-Key's parameters (positions 3, rows 1, pitch 2.54 mm); no datasheet read.
- Reused and refreshed unchanged (all sources active / normally-stocked): trimmer-20k-linear-rm065, opamp-tlc2272acp-dip8, the UES bipolar 10 uF, ECA-1VM100 10 uF, K221 220 pF, K104 100 nF, TSW-103 header, the MFR-25FBF52 1M/20K/36K/100K/33K/24K, MBB 100R, 1M FRF52. `electrolytic-22uf-35v-radial-5x11mm` (Nichicon UPJ1V220MDD) is Mouser `last-time-buy` (API: "End of Life") and Digi-Key has no source, so it qualifies nowhere: that is why the 22uF line was 0/0.
- Six Lessons added to docs/parts/sourcing-notes.md.

## Parts seen and rejected

- 10 uF bipolar 8x11.5 at 3.5 mm pitch: no other part found. Panasonic ECE-A1xN100 (6.3 mm, 2.5 or 5 mm pitch), Rubycon, Wurth, Cornell Dubilier are wrong pitch; Nichicon UEP/UVP/UVK 8x11.5 are 100/160 V and dearer or polar. Nichicon UES1H100MPM1TD / 1TA (ammo, DK 0.2959 / 0.3132 at 100): formed pitch not confirmed by the UES datasheet (it says "ask for formed lead or taped"), not written.
- 22 uF: KEMET ESE226M016AC3FA (the FA suffix is "formed to 2.5 mm" in KEMET's ordering table, though Digi-Key says 2.00); ESW226M016AC3AA (no 16 V 22 uF row in A4009_ESW); Panasonic ECA-1HM220 (Mouser stock 0 / status unknown); Nichicon UVR1E220MDD (obsolete); SMD parts. Digi-Key ESH106M035AC3AA box listing (stock 3) not written.
- 100R: Vishay MRS25 / MBB (0.099-0.108, dearer, already in); Royalohm MF006FF1000A50 (Mouser stock 0, status unknown); Yageo FM0207FTE52 (0.0434).
- 220 pF / 100 nF: Vishay K221J10C0GF53L2 (Mouser 0 stock, DK non-stocked); K104K15X7RF53K2 (7.5 mm seated height at DK, over the 5.6 mm fitted: HEIGHT rule); KEMET C315/C320, Kyocera AVX SR15 (0.17-0.28, dearer); TDK FG28 (5 mm pitch).
- Headers: FCI 10129378-903001BLF (0.175), 77311-xxx (dearer) not written.
- TLC2272AIP at Digi-Key `2156-TLC2272AIP-ND` is a Rochester Electronics marketplace offer (`source` refuses it); the tube SKU was used.

## Specs not confirmed / weaker evidence

- TDK FG18 entries (three): dielectric, size, pitch, height rest on Mouser/Digi-Key parameters only (TDK's datasheet host returned an HTML page). Said in each evidence note.
- ECA-1EM220, ECA-1VM220: no 22 uF row at 25/35 V in the Panasonic M-A datasheet; case and pitch from Digi-Key parameters.
- The two new headers: no datasheet read; supplier parameters only.
- Heights are the nominal body length (KEMET L 11.0 +-1.5, so 12.5 max; Digi-Key seated max 12.0 to 12.5), the same basis the previous researchers used; the fitted UPJ1V220MDD's own height is not recorded in its entry (EOL, 5x11 per Mouser's description). The fitted K-series ceramics (K221J15 / K104K15) have no `body-height-mm` recorded; I used 5.6 mm (Vishay size 15: H 4.0 + seated 1.6, Digi-Key 5.60) as the comparison. Task 11 may want those recorded on the existing entries.
- The Yageo MF0 body diameter 2.4 and the TE LR1 2.3 are nominals (+0.2 tolerance reaches 2.6 and 2.5 mm), as the MFR-25 entries already are.

## Audio-path different-device candidates needing a check

None. TLC2272AIP is tier 1 (device TLC2272A, equals the envelope's `named`), and the trimmer has no second source.

## Concerns

- The ESH 22 uF and 10 uF entries are KEMET 105 C general-purpose parts, not the audio-oriented UPJ the board was laid out around; they meet the line's declared requirement (>= 16 V, tolerance <= 20 %, 5 mm / 2 mm). The audio-coupling role sets no ESR or leakage bound for C_DC.
- The 22 uF line's existing entry is end of life; the select step will take one of the six new ones. The 16 V ECA-1CM220 has exactly the line's 16 V minimum.
- Digi-Key ECA-1CM220 (P5135-ND) shows stock 0 although the tool wrote `normally-stocked`; Mouser has 5931.
