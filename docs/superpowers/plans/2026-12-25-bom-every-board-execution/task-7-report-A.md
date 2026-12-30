Task 7, batch A (active parts), 2026-12-25. All 13 entries are new (no existing entry matched). Nothing committed; no bom.json edited. Each entry parses with parseCatalogEntry. Every one has a Mouser and a Digi-Key standard source (Digi-Key cut tape or bulk/tube, never reel or Marketplace). Prices are at the first break.

Fit note: fit.ts compares `specs.type` with the model's part number, so for the diodes, the LM2940 and the relay, `type` is the full order code (for example `1N5819RLG`, `1N4148-TAP`, `LM2940CT-12/NOPB`), each backed by a datasheet ordering-table row naming that code.

| Model part | Catalog id | Mouser SKU, first break | Digi-Key SKU, first break |
|---|---|---|---|
| 1N5819RLG | diode-1n5819rlg-schottky-do41 | 863-1N5819RLG, 1 @ 0.56 | 1N5819RLGOSCT-ND, 1 @ 0.56 |
| 1N4148-TAP | diode-1n4148-tap-do35 (stock true) | 78-1N4148-TAP, 1 @ 0.26 | 1N4148-TAPCT-ND, 1 @ 0.26 |
| BAT43-TAP | diode-bat43-tap-schottky-do35 (stock true) | 78-BAT43-TAP, 1 @ 0.50 | 112-BAT43-TAPCT-ND, 1 @ 0.50 |
| 1N5242B | zener-1n5242b-12v-do35 (stock true) | 512-1N5242B, 1 @ 0.17 | 1N5242B-ND, 1 @ 0.17 |
| LM2940CT-12/NOPB | ic-lm2940ct-12-nopb-to220 | 926-LM2940CT-12/NOPB, 1 @ 2.54 | LM2940CT-12/NOPB-ND, 1 @ 2.52 |
| R-78E3.3-0.5 | ic-r-78e3-3-0-5-sip3 | 919-R-78E3.3-0.5, 1 @ 3.58 | 945-1661-5-ND, 1 @ 3.76 |
| TLC2272ACP | opamp-tlc2272acp-dip8 | 595-TLC2272ACP, 1 @ 6.00 | 296-7109-5-ND, 1 @ 6.07 |
| MCP6002-I/P | opamp-mcp6002-i-p-dip8 | 579-MCP6002-I/P, 1 @ 0.45 | MCP6002-I/P-ND, 1 @ 0.45 |
| H11L1M | ic-h11l1m-optocoupler-dip6 | 512-H11L1M (onsemi), 1 @ 1.44 | H11L1-MQT-ND (onsemi), 1 @ 1.69 |
| SN74HC125N | ic-sn74hc125n-dip14 | 595-SN74HC125N, 1 @ 1.52 | 296-1572-5-ND, 1 @ 1.90 |
| LP0701N3-G | mosfet-lp0701n3-g-p-channel-to92 | 689-LP0701N3-G, 1 @ 1.96 | LP0701N3-G-ND, 1 @ 1.96 |
| TN0702N3-G | mosfet-tn0702n3-g-n-channel-to92 | 689-TN0702N3-G, 1 @ 1.52 | TN0702N3-G-ND, 1 @ 1.52 |
| G6K-2P-Y-DC3 | relay-g6k-2p-y-dc3-dpdt | 653-G6K-2P-Y-DC3, 1 @ 4.39 | Z2658-ND (listed as "G6K-2P-Y DC3"), 1 @ 4.76 |

Substitutes: none. Every line is the model's own part.

Things the owner needs to know:
- LM2940CT-12/NOPB showed 0 stock at BOTH Mouser and Digi-Key on 2026-12-25. Both list it with prices, so it is recorded, but check availability before ordering.
- G6K relay: the brand is now Aratas (formerly Omron Components). Mouser spells the order code G6K-2P-Y-DC3 (kept as mpn). Digi-Key spells it "G6K-2P-Y DC3". The datasheet is Omron's en-g6k.pdf. The relay's `specs` hold only `type`, because the footprint is the manufacturer's own body and fit.ts matches by type alone.
- H11L1M: two makers sell it. Everlight's is a 0.4 in. (10.16 mm) DIP-6 by Digi-Key's parameters, so onsemi's 0.3 in. part (case 646BX: 7.62 TYP, 2.54 BSC) was chosen.
- SN74HC125N: Digi-Key also has a Marketplace listing (Rochester Electronics, 2156-SN74HC125N-ND), which was not used.
- 1N5242B: onsemi's was chosen. Microchip's costs about $2, and the SMC and Taiwan Semiconductor listings were passed over.
- The zener entry has no `volts` spec, because the zener line has no rail rule and 12 V is its zener voltage, not a reverse rating. The other diodes state a reverse voltage from the datasheet (1N5819 40 V, 1N4148 VR 75 V, BAT43 30 V), all above the 12.6 V rail.

Specs not confirmed (left out, as the rules say):
- TN0702N3-G `pinout`: the datasheet's pin configuration is an image that I did not read as pin numbers. Left out, and the to92-by-type line does not compare it. LP0701N3-G's pinout (source, gate, drain) is recorded from its Table 3-1.
- TLC2272ACP and SN74HC125N DIP drawings: the manufacturer datasheets carry no readable PDIP drawing. Row spacing and pitch come from TI's generic P (R-PDIP-T8) and N (R-PDIP-T**) mechanical drawings (ti.com/lit/ml/mpdi001 and mpdi002), which I read as rendered images. Digi-Key also states 0.300 in. (7.62 mm) for each package.
- 1N5819RLG `package` DO-41: stated by Digi-Key's parameters ("DO-204AL, DO-41, Axial"). onsemi's datasheet says only "Axial Lead, Case 59".

Other changes: I appended one dated lesson to docs/parts/sourcing-notes.md. It covers the Mouser rate limit, TI's generic DIP drawings, the Aratas relay spelling and the two H11L1M makers. Mouser returned HTTP 403 "TooManyRequests" while other batches ran, so I spaced the calls and retried.

Mapping file: .superpowers/sdd/2026-12-25-bom-every-board/task-7-map-A.json (no extras).
