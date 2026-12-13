Decisions: the h7 Seed stack

CR-STACK-SINGLE-SOURCE

What: the stack's network is read from the bench rig (`benchRig`, `circuits/h7-seed-bench/rig.ts`) less its junctions, with
no copy of the bench's model.

Who: ruled by spec decision 10 (docs/superpowers/specs/2026-12-12-h7-seed-stack-design.md).

Why: the spec asked for a fork record and an equivalence check. The criterion behind both is that the stack is the bench's
circuit and that a fix to one reaches the other. Reading the bench circuit meets that criterion without a copy that can
drift, so no equivalence check against a fork is needed: the stack is canonically equal to the bench rig less its
junctions by construction, and a test holds it for all 64 control fits.

Cost if wrong: a change made only for the stack would also change the bench's model. The bench's approved partition check
(`make pcb-model-check`) would catch it, because the bench's model would no longer match its approved board.

Nets whose only pins were junction pads

Computed for all 64 control fits: none. Removing the junctions removes no net.

CR-STACK-PANEL-PARTS

What: the bench's panel parts are given panel-mount forms (plan 1 Task 2). The table is `PANEL_SUBSTITUTIONS` in
`circuits/h7-seed-stack/panel-parts.ts`, applied by `h7SeedStack`; the parts already mounting that way are
`ALREADY_PANEL_MOUNT`. A substitution changes a part's MPN, footprint, symbol and pin-to-pad map and nothing else, and
`tests/circuits/h7-seed-stack-panel-parts.test.ts` holds the stack canonically equal to the bench rig less its junctions
for every fit. The footprints KiCad does not ship are drawn by `circuits/h7-seed-stack/footprints.ts` into
`circuits/h7-seed-stack/footprints.pretty/` (library nickname `h7_seed_stack`), every figure cited there; the test holds the
committed files to what that file draws, and `kicad-cli fp export svg` loads all four.

Who: controller ruling under the spec's decision "Panel parts may change form, not function"
(docs/superpowers/specs/2026-12-12-h7-seed-stack-design.md); the builder chooses. The owner may override any choice.

Why: a board parallel to the panel needs parts whose legs go straight into it and whose body is fixed to the panel. Each
choice below is from a maker whose data sheet was fetched and read; the page is cited for the mounting and for the pinout.
Several sources could not be fetched (Switchcraft's site, and Mouser's and Digi-Key's data sheet links, refused automated
fetches), which is why no Switchcraft part was chosen.

Cost if wrong: a footprint drawn from a catalogue image is wrong in a hole position, or a pin function is misread; each
entry names where that can happen. Every substitution is checked by a meter on the first board before power, as the bench
was.

Audio and expression jacks: NMJ6HCD2 to Amphenol ACJS-MV-5

- Chosen: Amphenol ACJS-MV-5, a 1/4 in stereo jack for vertical PCB mount with a metal nut and insert, with tip and ring
  normals. Source: Amphenol Australia Entertainment Interconnect Catalogue (CAT-AUDIO.pdf, Jacks Technical Data Rev 7 -
  04/2023), p. 132 (the part and its drawing), p. 133 (panel cut-out 9.5), p. 134 (schematic: 1 sleeve, 3 tip, 2 tip
  normal, 4 ring, 5 ring normal), p. 135 (PCB footprint, holes 2.0 for pins 1, 3, 4 and 1.0 for 2, 5).
- Footprint: `h7_seed_stack:Jack_6.35mm_Amphenol_ACJS-MV-5_Vertical`, drawn from p. 135. The drawing is labelled
  connector side of the PCB, read as KiCad's top view. Its hole positions are symmetric about the drawing's diagonal (4 to
  3, 5 to 2, 1 on it), which the reading was checked against. Symbol `Connector_Audio:AudioJack3_SwitchTR` (pins S, T, TN,
  R, RN).
- Pins: S to 1, TN to 2, T to 3, R to 4, RN to 5. The model's SN pin has no contact on this part; it is on no net in
  every jack of the circuit, in every fit.
- Differs from the pedal's NMJ6HCD2: that one is a horizontal jack for a board at right angles to the panel, with a chrome
  ferrule. This one stands up from a board parallel to the panel, in a plastic body with a metal nut. It has no sleeve
  normal, which nothing uses.
- Open: the symbol has no SN pin while the model part does. A schematic drawn for the stack meets a model pin with no
  symbol pin. That pin is on no net.

