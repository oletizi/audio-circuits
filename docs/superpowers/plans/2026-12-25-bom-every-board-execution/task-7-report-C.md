Batch C report (capacitors). Entries checked: all 66 parts/ entries parse (loadCatalog). Prices checked 2026-12-25 via the parts tool. No bom.json edited, nothing committed.

Reused (mpn exact; each already carries polarised evidence):
- K104K15X7RF53L2: ceramic-100nf-50v-x7r-radial-2.5mm (Mouser 594-K104K15X7RF53L2 0.22 at 1; Digi-Key BC3324-ND 0.29 at 1; prices dated 2026-10-16)
- ECA-1VM100: electrolytic-10uf-35v-radial-5x11mm (Mouser 667-ECA-1VM100 0.30; Digi-Key P5161-ND 0.23)
- UPJ1V220MDD: electrolytic-22uf-35v-radial-5x11mm (Mouser 647-UPJ1V220MDD 0.31 only; Digi-Key lists it 0 stock with no price, so no DK source)

New entries (Mouser source + Digi-Key source, smallest break):
- UPJ1V101MPD: electrolytic-100uf-35v-radial-8x11.5mm-3.5mm-upj; Mouser 647-UPJ1V101MPD 0.43; DK UPJ1V101MPD-ND 0.50 (bulk). polarised true. Fits (8 mm, 3.5 mm, 35 V).
- UES1H100MPM: electrolytic-10uf-50v-bipolar-radial-8x11.5mm-3.5mm-ues; Mouser 647-UES1H100MPM 0.67; DK 493-15033-ND 0.71 (bulk). polarised false (datasheet "Bi-Polarized", DK "Bi-Polar"). Fits.
- K102J15C0GF53L2: ceramic-1000pf-50v-c0g-radial-2.5mm-k102; Mouser 594-K102J15C0GF53L2 0.54; DK BC5131-ND 0.54 (bulk). Fits (Wb 4.0, 2.5 mm, 50 V).
- S472M47Z5UP63K7R: ceramic-4700pf-2kv-z5u-disc-12mm-7.5mm-s472; Mouser 594-S472M47Z5UP63K7R 0.54 (0 in stock on 2026-12-25, price listed); DK S472M47Z5UP63K7R-ND 0.54 (5868 in stock). Datasheet dia 12.0 max, 7.5 mm spacing, 2 kV. Fits.
- K221J15C0GH5TL2: ceramic-220pf-100v-c0g-radial-2.5mm-k221; Mouser 594-K221J15C0GH5TL2 0.40 (cut tape); DK BC1058CT-ND 0.42 (cut tape; the reel BC1058TR-ND is not used). Fits (Wb 4.0, 2.5 mm, 100 V).

New entries that DO NOT FIT the model's footprint (entries state the datasheet/supplier figures, not altered to pass; the integration step will see these as misfits):
- C315C101G1G5TA (100pF, KEMET): ceramic-100pf-100v-c0g-radial-2.54mm-c315; Mouser 80-C315C101G1G 1.21; DK 399-13906-ND 1.50. Lead spacing is 2.54 mm nominal (+-0.78) per the KEMET C1049 datasheet and both suppliers; the footprint needs exactly 2.5 -> misfit leadSpacingMm. Body 3.81 mm OK.
- C320C111F3G5TA (110pF, KEMET, 25 V): ceramic-110pf-25v-c0g-radial-2.54mm-c320; Mouser 80-C320C111F3G5TA 1.38 (216 in stock); DK 399-C320C111F3G5TA-ND 2.12. Spacing 2.54 and body length 5.08 mm (> 5.0) -> misfits leadSpacingMm and diameterMm.
- C326C161FAG5TA (160pF, KEMET, 250 V): ceramic-160pf-250v-c0g-radial-2.54mm-c326; Mouser 80-C326C161FAG5TA 1.38. Digi-Key C326C161FAG5TA-ND is 0 stock with a single 4500-piece break, so no DK source recorded. Spacing 2.54 and length 5.08 -> same two misfits.
- FG16C0G1H473JNT00 (0.047uF, TDK): ceramic-47nf-50v-c0g-radial-2.5mm-tdk-fg16; Mouser 810-FG16C0G1H473JNT0 0.68; DK 445-181728-ND 0.68. Supplier-stated body 5.50 x 3.50 mm (> 5.0) -> misfit diameterMm; spacing 2.5 OK. TDK's datasheet (product.tdk.com) returns Access Denied here, so every spec rests on Digi-Key/Mouser parameters, including polarised (inferred from C0G multilayer ceramic, stated as such in the evidence note).

Lines whose requirement I judged from rails: power-board capacitors 12.6 V x 1.2 -> 16 V; io 5.5 V -> 10 V; all chosen ratings (25 V and up) exceed these. I did not see make bom's exact minVolts for audio-in/out/io lines because bom.json is not edited.

Not confirmed: no body-thickness, lead-diameter or lead-length specs (no catalog fields). Digi-Key Mouser rate limits (Mouser 403 TooManyRequests) were met and worked around by spacing requests.

Substitutes: none chosen. The four misfits above are the model's own parts not matching its own footprints; the decision (change the model's footprint to P2.54 / larger D, or pick different parts) is for the controller.

Mapping: /Users/orion/work/audio-circuits-work/digital-pedal-platform/.superpowers/sdd/2026-12-25-bom-every-board/task-7-map-C.json
