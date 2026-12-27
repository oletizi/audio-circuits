Task 7 report, batch R1 (resistors), checked 2026-12-25. All 13 part numbers done; no substitutes. Nothing committed; no bom.json touched.

Each entry is 0207, 1/4 W, body diameter and package stated from datasheet plus Digi-Key's size parameter. All entries load through loadCatalog. Digi-Key SKUs below are the bulk or cut-tape numbers. First price break is quantity 1 unless noted.

| Model mpn | Catalog id | New/reused | Mouser SKU, first break | Digi-Key SKU, first break |
|---|---|---|---|---|
| ZOR-25-R-52-0R | resistor-0r-jumper-zor-25-0207 | new | 603-ZOR-25-R-520R, $0.11 | 13-ZOR-25-R-52-0RCT-ND (cut tape), $0.11 |
| MFR-25FBF52-2K2 | resistor-2k2-metal-film-0207 | new | 603-MFR-25FBF52-2K2, $0.10 | MFR-25FBF52-2K2-ND, $0.10 |
| MFR-25FBF52-10K | resistor-10k-metal-film-0207 | new | 603-MFR-25FBF52-10K, $0.10 | 10.0KXBK-ND, $0.10 |
| MFR-25FBF52-100K | resistor-100k-metal-film-0207 | reused (mpn exact; prices refreshed 2026-12-25) | 603-MFR-25FBF52-100K, $0.12 | 100KXBK-ND, $0.10 |
| MFR-25FBF52-1K | resistor-1k-metal-film-0207 | reused (mpn exact; refreshed) | 603-MFR-25FBF52-1K, $0.10 | 1.00KXBK-ND, $0.10 |
| MFR-25FBF52-15K | resistor-15k-metal-film-0207 | reused (mpn exact; refreshed) | 603-MFR-25FBF52-15K | 15.0KXBK-ND |
| MFR-25FBF52-22K | resistor-22k-metal-film-0207 | new | 603-MFR-25FBF52-22K, $0.10 | MFR-25FBF52-22K-ND, $0.10 |
| MFR-25FBF52-1M | resistor-1m-metal-film-0207 | new | 603-MFR-25FBF52-1M, $0.10 | 1.00MXBK-ND, $0.10 |
| MFR-25FBF52-1M5 | resistor-1m5-metal-film-0207 | new | 603-MFR-25FBF52-1M5, $0.16 (0 stock) | 13-MFR-25FBF52-1M5-ND, $0.12 |
| VR25000002205JA100 | resistor-22m-metal-film-vr25-0207 | new | 594-VR2522M5%, $0.40 | BC4881CT-ND (cut tape), $0.40 |
| MFR-25FBF52-3K9 | resistor-3k9-metal-film-0207 | new | 603-MFR-25FBF52-3K9, $0.10 | MFR-25FBF52-3K9-ND, $0.10 |
| MFR-25FBF52-2K49 | resistor-2k49-metal-film-0207 | new | 603-MFR-25FBF52-2K49, $0.10 | 2.49KXBK-ND, $0.10 |
| MFR-25FBF52-3K3 | resistor-3k3-metal-film-0207 | new | 603-MFR-25FBF52-3K3, $0.10 | MFR-25FBF52-3K3-ND, $0.10 |

Notes
- 0R (ZOR-25-R-52-0R): no tolerance spec recorded (Digi-Key says "Jumper"; fit.ts does not check tolerance). Watts 0.25 from the Yageo ZOR datasheet (V.2, 2024-04-01), body 6.3 x 2.3 mm. Digi-Key's other listings (tape and reel, and a Marketplace seller) are not used.
- 1M5: Mouser stock is 0 on 2026-12-25; Digi-Key has 1894. The entry's `why` says so.
- 22M: Vishay VR25 (5%, body D max 2.5 mm, 6.5 mm long, 0207 per its datasheet). Yageo MFR-25 does not reach 22M. Stock true, but the 0.15 unit-price cap will keep it at the covered quantity.
- The refresh of the three reused entries changed only price breaks and dates (1K and 100K at Mouser).
- No spec was left unconfirmed. Mouser's per-minute API limit was hit once; retried.
- No lessons added to sourcing-notes.md (batch rules forbid touching shared files; one possible lesson for the integrator: Digi-Key lists 0R jumper ZOR-25 as tape-and-reel, a Marketplace listing, and a cut-tape number, and only the CT number suits hobby quantities).
