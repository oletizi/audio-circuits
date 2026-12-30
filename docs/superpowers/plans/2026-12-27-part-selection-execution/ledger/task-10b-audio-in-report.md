# Task 10b report: boards/h7-seed-stack-audio-in

Commit f214c883 (pushed). Both freeze guards exited 0 before the commit. `bun test tests/bom tests/suppliers` 579 pass, 0 fail; `bun run typecheck` clean; `loadCatalog("parts")` loads 103 entries. Script: scratchpad/ai/lines.ts (before/after in scratchpad/ai/before.txt, after.txt).

## Per-line table (candidates Digi-Key / Mouser, before -> after)

| Line | Requirement | Qty | Before | After | Cheapest at 100 |
|---|---|---|---|---|---|
| capacitor 100pF C_Disc [audio-precision C0G] | C0G | 2 | 1/1 | 1/1 | KEMET C315C101G1G5TA: Mouser 0.552, DK 0.6949 |
| capacitor .047uF [audio-coupling tol<=5% C0G volts>=25] | | 2 | 0/1 | 0/1 | Mouser C315C473J3G5TA 0.342; DK none (see below) |
| capacitor 110pF [audio-precision tol<=2% C0G] | | 2 | 0/0 | 0/0 | see below (allowance key) |
| capacitor 160pF [audio-precision tol<=2% C0G] | | 2 | 0/0 | 0/0 | see below (allowance key) |
| capacitor 10uF C_Radial_D8.0 bipolar | NON_POLAR | 2 | 1/1 | 1/1 | unchanged |
| capacitor .1uF disc supply | | 2 | 1/1 | 1/1 | unchanged |
| capacitor 10uF CP_Radial_D5.0 supply | | 2 | 1/1 | 1/1 | unchanged |
| connector TSW-103 header | footprint | 2 | 1/1 | 1/1 | unchanged |
| connectors ESQ-114 / ESQ-132 | envelope | 1 each | 0/0 | 0/0 | excluded by the owner in bom.json; not researched |
| resistor 1K [audio-coupling] | | 2 | 1/1 | 2/2 | MFR-25FBF52-1K 0.027 / 0.0268 (existing); new FRF52 0.029 / 0.0268 |
| resistor 22M [audio-coupling] | | 2 | 1/1 | 1/1 | VR25 0.166 / 0.1697 (no metal-film 1-5 % part cheaper found; see rejected) |
| resistor 1.5M [audio-precision] | | 2 | 1/0 | 4/3 | KOA MF1/4DCT52R1504F: Mouser 0.039, DK 0.0383 |
| resistor 1M [audio-precision] / [audio-coupling] | | 2 / 4 | 1/1 | 2/2 | existing 0.027 / 0.0268; new FRF52 0.029 / 0.0268 |
| resistor 22K, 15K [audio-precision] | | 2 each | 1/1 | 2/2 | existing 0.027 / 0.0268; new FRF52 0.027 / 0.0268 |
| resistor 2.2K [audio-coupling] | | 2 | 1/1 | 2/2 | existing 0.027 / 0.0268; new FRF52 0.028 / 0.0268 |
| potentiometer PT6KV-103A2020 | envelope | 2 | 1/1 | 1/1 | unchanged |
| opamp TLC2272ACP | envelope | 2 | 1/1 | 1/1 | unchanged |

## Entries added (all sources written by `bun run parts source`; every one active / normally-stocked as the tool wrote it)

- `resistor-1m5-metal-film-koa-mf-0207` KOA Speer MF1/4DCT52R1504F: Mouser 660-MF1/4DCT52R1504F 0.10 at 1, 0.039 at 100; Digi-Key 2019-MF1/4DCT52R1504FCT-ND 0.10 / 0.0383. Datasheet MF-MFS-RK.pdf (1 %, 0.25 W, D 2.3+-0.3 mm: nominal recorded, upper tolerance 2.6 mm).
- `resistor-1m5-metal-film-frf52-0207` Yageo MFR-25FRF52-1M5: Mouser 603-MFR-25FRF52-1M5 0.11 / 0.047; Digi-Key 13-MFR-25FRF52-1M5CT-ND 0.11 / 0.0461.
- `resistor-1m5-metal-film-fte52-0207` Yageo MFR-25FTE52-1M5: Mouser 603-MFR-25FTE52-1M5 0.11 / 0.047; Digi-Key 13-MFR-25FTE52-1M5CT-ND 0.11 / 0.0461.
- Second sources, Yageo MFR-25FRF52 (Mouser 0.10-0.12 at 1, 0.027-0.029 at 100; Digi-Key CT 0.0268 at 100): `resistor-1k-...-frf52-0207`, `-2k2-`, `-15k-`, `-22k-`, `-1m-`. Evidence is the Yageo MFR datasheet (V.4, Apr 2024) ordering codes (R = reel pack, F = 1 %, F = 100 ppm) and dimensions, plus the suppliers' parameters.
- Completed: `ceramic-47nf-50v-c0g-radial-2.5mm-tdk-fg16` (TDK FG16C0G1H473JNT00) gained `dielectric: C0G` (supplier-parameter evidence; TDK datasheet 403) and `body-height-mm` 6.0; status refreshed (Mouser and Digi-Key active / normally-stocked). It still misfits diameterMm (5.5 mm over D5.0).
- Heights recorded with evidence (Digi-Key "Height - Seated (Max)") in `parameters.body-height-mm`: C320 110 pF 7.36, C326 160 pF 7.62, C315 47 nF 4.66.
- Reused and refreshed, unchanged: `resistor-1m5-metal-film-0207` (Mouser source lifecycle `unknown`, so it does not qualify there; Digi-Key active).
- Three Lessons plus one on the allowance key added to docs/parts/sourcing-notes.md.

