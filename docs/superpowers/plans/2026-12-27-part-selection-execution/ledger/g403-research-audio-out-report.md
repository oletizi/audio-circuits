# G403 second pass: boards/h7-seed-stack-audio-out

Script: scratchpad g403-audio-out/lines.ts (before.txt, after.txt). `bun test tests/bom` 571 pass, 0 fail; `bun run typecheck` clean; `loadCatalog("parts")` loads 231 entries. Nothing committed. Daily Mouser cap not reached.

## Per-line table (candidates Digi-Key / Mouser; cheapest at the 100 break, DK / Mouser)

| Line | Qty | Candidates before -> after | Cheapest at 100 before -> after | Result |
|---|---|---|---|---|
| capacitor 10uF 8x11.5 P3.5 bipolar | 4 | 1/1 -> 1/1 | 0.3314 (at 50) / 0.262 (Nichicon UES1H100MPM) | searched, none cheaper |
| capacitor 220pF C0G radial 2.5 | 2 | 4/4 -> 4/4 | 0.0834 / 0.084 (TDK FG18) | searched, none cheaper |
| capacitor 22uF 5x11 P2 coupling | 2 | 6/6 -> 7/7 | 0.0701 / 0.068 -> **0.0641 / 0.065** (KEMET ESK226M025AC3AA) | cheaper part added |
| capacitor 0.1uF X7R radial 2.5 | 2 | 3/3 -> 3/3 | 0.0906 / 0.091 | searched, none materially cheaper (see below) |
| capacitor 10uF 5x11 P2 supply | 3 | 3/4 -> 3/4 | 0.0634 / 0.063 (ESK / ESH 35 V) | searched, none cheaper |
| connector TSW-103 1x03 header | 2 | 3/2 -> 4/3 | DK 0.0433 (unchanged); Mouser 0.133 -> **0.05** (Amphenol G800W305018EU) | cheaper part added (Mouser) |
| connectors ESQ-114 / ESQ-132 | 1 each | 0/0 | excluded by bom.json | skipped |
| resistor 1M audio-coupling | 6 | 4/4 | 0.0233 / 0.024 (carbon film CFR-25JR) | searched, none cheaper |
| resistor 20K audio-precision | 2 | 2/2 | 0.0268 / 0.027 | searched, none cheaper |
| resistor 36K audio-precision | 2 | 2/2 | 0.0268 / 0.027 | searched, none cheaper |
| resistor 100K audio-coupling | 4 | 5/4 | 0.0174 / 0.018 (carbon film CF14) | searched, none cheaper |
| resistor 100R >= 0.6 W | 2 | 4/4 | 0.0291 / 0.03 (Yageo MF0207FRE52) | searched (first pass), none cheaper |
| resistor 33K precision-reference | 1 | 2/2 | 0.0268 / 0.027 | searched, none cheaper |
| resistor 24K precision-reference | 1 | 2/2 | 0.0268 / 0.027 | searched, none cheaper |
| potentiometer 20K PT6KV-203A2020 (tier 1) | 2 | 1/1 | 0.3778 / 0.378 | none: Piher is the only maker of this order code |
| opamp TLC2272A (tier 1) | 2 | 2/2 | 3.9045 / 3.82 (TLC2272AIP; ACP dearer or equal) | none: only the ACP and AIP DIP-8 orderables exist |

## Entries added (sources written by `bun run parts source`; `bun run parts refresh` ran on both: unchanged)

- `electrolytic-22uf-25v-radial-5x11mm-2mm-esk` (KEMET ESK226M025AC3AA; body-height-mm 12.5 from the datasheet's L 11 +-1.5). Mouser 80-ESK226M025AC3AA 0.17 at 1 / 0.065 at 100, active, normally-stocked; Digi-Key 399-6605-ND 0.17 / 0.0641, active, normally-stocked. Evidence is the KEMET A4004_ESK datasheet (fetched 2026-12-30: ratings row 25 V 22 uF 5x11 ESK226M025AC3(1); dimensions size code C3 D 5, L 11, P 2; tolerance M = +-20 %) plus the Digi-Key parameters. Saves 0.003 to 0.005 per part against the ESH.
- `pin-header-3position-2.54mm-amphenol-g800w` (Amphenol G800W305018EU; body-height-mm 8.6 = insulation 2.5 + mating 6.1). Mouser 523-G800W305018EU 0.10 at 1 / 0.05 at 100, active, normally-stocked; Digi-Key 664-G800W305018EU-ND 0.10 / 0.0493, active, normally-stocked. The Amphenol datasheet URL returns HTML to an automated fetch, so pins, rows, pitch, package and height rest on the Digi-Key and Mouser parameters (said in each evidence note), the same basis as the sibling G800L entry. No other agent had written either file.
- One lesson bullet appended to docs/parts/sourcing-notes.md.

## Seen and not written

- 10 uF bipolar: Cornell Dubilier SN100M050ST (8 mm, 3.5 mm pitch, bipolar): Mouser 0.322 at 100, Digi-Key stock 0 and no price; dearer. Nichicon UES ammo variants (0.2959 / 0.3132) were rejected in the first pass for unconfirmed formed pitch. Panasonic ECA-1HEN100 / ECE-A1HN100U, Rubycon 50NXA10M, Wurth: 5x11 or 6.3 mm cans at 2 / 2.5 / 5 mm pitch, wrong footprint. Knowles ATB106M050D058 is SMD and polar.
- 22 uF: ESK226M016AC3AA (0.0673 / 0.068) and ESK226M035AC3AA (0.075 at Mouser) dearer than the 25 V ESK. Wurth 860020472004 is 0.078 at 100 (0.069 only at 250). ESW226M025AC3AA 0.094.
- 10 uF supply: Mouser/Digi-Key searches show only the ESH / ESK at about 0.063 at 35 V; the 50 V parts (ESH 0.083, ESK106M050AC3AA 0.063 at Mouser) are not below it, and every other maker was at 0.11 or more.
- 100 nF: Vishay K104K15X7RF53K2 (Mouser 0.09, DK 0.1004; 7.5 mm seated height, 2.5 mm pitch) is 0.001 below the TDK at Mouser only; not written (a hundredth of a cent per part; the height would be allowed under G403 but the saving is nil). The Vishay K104K10X7RF5UH5 and K104K15X7RF5TH5 are 5 mm pitch.
- 220 pF: other 2.5 mm radial C0G (Vishay K221J15C0GH5TL2 0.163, Murata RDE5C1H221J 0.116-0.163, KEMET C315, AVX SR15) are 0.108 and up.
- Resistors: Yageo MFR-12FTF52-20K (0204, 0.125 W) is 0.025 at Mouser, 0.002 below the MFR-25; not written (not materially cheaper, smaller body). Stackpole RNF14FTD20K0 0.0285, Yageo MF0204 0.037, TE LR0204 0.047: dearer.

## Values not found stated

None new. The G800W's height rests on supplier parameters (no datasheet read); the ESK 22 uF height is the nominal max from the datasheet's L tolerance, same basis as the ESH.

## Different-device candidates for the owner

- Audio path needing a check: none written. The opamp line is tier 1 (TLC2272A) and the pot has one maker; I did not search for a different op-amp device.
- Non-audio tier-1 lines: none (the headers are footprint-only).
