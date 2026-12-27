Task 7, batch R2 (resistors). All 12 part numbers done, none substituted. No bom.json edited, nothing committed. Sources checked 2026-12-25.

Every entry: stock true, specs ohms/tolerancePercent/watts/package 0207/diameterMm, evidence for mpn and each spec. All specs confirmed; none left out. Both suppliers list every part. Mouser prices are for bulk and Digi-Key for bulk (BK) or cut tape as noted. The 12 entries load through loadCatalog.

| Model mpn | Catalog id (all new) | Mouser SKU, 1+ | Digi-Key SKU, 1+ |
|---|---|---|---|
| MFR-25FBF52-130R | resistor-130r-metal-film-0207 | 603-MFR-25FBF52-130R, 0.10 | 130XBK-ND, 0.10 |
| MFR-25FBF52-220R | resistor-220r-metal-film-0207 | 603-MFR-25FBF52-220R, 0.10 | MFR-25FBF52-220R-ND, 0.10 |
| MFR-25FBF52-270R | resistor-270r-metal-film-0207 | 603-MFR-25FBF52-270R, 0.10 | MFR-25FBF52-270R-ND, 0.10 |
| MFR-25FBF52-5K1 | resistor-5k1-metal-film-0207 | 603-MFR-25FBF52-5K1, 0.10 | MFR-25FBF52-5K1-ND, 0.10 |
| MFR-25FBF52-12K | resistor-12k-metal-film-0207 | 603-MFR-25FBF52-12K, 0.10 | MFR-25FBF52-12K-ND, 0.10 |
| MFR-25FBF52-18K | resistor-18k-metal-film-0207 | 603-MFR-25FBF52-18K, 0.10 | MFR-25FBF52-18K-ND, 0.10 |
| MFR-25FBF52-20K | resistor-20k-metal-film-0207 | 603-MFR-25FBF52-20K, 0.10 | 20.0KXBK-ND, 0.10 |
| MFR-25FBF52-2M2 | resistor-2m2-metal-film-0207 | 603-MFR-25FBF52-2M2, 0.11 | MFR-25FBF52-2M2-ND, 0.11 |
| MFR-25FBF52-24K | resistor-24k-metal-film-0207 | 603-MFR-25FBF52-24K, 0.10 | 13-MFR-25FBF52-24K-ND, 0.10 |
| MFR-25FBF52-33K | resistor-33k-metal-film-0207 | 603-MFR-25FBF52-33K, 0.10 | MFR-25FBF52-33K-ND, 0.10 |
| MFR-25FBF52-36K | resistor-36k-metal-film-0207 | 603-MFR-25FBF52-36K, 0.10 | 13-MFR-25FBF52-36K-ND, 0.10 |
| VR25000001005JA100 (10M) | resistor-10m-metal-glaze-0207-vr25 | 594-5043DM10M00J, 0.38 | BC4869CT-ND (cut tape), 0.38 |

Notes on the 10M part. It is Vishay VR25, 5%, 0.25 W, DIN 0207, max body diameter 2.5 mm (datasheet doc 28907, Rev. 03-Jun-2025, and Digi-Key states 2.50 x 6.50 mm). The Mouser SKU is the Mouser-assigned number for this MPN, not derived from the MPN. Digi-Key's tape-and-box listing (BC4869TB-ND) has 0 stock and starts at 1000, so cut tape was used. Stock is only 291 (Mouser) and 239 (Digi-Key). The price is above the commodity cap, so the stock rule will buy the covered quantity.

The Digi-Key product numbers for 130R, 20K, 24K and 36K do not follow the `<mpn>-ND` pattern. They were taken from `lookup`, not built.

The 10M part is the only one outside the Yageo MFR family. It was left as the model named it, because MFR-25 stops at 1M.

Mapping: /Users/orion/work/audio-circuits-work/digital-pedal-platform/.superpowers/sdd/2026-12-25-bom-every-board/task-7-map-R2.json (no extras).

Rate limiting: Mouser returned HTTP 403 TooManyRequests when two batches ran together. Retrying after a pause fixed it. A general lesson is worth adding to sourcing-notes if the owner wants it. I did not edit that file, since the brief said catalog entries only.