## Lines with zero candidates after, and why

1. **110 pF and 160 pF (both sites) and .047uF at Digi-Key.** These are not catalog gaps. The existing entries `ceramic-110pf-25v-c0g-radial-2.54mm-c320` (both sites active / normally-stocked) and `ceramic-160pf-250v-c0g-radial-2.54mm-c326` (Mouser) fail ONLY `diameterMm: <= 5 / 5.08` (the body is 5.08 mm long on a D5.0 footprint). The bom.json allowances that waive this are keyed `capacitor 110pF C320C111F3G5TA C_Disc_...`, but the lines are now keyed `capacitor 110pF C_Disc_... [audio-precision tol<=2% dielectric=C0G]`, so the allowances no longer match any line. **Controller/Task 11: re-key the two allowances (and add one for the TDK FG16 47 nF if Digi-Key is wanted); then 110 pF gets 1/1 (C320) and 160 pF 1/0 at Mouser** (Digi-Key's C326C161FAG5TA lists 0 stock, only a 4500+ break, as the tool's status excludes it). Heights: C320 7.36 mm, C326 7.62 mm, the same parts as fitted.
2. 47 nF at Digi-Key: C315C473J3G5TA is `non-stocked` there. TDK FG16 (DK 445-181728-ND, 0.2928 at 100, stock 400) is the only stocked Digi-Key part but is 5.5 mm long (needs an allowance).
3. ESQ connectors: excluded by the owner.

## Parts seen and rejected

- 110/160 pF at 2 % or 1 % in the 3.81 mm C315 body (C315C111G3G5TA, C315C161F3G5TA, C315C111F3G5TA, C315C161FAG5TA) and C320 2 %/1 % variants (C320C111G3G5TA, C320C161F3G5TA/G3G5TA): Mouser factory-order, Digi-Key `non-stocked` per the tool lookup. Not written.
- KEMET C410 110/160 pF C0G 1-2 %: AXIAL parts, not a disc footprint; also non-stocked. KEMET C324/C325/C318 110 pF: 10 % tolerance. C315C111J..., C322...J: 5 %. Kyocera AVX MR052A111GAA (2 %, 5.08 mm): stock 0, status unknown. Mica CM05FD111GO3 (2 %, 4.83 at 100): wrong package. SR151A111/161 G codes: not made (lookup none).
- 1.5M: Stackpole RNF14FTD1M50 (Digi-Key 0.0285 at 100): Mouser stock 0, and its datasheet host returned HTML, so no entry written. Vishay MBB/MBA, RN/CMF, VR25, KOA MF1/4DC (0.078): dearer or Mil-grade.
- 22M: carbon-film CF14JT22M0 (DK 0.0305), CFR-25JR-52-22M, CF1/4C226J: carbon film, not the metal film the sourcing notes call for (no spec field distinguishes it; judgement left to the owner). Yageo HHV-25JT-52-22M / HHV-50FT-52-22M (DK 0.082; Mouser unknown status): construction not confirmed from a datasheet.
- Cheaper 1 % 0207 parts at the 100 break than MFR-25FBF52 (0.027 / 0.0268): none found; Digi-Key MFR25SFTF52 is 0.0264 (the 1/4 W miniature "S" body, not checked against 0207; not written).

## Specs not confirmed

- TDK FG16 entry: dielectric, size and height rest on Digi-Key and Mouser parameters only (TDK's datasheet returns 403). Said in its evidence notes.
- KOA resistor `diameterMm` 2.3 is the nominal; the datasheet tolerance (+0.3) reaches 2.6 mm, over the footprint's 2.5 mm name; the Yageo MFR-25 entries have the same +0.2 tolerance (2.6 mm) and are already used.

## Audio-path different-device candidates needing a check

None. The one envelope on an audio path (TLC2272A) got no new candidate; no tier-2 part was written.

## Concerns

- The allowance keys in bom.json no longer match the lines (above); that, not a part shortage, is why the 110 pF and 160 pF lines show zero.
- Digi-Key stock for C326C161FAG5TA is 0; only Mouser is a real source for the 160 pF.
