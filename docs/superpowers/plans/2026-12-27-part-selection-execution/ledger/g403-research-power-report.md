# G403 second pass: boards/h7-seed-stack-power

Derivation script: `/private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/g403-power/derive.ts` (loads the board as `evaluate()` does, calls `candidatesFor`, prints per-site counts and the cheapest at the 100 break). Catalog check: `bun test tests/bom` 571 pass, 0 fail; `bun run typecheck` clean; `loadCatalog("parts")` loads 244 entries. Nothing committed. Every source below was written with `bun run parts source` (status as the tool wrote it, prices checked 2026-12-30). I did not refresh the unchanged entries.

## Per-line table (Mouser / Digi-Key candidates; cheapest at 100, before -> after)

| Line | Qty | Candidates before | Candidates after | Cheapest at 100 before -> after (Mouser / Digi-Key) | Result |
|---|---|---|---|---|---|
| capacitor 10uF CP_Radial_D5.0mm_P2.00mm [supply] | 4 | 4 / 3 | 5 / 3 | 0.063 -> 0.046 / 0.0634 -> 0.0634 | cheaper part added (Mouser); Digi-Key searched, none cheaper |
| capacitor .1uF C_Disc_D5.0mm_W2.5mm_P2.50mm [supply] | 3 | 3 / 3 | 3 / 3 | 0.091 / 0.0906 | searched, none cheaper |
| capacitor 100uF CP_Radial_D8.0mm_P3.50mm [supply esr 0.1..1] | 1 | 1 / 1 | 1 / 1 | 0.159 / 0.1642 | not re-searched (first pass searched hard, per dispatch) |
| diode 1N5819RLG [envelope 1N5819] | 2 | 1 / 1 | 3 / 5 | 0.219 -> 0.124 / 0.2181 -> 0.1057 | cheaper parts added |
| connector ESQ-114-14-G-D, ESQ-132-14-G-D | 1 each | 0 / 0 | 0 / 0 | - | excluded by the owner in bom.json; not researched |
| resistor 0R [supply] | 4 | 2 / 1 | 4 / 4 | 0.039 -> 0.025 / 0.045 -> 0.0176 | cheaper parts added |
| resistor 2.2K [supply tol<=1%] | 1 | 2 / 2 | 2 / 2 | 0.027 / 0.0268 | searched, none cheaper |
| resistor 100K [precision-reference] | 2 | 2 / 2 | 3 / 3 | 0.029 -> 0.027 / 0.0268 -> 0.0268 | cheaper part added (Mouser, 0.002) |
| resistor 10K [supply] | 1 | 3 / 3 | 5 / 5 | 0.027 -> 0.018 / 0.0268 -> 0.0174 | cheaper parts added |
| connector 5001 loop [envelope 5001] | 4 | 1 / 1 | 1 / 1 | 0.179 / 0.19 | searched, none cheaper (Keystone 5001 is one maker, one order code at each site) |
| ic R-78E3.3-0.5 [envelope] | 1 | 1 / 1 | 1 / 1 | 3.18 (at 84) / 3.3763 | searched, none cheaper (one order code at each site) |
| ic LM2940CT-12/NOPB [envelope LM2940-12 + parameters] | 1 | 0 / 2 | 0 / 2 | - / 1.62867 (at 135) | not re-searched (first pass searched hard, per dispatch) |
| opamp TLC2272ACP [envelope TLC2272A] | 1 | 2 / 2 | 2 / 2 | 3.82 / 3.9045 | searched, none cheaper (ACP and AIP are the only PDIP-8 TLC2272A codes found) |

The 10 uF "cheapest" is on the Mouser side only; on the line's Digi-Key side the market's cheapest few (KEMET ESK 35 V 0.0634, ESK 50 V 0.066, ESK 25 V 0.0786, Würth 0.074 to 0.078, ESS 4 x 7 at 1.5 mm pitch does not fit) include nothing cheaper than the part already there.

## Entries added (all new files in `parts/`)

