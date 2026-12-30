# G403 second pass: boards/h7-seed-stack-io

Script: scratchpad g403-io/lines.ts (`-p` prices, `-r` requirements); before-priced.txt and after-priced.txt beside it. `bun test tests/bom` 571 pass, `bun run typecheck` clean, `loadCatalog("parts")` loads 230 entries. Mouser calls were few (about 20 searches/lookups); the cap was not reached. Nothing committed.

## Per-line table (candidates Digi-Key / Mouser; cheapest at the 100 break, Mouser / Digi-Key)

Only one line changed. All other lines: "searched, none cheaper" (the first pass's table in task-10b-io-report.md still stands for counts and prices).

| Line | Candidates before -> after | Cheapest at 100 before -> after | Result |
|---|---|---|---|
| header 1x7 TSW-107-07-G-S (1) | DK 3 -> 5, Mouser 2 -> 4 | Mouser 0.388 -> 0.207 (Harwin M20-9770746); DK 0.1053 (Sullins) unchanged | cheaper part added (Mouser) |
| header 2x2 TSW-102-07-G-D (1) | 3 / 2 | Mouser 0.192 (Amphenol 77313-118-04LF), DK 0.0638 | searched, none cheaper (Wurth 61300421121 0.26 / 0.247; Harwin M20-9980445 is 8-pin 2-row, 0.286) |
| cap 100 nF control / supply (4, 3) | 3 / 3 | 0.091 / 0.0906 | searched, none cheaper (Vishay K103/K102 15 mm at 0.088 to 0.096 are different values; no 100 nF X7R 2.5 mm part under 0.09 found) |
| cap 1 nF control (1) | 4 / 4 | 0.079 / 0.0788 | searched, none cheaper |
| cap 4.7 nF 2 kV (1) | DK 1 / Mouser 0 | DK 0.2233 | not re-searched (first pass found the single qualifying part) |
| BAT43, 1N4148, LP0701 (envelopes) | unchanged | unchanged | searched, none cheaper (first pass; no new makers) |
| 74HC125, H11L1, MCP6002 | unchanged | 0.713 / 0.737, 0.595 / 0.5947, 0.38 / 0.34 | searched again at both sites, none cheaper (H11L3SR2M 0.571 is a different device and SMD; MCP6002 SOIC/MSOP are other packages) |
| 1 % resistors (3.3K, 1K, 100K, 2.49K, 20K, 18K, 130R, 220R, 270R, 12K) | unchanged | 0.027 / 0.0268 | searched, none cheaper |
| 5 % control resistors (22K, 10M, 2.2M, 5.1K, 1M) | unchanged | 0.024 / 0.0233 | searched, none cheaper at a 0207 body (see rejected) |
| 10R 1 W (R127) | unchanged | 0.059 / 0.0556 | not re-searched (first pass) |
| ESQ-114 / ESQ-132 | 0 / 0 | n/a | excluded by owner, not researched |

## Entries added (status as the tool wrote it; refresh run, unchanged)

- `pin-header-1x07-2.54mm-harwin-m20-977`: Harwin M20-9770746. Mouser 855-M20-9770746 0.207 at 100 (0.29 at 1), DK 952-1810-ND 0.2064; both active / normally-stocked. body-height-mm 8.34 (2.54 + 5.80), contact-length-post-mm 3.1, evidence the Digi-Key stated parameters (Harwin's brochure and drawing links gave HTML or no part dimensions).
- `pin-header-1x07-2.54mm-wurth-61300711121`: Wurth Elektronik 61300711121. Mouser 710-61300711121 0.212 at 100 (0.39 at 1), DK 732-5320-ND 0.2016; both active / normally-stocked. body-height-mm 8.54 (2.54 + 6.00), post 3.0, evidence the Digi-Key stated parameters (Wurth datasheet link answered HTML). Taller than the fitted Samtec's 8.38 and the stack bound is waived under G403, so BOM.md will flag a pick of it "prototype only".

No existing entry was edited.

## Different-device candidates for the owner

- Audio path: none (no envelope on this board has audioPath true).
- Non-audio tier 1 lines: none seen that is clearly cheaper and would do the job (BAT43 could be a cheaper generic Schottky such as a 1N5819-class part, but BAT43 is a small-signal 0.5 pF-class clamp with a named device; I did not price an alternative and none is written).

## Rejected

- Stackpole CFM14JT22K0 (1.7 x 3.3 mm carbon film, 0.019 Mouser / 0.0189 DK, 5 %): a 0204-class body; the line's fit check requires `package` equal to "0207", and writing "0207" for it would be untrue. Datasheet host also unreadable (HTML). Only 5 % control lines would take it, and the saving is about 0.005 per resistor. If the owner wants 0204 bodies allowed on 0207 footprints, that is an owner decision on the footprint check, not a catalog entry.
- Wurth 61300421121 (2x2, 0.26 / 0.247) and Harwin M20-9980445 (8-pin): dearer than Amphenol 0.192 at Mouser and than Sullins at DK.
- Harwin M20-9990445 and M20-9992246: single row 4 and 22 pins, not 2x2 / 1x7; M20-9992246 stock 0.

## Values not confirmed

- The two new 1x7 header entries: pins, rows, pitch, insulation height, mating and post contact lengths rest on Digi-Key's stated parameters; no maker drawing was readable.
