Task 4 report

Status: DONE_WITH_CONCERNS. Commit e42db4af.

Implemented: tools/cad/generated.ts (GeneratedModel, GENERATED re-export, buildGenerated, measureStep, checkGenerated at 0.05 mm, CLI --all), tools/cad/generated-parts.ts (the data, split to keep files small), tools/cad/py/gen/{alpha_rv16af41_15r1,dailywell_1ms3t2b1m1,led,sullins_pptc201lfbn,tayda_a7156_knob,daisy_seed3}.py, tools/cad/py/step_volume.py, cad/models/generated/*.step (7 models; led.py builds 5 mm and 3 mm), make cad-models now also regenerates, cad/models/expectations.json entry for Pot_RightAngle_LongPin_16mm (seat 1.6, datum 10.7), tests/cad/generated.test.ts, tests/cad/fixtures/Pot_RightAngle_LongPin_16mm.kicad_mod (pads copied from the fork board at 3636d02). GeneratedModel has one extra field, `args` (generator arguments, used for the LED size).

Tests: bun test tests/cad 73 pass; bun run typecheck clean. New file: 27 tests (own checks + cites, exact/omitted lists, regeneration bbox 0.01 / volume 0.1%, and footprint checks for pot, toggle, LEDs, socket, Seed3).
TDD honesty: I wrote the generators and registry before the test file, so there is no module-absent RED capture. The first test run did fail (pot y check had the wrong sign in footprint coordinates; the socket check reported "no broad face"); both fixed, then GREEN.

FINDINGS THE CONTROLLER MUST SEE
1. POT FOOTPRINT DISAGREES WITH THE DATASHEET BY 1.3 mm. Alpha p.3 (RV16AF-41) puts the terminal row 16 mm from the shaft axis. In the fork board the pot footprint's shaft circle (the one the drill check aligns to the 8.0 mm holes within 0.09 mm) is at footprint (0, 16) and the pads are at y = 1.3, i.e. 14.7 mm from the axis. Placed on that axis, the model's pins miss all three pads by 1.30 mm (drill radius 0.75). A test pins this (named as the disagreement). Either the pot sits 1.3 mm off its hole axis if its pins go in the pads, or the leads must bend/the pads are loose; Task 9 lead-reach should not assume pins and axis both agree with the footprint. Ask the owner / measure a real pot. Also: Alpha's PCB-hole-detail shows a 7.5 mm bushing hole and 3 mm tab hole, which the fork footprint does not have; I read the pot as seated with its seating plane 10.7 behind the mounting face (the interpretation the owner's own -41 generator used), and did not resolve that oddity.
2. check-model's "broad face" rule cannot seat a single-row header (2.54 mm wide insulator, rule wants 3 mm in X and Y). Socket pins all match the fork's 1x20 footprint; the test asserts that single complaint exactly. Rule is Task 2's; not changed.
3. check-model throws on oval drills, so the toggle was tested on its real pad centres with a round 1.0 mm drill (the slot's narrow width, the strict case).
4. Tayda blocks automated fetch (403), so I could not read Tayda's LED or knob pages. LED outlines are Kingbright WP7113ID (5 mm) and WP710A10ID (3 mm) red diffused datasheets (public, read): a same-class stand-in, stated as such in the entry; their dome is taller than Tayda's A-7956 flat top (conservative). Knob dimensions (19 base, 14.6 tall, 6.35 bore) come from the Tayda listing as recorded in docs/soundsketch/bom/hand-built-parts.csv (read 2026-12-18), modelled as a plain Ø19 envelope with a through bore (a shaft tip past the knob's top is not detectable).
5. The owner's -41 generator used a Ø6 shaft; Alpha p.6 says R1 = Ø6.35. Used 6.35.

Frames (Task 8 needs them)
- Pot: origin on shaft axis at the seating plane, Z up; pins at model Y = -16 (footprint +Y), X -5/0/+5. Seat = can underside at 1.6; mounting face 10.7. To fit the fork footprint's axis: rotate [0,0,180], offset [0,-16,0].
- Toggle: origin on bushing axis, Z = 0 at the epoxy face, lugs to -3.96, row along X.
- LEDs: origin on lens axis, Z = 0 at flange underside, leads along Y at +/-1.27, cathode (shorter) at +Y; to fit PinHeader 1x02 pad 1 = cathode use offset [0,-1.27,0].
- Socket: origin at row centre on the board surface, row along X, pin 1 at X = -24.13.
- Seed3: origin between the rows and mid-row, Z = 0 at the board UNDERSIDE, pins to -8.4, USB-C at +Y.
- Knob: origin on the bore axis at the underside.

Datums recorded (all cited in generated-parts.ts)
Pot: mounting_face_height 10.7, bushing_dia 7, thread_len 6.5, shaft_dia 6.35, shaft_len 15, nut_thk 1.8 and washer_thk 0.4 (from Alpha's RV16AF-10-15R1 drawing p.2; same bushing, drawn for the -10 type), lead_len 5, body_dia, body_depth, axis_to_terminal_row 16.
Toggle: bushing_dia 6.35, thread_len 8.89, nut_thk 1.57, nut_across_flats 7.92, washer_thk 0.46 (lockwasher), lug_len 3.96, lug_pitch 4.7, body_height 8.89, epoxy_thk 0.76, lever_height 5.08.
LED: body_dia, flange_dia, body_len, lead_len (5 mm: 5 / 5.9 / 8.6 / 27; 3 mm: 2.9 / 3.2 / 5.4 / 27).
Socket: insulator_height 8.509 (0.335 in; the table prints 8.50, the BOM 8.51), tail_len 3.2, insulator_width 2.54, insulator_len 51.3, insertion_depth 6.0.
Knob: bore_dia 6.35, skirt_dia 19, height 14.6.
Seed3: board_len/width/thk, component_height 3.25, usb_overhang, usb_width, pin_len_below 8.4, header_row_spacing 15.24, header_pitch, header_span 48.26 (datasheet p.8-9, read from the PDF myself).

NOT FOUND (left out, never estimated): pot min_pin_protrusion; toggle's recommended mounting hole; LED lead_len and body dims of the Tayda parts themselves; knob set-screw height and bore depth; Seed3 header-strip thickness (the black plastic under the board is OMITTED, which matters for how the board sits on the socket top) and USB-C shell length (drawing-scaled approximation 6.25 inside the edge); socket contact depth inside the body (only the 6.00 insertion depth is stated); pot can-to-lug exit height (3.1, scaled off the drawing, approximate).

Interpretation to verify at review: Dailywell's 3.96 lug length measured from the epoxy face; the 8.89 body height excluding the epoxy (both read off the p.3 drawing's dimension lines).

Sources read this task: Alpha RV16AF datasheet and RV16AF-10-15R1 drawing (local copies of the public PDFs), Dailywell 1M series PDF, Electrosmith Daisy_Seed3_datasheet.pdf (downloaded), Sullins Female_Headers.100_DS.pdf (downloaded), Kingbright WP7113ID and WP710A10ID PDFs (downloaded). The owner's pot/knob/LED generator code was read for method only.

Fix round 1

Findings: (1) stand-in status was prose only; (2) LED datums read as Tayda's, with a Tayda-page cite that was never read.
Changes: GeneratedModel.standIn: string | null (null for a model of the ordered part). Set on both LEDs and the knob; null on the other four. LED models renamed led-5mm-kingbright-wp7113id-standin and led-3mm-kingbright-wp710a10id-standin (old STEPs deleted, new ones generated). Every LED datum and check cites only the Kingbright datasheet; no Tayda cite remains on an LED. Knob cite now names docs/soundsketch/bom/hand-built-parts.csv and quotes what it says; the knob's "z min 0" check (no public source, a frame assertion) is dropped.
Tests added to tests/cad/generated.test.ts: exactly those three models carry a standIn sentence; LED datum cites name Kingbright and never Tayda.
RED: bun test tests/cad/generated.test.ts -t "stand-in" -> 2 fail (no standIn field; datum cite contained "Tayda: ... listing: diameter 5 mm"). GREEN: bun test tests/cad 75 pass, 0 fail; bun run typecheck clean.