Capacitor
- `electrolytic-10uf-35v-radial-5x7mm-2mm-lelon-sg`: Lelon SG-100M1VBK-0507G, 10 uF 35 V, 5 x 7 mm, 2.0 mm pitch; `parameters["body-height-mm"]` 8 (L 7 + 1.0 max, datasheet). Mouser 140-SG100M1V0507P, 0.13 at 1, 0.046 at 100, active / normally-stocked. Digi-Key does not list it. Evidence: Lelon SG sheet, `static.chipdip.ru/lib/901/DOC028901704.pdf` (the Mouser cover list on page 2 names SG-100M1VBK-0507G).

Diodes (device 1N5819, DO-41, 40 V)
- `diode-1n5819-panjit-r2-00001-schottky-do41`: Panjit 1N5819_R2_00001. Digi-Key 3757-1N5819_R2_00001CT-ND 0.1057 at 100, active / normally-stocked. Mouser 241-1N5819_R2_00001 0.106 at 100, unknown / unknown (stock 0), so it does not qualify there. The Panjit datasheet's example order codes list only the 1N5817 names; the 1N5819 order code rests on its stated naming rule and Digi-Key's listing (said in the entry).
- `diode-1n5819-tp-mcc-schottky-do41`: MCC 1N5819-TP. Digi-Key 1N5819-TPCT-ND 0.116 at 100 (stock 394), active / normally-stocked. Mouser lists it with no price, so no Mouser source.
- `diode-1n5819-taiwan-semi-schottky-do41`: Taiwan Semiconductor 1N5819. Mouser 821-1N5819 0.124 at 100 and Digi-Key 1801-1N5819CT-ND 0.1231 at 100, both active / normally-stocked.
- `diode-1n5819-g-comchip-schottky-do41`: Comchip 1N5819-G. Mouser 750-1N5819-G 0.132 and Digi-Key 641-1466-1-ND 0.1319 at 100, both active / normally-stocked. Datasheet read from an RS Online copy (Comchip's and Mouser's copies refuse automated fetches).

Resistors
- `resistor-0r-jumper-cdm14-carbon-film-0207`: Stackpole CDM14ZA0R00. Digi-Key 738-CDM14ZA0R00CT-ND 0.0176 at 100, active / normally-stocked. Mouser does not list it.
- `resistor-0r-jumper-cd14-carbon-film-0207`: Stackpole CD14ZT0R00. Mouser 708-CD14ZT0R00 0.025; Digi-Key CD14ZT0R00CT-ND 0.0246; both active / normally-stocked.
- `resistor-0r-jumper-mfr-25-t-52-0207`: Yageo MFR-25-T-52-0R. Mouser 603-MFR-25FTE52-0R 0.025; Digi-Key 13-MFR-25-T-52-0RCT-ND 0.025; both active / normally-stocked.
- `resistor-10k-carbon-film-cf14-0207`: Stackpole CF14JT10K0, 5 %. Mouser 708-CF14JT10K0 0.018; Digi-Key CF14JT10K0CT-ND 0.0174; both active / normally-stocked.
- `resistor-10k-carbon-film-cfr-25jb-0207`: Yageo CFR-25JB-52-10K, 5 %. Mouser 603-CFR-25JB-52-10K 0.024; Digi-Key 13-CFR-25JB-52-10K-ND 0.0233; both active / normally-stocked.
- `resistor-100k-metal-film-fte52-0207`: Yageo MFR-25FTE52-100K, 1 %. Mouser 603-MFR-25FTE52-100K 0.027; Digi-Key 13-MFR-25FTE52-100KCT-ND 0.0268; both active / normally-stocked.

No entry written by another agent was completed or overwritten.

## Parts seen and rejected

