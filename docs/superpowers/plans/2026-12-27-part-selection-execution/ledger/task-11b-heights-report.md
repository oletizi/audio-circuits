# Task 11b: datasheet-maximum body heights

Commit 5ec6ef80 on feature/digital-pedal-platform (pushed). 35 parts/*.json changed, nothing else.
Script: scratchpad/height-pass/list.ts (before.txt, after.txt beside it). Tests (bom, suppliers, kicad) 904 pass; both freeze guards exit 0.

## Per line (entries that fit apart from height / qualify on height, before -> after)

Counts are catalog entries (not sources). Lines are the same on every board where they appear.

- power: 10uF CP D5 supply 4: 3->4. 0.1uF disc 3: 3->3. 100uF D8 esr 1: 1->1. TLC2272A DIP-8 2: 0->2. DIP-8 socket extra 1: 0->1.
- audio-in: 100pF C0G disc 1: 0->1. 0.047uF 1: 1->1. 110pF 1: 1->1. 160pF 1: 1->1. 10uF bipolar D8 1: 0->1. 0.1uF 3: 3->3. 10uF CP 4: 3->4. TSW-103 header 3: 0->3. PT6KV-103 trimmer 1: 0->1. TLC2272A 2: 0->2. DIP-8 socket 1: 0->1.
- audio-out: 10uF bipolar 1: 0->1. 220pF 4: 3->4. 22uF CP 7: 6->7. 0.1uF 3: 3->3. 10uF CP 4: 3->4. TSW-103 3: 0->3. PT6KV-203 1: 0->1. TLC2272A 2: 0->2. DIP-8 socket 1: 0->1.
- bypass: TN0702 TO-92 1: 0->1.
- io: 0.1uF control 3: 3->3. 1000pF 4: 4->4. 0.1uF supply 3: 3->3. TSW-102 2x2 3: 3->3. TSW-107 1x7 3: 3->3. LP0701 TO-92 1: 0->1. MCP6002 DIP-8 2: 0->2. 74HC125 DIP-14 2: 0->2. H11L1 DIP-6 2: 0->2. DIP-8, DIP-14, DIP-6 socket extras 1 each: 0->1.

Lines with zero before: TLC2272A (power, audio-in, audio-out), 100pF, 10uF bipolar (audio-in, audio-out), TSW-103 (audio-in, audio-out), the two trimmers, TN0702, LP0701, MCP6002, 74HC125, H11L1, and all five socket extras. Zero after: none, except the ESQ-114-14-G-D and ESQ-132-14-G-D bus-header lines on every board, which have no catalog entry at all (they are excluded in each bom.json, "own seed modules"); that is not a height matter. Whether a candidate's source also qualifies on status was not part of this pass (no sources changed).

## Values and basis (mm)

Electrolytics (L max, datasheet):
- ESL107M050AGMAA 13.5 (was 11.5 nominal): ESL A4074, L 11.5 +-2.0.
- ESH 10uF/35V, 10uF/50V, 22uF/25V, 22uF/35V, 22uF/50V 12.5 (were 11): ESH A4005, L 11 +-1.5.
- ECA-1CM220, 1EM220, 1VM220 12.0 (were 11): Panasonic ECA-xxM Type A, "L<16: L+-1.0". ECA-1VM100 12.0 (new), same.
- UPJ1V101MPD 13.0 (was 11.5): Nichicon UPJ CAT.8100M drawing L +-1.5. Digi-Key says 11.50, which contradicts the datasheet; datasheet used.
- UES1H100MPM 13.0 (new): UES drawing L +-1.5 on 8 x 11.5; Digi-Key 13.00.
- UPJ1V220MDD 12.0 (new): supplier-stated only (Digi-Key Height - Seated (Max) 12.00). The UPJ datasheet does not print the 5 x 11 size.
Ceramics: K221J15C0GH5TL2 5.6 (Vishay 45171: H 4.0 + L2 1.6; Digi-Key 5.60). C315C101G1G5TA 4.66 (Digi-Key seated max; KEMET C1049 body H max 3.14, plus stand-off). Existing ceramic entries (K series, TDK FG, KEMET C315/C320/C326) already stated a maximum and were left as they are.
ICs: TLC2272ACP/AIP 5.08 (TI P R-PDIP-T8 drawing). SN74HC125N, CD74HC125E 5.08 (TI N R-PDIP-T** drawing, 14 pins). MCP6002-I/P, -E/P 5.33 (Microchip C04-018-P, A max .210). H11L1M, H11L1VM 5.08 (onsemi case 646BX). TN0702N3-G, LP0701N3-G 5.33 (Microchip TO-92 outline, A max .210).
Sockets: TE 1-2199298-1/-2/-3 5.30 = drawing 2199298 body 5.10 + general tolerance 2 PLC +-0.2 (the tolerance is the drawing's general one; te.com says Profile Height 5.1).
Headers: Samtec TSW-103-07-G-S 8.38 (A 10.92 - tail 2.54; no tolerance printed). Sullins PRPC003SAAN-RC, PRPC007SAAN-RC, PRPC002DAAN-RC 8.74 (were 8.34): 2.50 + 5.84 each +0.20 per ".XXX = +-.008 [.20]". Amphenol G800LR305018EU 10.62 (Digi-Key 2.54 + 8.08; datasheet returned 403, supplier-stated only).
Trimmers: Piher PT6KV-103A2020, -203A2020 4.0 (PT6 p. 3, V mounting side view; no tolerance printed. Same figure as the bench heights record).

## Left unstated
None of the listed entries. Values resting on a printed dimension with no tolerance (so not a true maximum): Samtec TSW-103, both trimmers, Amphenol G800L (supplier only), UPJ1V220MDD (supplier only). All are far below 13.6, so no line's result depends on that.

## Concerns
- Not changed, outside the lines: pin-header-1x07 Samtec / Amphenol 77311 / 2x02 Samtec / Amphenol 77313 still carry the printed or supplier 8.38 (no tolerance known). Sullins 1x05 (8.34) and other unlisted entries with nominal values (e.g. ESL/ESC 6.3 mm parts at 12.5, ESK 470uF 17) were not touched.
- An IC in a socket stands on the socket: socket 5.30 plus IC 5.08/5.33 is about 10.5 mm before pin insertion. Each is checked alone against 13.6; the stack was not checked. Worth a ruling.
- Digi-Key and Mouser: Mouser lookups hit the daily call limit (HTTP 403 TooManyRequests), so only Digi-Key was queried; no source data was changed.
- No audio-path tier-2 candidates were written, so no checks are needed.
