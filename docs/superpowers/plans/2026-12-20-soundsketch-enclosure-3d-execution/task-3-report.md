Task 3 report

Status: DONE_WITH_CONCERNS (Hammond 1590N1 entry missing; Daisy Seed entry rejected per R1).

Implemented: tools/cad/vendor.ts (loadVendorManifest, vendorModelPath with sha256 verified every call, verifyVendorEntry, CLI --all), cad/models/vendor.json, tests/cad/vendor.test.ts, make cad-models. Added optional manifest fields: archive_member (STEP inside a downloaded zip; sha256 is of the zip) and rejected. vendorModelPath takes an optional second argument {manifest, cacheDir} for the fixture tests. Download uses curl; an offline failure names `make cad-models`.

Entries:
- neutrik-nmj6hcd2: https://www.neutrik.com/media/15276/download/3-D%20NMJ6HCD2.stp, sha256 db63ec1a..., transform rotate [-90,0,0]. Checks (all pass at 0.05): width 18.2, z max 15.67, z min -4, y size 26.53. Datums from drawing ST-NMJ6HCD2: axis_height 8.14, body_height, body_width, body_len 23.53, body_front_stub_len 3, pin_len_below 4, ferrule_shank_len 5.79, washer_thk 1.2, nut_across_flats 11, hole_dia_recommended 11.4, pcb_hole_dia 1.4. Interpretation notes: ferrule_shank_len and washer_thk are my reading of which part the exploded-view dimension sits on (5.79 beside the 3.74 head; 1.2 on the thin plates); verify at review.
  NOT FOUND (left out): nose_dia, nose_len, ferrule_flange_dia, panel_max_thk (product page's "Panel thickness" row is blank; drawing does not dimension them).
- daisy-seed: Seed3-models.zip (member ES_Daisy_Seed3_Rev5.step) from docs.daisy.audio/hardware/Seed3. REJECTED (R1): model is 18 x 51.15 board, 1.28 mm USB overhang, pins 7.555 mm below the board; Seed3 datasheet p.8 says 51 mm, 1.55 mm overhang, 8.4 mm below. Fails y size (52.43 vs 52.55) and z min (-7.555 vs -8.4); a test keeps asserting it still fails. Task 4 must generate the Seed3 model. Datums (datasheet p.8-9): board_len 51, board_width 18, board_thk 1.6, component_height 3.25, usb_overhang 1.55, usb_width 8.34, pin_len_below 8.4, header_row_spacing 15.24, header_pitch 2.54, header_span 48.26. Note that the older Seed 1.2 download (Rev7) is on the Seed page; not used.
- hammond-1590n1: NOT IN THE MANIFEST. hammfg.com serves a Cloudflare bot challenge (403) to curl for both the part page and files/parts/stp/1590N1.zip (link found via a browser: https://www.hammfg.com/files/parts/stp/1590N1.zip?v=1697661992). The drawing PDF (files/parts/pdf/1590N1.pdf) downloads fine. I tried to save the zip through the Playwright browser tool; auto mode denied that action, and I did not route around it. To finish: owner downloads the zip in a browser (or approves that tool), then add the entry with its sha256, an https URL, archive_member, and datums from the drawing (outer length/width/height and wall_thk are not yet transcribed: drawing shows inside 115.91 x 62.00? etc. and needs a careful read against the model).

Tests: bun test tests/cad: 43 pass. bun run typecheck clean.
TDD: RED `bun test tests/cad/vendor.test.ts` -> "Cannot find module '../../tools/cad/vendor.ts'" (module absent, expected). GREEN same command -> 8 pass, 0 fail (16 s).

Files: tools/cad/vendor.ts, cad/models/vendor.json, tests/cad/vendor.test.ts, make/cad.mk (.tools/ already ignores .tools/cad-models/, confirmed with git check-ignore).
Commit: c920dced.

Self-review: terms is "none shown" for both (Neutrik/Electrosmith download links show no licence text). No fallbacks. File sizes small.

Fix round 1 (commit 2c53fe01)

Finding: axis_height 8.14 mis-cited. Settled by measurement, and the measurement supports 8.14 above the seating plane, not 7.53.
- New tools/cad/py/step_axis.py and tools/cad/axis.ts (measureAxis): bore = widest cylindrical face along Y; seat = lowest flat non-pin foot face; top = model max Z. Neutrik STEP under rotate [-90,0,0]: bore axis z 8.14 (radius 3.25), feet at z 0, top 15.67, body underside flat at 0.22 (standoff).
- So model: axis 8.14 above the feet, top 15.67 above them, hence top-to-axis 7.53. Drawing re-read at 400 dpi (side view): the 8.14 arrows run from the plug centreline down to the extension line where the 4 [.157] pin length begins; the label sits above the arrow pair. The 15.67 is seating plane to tab tips. So the drawing and the model agree; the reviewer read the 8.14 as top-to-axis and that is not what the arrows show. No disagreement beyond tolerance, so I did not stop.
- vendor.json: axis_height 8.14 (cite corrected), new top_to_axis 7.53 (= 15.67 - 8.14, drawing arithmetic), body_height renamed overall_height 15.67.
- tests/cad/vendor-axis.test.ts: bore height vs axis_height, and top vs overall_height / top_to_axis, within iso2768m. RED: module tools/cad/axis.ts not found; GREEN after implementing.
- vendor.ts now re-extracts the archive member on every call; new test alters the extracted file and expects it replaced. Stale test title fixed.
Result: bun test tests/cad 46 pass, 0 fail; bun run typecheck clean.