- Walsin RD21B104K500A5HAND / RD20B104K500A5HAND (0.074 / 0.077 Mouser, 100 nF): Mouser's own description says "5LS" (5 mm lead spacing); the footprint is 2.5 mm. Digi-Key lists no price.
- Lelon SG 10 uF 16 V and 25 V (SG-100M1CBK-0407G 0.057 and kin): 4 x 7 mm cans, 1.5 mm pitch, not 2.0 mm. KEMET ESS106M025AB2AA / ESS106M016AB2AA (0.067 / 0.074): 4 mm can, 1.5 mm pitch.
- Diotec 1N5819 (Digi-Key CT 0.1151): the datasheet and Digi-Key give a DO-15 (DO-204AC) body, not DO-41. Lumimax, GOODWORK, EIC marketplace listings: Marketplace sellers, which a catalog source cannot record.
- onsemi / ST / Vishay 1N5819 variants at Digi-Key: obsolete / non-stocked as the tool wrote it (listing status in search results).
- KOA Z25YCT52R (0 ohm, 0.024 / 0.0232): the datasheet and Digi-Key state 15 A and no wattage; the line needs a stated 0.25 W.
- Royalohm MF0W4FF1003A10 and kin (0.017): price breaks start at 1000, not cheaper for this order.
- Yageo MFR25SFRF52-2K2 (Digi-Key 0.0264 against 0.0268): smaller mini body and a 0.0004 saving; not written.
- Vishay K104K15X7RF53K2 (Mouser 0.09 against 0.091): 0.001 saving, lead-style code K2 not checked; not written.
- Carbon film (5 %) 2.2 k and 100 k: the lines need 1 %.

## Specs not confirmed

- `resistor-0r-jumper-cd14-carbon-film-0207`, `resistor-0r-jumper-cdm14-carbon-film-0207`, `resistor-0r-jumper-mfr-25-t-52-0207`: current rating not confirmed (Stackpole's datasheet host returns an HTML page; the Yageo MFR sheet does not cover 0 ohm), so nothing backs the amps bounds in `circuits/h7-seed-stack/bom/power.ts`; each `why` says so, as the first pass did for MFR-25FRF52-0R. Only watts (0.25 W), 0 ohm, body and diameter rest on the supplier parameters. The Yageo ZOR-25 jumper already in the catalog states 10 A from its datasheet.
- Stackpole entries (CD14, CDM14, CF14JT10K0): specs rest on Digi-Key's stated parameters (datasheet unreadable), as the existing CF14JT entries do.
- Panjit entry: the 1N5819 order code is not printed in the datasheet's example list (see above).
- Comchip entry: the order code is the datasheet's column name only; the sheet has no ordering table.
- Lelon entry: Mouser's page gives neither voltage nor datasheet; voltage rests on the Lelon sheet's part-numbering and dimension table (10 uF row, 35V (1V) column, 5 x 7).
- Height: all new capacitors carry `body-height-mm` only where the datasheet states it (the Lelon, 8 mm). The ceramic and resistor lines have no height bound beyond the existing ones.

## Different-device candidates for the owner

- Audio path needing a check: none. The only audio-path line is TLC2272A (tier 1); no tier-2 candidate was written.
- Non-audio tier-1 lines: R-78E3.3-0.5 (3.3 V, 0.5 A switching module): I found no verified cheaper pin-compatible 3-SIP module. A search surfaced an XP Power RBT05W24S3V3 at 2.22 (Mouser, 25 piece break), but I did not check its pinout, input range or footprint, so it is not a recommendation. LM2940-12 and 5001: no cheaper different device was looked for in this pass.

## Lines not reached

None for lack of the supplier cap. The 100 uF C5 and LM2940 lines were deliberately not re-searched (first pass, dispatch note); ESQ connectors are excluded.

## Concerns

- The Digi-Key side of the 1N5819 line now has five candidates, three of them sold only at Digi-Key (Panjit, MCC) or cheaper at Digi-Key than Mouser; the select step will choose by order cost.
- The 0R line's new links all lack a stated current rating, so `bom select` may pick one whose amps bound is not backed by any document; the existing ZOR-25 (10 A, datasheet) is the only link whose rating is stated.
- Five dated Lessons were added to `docs/parts/sourcing-notes.md`.
