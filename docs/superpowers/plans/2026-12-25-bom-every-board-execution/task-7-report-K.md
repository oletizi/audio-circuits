Batch K report (checked 2026-12-25). No bom.json edited, nothing committed. All entries parse via loadCatalog.

| Model part | Catalog id | New/reused | Mouser SKU, 1st break | Digi-Key SKU, 1st break |
|---|---|---|---|---|
| 5001 (Keystone) | test-loop-keystone-5001 | new | 534-5001, 0.26 | 36-5001-ND, 0.27 |
| 801-43-020-10-012000 (Mill-Max) | socket-strip-1x20-mill-max-801-43-020 | new | 575-80143020100120, 7.19 | none usable: ED6536-20-ND is 0 stock with no price, tool refuses it |
| TSW-102-07-G-D | pin-header-2x02-2.54mm | new | 200-TSW10207GD, 0.28 | 612-TSW-102-07-G-D-ND, 0.38 |
| TSW-107-07-G-S | pin-header-1x07-2.54mm | new | 200-TSW10707GS, 0.63 | 612-TSW-107-07-G-S-ND, 0.76 |
| TSW-103-07-G-S | pin-header-3position-2.54mm | reused (exact mpn); prices refreshed with parts refresh | 200-TSW10307GS, 0.17 | 612-TSW-103-07-G-S-ND, 0.27 |
| PT6KV-103A2020 | trimmer-10k-linear-rm065 | new | 531-PT6KV-10K, 0.62 | 1993-PT6KV-103A2020-ND, 0.58 |
| PT6KV-203A2020 | trimmer-20k-linear-rm065 | new | 531-PT6KV-20K, 0.54 | 1993-PT6KV-203A2020-ND (price at smallest break in the entry) |

Extras (TE Connectivity 1-2199298 series, tin, 0.3 in rows, 2.54 mm pitch):
- socket-dip6-open-frame-tin-7.62mm: 1-2199298-1, Mouser 571-1-2199298-1 0.26, Digi-Key A120346-ND 0.26
- socket-dip8-open-frame-tin-7.62mm: 1-2199298-2, Mouser 571-1-2199298-2 0.27, Digi-Key A120347-ND 0.27
- socket-dip14-open-frame-tin-7.62mm: 1-2199298-3, Mouser 571-1-2199298-3 0.28, Digi-Key A120348-ND 0.28
The model-pattern TE 2485264 series was not used: its 8-position part is gold flash, and it costs 1.2-2.2 USD against about 0.27. No 6-position tin stamped socket exists in that series or in Amphenol FCI DILB (DILB6P-223TLF not listed). The series is TE's "ladder" frame, called open-frame in the id; the entry's why says so.

Specs not confirmed from a datasheet (supplier parameters only, stated in each evidence note): the Samtec headers and Mill-Max strip (Digi-Key parameters; no Samtec or Mill-Max page read; the Mill-Max Digi-Key datasheet link is the generic 801-43-012 sheet), the three TE sockets (Digi-Key parameters; the TE quick-reference PDF link returned HTML, not read), and the Keystone 5001 (type only; mechanical data is from the repository's own cited Keystone catalog page, not re-read). Trimmer ohms, taper and pin pattern were read from the Piher PT6 datasheet (pk-components mirror): code 103 = 10K, 203 = 20K, taper A = linear, V-style pad drawing.

Notes
- Mouser lists unrelated parts under bare 5001 (Inspired LED, Wiremold); the source uses Keystone 534-5001.
- No substitutes: every model part number is sold as itself, except the sockets, which are accessories with no model part number.
- Mill-Max 20-pin is Mouser-only (35 in stock at lookup; need 2 plus spares).
- stock: true on the test loop and the three headers; false on the strip, trimmers and sockets.
- make bom was not run (no bom.json change, per the brief). Fit checked by reading tools/bom/fit.ts: socket-strip needs package socket-strip, rows 1, pins 20, pitch 2.54; pin-header needs package pin-header with rows, pins, pitch; trimmer needs ohms, taper linear, package RM-065; test loop needs kind connector and specs.type 5001; DIP extras are accessories with pins, pitch and rowSpacing.