DC jack: PJ-057AH to Same Sky PJ-064A

- Chosen: Same Sky PJ-064A, a panel-mount DC jack with a 5/16-32 brass bushing, nut and washer, and a 2.0 mm centre pin.
  Source: Same Sky PJ-064X data sheet, date 09/12/2024, rev 1.05: p. 1 (panel mount, metal bushing, hardware, 24 V 5 A,
  the A suffix is the 2.0 mm pin), p. 2 (mechanical drawing, PCB LAYOUT TOP VIEW, schematic).
- Footprint: `h7_seed_stack:BarrelJack_SameSky_PJ-064A_Vertical`, drawn from p. 2: three 1.00 x 2.20 slots, 3 and 1 at
  3.80 and 3.50 either side of the axis line and 3.80 off the axis, 2 on the axis. Symbol `Connector:Barrel_Jack_Switch`.
- Pins: 1 to 1, 2 to 2, 3 to 3. Same numbering as the bench part.
- Differs from the pedal's PJ-057AH: that one is a plastic right-angle board jack with no bushing. This one has a bushing
  and nut through the panel and straight pins into a board parallel to it. Same 2.0 mm centre pin, same 24 V 5 A rating,
  same three contacts (centre, sleeve, switch).
- OPEN, CHECK BEFORE FIRST POWER: which terminal is the centre pin. The schematic on p. 2 puts the centre pin on 1 and the
  sleeve spring on 2 (the material table agrees: terminal 2 is phosphor bronze, the spring's metal). The side view on the
  same page labels the terminal on the bushing axis 2, where a centre-pin tail would be expected. The pin map follows the
  schematic, the reading the bench used for the PJ-057AH. A continuity check from a plug's centre to each terminal settles
  it. Cost if wrong: centre and sleeve swap. The circuit is centre-negative, so +9 V would reach the board's ground side;
  the bench's series Schottky blocks that reverse current.

MIDI jacks: SJ1-3523N to Amphenol ACJS-MV35-3

- Chosen: Amphenol ACJS-MV35-3, a 3.5 mm stereo jack for vertical PCB mount with a metal thread and an M6 x 0.5 nut, no
  switch. Source: the same catalogue, p. 129 (the part and its drawing, nut 2.5 thick, metal washer), p. 133 (panel
  cut-out more than 6), p. 134 (schematic: 1 sleeve, 3 tip, 4 ring), p. 135 (PCB footprint, the same box as the ACJS-MV).
- Footprint: `h7_seed_stack:Jack_3.5mm_Amphenol_ACJS-MV35-3_Vertical`, pins 1, 3, 4 of the shared p. 135 footprint.
  Symbol `Connector_Audio:AudioJack3`, as the bench.
- Pins: S to 1, T to 3, R to 4.
- Differs from the pedal: the pedal has no MIDI jack; its MIDI is an unfitted 1 x 4 header (CR-SEED-MIDI-JACK). From the
  bench's right-angle SJ1-3523N it differs only in standing up from a parallel board and having a nut. Same three
  contacts, no switch.

Panel USB-C: USB4085-GF-A to GCT USB4115-03-C

- Chosen: GCT USB4115-03-C, a vertical USB Type-C receptacle. Source: GCT drawing USB4115, revision B8 (17/12/25), p. 1
  (vertical, SMT, H 9.30, four plated shell stakes) and p. 2 (pin table, recommended layout, and the mating view with the
  panel 6.55 min above the board and the plug through the panel).
- Footprint: KiCad's `Connector_USB:USB_C_Receptacle_GCT_USB4115-03-C`, read from disk. Symbol
  `Connector:USB_C_Receptacle_USB2.0_16P`, as the bench. Pins map one to one (A1, A4-A9, A12, B1, B4-B9, B12, SH).
- Differs from the pedal's receptacle (no MPN) and the bench's USB4085: both lie flat with the opening at the board edge.
  This one stands up from a board parallel to the panel, behind a cut-out. It has NO nut; the controls board holds it.
- OPEN, NOT A CLEAN FIT, for the owner: no through-hole vertical USB-C receptacle was found. This part's signal tails are
  surface mount at 0.5 mm pitch; only the shell stakes go through. Hand-soldering it is harder than the rest of the board.
  It is a USB 3.2 part: every USB 2.0 contact the circuit uses is there, and its eight SuperSpeed pads (A2, A3, A10, A11,
  B2, B3, B10, B11) are on no net. A board check that refuses a numbered pad no model pin reaches will name them. Another
  candidate was read and not taken: GCT USB4145 (USB 2.0, 16 pins, vertical, also SMT tails), because KiCad ships no
  footprint for it and its 0.5 mm-pitch layout would have to be drawn from the drawing.

Control-position buttons: TC-6610-17-100G to NKK MB2011SS1G03

- Chosen: NKK MB2011SS1G03, a bushing-mount miniature pushbutton: SPDT ON-(ON) momentary, S plunger for a screw-on cap,
  S1 1/4-40 threaded bushing with two hex nuts, G gold contacts, 03 straight PC terminals. Source: NKK Series MB2000
  catalogue (dated 05/07/21), C74 (ordering), C75 (2 is common; 2-3 at rest, 2-1 pressed), C76 (bushing S1, panel up to
  3.9 with the standard hardware, cut-out 6.5), C77 (03 terminals single pole: 3, 2, 1 in line at 4.7, holes 1.8), C78
  (body 7.9 x 13.0, case 21.0 behind the bushing's 8.5). The cap is ordered apart (C77, AT413 or AT407).
- Footprint: `h7_seed_stack:SW_NKK_MB2011_StraightPC`, drawn from C77 and C78, origin on terminal 2 (the body's centre
  line). Symbol `Switch:SW_Push`, as the bench.
- Pins: the model's 1 to terminal 2 (common), 2 to terminal 1 (pressed). Terminal 3 (closed at rest) is on no net; the
  board check will name its pad.
- Differs from the pedal's TC-6610-17-100G: that one is a 6 x 6 tact switch on the board, pressed through the panel. This
  one is held by its own nuts. It is changeover where the tact switch has one contact. It takes a firmer press (9.32 N
  nominal, C72) over 1.80 travel. Gold contacts suit the logic-level current.
- Not checked: orderability. Distributor pages refused automated fetches. Octopart lists the solder-lug MB2011SS1W01 as
  obsolete; the catalogue still lists the series.

Footswitches: B3F-1000 to NKK MB2011SS1G03

- Chosen: the same part as the control buttons, with the same source, footprint, symbol and pins.
- Differs from the pedal's footswitch (Schurter LSH 1301.9314.24, the part B3F-1000 stands in for): this is a finger
  button on the panel, not a switch to stand on. It is momentary like the pedal's soft footswitch, and the circuit uses
  common and the pressed contact.

Kept: the control pots, PTV09A-6 B10K

- Already rear-mount: Bourns PTV09 Series REV. 01/25 (sha256 411cdb6a...28558, the same bytes as the owner's copy cited in
  CR-SEED-POT-PTV09), p. 3: PTV09A-6, horizontal/rear mount with a metal threaded M9 x 0.75 bushing, 8.4 from the rear
  plane to the front face, 5.0 of thread; nut and washer supplied. Its pins go into a board parallel to the panel.
- Footprint: the box version's `h7_seed_prototype:Potentiometer_Bourns_PTV09A-6_Single_Vertical`, read from that
  library and not copied. Its open axis-boss question (CR-SEED-POT-PTV09) stays open with it.

Kept: the lamps, WP7113ID

- A 5 mm lamp through a 5 mm panel hole on straight leads. Kingbright DSAF0012 rev V.14A (01/08/2026), p. 1: 5 mm lens,
  5.9 flange, 8.6 tall, leads 27 min at 2.54; p. 3: keep 3 mm between the lens base and any lead bend. No nut; its leg
  length sets its depth. It is the pedal's part. Footprint `LED_THT:LED_D5.0mm`, as the bench.

OPEN for the controls-board layout: the parts' depths behind the panel differ

Each part mounts on a board parallel to the panel, but not all at one spacing. From the pages above: the 1/4 in jack's
body is 24 long; the button's case is 21.0 behind its bushing; the DC jack's body is 10.40 behind its flange, with
terminals to 16.40; the USB-C stands 9.30, with the panel at least 6.55 above the board; the pot's front face is 8.4 above its rear
plane, with 5.0 of thread. The buttons (two nuts on an 8.5 bushing) and the lamps (27 leads) can be set back. The jacks,
pots, DC jack and USB-C cannot. One board-to-panel distance therefore cannot seat them all. The way to meet it (spacers,
standoff heights, a second board, or other parts chosen for depth) is the layout's decision, made with these figures. A
part may be re-chosen for depth then, recorded here as an amendment to this entry.
