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
(`make -C drafted/h7-seed-bench/h7-seed-bench pcb-model-check`, and `integration/circuits/h7-seed-bench-board.test.ts`, which reads the same partition) would catch it, because the bench's model would no longer match its approved board.

Nets whose only pins were junction pads

Computed for all 64 control fits: none. Removing the junctions removes no net.

CR-STACK-PANEL-PARTS

What: the bench's panel parts are given panel-mount forms (plan 1 Task 2). The table is `PANEL_SUBSTITUTIONS` in
`circuits/h7-seed-stack/panel-parts.ts`, applied by `h7SeedStack`; the parts already mounting that way are
`ALREADY_PANEL_MOUNT`, and the board part reached through the panel by a bulkhead is `PANEL_FEEDTHROUGHS`. A substitution changes a part's MPN, footprint, symbol and pin-to-pad map, and, for two parts, one NC pin
(`STACK_REPRESENTATION_CHANGES`; plan 2 decisions 7 and 11, below). `integration/circuits/h7-seed-stack-panel-parts.test.ts`
and `integration/circuits/h7-seed-stack.test.ts` hold the stack canonically equal to the bench rig less its junctions for every
fit, those two pins set aside and each held NC. The footprints KiCad does not ship are drawn by `circuits/h7-seed-stack/footprints.ts` into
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
- Pins: S to catalogue pin 1, TN to 2, T to 3, R to 4, RN to 5. The footprint's pads carry the symbol's pin names (S,
  TN, T, R, RN) at those positions, and `pads` is the identity (plan 2 decision 8, below). The bench part's SN pin has no
  contact on this part and is dropped (plan 2 decision 7, below).
- Differs from the pedal's NMJ6HCD2: that one is a horizontal jack for a board at right angles to the panel, with a chrome
  ferrule. This one stands up from a board parallel to the panel, in a plastic body with a metal nut. It has no sleeve
  normal, which nothing uses.

DC jack: PJ-057AH to Same Sky PJ-011A

- Chosen: Same Sky PJ-011A, a vertical DC jack with an M13 x 1.0 threaded body held by a nut through the panel, and a 2.0
  mm centre pin. Source: Same Sky PJ-011A data sheet, date 08/10/2026, rev 1.09
  (https://www.sameskydevices.com/product/resource/pj-011a.pdf, sha256 4df83963...2a6c of the copy fetched for this task; the server regenerates the file, so a later fetch of the same
  revision hashes differently): p. 1 (2.0 mm centre pin, 5.0 A,
  vertical orientation, threaded panel mount, 24 V), p. 2 (mechanical drawing, Recommended PCB Layout, schematic).
- What settles which terminal is the centre pin. On p. 2 every view agrees, and none disagrees:
  - the schematic puts the centre pin on 1, the sleeve spring on 2 and the switch on 3;
  - the section view runs the centre pin back to the tab on the axis, and the spring to the bottom flat tab;
  - the PCB layout numbers the slot that runs from the axis line 1, and the bottom flat slot 2;
  - the material table makes terminal 2 the thinner phosphor-bronze part (t 0.2), which is the spring's metal.
- Footprint: `h7_seed_stack:BarrelJack_SameSky_PJ-011A_Vertical`, drawn from the p. 2 layout. The layout is a BOTTOM view,
  so x is mirrored into KiCad's top view. The origin is the M13 thread axis, which is the housing's centre and where the
  panel hole is drilled:
  - slot 1: 1.30 x 4.00, 4.50 beside the axis, running 4.00 from the axis line;
  - slot 3: 4.00 x 1.30, 1.52 beside the axis and 1.25 off it;
  - slot 2: 4.00 x 1.10, 1.88 beside the axis and 3.40 off it.
  Symbol `Connector:Barrel_Jack_Switch`.
- The plug opening is not on the thread axis. The front view on p. 2 puts the 6.00 opening and the 2.0 pin 2.00 +-0.15
  off the housing centre, on the side away from the housing's flat; that reads as (0, -2.00) in the footprint's frame.
  This matters for panel legends and for knob and plug clearance, not for the hole.
- Pins: 1 to 1, 2 to 2, 3 to 3. Same numbering as the bench part.
- Differs from the pedal's PJ-057AH: that one is a plastic right-angle board jack with no thread. This one has an M13
  threaded body and nut through the panel, and short pins straight into a board parallel to it. It has the same 2.0 mm
  centre pin, the same 24 V 5.0 A rating and the same three contacts (centre, sleeve, switch).
- Superseded and deleted: the first choice, Same Sky PJ-064A, and its footprint. Its data sheet (PJ-064X, 09/12/2024, rev
  1.05, p. 2) contradicts itself on the centre pin: the schematic says terminal 1, and the side view labels the terminal
  on the bushing axis 2. Same Sky's own CAD downloads for it come from third parties (SnapMagic, SamacSys), not from the
  maker, so nothing settled it. Controller ruling: a wrong pad map reverses the supply, so the PJ-064A is not used.
- Still checked on the first board, as every substitution is: continuity from a plug's centre to terminal 1.

MIDI jacks: SJ1-3523N to Amphenol ACJS-MV35-3

- Chosen: Amphenol ACJS-MV35-3, a 3.5 mm stereo jack for vertical PCB mount with a metal thread and an M6 x 0.5 nut, no
  switch. Source: the same catalogue, p. 129 (the part and its drawing, nut 2.5 thick, metal washer), p. 133 (panel
  cut-out more than 6), p. 134 (schematic: 1 sleeve, 3 tip, 4 ring), p. 135 (PCB footprint, the same box as the ACJS-MV).
- Footprint: `h7_seed_stack:Jack_3.5mm_Amphenol_ACJS-MV35-3_Vertical`, pins 1, 3, 4 of the shared p. 135 footprint.
  Symbol `Connector_Audio:AudioJack3`, as the bench.
- Pins: S to catalogue pin 1, T to 3, R to 4. The footprint's pads carry the symbol's pin names (S, T, R) at those
  positions, and `pads` is the identity (plan 2 decision 8, below).
- Differs from the pedal: the pedal has no MIDI jack; its MIDI is an unfitted 1 x 4 header (CR-SEED-MIDI-JACK). From the
  bench's right-angle SJ1-3523N it differs only in standing up from a parallel board and having a nut. Same three
  contacts, no switch.

Panel USB-C: the bench's USB4085-GF-A kept on the board, reached by a Neutrik NAUSBC-5G-FL10 bulkhead

- Ruling (controller, on this task's review): an SMT 0.5 mm-pitch receptacle breaks spec goal 5, which asks for a
  hand-buildable, through-hole board. So the panel USB-C is a bulkhead carried to a through-hole connector on the controls
  board, and the same USB 2.0 nets are kept. This is a form change: the function is kept (spec decision 4), and so is
  hand-building (goal 5).
- Chosen: Neutrik NAUSBC-5G-FL10. It is a D-shape USB-C socket screwed to the panel, with a 10 cm fly-lead ending in a
  USB-C plug. The plug goes into the bench's through-hole GCT USB4085-GF-A, which stays on the controls board with its
  KiCad footprint `Connector_USB:USB_C_Receptacle_GCT_USB4085`. `PANEL_FEEDTHROUGHS` in
  `circuits/h7-seed-stack/panel-parts.ts` records it.
- Source: Neutrik NAUSBC-5G data sheet (no revision printed; its page date is the date it was generated for download),
  https://www.neutrik.com/en/product/nausbc-5g.pdf:
  - p. 1: D-shape panel mount, front or rear; integrated fly-lead patch cable; FL10 is 10 cm, female to male;
  - p. 2: 5 A per contact, 20 V, USB 3.2 Gen 1x1.
  Neutrik 2D drawing 20006447 (approved 16.04.2025): flange 26 x 31; body 29.4 behind the flange; panel cut-out (rear
  side) at least 24 across, with two screw holes of at least 3.2, 19 x 24 apart.
- The circuit is unchanged. The USB4085 keeps every net the bench model gives it: D+, D-, CC1, CC2 with their pull-downs,
  VBUS, shield and GND. The bulkhead is a cable assembly, not a circuit part. The test holds the stack canonically equal to
  the bench rig less its junctions for every fit. It also holds the USB4085 in the stack identical to the bench's, its
  footprint through-hole.
- How the bulkhead carries the nets, which the ruling asks for exactly: the data sheet and the drawing do NOT state it.
  Neither says how CC1, CC2 (VCONN) or SBU pass between the panel socket and the plug, nor whether the lead is e-marked.
  - What is known: D+ and D- reach the USB4085 in either orientation, because the receptacle has both rows. VBUS and GND
    are carried (5 A per contact).
  - The CC pull-downs stay on the board, in the model. The lead adds none and moves none.
  - If the lead carries only one CC line, a host sees the pull-down in some plug orientations and not in others.
  - The check: plug the lead into the board, then measure from the panel socket's A5 and B5 contacts to ground, in both
    orientations of the lead's plug. Each should read the board's pull-down. Then plug a host in both ways.
  - The panel is not grounded through this part, because its shell is polyamide.
- Differs from the pedal: the pedal's USB-C receptacle (USB_C_RECEPTACLE, no MPN) sits at the board edge in the enclosure
  wall. Here the receptacle is the bench's, on the controls board, and the panel holds a socket on a 10 cm lead.
- Superseded and deleted: the first choice, GCT USB4115-03-C, a vertical receptacle with SMT tails.

Control-position buttons: TC-6610-17-100G to NKK MB2011SS1G03

- Chosen: NKK MB2011SS1G03, a bushing-mount miniature pushbutton: SPDT ON-(ON) momentary, S plunger for a screw-on cap,
  S1 1/4-40 threaded bushing with two hex nuts, G gold contacts, 03 straight PC terminals. Source: NKK Series MB2000
  catalogue (dated 05/07/21), C74 (ordering), C75 (2 is common; 2-3 at rest, 2-1 pressed), C76 (bushing S1, panel up to
  3.9 with the standard hardware, cut-out 6.5), C77 (03 terminals single pole: 3, 2, 1 in line at 4.7, holes 1.8), C78
  (body 7.9 x 13.0, case 21.0 behind the bushing's 8.5). The cap is ordered apart (C77, AT413 or AT407).
- Footprint: `h7_seed_stack:SW_NKK_MB2011_StraightPC`, drawn from C77 and C78, origin on terminal 2 (the body's centre
  line). Symbol `Switch:SW_SPDT` (plan 2 decision 11, below); the bench draws `Switch:SW_Push`.
- Pins: the model's 1 to terminal 2 (common), 2 to terminal 1 (pressed), and an added pin 3 to terminal 3 (closed at
  rest), NC in every fit. The footprint's pads are NKK's terminal numbers, which are `SW_SPDT`'s pin numbers.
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

- Already rear-mount, with a threaded bushing and a nut. Source: Bourns PTV09 Series REV. 01/25 (sha256
  411cdb6a...28558, the same bytes as the owner's copy cited in CR-SEED-POT-PTV09):
  - p. 3: PTV09A-6, horizontal/rear mount w/metal threaded bushing (M9 x 0.75, 5.0 of thread, 8.4 from the rear plane
    to the front face);
  - p. 3, Mounting Hardware drawing: hex nut 11.0 across the flats and 2.0 thick; washer 15.0 OD and 0.4 thick;
  - p. 1, Hardware: one flat washer and one hex nut are supplied with the bushing version.
  Its pins go into a board parallel to the panel.
- Footprint: `h7_seed_stack:Potentiometer_Bourns_PTV09A-6_Single_Vertical`, a byte-for-byte copy of the box version's
  footprint (`COPIED_FOOTPRINTS` in `circuits/h7-seed-stack/footprints.ts`, sha256 99e786f5...c8ab, copied from
  `circuits/h7-seed-prototype/footprints.pretty/` as of 1b41307e). Controller ruling, Task 2 review fix round 1: the
  stack reads no box-version library. A test holds the copy to its hash. The open axis-boss question (CR-SEED-POT-PTV09)
  comes with it.
- Pads: ccw 1, wiper 2, cw 3 (`POTENTIOMETER_PIN_NUMBERS`, CR-PEDAL-KINDS). The two lug slots `MP` are on no net.
  `MECHANICAL_PADS` (`lib/kicad/footprint-pads.ts`) names them for this fpid as for the box version's: plan 2 Task 1 added
  the entry when it first ran the PCB adapter over the stack's parts (`tests/circuits/h7-seed-stack-symbol-pads.test.ts`),
  and `tests/kicad/footprint-pads.test.ts` pins the table.
- The stack gives the pots this footprint and pad map (`applyKeptForms`), and gives the lamps `LED_THT:LED_D5.0mm` with
  cathode 1, anode 2 (KiCad's `Device:LED` is K 1, A 2, read on disk). A test holds every component of the stack to a
  footprint that resolves on disk, for all 64 fits, from no box-version library.

Kept: the lamps, WP7113ID

- A 5 mm lamp through a 5 mm panel hole on straight leads. Kingbright DSAF0012 rev V.14A (01/08/2026), p. 1: 5 mm lens,
  5.9 flange, 8.6 tall, leads 27 min at 2.54; p. 3: keep 3 mm between the lens base and any lead bend. No nut; its leg
  length sets its depth. It is the pedal's part. Footprint `LED_THT:LED_D5.0mm`, as the bench.

Plan 2 decisions on how the panel parts are drawn (decisions 7, 8 and 11 of
docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics.md, Task 1)

Who: the plan's decisions, which the owner may reverse.

- Decision 7, the jack sleeve-normal pin (SN) is dropped from the ACJS-MV-5. What: `STACK_REPRESENTATION_CHANGES`
  (`circuits/h7-seed-stack/panel-parts.ts`) names it, and `applySubstitutions` removes it, refusing to drop a pin on a
  net. Why: the part has no such contact, the pin is on no net in every fit, and `Connector_Audio:AudioJack3_SwitchTR`
  has no SN pin, so copperhead refuses a page that carries it. Cost if wrong: none to the circuit, since the pin was
  unconnected; the stack's equivalence test names the change and holds the bench's pin NC in every fit.
- Decision 8, pad names follow the symbol. What: the ACJS-MV-5 and ACJS-MV35-3 footprints' pads are renamed to their
  symbols' pin numbers (S, TN, T, R, RN; and S, T, R), at the same catalogue positions, and their `pads` maps become the
  identity. The MB2011 footprint is unchanged: its pads already carry NKK's terminal numbers, which are `SW_SPDT`'s pin
  numbers. A substitution's `pads` is then model pin to symbol pin number, which is also the footprint pad. Why: a board
  made from a page's netlist matches symbol pin numbers to pad names, as the bench's SJ1-3523N does. Cost if wrong: a
  board would find no pad for a pin; `tests/circuits/h7-seed-stack-symbol-pads.test.ts` holds every symbol pin to a model
  pin, every model pin's number to a symbol pin and a footprint pad, and every numbered footprint pad not in
  `MECHANICAL_PADS` to a model pin, and runs the PCB adapter (`tools/pcb/model-board.ts`) over every such part.
- Decision 11, the MB2011 is drawn as a changeover switch, `Switch:SW_SPDT`, its rest terminal an unconnected pin. What:
  both MB2011 substitutions (control buttons and footswitches) carry `SW_SPDT` and `pads` 1 to 2, 2 to 1, 3 to 3, and
  `applySubstitutions` adds model pin 3, NC. Why: the button has three electrical terminals (NKK C75: 2 common, 2-3 at
  rest, 2-1 pressed) and its footprint three pads; `SW_Push` has two pins, so pad 3 would be reached by no model pin,
  which the PCB adapter refuses, rightly, since the rest terminal is a real contact and not a mounting lug. `SW_SPDT`
  (read on disk: A pin 1, B pin 2, C pin 3) numbers its pins as NKK numbers the terminals. Cost if wrong: none to the
  circuit, since the pin is NC; the equivalence test names the change and holds the pin NC in every fit.

OPEN for the controls-board layout: the parts' depths behind the panel differ

Each part mounts on a board parallel to the panel, but not all at one spacing. From the pages above: the 1/4 in jack's
body is 24 long; the button's case is 21.0 behind its bushing; the DC jack is 13.00 long with 9.00 of thread
and 4.90 terminals (PJ-011A p. 2); the pot's front face is 8.4 above its rear plane, with 5.0 of thread. The buttons
(two nuts on an 8.5 bushing) and the lamps (27 leads) can be set back. The jacks, pots and DC jack cannot. The USB-C
bulkhead is on a 10 cm lead, so it sets no board depth, but its body is 29.4 deep behind the panel. One board-to-panel distance therefore cannot seat them all. The way to meet it (spacers,
standoff heights, a second board, or other parts chosen for depth) is the layout's decision, made with these figures. A
part may be re-chosen for depth then, recorded here as an amendment to this entry.

CR-STACK-BUS

What: the bus header, its pinout, each bus net's class and each supply and ground net's current, in one file,
`circuits/h7-seed-stack/bus.ts` (plan 1 Task 5). `tools/stack/bus-rules.ts` checks a pinout against the spec's rules;
`tests/circuits/h7-seed-stack-bus.test.ts` holds the bus file to them for every control fit, holds each part's column
count at the least the rules allow (four reserved spares on the digital part), and runs review issue 41's three
controls and a negative control for each G360 rule.

**Amended 2026-12-17 for G360 (the bus split by function), and again after the round 2 review.** The first version had
one 2 x 39 field cut into ESQ-120 + ESQ-119 at column 20 only because ESQ stops at 36 per row, which put USB, CC, VBUS,
the shield and the expression nets on the audio socket. The passages below that described it are corrected in place,
and the calls G360 needed are under "The split by function (G360)". G349's approval and G350 do not hold for the new
pinout; it goes to the owner as a drawing (`docs/h7-seed-stack/bus-pinout/pinout.png`).

**Approved by the owner, 2026-12-17 (G360's last paragraph), verbatim: *"approved"*,** on pinout.png sha256
28d0e43f4bb4e9c8e8616151d9d044e6b8e92272eac8be819d299a45795154a8 and pinout.svg sha256
a9e2941b5bce844d3addd03519c6263e4112ca920c9a1d99eec20da91b142f50, drawn at 3915e0b0, including pin 1 and VMID_PROTO
having ground on one side only. A change to `bus.ts` that moves a pin goes back to him as a drawing.

Who: the implementer, under the spec's section "The bus" (approach A, the owner's pick) and the plan's pinout rules. The
owner may override any choice.

Why, and what was read where:

- The header. Samtec ESQ, an elevated socket whose square tail passes through the board, so each board plugs into the one
  in front and takes the one behind. Source: Samtec sheet F-212, "ESW, ESQ SERIES ELEVATED SOCKET", one page (the copy
  read is https://www.farnell.com/datasheets/1596098.pdf; Samtec's own site and Arrow's copy of the newer sheet refused
  or timed out). It gives 2.54 mm pitch, row option -D double row, 01 thru 36 pins per row, and lists lead style -14 as
  the "PC/104 J1/P1 'Stackthrough' Connectors" part (ESQ-132-14-G-D). Its current rating table gives, with six positions
  (2 x 3) powered, 6.9 A at 20 C down to 3.5 A at 95 C ambient; the 95 C row is the figure used.
- Two parts, split by function (G360): J38, ESQ-114-14-G-D (2 x 14), the audio socket, and J39, ESQ-132-14-G-D
  (2 x 32), the digital socket (`BUS_HEADER_PARTS`). Each is the least column count the rules allow for its contents
  (the test computes both), and each is within F-212's 36 per row. Bus pins are numbered across the parts, J38's 1-28
  first and J39's 29-92 after, each part numbering its own pins from 1 (`busPinPlacement`). **The gap between the parts
  is not adjacency:** `neighbourPins` stops at the part, so every rule that needs a neighbour (a ground beside an audio
  or USB data pin, no switching beside audio) finds it on the pin's own part or not at all.
  - **Unconfirmed: whether ESQ is sold at 14 positions per row in the -14 lead style.** F-212 names ESQ-132-14-G-D
    itself as its PC/104 example, so 32 is attested by the sheet; 14 is not. F-212 lists 01 thru 36,
    and (as the round 2 reviewer quotes it; not re-read by this writer) "Some lengths, styles and options are
    non-standard, non-returnable". Cost if wrong: a part of the next stocked length with its end pins reserved, or a
    re-sized pinout; the footprints and every drawn page change either way.
  - **End to end the two sockets span about 119.9 mm, wider than the 108 mm module board** (F-226 body lengths 36.07
    and 81.79 at `partSpacingColumns`' 2.03 mm gap, `layout/anchors.ts`; the drawing computes it). Their poses on the
    boards are redone after this pinout's verdict. The facing-end reading below assumes the sockets sit in line or face
    each other; a pose that sets them side by side or stacked would need the ordering re-read.
- Supply currents. From `circuits/h7-seed-bench/supplies.ts`: VA_PROTO is `railVaBudget().totalA`; V_COIL, V_LED,
  V_MIDI and 3V3_PU are `rail3v3Loads()` grouped by the 0 ohm link each load sits behind (`BRANCH_OF_3V3_LOAD`), each at
  its faulted figure, and the test holds the four to `rail3v3Budget().faultedA` so no load is dropped or counted twice.
  VIN_MOD (the Seed's supply) has no stated current there; it is bounded by its series diode's rating (`SCHOTTKY.ratedA`,
  the 1N5819 power_d_mod), above which `schottkyVf` refuses. power_VIN_JACK is that bound plus `vin9vCurrent` at the
  lowest S-1 adapter voltage. GND carries the same current as power_VIN_JACK: every supplied current enters at the jack
  and returns on GND.
- VREF_A is a deviation from the brief's "currents from supplies.ts": supplies.ts states nothing for it. It is the
  Seed's pin 21 reference, which powers the expression op-amp and the pot tops, so it is a supply. Its figure is the
  contract's transient limit, `VREF_A_LIMITS.maxTransientA` in `circuits/h7-seed-bench/pin21.ts` (module-interface.json),
  which the bench's own budget test holds every load on pin 21 under. At this header's rating any figure in that range
  needs the two-pin minimum only. The controller may rule otherwise.

Classes that are not obvious, with the reason:

- VMID_PROTO, audio. It is the bias every audio stage's signal rides on (the level stages' non-inverting inputs and
  the bias resistors), so noise on it is noise in the audio. It gets a ground beside it and no switching line.
- VREF_A, supply (above). It is a DC reference, but it feeds an op-amp's supply pin, and the rules size supplies.
- io_VBUS, io_USB_CC1, io_USB_CC2, io_USB_SHIELD, switching. The brief puts USB with switching. VBUS from a host carries
  the host's supply noise; CC can carry USB-PD signalling from a PD-capable source even to a sink that only has Rd
  resistors; the shield carries what the cable picks up. All four kept away from audio.
- USB_VBUS_SENSE, slow. It is VBUS divided and filtered by a 100 nF capacitor at the Seed pin (io_c_vbus_sense), read
  as a level.
- FSW1, FSW2, slow. Footswitch inputs through a series resistor with a pull-up: they change at a person's pace. A
  contact's bounce makes fast edges, but only at a press, when the bypass relays switch anyway.
- EXP_I2C_SCL, EXP_I2C_SDA, switching: an I2C clock and data. SPARE1 to SPARE5, switching: spare Seed GPIO taken to a
  header, whose use is not known, so the noisy case is assumed.
- The jack-side nets (bypass_IN_TIP_*, bypass_OUT_JACK_*), the relay-to-stage nets (FX_IN_*, FX_OUT_*) and the Seed's
  audio nets are audio; the expression jack nets (io_EXP_*), EXPR_TIP, EXPR_DETECT, HW_REV and POS1 to POS6 are slow;
  RELAY_EN, LED1, LED2, the MIDI nets and the USB data are switching.

The USB pair rule recognises a data net by its name ending in `_DP` or `_DM`; the bus test holds that it finds exactly
the two pairs on this bus (the Seed's USB_DP/USB_DM and the receptacle's io_USB_C_DP/io_USB_C_DM).

The split by function (G360), each call with its reason and its cost if wrong:

- **The audio part carries only audio-class nets, `AUDIO_SUPPLIES` and ground.** `busRuleViolations` refuses anything
  else on a part marked `audio`, naming the net and its class. `AUDIO_SUPPLIES` is VA_PROTO (the op-amps' supply) and
  VMID_PROTO. Cost if wrong: a net the owner counts as audio supply is refused there, and moves by one edit.
- **VMID_PROTO is an audio supply for placement and audio by class.** It is the bias every audio stage rides on, so it
  keeps the audio rule's ground beside it and its no-switching neighbour, and the ordering puts it in the near group
  with VA_PROTO, toward the digital socket, the end G360's reading gives the audio supplies.
- **VREF_A moved to the digital socket** (controller's ruling, round 2 review S2). Nothing in the repository says it
  supplies audio. Its loads are the pot tops, the expression op-amp, EXPR_DETECT and the HW_REV divider
  (`docs/h7-seed-stack/bus-pinout/descriptions.ts`, from the model), all of which meet the digital socket's slow nets.
  It sits in J39's column 1, the end facing J38, beside the POS nets it feeds. That let J38 shrink from 11 columns to
  10. Cost if wrong: if an audio stage is found to load VREF_A, it moves back and J38 grows a column.
- **The switched-current supplies are ordered with the switching nets.** V_COIL, V_LED and V_MIDI keep the supply class
  (the drawing colours by class) and are named in `SWITCHED_CURRENT_SUPPLIES`; the ordering rule puts them in the far
  group (`switchedSupplies`). The audio-part rule keeps them off J38, and adjacency stops at the part, so none can sit
  beside an audio pin. The earlier `netsBesideAudio` guard, which held them off audio pins on the one-field header,
  could no longer catch anything that rule did not, and is deleted.
- **The reserved spares are on the digital part**, after the switching nets and before the USB block, which takes the
  far end (below). A spare's future net is unknown, so the audio-part
  rule refuses one on J38. Cost if wrong: a future audio net needs J38 to grow a column.
- **The facing ends.** The owner, G360's addendum: *"put the switching pins and the audio pins to the end of their
  respective rows. that will allow maximum separation"*. Reading used, stated on the drawing for the owner to correct:
  J38's last column faces J39 and J39's column 1 faces J38 (`facingEnd` in `bus.ts`). On J38 every audio signal is
  more columns from the facing end than every audio supply; on J39 every switching or switched-current pin is farther
  than every slow or other supply pin. Ground and reserved pins are in neither group. The sockets' poses on the boards
  are not fixed yet; a layout orients each with its facing end toward the other. Cost if wrong: the order reverses or
  the groups move, one edit in `bus.ts` and a new drawing.
- **J38 is signal/ground pairs: the owner's option A.** The owner, G360's last paragraph: *"also, shouldn't we pair
  audio pins with ground pins?"*. Offered option A (each audio signal's pin across the row is its own ground; along the
  row a signal beside the other channel of the same stage, never an input beside an output; about 2 x 14), option B (a
  checkerboard) or isolation on both at about twice the length, with A recommended, he answered *"your
  recommendation"*. Two rules hold it, each with negative controls: every audio-class pin's pair across the row is
  ground, and no audio input is beside an audio output along its row (`audioDirection`; an audio net with no direction
  refuses). J38 is 2 x 14, the size A was offered at.
  - **Inputs on the odd row, outputs on the even (round 5, the reviewer's arrangement).** Columns 1-6 are [input, GND],
    columns 7-12 [GND, output], column 13 [GND, VMID_PROTO], column 14, the facing end, [VA_PROTO, VA_PROTO]. Along
    each row inputs meet inputs, outputs meet outputs, grounds meet grounds, so no separating column is needed; the
    round 4 pinout's ground column 7 is gone and the bus test's least-size formula no longer adds two pins for it. In pin
    order, a ribbon's conductor order, J38 reads signal, ground, signal, ground ... SEED_AUDIO_IN_R 11, GND 12, GND 13,
    SEED_AUDIO_OUT_L 14 ... bypass_OUT_JACK_R 24, GND 25, VMID_PROTO 26, VA_PROTO 27, VA_PROTO 28: every signal has
    ground on both sides, but pin 1, the edge conductor, with ground on its only side.
  - **VMID_PROTO's neighbours: accepted by the controller's ruling (round 5).** VMID_PROTO's ground is across the row,
    but along the even row it sits beside bypass_OUT_JACK_R (pin 24), and on a ribbon beside VA_PROTO (pin 27). VMID is
    a decoupled DC bias, so both were accepted. Cost: noise on VA_PROTO couples onto VMID_PROTO over the ribbon, and an
    output jack's signal onto VMID along the row, each before VMID's decoupling at the board that uses it; if the first
    stack's noise measurement shows either, VMID_PROTO and a ground column trade places, J38 grows to 2 x 15.
  - **Input and output are read relative to the Seed: the controller's ruling (round 5).** In signal order: input
    jack, bypass relay, input buffer, Seed, output stage, bypass relay, output jack. An input is a net on the way into
    the Seed (bypass_IN_TIP_*, FX_IN_*, SEED_AUDIO_IN_*); an output a net on the way out (SEED_AUDIO_OUT_*, FX_OUT_*,
    bypass_OUT_JACK_*); VMID_PROTO is a bias, neither (`AUDIO_DIRECTION` in `bus.ts`). A Seed output beside a Seed input
    closes a loop through the Seed's processing, which can carry gain; the rule refuses it. On one side of the Seed, a
    stage's input sits beside its own output only on the opposite channel, which is crosstalk between channels, not a
    loop. The controller's ruling called those stages unity-gain; read against the model, the relays are, but the
    output stage is not: `circuits/h7-seed-bench/blocks/audio-out.ts` has the Seed level stage at -1.80 to -2.80
    before its unity follower, and the input buffer's level stage (`blocks/audio-in.ts`) is -0.682 to -1.136. The
    pairs are forward paths whatever their gain, so the ruling's conclusion stands; its "unity-gain" premise is
    corrected here and the drawing says "a relay or a level stage".
  - **Every along-row adjacency on J38 (bus pins).** Odd row: bypass_IN_TIP_L 1 / bypass_IN_TIP_R 3; bypass_IN_TIP_R 3
    / FX_IN_L 5 (the relay); FX_IN_L 5 / FX_IN_R 7; FX_IN_R 7 / SEED_AUDIO_IN_L 9 (the input buffer); SEED_AUDIO_IN_L 9
    / SEED_AUDIO_IN_R 11; SEED_AUDIO_IN_R 11 / GND 13; GND 25 / VA_PROTO 27; the rest grounds. Even row: GND 12 /
    SEED_AUDIO_OUT_L 14; SEED_AUDIO_OUT_L 14 / SEED_AUDIO_OUT_R 16; SEED_AUDIO_OUT_R 16 / FX_OUT_L 18 (the output
    stage); FX_OUT_L 18 / FX_OUT_R 20; FX_OUT_R 20 / bypass_OUT_JACK_L 22 (the relay); bypass_OUT_JACK_L 22 /
    bypass_OUT_JACK_R 24; bypass_OUT_JACK_R 24 / VMID_PROTO 26; VMID_PROTO 26 / VA_PROTO 28; the rest grounds.
  - **This supersedes the interleaved grounds of the first split pinout and round 4's separating column.**
- **The USB block on J39: a ground on both sides of each pair.** The owner, at the split pinout's verdict (G360's last
  paragraph), asked *"is it accepted industry practice to pair different high frequency lines next to each other?"*;
  told that each pair had ground on one side only (V_COIL beside the Seed's pair, the CC lines beside the panel
  socket's) where the usual connector pattern is ground, signal, signal, ground, he answered *"yes"* to a ground on both
  sides. `busRuleViolations` now refuses any neighbour of a USB data pin that is not its partner or ground (a reserved
  pin included), naming both pins. The block is J39's columns 28-32 (bus pins 83-92): GND/GND, io_USB_C_DP/io_USB_C_DM,
  GND/GND, USB_DP/USB_DM, GND/GND. Each pair is across one column with a full ground column on each side. **Round 5
  (the controller's ruling): the part's end is not a ground**, so the rule also refuses a USB data pin in its part's
  first or last column (negative controls in both test files), and the outer GND/GND column after the Seed's pair makes
  J39 2 x 32. The two pairs take six grounds, the least the rule allows (the bus test computes it). On a ribbon, too,
  every data conductor has only its partner or ground beside it, and the pairs do not interleave.
- **Ground count.** The rule sizes GND by its current over the whole header, as before: GND is one net, joined on
  every board, so no per-part count is held. J38 carries fourteen grounds (twelve across from the signals, one across from VMID_PROTO, one beside it in column
  13) and J39 seven (six in the USB block, one beside USB_VBUS_SENSE).

Cost if wrong (the classes and currents): a mis-classed net could sit beside an audio line and couple noise into it on
the built stack; a current taken low could leave a rail on too few pins. Both are found by measuring the first stack's noise floor and rail drop
at the header, and either is fixed by moving pins in `bus.ts`, which every board reads.

Open: F-212's current table is headed "ESW mated with TSW". ESQ is the same series' square-tail type, and the sheet
states no separate figure for ESQ mated with ESQ, the stacking case; the newer sheet (F-226) could not be fetched. The
per-pin figure should be confirmed against Samtec's current sheet before the boards are laid out. (This note once said
a sheet offering more than 36 per row would let one part replace the two; G360 splits the header by function, so it
stays two parts whatever the row limit.)

CR-STACK-BUS, header footprints and open nets (plan 1 Task 6)
- Each board's header is two connector components, `bus_<board>_1` and `bus_<board>_2`, one per Samtec part (ESQ-114, the
  audio socket J38, and ESQ-132, the digital socket J39; G360), numbered in each part's own pins through `busPinPlacement` in `circuits/h7-seed-stack/bus.ts`. The extender
  carries the same two at each end.
- Footprint substitution: KiCad ships no Samtec ESQ stackthrough footprint, so the parts use
  `Connector_PinSocket_2.54mm:PinSocket_2x14_P2.54mm_Vertical` and `...PinSocket_2x32_P2.54mm_Vertical` (both checked on
  disk in KiCad 10.0.9's library, with the symbols `Connector_Generic:Conn_02x14_Odd_Even` and `Conn_02x32_Odd_Even`;
  they replaced the 2x20 and 2x19 of the first pinout, and the 2x15 and 2x31 of round 4). They stand for
  the ESQ pad field only (pad count, 2.54 mm pitch, numbering), not its body or leads. The layout plan must confirm the ESQ
  hole size against Samtec's drawing before any board is drawn on it.
- Single-pin nets: USB_EN_N, CODEC_DOUT, CODEC_DIN, CODEC_LRCK and CODEC_BCK have one pin in the bench rig already (on the
  Seed sockets) and in every fit; panel_POS1_BTN to panel_POS6_BTN have one pin in the fits where that position takes the
  pot. The model refuses a floating net, so a board that holds one declares it a port (`danglingNets`,
  `circuits/h7-seed-stack/boards.ts`). `integration/circuits/h7-seed-stack-boards.test.ts` pins the set exactly.

CR-STACK-BUS, the extender and parked observations (final review of plan 1)
- Open: the spec's bus extender is a short ribbon. On a ribbon, conductor k lies beside k-1 and k+1, which the pinout
  rules do not check (they model the board header: n-2, n+2 and the pair across). Under ribbon adjacency most audio
  conductors have no ground conductor beside them, and the two USB pairs interleave, so neither pair is on adjacent
  conductors. The pinout was laid out, checked and approved (G349) under header adjacency only. Settling it means either
  a ribbon-adjacency rule and a re-pin, which moves pins and needs the owner's verdict on a new drawing, or an extender
  that is not a ribbon (for example a rigid board with ground traces between). The owner decided to leave the bus as it
  is (G350), so the pinout does not move: the extender's form is what settles this, in the plan that builds it. The
  first stack's noise measurement should be taken with and without the extender.
  - **Resolved for the split pinout (G360), checked in pin order against `bus.ts`.** Audio: every audio signal
    conductor on J38 has ground on both sides (option A), but pin 1, the edge conductor, with ground on its only side;
    VMID_PROTO (26) has ground on one side and VA_PROTO (27) on the other, accepted by the controller's ruling above.
    USB: on J39 each data conductor has only its partner or ground beside it, both pairs read ground, signal, signal,
    ground, and the pairs do not interleave. G350's "leave the
    bus as-is" no longer holds (G360). Not checked by a rule: the bus rules still model header adjacency, so a re-pin
    that broke the ribbon order would not be refused; the noise measurement with and without the extender stands.
- Ruling: the extender passes reserved positions through. A ribbon carries every conductor and nothing drives the
  reserved ones; each position is its own net `bus_pin_<n>` (`busExtender` in `circuits/h7-seed-stack/boards.ts`).
- Parked: an input beside an output. **Now empty.** Under the old pinout SEED_AUDIO_IN_L sat beside SEED_AUDIO_OUT_L,
  and SEED_AUDIO_OUT_R beside FX_OUT_R; the first split pinout had five opposite-channel pairs. Under option A no Seed
  input is beside a Seed output, and a rule refuses one. What remains along J38's rows is four same-side pairs, a
  stage's input beside its own output on the opposite channel: bypass_IN_TIP_R 3 / FX_IN_L 5 and FX_OUT_R 20 /
  bypass_OUT_JACK_L 22 across a relay, FX_IN_R 7 / SEED_AUDIO_IN_L 9 and SEED_AUDIO_OUT_R 16 / FX_OUT_L 18 across a
  level stage (the drawing lists them, from `bus.ts`); note those, and VMID_PROTO beside bypass_OUT_JACK_R, at the
  first noise measurement if crosstalk shows.
- Carried to the rig plan: "no board restates the pinout" becomes checkable once the rig reads `bus.ts`; the rig plan
  must check it (a test that the rig's pin map comes from `bus.ts`).
- Switched-current supplies: V_COIL, V_LED and V_MIDI stay in the supply class (the drawing colours by class) and are
  held away from audio pins by the split (G360): the audio-part rule keeps them off the audio socket, and the ordering
  rule puts them in the digital socket's far group with the switching nets (`SWITCHED_CURRENT_SUPPLIES`).

CR-STACK-ROOT-BUS-PASS-THROUGH-ERC (plan 2 Task 4)

Label: drafted by the plan 2 Task 4 implementer and adopted by the plan 2 controller (the plan's ledger ruling, Task 4),
as the pedal's CR-PEDAL-ROOT-MIDI-PIN4-ERC was (`docs/h7-platform/decisions.md`), on one condition: each allowance names
its net and its board, never a class of nets. The condition is held by a test, not by review:
`tests/circuits/h7-seed-stack-allowances.ts`, run for every drafted stack board by `tests/circuits/h7-seed-stack-drafted.ts`,
derives the board's pass-through bus nets (a) and (b) below from its drawing network and requires the board's allowances
under this ruling to be exactly those nets, one each, with controls that an allowance outside the set and a missing one
are both refused.

What was measured: on each stack board's assembled root, `kicad-cli sch erc` (10.0.5), every sheet, reported
`label_dangling` errors on `/` and on no other sheet, one per root stub label of a bus net that (a) is bound to the
bus block's port alone on that board and (b) has two or more header pins on the bus page. On the seed board: 3V3_PU,
VA_PROTO, V_COIL, V_LED, V_MIDI and power_VIN_JACK (each two pins of J38 or J39); the one-pin bus nets bound to the bus
block alone were reported as `isolated_pin_label` warnings. This is the condition CR-PEDAL-ROOT-MIDI-PIN4-ERC diagnosed
and measured: kicad-cli reports a root stub label that meets no other sheet as `label_dangling` when its net has two or
more pins, and as `isolated_pin_label` when it has one. Task 3's one-block-root runs showed the same nine nets
(`erc_sheets.py` admits a one-block root's stub labels by its own rule).

Decides: each such net is one ROOT LABEL allowance (`RootLabelAllowance`, `draughting/pages/erc-allowances.ts`) in the
board's `repair/tools/erc-allowances.ts`, sheet `/`, type `label_dangling`, keyed in the root's `.kicad_pro` by
`kicad-pro.ts`. The shared model check (`rootLabelProblems`, `draughting/pages/erc-allowances.ts`) holds each only to a
board port bound to exactly one block, which a net bound to the board's own block alone would also pass; it does not
check that the block is `bus`, that the net is a bus net, or the pin count. Conditions (a) and (b) are held by the stack
test named in the label above. Each entry says why
the net reaches only the header on that board: every board carries all 61 bus nets (plan 2 decision 1; the bus is
`circuits/h7-seed-stack/bus.ts`, approved G349 and kept G350), so a supply or signal another board makes or uses passes
through this board's header and reaches no part of its own.

Why: the error is the drawing's statement that the net leaves the board at the header, which is the circuit. Drawing a
stand-in or dropping the root stub would put on the page something the model does not have, or change
`assemble-root.ts`'s fixed rule for one class of net (the pedal ruling's alternatives (1) and (2), measured there: each
trades the error for another error, or for a dangling wire and a renamed net).

Cost if wrong: the allowances and their exclusions on each board are removed, and the pass-through nets need another
treatment on every board (Tasks 4-8).

CR-STACK-ROOT-FLAG-RULE-3 (plan 2 Task 7)

Label: controller ruling (the owner may override), plan 2 Task 7 fix round 1, after the task review (Important 1).

What was measured: on the io board's root (`tools/draught/root-arrangement.ts`: two sheets, io and bus, each with one
west edge, pins in port-name order), the three nets the io board's `pwr-flag-homes.ts` homes on the root (GND, VREF_A,
V_MIDI: U17's, U18's and U19's supply pins are power inputs and no pin on the board is a power output) are each a middle
pin of both edges. Rule 1 (CR-MODULE-ROOT-FITS-LETTER, a flag at an edge's top or bottom pin) seats none; rule 2
(CR-PEDAL-ROOT-FLAG-EDGE-SLOT, the slot above an edge's top pin) has two slots and seats GND (io's) and VREF_A (bus's), in
name order. `draughting/pages/root-flags.ts` then refused, reproduced with V_MIDI homed on the root: "root-flags.ts: no
stub label of V_MIDI is the top or bottom pin of its sheet edge, and every edge carrying V_MIDI already has a flag at its
top pin or in its slot above it, so a PWR_FLAG on any of them would be drawn onto another stub's label or flag. A rule for
this case is not written; add one here rather than place the flag where it collides." The task first homed V_MIDI on
the io page instead, citing CR-MODULE-PWR-FLAGS as allowing it; that ruling says the reverse (every shared net's flag
but GND's on the root, and a block page carries no flag on a shared net whose flag lives elsewhere).

Decides: `root-flags.ts` gains a third rule, rule 2's mirror, applied only to a net rule 2 cannot seat: its flag stands,
rotation 180, on a LOCAL label of its net of its own, at the slot one `ROOT_PIN_PITCH_MIL` below the edge's bottom pin
(level with the box's bottom edge when the edge is the box's taller one), in the stub labels' column, written with the
stubs' rotation. The edge is the net's first stub's (blocks order, west before east) whose bottom pin carries no rule-1
flag and whose below-slot no other rule-3 flag has taken; the same label-collision and `slotObstruction` checks as rule
2. When no edge qualifies it still refuses, naming the net. On the io board V_MIDI's flag is at (3800, 3900) mil, below
io's bottom pin. The io table homes all three flags on the root.

Measured on the change: every committed board's root flag op-list, regenerated by `root-flags.ts` before and after
(eleven boards with a `repair/root/02-pwr-flags.json`), is byte-identical to its committed copy but the io board's, whose
table changed; rule 3 is reached only where the tool threw before. `tests/draught/root-flags-rule-three.test.ts` holds the
io placement and a refusal when both edges' below-slots are taken; `tests/draught/root-flags-edge-slot.test.ts`'s control,
which refused VIN_A on the pedal with FX_IN_R and FX_OUT_R homed on the root for the test, now finds VIN_A seated below
entry's bottom pin.

Why: the refusal's own text asks for a rule rather than a flag placed where it collides; the root rule keeps every shared
net's flag on the root, as CR-MODULE-PWR-FLAGS decides; and below the bottom pin lies only the box's lower margin, as
above the top pin lies only the sheet-name margin.

Cost if wrong: V_MIDI's flag moves (to wherever the owner rules), the io root is redrawn, and `root-flags.ts` loses rule
3; no other board's root carries a rule-3 flag.

Schematics (plan 2: the per-board schematics)

The seven boards' schematics are drawn, one project per board under `drafted/h7-seed-stack/h7-seed-stack-<board>/`, each
board's `RECORD.md` and `repair/replay.sh` holding the detail. The plan is
`docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics.md`. The decisions below are the plan's, which the owner
may reverse; the owner's verdicts on the pages are in `docs/schematic/verdicts.md` (h7-seed-stack section).

Decisions 1-11 of the plan, as ruled

1. Shape: a bus page per board, not the header on each block page. The audio_in, audio_out and seed intents are then the
   bench's, and the bus page is one drawing for all seven boards. A one-sheet board is not possible without a tool change,
   since copperhead refuses a net with one pin and most bus nets reach one header pin on any board. Where: the `bus`
   block (`BUS_BLOCK`, `circuits/h7-seed-stack/drawing/networks.ts`) and `drafted/h7-seed-stack/bus-page/`. The pass-through
   nets that result are CR-STACK-ROOT-BUS-PASS-THROUGH-ERC.
2. A fresh `make draw` per page, repaired by the bench's scripts copied and edited, not an edit of the bench's committed
   sheet bytes; a stack page is a new board's page. Where: each board's `repair/`, with `drafted/h7-seed-stack/tools/`.
3. Controls draws both fits at each control position (pot and button), with a note that exactly one is fitted
   (CR-PEDAL-POPULATION). Its network is the union of plan 1's `boardNetwork(fits, "controls")` over
   `CONTROL_FIT_COMBINATIONS`. Where: `circuits/h7-seed-stack/drawing/controls.ts`.
4. Controls has three pages: `panel`, `connectors` (the nine panel jacks and sockets moved from power, bypass and io), and
   `bus`.
5. Designators: the stack takes the bench's map, gives the moved panel parts back the box version's numbers (J3, J4-J7,
   RV5-RV10, SW1-SW8, J16-J18), and numbers the header parts J38 and J39 on every board (2 x 20 and 2 x 19 when ruled; since G360, J38 the audio socket at
   2 x 14 and J39 the digital socket at 2 x 32), so a part keeps
   its designator on every page it appears. Where: `circuits/h7-seed-stack/drawing/designators.ts`.
6. Header symbols: `Connector_Generic:Conn_02x20_Odd_Even` and `Conn_02x19_Odd_Even` when ruled; since G360
   `Conn_02x14_Odd_Even` and `Conn_02x32_Odd_Even`, pins numbered as the model numbers the
   header.
7. The jack sleeve-normal pin (SN) is dropped from the ACJS-MV-5. Ruled and placed in "Plan 2 decisions on how the panel
   parts are drawn" above; `STACK_REPRESENTATION_CHANGES` in `circuits/h7-seed-stack/panel-parts.ts`.
8. Pad names follow the symbol. Ruled above, same entry; held by `tests/circuits/h7-seed-stack-symbol-pads.test.ts`.
9. Port names are the full net names the model uses (`bypass_IN_TIP_L`, not `IN_TIP_L`).
10. An explicitly empty project symbol library list is accepted: `PROJECT_SYMBOL_LIBRARIES = []` is a valid export (no
    stack part uses a project library) and a module exporting neither name is still refused. Where: `draughting/pages/board.ts`
    and `tools/draught/draw-intent.ts`; `tests/draught/project-symbol-libraries.test.ts`.
11. The MB2011 is drawn as `Switch:SW_SPDT`, its rest terminal an unconnected pin. Ruled above, same entry as decisions 7
    and 8.

Each board's pages

Every board has a root sheet named for the project, its block pages, and a `bus` page; the root's `.kicad_sch` is
`h7-seed-stack-<board>.kicad_sch`. Block pages by board (each from that board's `RECORD.md`):

- controls: `panel.kicad_sch`, `connectors.kicad_sch`, `bus.kicad_sch`, root `h7-seed-stack-controls.kicad_sch`.
- power: `power.kicad_sch`, `bus.kicad_sch`, root `h7-seed-stack-power.kicad_sch`.
- bypass: `bypass.kicad_sch`, `bus.kicad_sch`, root `h7-seed-stack-bypass.kicad_sch`.
- audio_in: `audio_in.kicad_sch`, `bus.kicad_sch`, root `h7-seed-stack-audio-in.kicad_sch`.
- audio_out: `audio_out.kicad_sch`, `bus.kicad_sch`, root `h7-seed-stack-audio-out.kicad_sch`.
- io: `io.kicad_sch`, `bus.kicad_sch`, root `h7-seed-stack-io.kicad_sch`.
- seed: `seed.kicad_sch`, `bus.kicad_sch`, root `h7-seed-stack-seed.kicad_sch`.

What the owner's verdicts changed

Nothing. Every one of the twenty-two pages was shown and every verdict was an approval; none changed a page. One page
changed afterwards for the relay rename, below, and was approved again. Verdict words,
as `docs/schematic/verdicts.md` has them: *"approved"* on twenty pages, *"Approved"* on the bypass board's bus page, and
*"got it. Approved"* on the seed board's bus page. Two questions were asked, and neither changed a page:

- On the seed board's bus page the owner first asked *"why are 6 pairs of j39 carrying the same node?"*. The answer: every
  supply rail is on two pins per the approved bus spec rule, for contact redundancy and lower drop through stacked joints.
  His verdict then was *"got it. Approved"*.
- During the power board's review the owner asked *"do we have modules that have no components other than the bus?"*. It
  was answered (none: every board has a block page besides its bus page) and the question is not in `verdicts.md`; it
  changed no page. This question is relayed from the commit that drafted this section (`7f9396f0`); it was asked in a session on
  another machine and has not been checked against a transcript. The answer is checked: each board's directory holds a
  block page besides `bus.kicad_sch`.

The relay rename, after the verdicts (2026-12-14, owner decision G351 in `docs/known-gaps.md`). KiCad 10.0.9's libraries
renamed the G6K-2 relay, so its symbol and footprint were copied from 10.0.5 into `circuits/h7-platform/`, and the
bypass board's `bypass.kicad_sch` was redrawn with the relay's two names changed and nothing else (its replay reaches the
new sha256 `3f3511fe...`; the approved `f12267b5...` is the same sheet with the old names put back). The owner's verdict
on the redrawn page, 2026-12-15: *"all sheets approved"* (`docs/schematic/verdicts.md`, the relay rename entry). No other
stack page changed.

Plan 2's freeze, restated

The plan's guard, `git diff --quiet 1d87b315 HEAD -- circuits/h7-seed-bench drafted/h7-seed-bench circuits/h7-seed-prototype
drafted/h7-seed-prototype`, no longer exits 0. Two changes touched those paths:

- The relay rename, by the owner's exception (G351, 2026-12-14): *"yes"* to renaming the relay in the bench and
  box-version files and moving its symbol and footprint into the repository's own libraries. It forced the parts and
  heights tables, page sheets, renders and records, netlist fixtures, fp-lib-tables, model partitions, board files, and
  the bench's layout record and fab package (the latter two re-approved 2026-12-16).
- The test split (G352, 2026-12-15), which moved test files from `tests/` to `integration/`, so comments in the frozen
  files that cited a moved test were rewritten to its new path. The owner's exception did not name this; it is said here
  so it is not found later. Leaving the old paths would have left those comments pointing at files that no longer exist.

The restated guard is
`docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics-execution/freeze-check.sh`: it puts the relay's old names
and the tests' old paths back on both sides of each changed file, and fails if any file still differs other than the
relay change's own files, which it lists (library wiring, records, renders, the fab package, replay scripts). It exits 0
at this commit, and exits 1 when one listed file is taken off its list.

Three controller rulings made during execution

These were recorded only in a gitignored ledger; they are recorded here. Label for each: controller ruling (the owner may
override), plan 2.

- Bypass page caption (Task 6 follow-up). What: the stack's bypass block's caption is "Bypass relays", an override in
  `STACK_PAGE_GROUPS` (`circuits/h7-seed-stack/drawing/networks.ts`), held by
  `integration/circuits/h7-seed-stack-bypass.test.ts`. Why: the bench's caption, "Jacks and bypass relays", names the four audio
  junctions J23-J26, which on the stack are on the controls board (decision 4), so the bench's caption would misstate the
  page. Cost if wrong: a caption change and a redraw.
- The io page's notes (Task 7 follow-up). What: the bench's pin 11 line ("Contract pin 11 USB_EN_N ...") is dropped from io,
  and the ESD line reads "is open for the stack's panel jacks, on the controls board." in place of "is open for this
  board's jacks."; the other bench lines are verbatim (`circuits/h7-seed-stack/drawing/io.ts`,
  `integration/circuits/h7-seed-stack-drawing-circuit.test.ts`). Why: the bench's wording described the bench's single board; USB_EN_N
  is not a net of the stack's io board (the seed board's page carries that line) and the jacks are on the controls board.
  Cost if wrong: a note revert and a redraw.
- The controls one-fit note (Task 2 review). What: the note omits the pedal's CONTROL-POSITION-VARIANTS row
  (`controlsPageNote`, `circuits/h7-seed-stack/drawing/page-notes.ts`). Why: that row is about the pedal board's overlapping
  pot and button footprints, not this board's. Cost if wrong: one line and a redraw.

Panel (plan 3: the front panel drawing and drilling template)

The plan is `docs/superpowers/plans/2026-12-16-h7-seed-stack-3-panel.md`. The owner's answer on the case, 2026-12-16
(`docs/known-gaps.md` G353): standard Eurorack mounting, a standard panel thickness, hand-fabricated. The panel standard is
`circuits/h7-seed-stack/panel/case.ts`; its sources (URL, fetch date, sha256, the words read) are
`docs/h7-seed-stack/panel/sources/README.md`; `tests/circuits/h7-seed-stack-panel-case.test.ts` holds it.

Task 1 controller rulings (the owner may override each)

- Width where Doepfer's table has no row (26 and 30 HP among them): HP x 5.08 less 0.35, the median of the table's own
  reductions at 10 HP and above (0.14 to 0.38). Why: the page says only "a few tenth of a mm less". Cost if wrong: a panel
  a tenth or two of a millimetre off, inside the range Doepfer's own panels show.
- Mounting slots, not holes: spec decision 12 asks for slots where Doepfer draws round 3.2 holes. Each slot is 3.2 wide
  with 2.0 of travel along x (5.2 long), taking up a hand-drilling error of 1.0 either way (G353: "it doesn't have to be
  perfect"). Not from a source. Cost if wrong: a slot redrawn; no other figure depends on its length.
- The right slot pair is (HP - 3) x 5.08 right of the left pair, on Doepfer's rule that the spacing is a whole number of
  HP; that leaves 7.36 to 7.60 to the right edge across the table's widths from 12 HP, against 7.5 on the left. Cost if
  wrong: the right pair one HP over.
- The front keep-out band at the top and bottom is the slot row's 3.0 inset plus the M3 DIN 7985 head's radius, 3.0: 6.0
  from each edge, across the full width. The head diameter, 6, is from one reseller's DIN 7985 table, relayed by a fetch
  tool and not checked against the page by this writer (the site refuses scripted downloads; the sources record says so).
  Cost if wrong: the band is a few tenths too wide or narrow.
- The thickness is Doepfer's 2 mm (and SDIY's statement of it), checked in the test against the pot's thread less its nut
  and washer (5.0 - 2.0 - 0.4 = 2.6) and the button's 3.9 limit, both read from CR-STACK-PANEL-PARTS. The other parts'
  threads are checked when plan 3 Task 3 records them.

Panel part fronts (plan 3 Task 3, `circuits/h7-seed-stack/panel/part-fronts.ts`)

Who: controller rulings under plan 3's decisions 2 and 4; the owner may reverse any. Sources:
`docs/h7-seed-stack/panel/sources/README.md`, "Panel parts".

- Two parts have a figure no source gives. They were first refused rather than guessed (`requireComplete`); the owner
  then ruled, G354: *"dont worry about nut sizes"*. The figures are now left out of the envelopes and named in each part's
  `notModelled`, and the parts are placeable. The button cap was asked about in the same question and is read as covered
  by the same answer; that reading is the agent's. The gaps, as found:
  - ACJS-MV-5 (the five 1/4 in jacks): the nut's size and thickness, and the thread size. Amphenol's catalogue prints a
    nut for the ACJS-MV35 on p. 129 but none for the ACJS-MV on p. 132 (pp. 129-138 searched). amphenolaudio.com and
    Digi-Key refused scripted fetches on 2026-12-16; Mouser timed out.
  - MB2011SS1G03 (six control buttons and two footswitches): the hex nuts' size and thickness, and the cap's diameter.
    NKK's catalogue URL now serves the MBN series product page and the MB2000 product page is 404, so the catalogue
    cannot be read again; plan 1 recorded the cut-out, the panel limit and the body but not the nut or the cap. That NKK's
    old address now serves the MBN series may mean the MB2000 is superseded; not checked.
  - Cost if wrong: a nut or cap larger than the gaps the criteria leave could touch its neighbour; the owner, who drills
    and fits the panel, sees it at the bench.
- The MIDI jack's thread is short for the 2 mm panel. ACJS-MV35-3 (p. 129): 4 of thread in front of the body face, a
  0.35 washer and a 2.5 nut. On a 2.0 panel that leaves the nut 0.85 short of full engagement with the washer (1.65 of
  its 2.5 on thread), and 0.5 short without it. Measured by `threadSpare`, held by the test. Not refused, because a
  partly engaged nut still holds; the owner may prefer a thinner panel at the jacks, no washer, or another part.
- Decision 4 said the USB-C bulkhead's opening is a D outline. Neutrik drawing 20006447, read for this task, gives a round
  cut-out, ">=ø24", with two ">=ø3.2" screw holes 19 across and 24 up, at the top left and bottom right seen from the
  front. The part front draws what the drawing gives: a round hole. The criterion behind decision 4 (the opening drawn as
  the maker gives it, with its screw holes) is kept; the mechanism (a D) was wrong.
- The bulkhead mounts from the front or the rear (data sheet p. 1), so its 26 x 31 flange is held in both the front and
  the back envelope until the mount side is chosen.
- The lamp has no cut-out and no thread, so decision 2 does not reach it. Ruling: its 5 lens is treated as a thread, plus
  0.5, rounded up: a 5.5 hole, which passes a 5 +-0.25 lens and still seats the 5.9 flange behind the panel.
- The ACJS-MV35-3's nut is drawn 10 across in side view, not said whether across the flats or the corners. Ruling: read as
  across the flats, the larger nut (11.55 across the corners). Either reading lies inside its 13 washer, which sets the
  front envelope.
- A plug's body is not in any part's envelope: plugs vary, and no data sheet here prints one. The clearance a plug needs is
  for the criteria (Task 4, Step 1). The PJ-011A's plug opening is in its envelope, 2.00 off the thread axis, as printed.
- The footprint frame and the panel's front view have the same handedness, on the reading that the controls board's front
  (F.Cu) faces the back of the panel. If plan 4 puts the board's back to the panel, it mirrors x before using a pose.

Panel arrangement (plan 3 Task 5, `tools/stack/panel-arrange.ts`, `circuits/h7-seed-stack/panel/arrangement.ts`)

- **Outcome: placed at 26 HP**, the width the approved intent starts at, so no narrower width was tried and none was
  refused. `checkPanel` finds nothing at 26 HP across all 64 fits. Its notices on that run name the ACJS-MV-5 and the
  MB2011 as measured by their drilled holes alone (G354). 26 HP is the narrowest width this arranger placed, not a proof
  that no narrower panel exists; decision 6 does not try below the intent's start.
- The arranger reads only the owner-approved inputs: `tools/stack/panel-approval.ts` refuses when any file `APPROVAL.md`
  binds has changed.
- **The arranger's ordering choices (controller rulings; none is a criterion, every result is held to `checkPanel`):**
  - every item at rotation 0, the footprint's own orientation;
  - along a line (a row zone's x; a grid zone's columns, then rows), the front envelopes are spread with equal free space
    between them and at both ends of the zone. In a grid whose zone says `even`, each column and row takes the widest
    item's size so the pitch is one figure (controls: 25 across, 23 down);
  - across a single row, the row sits at the middle of the band where every front stays in its zone and every body and
    footprint courtyard stays inside the rail aperture;
  - each centre snaps to the 0.5 grid, the pitch before the centres so even stays even, and a snap that would carry a
    front out of its zone moves one step inward. Where no grid point keeps it inside, the width is refused by the
    arranger with that reason, never placed for the checker to find.
- **Synthetic controls, in `tests/stack/panel-arrange.test.ts`:**
  - With `edgeMargin` raised to 30, widths 26-34 are refused and 35 places:
    - 26-29: the inputs zone is narrower than its jack's 14.6 front;
    - 30: 0.13 to spare and no 0.5 grid point inside;
    - 31-34: checker front-gap findings.
  - With `edgeMargin` 200, the outcome is none-found, with every width from 26 to 35 listed and none past it.
  - With `ledToFootswitch` at 1, the outcome is none-found on checker findings.
- **The USB-C bulkhead hands plan 4 a cable constraint, not a board pose (`USB_CABLE`).** The lead leaves the body 29.4
  behind the panel face on the socket's axis, and its plug must reach J19 within the 100 lead. No saved source states the
  lead's bend radius. `bendRadius` is `undefined`, and plan 4 sources one, or refuses, before it accepts a pose for J19.

Panel drawing (plan 3 Task 6, `tools/stack/panel-board.ts`, `drafted/h7-seed-stack/panel/`)

Who: controller rulings under plan 3's decisions 1-5, 8 and 9; the owner may reverse any at the verdict.

- **Every opening that is always cut is a contour on Edge.Cuts**: the outline, the four slots (two lines and two arcs
  each), the fixed openings, the USB-C cut-out and its screw holes. This departs from the plan's Step 2 wording ("holes and
  slots as non-plated holes"). A non-plated hole is a footprint pad, which KiCad plots on copper and mask layers, not on a
  drawing layer. A contour is one mechanism, and it reaches the PDF and the DXF as a circle.
- **The USB-C opening is a 24.0 round cut-out with two 3.5 screw holes**, not decision 4's D outline: Neutrik's drawing
  shows a round cut-out (see "Panel part fronts"). The note says it is cut out and filed to the line, not drilled.
- **Labels and legends** (`tools/stack/panel-labels.ts`):
  - **Label text.** A fixed opening's label is its diameter to one decimal. A control position carries two labels,
    `POT 9.5` and `BTN 6.5`, each on its own fit layer. The 24.0 cut-out reads `24.0 CUT`, and each slot reads `3.2 SLOT`.
  - **Legend text.** Legends are decision 8's names. The two LEDs carry none, because decision 8 names none for them.
  - **Placement.** Each text is placed at the first of eight directions, at four widening gaps, where:
    - it is nearer its own opening than any other, measured to edges, by at least 0.5;
    - it is clear of every opening and every other text;
    - it is wholly inside or wholly outside the outline;
    - it is inside the printable rectangle.

    A legend stands outside its part's front reach (the knob, the nut), so it is not hidden once the part is fitted.
    A text with no such place is refused.
- **The page** follows the layout the approved criteria assume (panel-rules.json maxWidthHp):
  - **Panel.** The panel is centred across the page, with its top 5 below the printable margin.
  - **Bars.** The 100 mm vertical bar is at the left. The 100 mm and 4 in bars are stacked beside it, with the
    instruction to measure them beneath.
  - **Note.** The note is to their right.
  - **Ticks and marks.** Each bar has a 3 mm tick at each end. Each centre carries a 2 mm cross for the punch.
- **The note** states:
  - what the drawing is;
  - "Print at Actual Size / 100%, not Fit to Page";
  - decision 2's rule in its own words;
  - drill ONE circle at 1-6;
  - the USB cut-out;
  - the slots;
  - that the DXF is a reference drawing, not a cut file.
- **Exports.** `tools/stack/panel-export.ts` holds the `kicad-cli` flags for both the Makefile and the test.
  - **The PDF** is black and white, scale 1, a single file over the eight drawing layers. It carries a creation date, so
    the test compares a committed PDF with a fresh export by its vector geometry and text, rounded to 0.01 mm.
  - **The DXF** is in mm, with each user layer under its name (POT_FIT, BUTTON_FIT, LEGENDS, LABELS, MARKS, SCALE,
    NOTES). It regenerates byte-identically and is compared by bytes. Text reaches it as stroke lines on the text's own
    layer.
- **Measured on the committed template.** The panel's top-left corner is at page (42.000, 17.700), within 0.0005. All 27
  circles (15 fixed, 6 pot, 6 button) are within 0.05 of the arrangement. All three bars are within 0.1 pt, tick to
  tick. Nothing lies outside the 12.7 margin. The paper check is the owner's: print it and measure the bars with a rule.

Panel width (plan 3 Task 7, fixed by the owner's verdict)

- **26 HP (131.73 mm)**, the owner, 2026-12-16, on the drawing at 26 HP: *"approved"* (G355; `docs/schematic/verdicts.md`).
  It is the narrowest width the arranger placed, not a proof that no narrower panel exists. Plan 4 takes the poses in
  `circuits/h7-seed-stack/panel/arrangement.ts` and the USB-C cable constraint there.


Panel (plan 3, closed 2026-12-16; the release record is `drafted/h7-seed-stack/panel/RELEASE.md`)

This summarises the plan. The detail is in the sections above: "Panel part fronts", "Panel arrangement", "Panel drawing"
and "Panel width".

- **Decisions 1-10 as ruled.** Each departure from the plan is recorded where it was made.
  1. **A KiCad board file, exported by kicad-cli.** As planned.
  2. **The drill rule.** As planned. The drill table is in `part-fronts.ts`, and the LED's 5.5 is a controller ruling.
  3. **Both fits at every control position,** concentric on POT_FIT and BUTTON_FIT. As planned, with all 64 fit
     combinations checked.
  4. **The USB-C opening is a 24.0 round cut-out with two 3.5 screw holes, not a D.** Neutrik's drawing shows a round
     cut-out.
  5. **US Letter portrait, 0.5 in printable margin, three bars, refuse rather than scale.** As planned.
  6. **The width search ran from 26 HP to the approved 35.** It placed at 26, so no narrower width was refused.
  7. **A deterministic arranger.** As planned. The ordering rulings are in "Panel arrangement".
  8. **Legends.** IN L, IN R, OUT L, OUT R, 9V, EXP, MIDI IN, MIDI OUT, USB, 1-6, FSW 1, FSW 2. None is drawn for the
     LEDs.
  9. **One reference DXF,** with each fit, the legends, the labels, the marks, the bars and the notes on named layers.
     As planned.
  10. **The case.** Standard Eurorack under G353: 128.5 high, slots from Doepfer, 2.0 stock.
- **The approved rules and intent** are `drafted/h7-seed-stack/panel/panel-rules.json` and `panel-intent.json`. Their
  author was an agent that writes no arrangement. They were reviewed by a second agent (`task-4-criteria-review.md`)
  and approved by the owner (`APPROVAL.md`, *"approved."*). The estimates E1-E8 and questions Q1-Q6 remain as written.
- **The width is 26 HP (131.73 mm),** fixed by the owner's verdict on the drawing (G355). It is the intent's starting
  width, so no narrower width was tried.
- **What the owner's verdicts changed.** Nothing: he approved the criteria as reviewed, and the drawing as shown. G354
  ("dont worry about nut sizes") set the two hole-only parts before the criteria were written.

Stack frame (plan 4 Task 1, `circuits/h7-seed-stack/layout/frame.ts`)

Who: controller rulings under plan 4's decisions 1, 3 and 4. The owner may reverse any. Sources:
`docs/h7-seed-stack/panel/sources/README.md`, "samtec-f226".

- **Outline.** One outline for every board, 129.5 x 106:
  - the 26 HP panel's 131.73, less the approved backEdgeMargin 1.0 at each side, rounded down to 0.5;
  - the 108 rail aperture, less the approved apertureMargin 1.0 at each rail.

  Behind the panel it sits 1.115 from the panel's left edge and 11.25 from its top. Cost if wrong: a board can be at
  most 2 wider, or 2 taller, than the margins allow.
- **Pitch.** F-226 (Rev 16JUN26, which supersedes the F-212 that CR-STACK-BUS read) gives the -14 lead style
  B = 11.05 and A = 12.19, with an insertion depth of 3.68 to 6.35. In its figure, B is the socket's height above the
  seating plane and A is the tail below it. So two boards seat at a pitch (front face to front face) of A + B less the
  insertion: 16.89 to 19.56.
  - PC/104's 0.6 in is a spacer length. A 15.24 spacer would seat the tail 6.43 deep, past F-226's 6.35.
  - **The standoff is 16.0** (an M3 spacer length sold as standard; controller ruling). That gives a pitch of 17.6, with
    the tail seated 5.64 deep.

  Cost if wrong: a seat too shallow or too deep for the contact, found at the first stack assembled.
- **The faces.** Each board's socket body stands on its back face, and its tails leave its front face into the board in
  front. A module board's parts are on its back face, facing the next board's front face, which carries only leads and
  tails. The controls board's panel parts face the panel. `toBoardFrame` turns a stack-frame point into a board's KiCad
  frame, mirroring x for a board whose KiCad front faces away from the panel.
- **Height limit: 13.6** on a board's back face. That is the 16.0 standoff, less the 1.4 lead trim on the next board's
  front, less a 1.0 clearance (the approved panel criteria's backGap). The 1.4 is the project's CR-SEED-LEAD-TRIM, the
  bench's `LEAD_TRIM.general`. The ESQ body's 11.05 is within the limit. Task 3's census holds every part to it, the
  seated Seed included.
  - **Correction:** the commit that recorded the frame used a lead trim of 2.0 by controller ruling, made without
    reading CR-SEED-LEAD-TRIM. That gave a limit of 13.0. Plan 4 Task 3 found the project's figure and corrected it.
- **The stand-in footprint's holes.** F-226 prints no recommended hole. The stand-in footprints drill 1.0, and the ESQ's
  0.64 square tail is 0.905 across its diagonal, so it clears by 0.095. No footprint changes, so the frozen pages stand.
- **Current.** F-226 states 5.7 A per pin for ESQ mated with TSW (2 pins powered). It states nothing for ESQ mated with
  ESQ, the stacking case. `bus.ts` keeps F-212's 3.5 A at 95 C, the lower figure, so CR-STACK-BUS's open note stays open
  on the mated pairing only.
- **F-226 still offers at most 36 positions per row,** so the header stays two parts.
- **Deferred.** The header pose and the standoff holes were left to Task 4, to be placed clear of the controls board's
  locked panel parts. G356 set the controls board aside, so Task 4 chose them for the six module boards ("Anchors",
  below), and `busHeaderPose` moved to `anchors.ts`.
- **No red run on record.** In this task the module was written before its tests.

Controls board depth, computed (plan 4 Task 2, `circuits/h7-seed-stack/layout/controls-depth.ts`)

The distance from the panel's back face to the controls board's front face, at which each part fixed to the panel can be
held by its hardware and soldered. Each figure is the data sheet's, as recorded above under each part:

| Part | Least | Most | Why |
| --- | --- | --- | --- |
| PTV09A-6 B10K (pots) | 8.4 | 9.0 | body 8.4; a back nut on the 0.6 of spare thread |
| PJ-011A (DC jack) | 4.0 | 8.5 | body 4.0 behind the thread; a back nut on the 4.5 spare |
| ACJS-MV-5 (1/4 in jacks) | 24 | 24 | body 24; nut not modelled (G354), so no back nut counted |
| MB2011SS1G03 (buttons) | 21.0 | 27.5 | case 21.0; two nuts on the 8.5 bushing, less the panel |
| WP7113ID (lamps) | 0 | 23.4 | straight 27 leads through the board, trimmed to 2.0 |
| ACJS-MV35-3 (MIDI) | not recorded | | the catalogue's body depth was not transcribed |

**Outcome: no one distance seats them all.** The ranges fall into two groups that cannot share a board:

- the pots and the DC jack, which have a common distance of 8.4 to 8.5;
- the 1/4 in jacks and the buttons, which have a common distance of 24.

The lamps fit either group. This closes the question "OPEN for the controls-board layout" asked: one board-to-panel
distance cannot seat them all. Plan 4 Task 2 stops here, and the choice of remedy goes to the owner.

The six module boards, populated (plan 4 Task 3)

Who: controller rulings. The owner may reverse any.

- **What plan 4's freeze binds in a board directory.** The freeze binds a board's pages: its `.kicad_sch` sheets and their
  `.svg` renders, at their RECORD sha256s. The `.kicad_pro` is not a sheet (each RECORD says so). It gains the board's
  settings after the owner's verdict, as the bench's did, and each RECORD says it is not covered by the verdict. The new
  board files (`.kicad_pcb`, `pcb-board.json`, `Makefile`, `model-partition.json`) sit beside the pages.
  - From this task on, the model guard runs over `drafted/h7-seed-stack/h7-seed-stack-*/*.kicad_sch` and `*.svg`, not
    over the whole directories.
  - Cost if wrong: a non-page file in a board directory could change unguarded. The board tests and the replays (which
    reach every sha256, the project file's included) check those files.
- **The routing fab floor is the bench's owner-approved `route-fab-floor.txt`, named by path.** It is PCBWay's standard
  as `docs/standards/pcbway-fab-rules.md` gives it, and has nothing board-specific in it. `pcb-board.json` requires one,
  and Task 5's criteria for each board may replace it. Cost if wrong: none until routing, which Task 5's criteria gate.
- **Power nets.** The bench's list (CR-SEED-POWER-NETCLASS), read from its module. Each board takes the listed nets it
  carries.
- **DRC beyond parity is not yet claimed.** With no outline and every footprint at the origin, the boards hold three
  classes of DRC error:
  - the missing outline (Task 4);
  - findings between two footprints (placement, Task 6);
  - findings inside one footprint: the TO-92 Q1 and Q5's own 0.22 pad gap and 0.15 ring. The bench's `.kicad_dru` rules
    under G339 judge these by the footprint's geometry, and the stack's rules come with Task 5's routing criteria.

  The test fails on any finding outside those three classes.
- **The height census.** It holds every part to the frame's 13.6 limit on the back face of the five boards that may go in
  any order. The Seed board is at the back (spec, owner decision 3), so nothing stands behind it, and its seated Seed
  (15.454) meets no limit. Over the limit, by footprint (recorded height, then parts):
  - `C_Disc_D5.0mm_W2.5mm_P2.50mm`: audio in C12 and C17, the KEMET C326C161FAG5TA, 15.49. The other 23 parts on that
    footprint stand 5.6 to 8.13 by their own MPNs (`MPN_HEIGHTS`, the figures the bench's footprint record already gives
    each part).
  - `TO-220-3_Vertical`, 17.01: power U2, the LM2940-12, standing.
  - `C_Disc_D12.5mm_W5.0mm_P7.50mm`, 16.8: io C87, the 2 kV shield capacitor.

  The census changes nothing. Laying a part down, re-choosing it, or a longer standoff (at most 17.96 inside the ESQ's
  seating range, a 15.56 limit) each changes an approved page or the frame. Plan 4 stops here for the owner.

Laid down (G357, plan 4 Task 3)

Who: the owner's G357, as narrowed the same day. The figures and footprints below are controller rulings under it.

- **power U2, the LM2940CT-12.**
  - Footprint: KiCad's `Package_TO_SOT_THT:TO-220-3_Horizontal_TabDown`, with the same pad numbers as the vertical one
    and an unnumbered NPTH screw hole.
  - Height: 4.70, from TI NDE0003B (SNVS769J p. 41), the body's height over the tab's back.
  - Cost if wrong: none to the circuit. The tab lies on the board, which the routing criteria must keep clear of other
    nets.
- **io C87, the Vishay S472M47Z5UP63K7R (2 kV, the USB shield capacitor).**
  - Footprint: `h7_seed_stack:C_Disc_D12.0mm_W4.5mm_P7.50mm_LaidDown`, drawn by `circuits/h7-seed-stack/footprints.ts`
    from Vishay 28515 (p. 4: 12.0 diameter, 4.5 thickness; p. 2: lead style K, SH 4.8 max., 7.5 spacing).
  - Body: centred 10.8 beyond the pad row.
  - Holes: 1.0, KiCad's for the same leads, since the data sheet gives none.
  - Height: 4.5.
  - Cost if wrong: a disc that will not lie inside the courtyard, found when the first board is built.
- **The KEMET C326 (audio in C12, C17) stays standing at 7.62.** That figure is KEMET's current data (C1049, 8/5/2025, and
  the part's spec sheet), not the 2003 catalogue's 15.49. The bench's record for the 5 mm disc footprint keeps 15.49,
  since the bench is frozen; the stack's census reads `MPN_HEIGHTS`.
- **Only two pages change: power and io.** Each changes by its part's hidden Footprint field. The old and new sheets
  rasterise to identical pixels. Each RECORD marks its page as awaiting the owner's verdict.
- **After G357 the census finds nothing over 13.6** on the five boards that may go in any order. The tallest left is the
  13.0 electrolytic.
- **The two pages were approved** by the owner on 2026-12-16 (`docs/schematic/verdicts.md`).

Anchors (plan 4 Task 4, `circuits/h7-seed-stack/layout/anchors.ts`, `board-geometry.ts`)

**SUPERSEDED BY "Anchors on arrangement 3" below (G361, 2026-12-17)** wherever this section places the header, spaces
its parts, sets the 108 width or places the holes. Kept as the record of what was ruled on the old header.

Anchors on arrangement 3 (G361; controller rulings, the owner may override each)

Every figure is in a module board's own KiCad frame (its front, away from the panel), and the same on every board.

- **The boards share their west and top edges.** J38 lies along the west edge, J39 parallel to it, and each board's width
  and depth are its own. The shared west edge (KiCad's view) is the envelope's edge on that side, so a board may widen
  to the whole envelope. On a back-to-panel board that is the right edge seen from the front. Cost if wrong: a
  different alignment moves every board in the stack frame, not on the boards.
- **Each courtyard 1.5 in from the edges it lies along**: the fab's 0.5 edge clearance with the panel criteria's 1.0
  tolerance, the G358 width ruling's margin. J38 pin 1 at (5.81, 3.27), J39 pin 1 at (46.45, 3.27), rotation 0.
- **Column 1 of both parts at the north.** J38's audio inputs (columns 1-6) then sit across from J39's slow nets
  (VREF_A, POS, FSW), and J38's supplies (columns 13-14) across from J39's switched supplies (V_LED, V_MIDI). With
  column 1 at the south, J38's inputs would sit across from V_LED and V_MIDI. J39's far end, the south, holds its
  USB and MIDI columns, the farthest from J38, as G360's reading wanted. Cost if wrong: a half turn of one part.
- **PROVISIONAL: 16 columns (40.64) from J38's pin column to J39's**, on the 2.54 grid. It puts J39 about where the
  drawing the owner chose put it. The one-zone measurement's least total was at a narrower spacing (25,795 mm2 at 28,
  against 27,897 at 40), where power, audio-in and io reach 101-106 of the 106 between the rails. One zone is a lower
  bound, so the spacing is settled by the Task 5 zoned fit, as the least total area. Cost if wrong: the spacing and
  the holes move on all six boards before any is laid out.
- **The holes sit between the sockets**, at x 13.5 and 36.5, y 14 and 40 (G358's low pair): each column the washer's 3.5
  and G315's 2.0 from a courtyard, rounded to 0.5 away from it. Cost if wrong: four holes move.
- **Least width 49.72 and least depth 85.28**, J39's courtyard plus the 1.5 inset. Every board is at least that deep.
- **PROVISIONAL sizes** (`MODULE_SIZES`): power 50 x 86, bypass 50 x 86, audio_in 50 x 89, audio_out 50 x 92, io 54 x 96,
  seed 70 x 89. These are the one-zone packing on these exact figures, lower bounds that the Task 5 zones replace.
- **PROVISIONAL Seed pose**: J1 at (52.0, 38.0), rotation 0, J2 at (67.24, 86.26), rotation 180 by `benchSocketPoses`.
  It is the least-area pose `measurement/seed8.ts` found, clear of the header by G315's 2.0 and of the washers, with the
  Seed's USB plug reaching the north edge (the earlier ruling put it toward the west). Which edge the USB cable leaves
  from is still an open owner question.
- **The approved pinout drawing keeps its figures.** `docs/h7-seed-stack/bus-pinout/render.ts` no longer reads the
  anchors: its span note keeps the 119.9 and 108 it carried at the verdict, so the approved bytes do not move.
- **Known red until the pages are redrawn:** the six committed boards still carry the 2 x 20 / 2 x 19 footprints from
  their old pages, so the integration anchors test fails on the header pads (holes and outlines pass). The zone-fit
  test is the old Task 5 zones' and fails until they are redrafted.

Who: controller rulings, for the six module boards alone (G356). When the controls board is taken up again, it is laid out
around these, or they move on all six boards and the six go back to the owner.

- **The two ESQ parts sit 21 columns apart** (pin 1 to pin 1, 53.34). F-226 gives the body's length as 2.54 x positions
  + 0.51. So at 20 columns the bodies overlap by 0.51, and at 21 they are 2.03 apart. Every pin stays on one 0.1 in grid.
  - Cost if wrong: none to the circuit. The extender's and the rig's connectors must take the empty column.
- **The header lies along the top edge.**
  - Its body's centre line is 5.0 in from the edge, the bench's hole inset (CR-BENCH-MOUNTING). The body runs
    2.525-7.475 from the edge.
  - The pad span (99.06) is centred on the width. Column 1 is on the panel's left, seen from the front.
  - Each board is turned to face away from the panel, so in its own KiCad frame J38 is at (114.28, 6.27) and J39 at
    (60.94, 6.27), both at rotation 270 on the top face. The odd row is 6.27 from the edge and the even row 3.73.
  - Why the top edge: the released panel's lowest parts (the footswitches and LEDs, y 104 in `arrangement.ts`) reach
    into a strip along the bottom edge. Its highest (MIDI and USB, y 27.5) stand about 11 below the top strip. That is a
    reason for the choice, not a check that the controls board clears it.
  - Cost if wrong: if the controls board cannot take the header here, the six boards' anchors move and are placed again.
- **Four standoff holes**, MH1-MH4, at the corners, 5.0 in from both edges (the bench's CR-BENCH-MOUNTING).
  - The set is symmetric, so it reads the same from either face.
  - Each is KiCad's `MountingHole_3.2mm_M3`, from the bench's project library (a byte-for-byte copy), written as a
    board-only footprint.
  - Each carries G312's 7.0 washer keep-out on both faces. An M3 spacer's 5.5 hex sits inside it.
  - The header's body clears every keep-out.
  - Cost if wrong: a corner part placed against a hole moves, once the controls board is laid out.
- **The bench's library** is named in each board's `fp-lib-table`. `drafted/h7-seed-stack/tools/fp-lib-table.sh`
  prints every board's table, and each board's `repair/tools/fp-lib-table.sh` calls it. The replays write the tables
  again and require them byte-identical. No page changes.
- **Every other part is parked below the outline** for the placer (Task 6). DRC's remaining errors are each in a named
  class (`integration/circuits/h7-seed-stack-boards-populated.test.ts`):
  - a parked part's copper at the edge;
  - the TO-92's own pads (Task 5's `.kicad_dru`);
  - findings between two parked parts.

  A finding that names an anchor fails.
- **No red run on record.** The modules were written before their tests. Each test's negative control was run and
  fails: one part moved a pitch, one part turned a half turn, and J38 moved a pitch on the committed power board.

Task 5 rulings (plan 4 Task 5, the controller's, on the drafter's proposals and the reviewer's findings)

**SUPERSEDED IN PART BY G360 (2026-12-17).** The bus is split by function: J38 is the audio socket (2 x 14) and J39 the
digital socket (2 x 32), and every column reference below (the boundary at columns 13/14, USB data at columns 14-16,
J38 carrying VREF_A, the header strip's contents and every zone placed against them) describes the old 2 x 20 / 2 x 19
header. The header arrangement and every zone are redrafted on the new pinout once the owner has given it a verdict;
until then the rulings that depend on the header's columns or pose record what was decided on the old header and
bind nothing on the new one. The Seed's socket pose and the Seed's own ruling do not depend on the bus and stand.

**AND BY G361 (2026-12-17).** The owner chose the header arrangement: J38 along the west edge at the north, J39 along
the east edge reaching the south (`docs/h7-seed-stack/header-arrangement/`). Every ruling below that places the header,
sizes a board or fixes the 108 module width is superseded with it. The Seed's socket pose was locked on a 108-wide board
with the old header along the north; it stands only if it clears the new header and fits the new Seed board, which is
re-checked when the anchors are re-set, and recorded here then.

- **The Seed board's sockets are locked** at the drafter's proposed pose: J1 at (50.0, 27.24), rotation 90. J2 follows
  at (98.26, 12.0), rotation 270, by the bench's `benchSocketPoses`, and `checkBenchSocketPair` holds the pair. The
  reviewer recomputed the pose and the Seed's three volumes. Written by `layout/board-geometry.ts` (`SEED_J1`).
  - Cost if wrong: the Seed's zone and volumes move with it, and the Seed board is placed again.
- **R1. The audio/switching boundary is x 82.53, between bus columns 13 and 14** (reviewer round 1, finding 3).
  - Why: columns 14-16 carry the USB data pairs, which `bus.ts` classes as switching, and the spec keeps audio apart
    from USB. The drafter's first figure, 74.91, read the plan's "columns 1-16" literally.
  - Cost if wrong: the audio zones are narrower than they need be; the parts still fit by area.
- **R2. The power board's VMID zone starts at the same boundary** (finding 2), so the rule's own `enforced_by` holds.
- **R3. Each decoupling cap is to be held near its own IC wherever the tooling allows, and said plainly where it does
  not** (finding 4). The engine ties a cap to the nearest part with 4 or more pads on its rail (`groups.decap_tethers`),
  never to a named IC. The bus header's two sockets are such parts too: J38 carries VA_PROTO and VREF_A, and J39
  carries V_MIDI. So the criteria hold each cap in a zone with its own IC, every other such part on that rail at least
  10.545 away, and every zone holding a bound cap on a rail the header carries starting at y 18.0 or lower on the board
  (round 3).
  - Held by `integration/circuits/h7-seed-stack-decap-binding.test.ts`: a cap at its zone's legal edge nearest the
    header, with its IC far off, is named by `decap_distance`. The test also shows that a zone edge moved north stops
    it being named.
  - U1 is not such a part to the engine, so C3 and C4 are held by their zone only.
  - Cost if wrong: a cap passes the grade while far from its IC. For C5, the LM2940's output cap, that is a
    stability question (SNVS769J §8.2.2.1.1, §10.1).
- **R4. The `.kicad_dru` files are generated, not hand-written** (finding 8): `layout/drc-rules.ts` writes them from
  `placement-rules.json`, and `integration/circuits/h7-seed-stack-drc-rules.test.ts` holds each committed file
  byte-equal to it, with loosened copies refused. This is the bench's arrangement.
- **Accepted as drafted:** the policy's minimum of 6 rules a run, which lets the Seed board drop `zone_exclusive`
  (finding 11), and the engine's 0.5 zone tolerance, as on the bench (finding 15).
- **The drafter's choices, adopted as controller rulings,** each with the drafter's stated cost if wrong:
  - J38 and J39 are exempt from G315's 2 mm courtyard rule between themselves. Their stand-in courtyards are 1.54 apart
    and the ESQ bodies 2.03. Cost: if 2 mm is wanted there, the anchors move on every board.
  - The Seed test points TP14 and TP15 sit in a zone south of the Seed. Cost: they move.
  - The power board's supply zone runs x 0-72.53 and y 18-53, and the quadrant split is at x 72.53, 10.0 short of the
    VMID zone. Cost: the ground-loop quadrants are unequal.
  - The bypass board's relays are split at column 6 (x 101.58): K1 east of it, K2 between 82.53 and 101.58. Cost: K2
    is held to a 19 mm strip.
  - Each audio board has a strip along the header, y 0-20, holding the parts that meet the header pins first:
    audio in's RF filters (R11, C9, C10, R20, C14, C15) and audio out's Seed coupling caps and bleeders (C23, C27, R29,
    R37). No bound cap sits in either. The strip ends at y 20, not 18, so that an 8.5 mm radial cap fits below the
    header's 2.0 clearance (reviewer round 3). Cost: the stages below lose 2 mm.
  - The audio stages are split at y 46/56 (audio in) and y 54/64 (audio out), to keep each stage's caps away from the
    other stage's op-amp.
    - Cost: the fullest zones are the most tightly packed on the stack. `integration/circuits/h7-seed-stack-zone-fit.test.ts`
      packs every zone's parts with 2.0 between courtyards, without the zone tolerance, and prints each fill; every
      zone packs.
    - It keeps no decoupling or net in mind, so the engine may still fail to place one. If so, the split goes and the
      decoupling binding with it.
  - The io board's MIDI parts are split at x 30/40, and its USB zone's south edge is at y 58.3. Cost: MIDI OUT sits
    5-21 from its pins, and the USB parts have the least room of the io zones (the zone-fit test prints each fill).
  - The io board's expression zone runs east of 82.53 in the south half, where no bus line runs. Cost: if the boundary
    is meant to run the full height, the zone loses its south-east part.
  - io C82 is bound to U17 (VREF_A is U17's supply), where the bench exempts it. Cost: U17 must sit within 10 of C82.
  - The TO-92 rules (G339) are scoped by name to Q1 and Q5. Cost: another such part added later fails DRC until it is
    named.
  - The laid-down U2's tab rules:
    - no via under it;
    - every other net refused on its front face;
    - U2's own /VIN_9V and /VA_PROTO kept at least 12.05 from its screw hole, so only GND (the tab's net, SNVS769J
      p. 3) crosses under the tab. KiCad's rules cannot name part of a footprint, so the hole is the handle.
    - Cost: a heat via is blocked until the owner rules on the pour, and the disc also takes a sliver between the leads.
- **Still the owner's, and labelled OPEN or NOT ENFORCED in the criteria:**
  - the Seed USB cable's bend and reach from behind;
  - the trimmers, selectors and test pads reachable only on the extender;
  - MIDI opto creepage;
  - crosstalk distance;
  - U2's thermal figures, the pour under its tab, and whether its screw hole takes a screw and washer;
  - whether G315's 2 mm applies between a part and a standoff hole;
  - the router options G338 approved for the bench only.

### Task 5 rulings after G358 (each board its own size)

- **Outline (G358).** Every module board is 108 wide (MODULE_WIDTH), its top edge where the header puts it, its depth its
  own (MODULE_DEPTHS). The holes: a pair at y 14 just below the header's ends (TOP_HOLE_Y, controller), and the owner's
  low pair at y 40 (LOW_HOLE_Y). Cost if wrong: the outlines and every zone move together; the header pose does not.
- **Depths.** The least whole mm at which the drafter's zone-fit packing packs every zone: power 49, bypass 45, audio_in
  50, audio_out 54, io 58, seed 45. Each board one mm shallower fails in the test. The packing is greedy, so these are
  sufficient, not least possible.
- **R1 narrowed.** The boundary at x 71.78 (board frame; columns 13/14) keeps switching parts off the audio side only
  along the header strip (y < 20) on the audio boards, not at every depth. Measured: with both audio stages held east of
  71.78 at 108 wide, the packing fits at no depth up to the rails' 106. The switching nets on those boards only pass
  through the header, so below the strip nothing switching is placed on either side. Cost if wrong: the audio stages
  are split in x and their outputs run up to about 85 mm east to the header; if crosstalk measures badly, the boards
  get deeper and the stages go back east of the line.
- **R1's narrowing is SUSPENDED (reviewer round 6, B1).** Its premise was wrong: 108 is this controller's ruling
  (MODULE_WIDTH), not the interface's; G358's option reads "at least about 108 x 45", and the panel allows wider. The
  narrowing also departs from the plan's Task 5 ("audio parts sit near the header's audio pins, away from the switching
  lines"), and its stated cost left out the main exposure: the west stages' outputs run up to about 93 mm past the
  switching nets on J38/J39's stack-through pads (USB data at columns 14-16 among them). A board wider on its audio side,
  with the header and holes unchanged, is being measured. The choice between it and the narrowing goes to the owner.
- **Resolver extension.** `tools/pcb/mounting-hardware.ts` takes an optional `centre_rows_from_north_mm`, so that a
  shared hole row on boards of different depths is one hole. It refuses a malformed key, overlapping washers, or a
  board too shallow for the low row. The corner rule is unchanged.
- **Seed pose.** J1 at (45.0, 33.0), rotation 90, the plug between the two rows of washer keep-outs. Cable from behind
  is still open for the owner.
- **Heights (G359).** The 13.6 limit binds where y is less than the deepest other module board's depth
  (`placement-rules.json` heights.where_it_binds). The heights census still checks every part everywhere, which is the
  stricter case. Taller standoffs and socket extenders are the owner's remedy, adopted by none yet.

### Task 5 round 11 (the owner's G362 and G363; the coordinator's rulings; applied by the criteria drafter)

The owner's words are quoted from `docs/known-gaps.md`. Everything else here is the coordinator's ruling or the
drafter's choice, and says which.

- **The socket spacing is 20 columns, and reading (b) binds: the owner's G362.** Asked *"How far should the audio
  boards' audio parts be kept from J39's switching pins (USB, switched supplies, MIDI, relay)? This sets the gap between
  the two sockets. The areas are the six boards' total."*, he chose *"~11 mm, 20 cols (Recommended)"*. So
  `PART_SPACING_COLUMNS` stays 20 (`anchors.ts`; J39 pin 1 at (56.61, 3.27), not the 46.45 that "Anchors on arrangement
  3" gives for the old 16). Every zone of the audio boards is held west of J39's binding line, x 42.32, 11.75 from its
  pad centres; with the 0.5 zone tolerance no courtyard comes nearer than 11.25 to J39's pad centres, about 10.40 to
  the pads' copper (1.7 mm pads). The options were put to the owner on mixed bases: the chosen one was stated to pad
  centres, while "~3 mm" was stated to copper (3.77 to centres). The coordinator tells the owner; it is not re-asked.
  Cost if wrong: the audio boards are
  deeper than reading (a) needs (95 and 101 against 88 and 90).
- **The binding line is a check, not prose** (the coordinator's ruling). `placement-rules.json`
  `separation.audio_from_switching.audio_boards` carries the figure (11.75) and the boards. The zone-fit test reads it
  and refuses any audio-board zone nearer than that to J39's pad centres (`anchors.ts partPinBoardPoint`). Its negative
  control moves audio in's `input_stage` to x 45 and is refused at 9.07. Cost if wrong: none to the boards; a rule that
  was only prose before.
- **The audio boards take the search's reading-(b) zones at 20 columns** (the coordinator's ruling; the zones are the
  drafter's search, `docs/h7-seed-stack/header-arrangement/round-8/results/sweep-19-20.jsonl`). Audio in is 60 x 95:
  `input_filter` beside J38, `input_stage` (U4) north between the binding lines, `level_stage` (U5, with round 8's
  `level_output` merged in) south. Audio out is 60 x 101: `seed_coupling`, `level_stage` (U6) north, `output_stage` (U7,
  with `output_bias` merged in) south. Each stage pair is 10.0 apart. Cost if wrong: audio in's level-stage outputs
  start 40.03 from J38's SEED_AUDIO_IN columns, against 30.39 in round 8, so U5's outputs run about 40 mm north to J38
  through `input_filter` or `input_stage`; and `input_filter` (FX_IN, x 0 to 17.56, y 0 to 56) now shares its y 56 edge
  with `level_stage`, which drives SEED_AUDIO_IN.
- **I/O is 65 x 100: the owner's G363.** Asked *"With the sockets 20 columns apart, the io board's parts don't fit in
  any searched shape if J39 sits on its east edge. Its least is 65 × 100, which puts about 6.6 mm of board (the spare
  header and part of the USB circuit) east of J39. Is the io board extending past J39 acceptable?"*, he chose *"Yes, 65
  wide (Recommended)"*. J39's courtyard ends 6.62 in from the board's east edge, and G361's "J39 along the east edge" does
  not bind this board. Its zones are the search's at 20: round 8's, with the expression / MIDI split moved from y 60.42
  to 50.42. Cost if wrong: the I/O board is 5 mm wider than the header needs.
- **MIDI is not swapped** (the coordinator's ruling on N5). The swap would put more MIDI area on the audio side. The cost
  is kept on record: `midi_in` is 44.07 from J39's MIDI columns 19-21 (44.53 on round 8's zones), and `midi_out` is
  11.75 from them (`placement-rules.json` `midi_opto.distance_to_the_bus`).
- **The Seed faces south: the owner's G363.** Asked *"Which way should the Seed face on its board? ..."*, he chose
  *"Rotation 180, plug south (Recommended)"*. `SEED_J1` is (36, 51, 180), the search's least at that rotation, and J2 is at
  (20.76, 2.74, 0) by `benchSocketPoses`. Three things follow from it, and the drafter chose how each is drawn:
  - The `seed` zone now holds the Seed's plan, its sockets' courtyards and the plug's plan: x 18.5 to 38, y 0.5 to 89. It
    is exclusive, so no part stands under the plug. Its south bound is what refuses the board one mm shallower.
  - `seed_side` is x 38 to 52.3, y 44 to 79, every point of it within the bench's 30 mm of the Seed.
  - The volumes in `seed.access` are recomputed by `benchSeedVolumes`.
  How a USB cable reaches the plug stays OPEN (`seed.access.cable_from_behind`). Cost if wrong: the USB runs are about
  13 mm longer than at rotation 0 (49.11 to 52.70).
- **Boards regenerated.** `make pcb-geometry` was run on all six boards. Power and bypass came out unchanged. The four
  `.kicad_pcb` that moved are committed. Every `.kicad_dru` still matches the rules, unchanged.

### Task 6 runner prerequisite: the stack's layout data (implementer notes for the controller)

Who: the implementer of the runner prerequisites, who is neither the criteria's drafter nor the layout agent. Each
item below is an IMPLEMENTER NOTE FOR THE CONTROLLER, not a ruling: it is how the approved criteria (G364) were encoded
where they left a reading open, with its cost if wrong. None introduces a figure; every number is read from a module the
approved rules cite. The module is `circuits/h7-seed-stack/layout/layout-data.ts`; each of the six boards'
`pcb-board.json` names it as `layoutData` (a board-config file: plan 4's freeze binds the pages only, see "The six module
boards, populated", and G364 binds the intent, rules and policy, not this file).

- **The bench profile could not carry the height limit, so the tool gained one optional field.** The bench profile
  judges no face room (G333). `tools/pcb/layout-data.ts` `BenchFrame` now takes `faceLimits` (`above`: a limit and the
  rectangles other boards cover; `leads`: a limit and the footprints excepted), judged by `tools/pcb/face-limits.ts`
  inside the height check. A bench board that leaves it out still has "face rooms (no enclosure, G333)" named as not
  judged on every run, so the bench's results are unchanged (its golden test passes). Cost if wrong: an optional field
  is a place a stack board could silently lose its limit; `integration/circuits/h7-seed-stack-layout-data.test.ts` holds
  every stack board to carrying it.
- **Where the limit binds is the rule's own test, `heights.where_it_binds.rule`**: a part is held when, for some other
  module board, its courtyard's least x is below that board's width and its least y below its depth, the sizes read from
  `MODULE_SIZES`. That is stricter than the rule's `what` ("any point of whose courtyard lies where ...") for a round
  courtyard, whose bounding box can meet a rectangle its circle does not. Cost if wrong: a round part near a rectangle's
  corner is held to 13.6 where the looser reading would let it stand taller; today nothing on the boards is over 13.6,
  so no candidate changes.
- **The limit is judged nominally, not net of the frame's 1.0 tolerance.** `frame.ts` heightLimit() already subtracts a
  1.0 clearance, and the rule and its census compare a part's height with 13.6 directly. Cost if wrong: if the
  controller meant the run to apply the bench tolerance on top, every part between 12.6 and 13.6 (the 13.0
  electrolytics) would fail; that would be a second clearance no approved file states.
  - **This is a reading of the criteria, not a criterion.** It goes to the criteria drafter and the owner; the
    controller routes it. Until they rule, the run applies it as written here.
- **Criterion kept, mechanism deviated: `heights.where_it_binds.enforced_by`.** That field says the check by position
  is "NOT YET" built and names a mechanism: the census (`heights.ts heightCensus`) reading a placed part's y against the
  rule, a change to `frame.ts` and `heights.ts`. It was met instead by `tools/pcb/face-limits.ts`, inside the run's
  height check, applying the rule's own test (`where_it_binds.rule`) to the placed board's courtyards. The criterion is
  unchanged; only the mechanism differs. Cost if wrong: the census and the run could judge a part differently if the
  census were later given positions too; today the census judges every part wherever it is, so it is stricter.
- **A part off the board's outline is `unchecked`, never a fit** (review S2). Each board's face limits carry its own
  outline (`moduleGeometry(board).outline`). A part whose courtyard is not within it has no room the rule describes, so
  the face-limit judgement reports it `unchecked`, and the height check's verdict refuses any unchecked part, as it
  already did for a part with no courtyard. The first version reported such a part as a fit: the reviewer's bypass Q1
  at 14.6, parked at y 127-132, passed. Consequence: on the committed boards, whose parts are still parked, the heights
  check is refused for exactly the parked parts; a candidate whose parts are all on the board is judged. Cost if wrong:
  none toward leniency.
- **The not-judged list says only what is true of the board** (review note 5): the Seed's back plate is named only on a
  board whose heights carry a Seed record (the Seed board).
- **The frame is the bench's carried over** (`BENCH_FRAME`: 1.6 thick, 1.0 tolerance, top face), as
  `heights.enforced_by` says ("the bench profile's frame"). The 1.0 tolerance reaches the stack only through the Seed
  board's Seed findings (J1 and J2 under the Seed's bottom-side parts), as on the bench. The module refuses if the
  bench's thickness ever differs from `frame.ts` BOARD_THICKNESS. Cost if wrong: a different stack tolerance would move
  only the Seed board's J1/J2 finding, which clears by 2.36 nominal.
- **A footprint with per-part heights (`MPN_HEIGHTS`, the 5 mm disc) is given the tallest of its parts on that board**,
  the census's own figure, because the shared check keys heights by footprint. Using the footprint's record (15.49, the
  KEMET 2003 catalogue the census supersedes) would refuse every audio-in candidate for a height the approved census
  says the parts do not have. Cost if wrong: none toward leniency, since every part on that footprint on that board is
  held to the tallest one's height.
- **The population is the bench's manifest cut to each board's parts** (`restrictManifest`): the not-fitted lists,
  alternatives and selectors where they name a part on the board, `usbLinks` carried as the bench states it. No
  alternative reaches the six boards (the control fits are the controls board's pull-ups, G356). Cost if wrong: if the
  stack has a not-fitted part the bench does not, kept-parts would not keep it; nothing in the stack's records names one.
- **The lead-trim guard re-reads the footprint records and cannot fail for a placement** (corrected after review S1; the
  first version of this note called it run-time enforcement, which it is not). The policy's `outside_the_grader` (5)
  asks for "the 13.6 limit on F and the 1.4 lead trim on B". The guard compares every through-hole part's `below` with
  1.4, the ESQ tails excepted and named as not judged. But every `below` is built already trimmed: the bench's
  `heights.ts` clamps with `Math.min(..., 1.4)`, and the stack's sets `TRIMMED = LEAD_PROTRUSION`. A placement cannot
  change a footprint's record, so the guard catches only a record built without the trim; the trim itself is a build
  instruction (CR-SEED-LEAD-TRIM) that no layout check can see. Cost if wrong: none; kept as a guard on the data the run
  binds.

## Task 6: each board's pour subject (controller ruling, 2026-12-18)

The layout runner refused all six boards before seed 1: each `pcb-board.json` declared no `pourSubject`, so the run had
no ground net to pour on B.Cu (`tools/pcb/run-layout.ts`, `POUR_NET_WITHOUT_POUR_SUBJECT`). The bench's is
`{ "groundNet": "/GND", "supplyNet": "Net-(U1-OUT)", "icReference": "U1" }`.

- **groundNet `/GND` on every board.** Each board's `.kicad_pcb` has `/GND` and no other ground net, so the pour net is
  read off the board, not chosen.
- **supplyNet and icReference: a measurement subject, chosen here.** They name the part and supply the pour's
  bypass-return and loop-continuity figures are about (`tools/pcb/pour-pads.ts` `bypassReturnOf`,
  `tools/pcb/pour-continuity.ts` `continuityAround`). Those figures are recorded and judge nothing (G314;
  `tools/pcb/run-checks.ts` `pourMeasurement`): the pour check fails only when the measurement refuses the board's
  shape. The rule used: the active part with a `/GND` pad whose supply carries the most capacitors to `/GND`, lowest
  reference on a tie; on a board with no IC, the part with a `/GND` pad and a supply pin.
  - power: U2 (the laid-down LM2940, G357), `/VA_PROTO`, three capacitors to `/GND`.
  - bypass: Q1, `/V_COIL`. No IC and no capacitor to `/GND` on the board, so the bypass-return figure reads unavailable.
  - audio-in: U4, `/VA_PROTO`, four capacitors.
  - audio-out: U6, `/VA_PROTO`, four (U7 ties; lowest reference).
  - io: U18, `/V_MIDI`, two (U19 ties).
  - seed: J2 (the Seed's socket), `/VIN_MOD`. No IC and no capacitor to `/GND`; bypass return reads unavailable.
- **Not criteria.** `pcb-board.json` is not among the files any `APPROVAL.md` binds (G367), and no figure here sets a
  threshold. Cost if wrong: a pour figure in a run record is about a different part than the owner would have picked;
  re-running the measurement on another subject changes no copper.

## G369: part spacing is the courtyard (courtyards may touch, never overlap), applied by the criteria drafter

**What.** On the six module boards (power, bypass, audio in, audio out, I/O, Seed) the part-to-part spacing is the
footprint courtyard: courtyard to courtyard >= 0 mm, courtyards may touch and never overlap. It replaces G315's 2 mm on
these boards only. The owner's words, docs/known-gaps.md G369 (2026-12-18): *"Let's change the 2mm part to part gap rule
to conform to industry standards instead. That large gap rule was put in place for simpler boards. It doesn't apply
here"*. G315 is not withdrawn and still binds every other board. G369 supersedes G368's direction (a smaller gap chosen
in places): no per-pair figure is drafted. It keeps the board sizes and the zones.

**Why this reading and these figures.** They are the bench's under G341, applied rather than re-derived
(docs/h7-seed-bench/decisions.md CR-BENCH-PART-SPACING-COURTYARD; commits 420940b5 and 5487f7d1). Source: KiCad Library
Convention F5.3, citing IPC-7351C; what was not verified (IPC-7351's own text; a second-hand table putting IPC's nominal
through-hole courtyard up to 0.5 larger than KiCad's library draws it) is in docs/h7-seed-prototype/decisions.md
CR-SEED-PART-SPACING-COURTYARD, unchanged.

**How it is applied** (commit 135154d9):
- `placement-rules.json` `separation.part_to_part`: `min_gap_mm` 2.0 -> 0.0; `what`, `why` and `enforced_by` rewritten
  citing G369; `g315_no_longer_binds_these_boards` added (the bench's key, for six boards). `between_a_part_and_a_standoff_hole`,
  which held OPEN whether G315's finger room was wanted beside a hole, now says that question lapses with the 2 mm (the
  hole's 3.45 courtyard lies inside the 7.0 washer keep-out, which binds there).
- `placement-policy.json` `operations.place`: `--clearance` 2.0 -> **0.25**, required, forbidden at any other value. The
  placer's one clearance is both its courtyard gap and its different-net pad clearance
  (`.tools/krt/py_placer/placement/legality.py`, as the bench cites it), so it cannot go below the boards' 0.25 copper
  clearance (`route-fab-floor.txt`); courtyards then sit at least 0.25 apart, 0.25 stricter than the rule, stated rather
  than hidden. The stale "with the header pair's exception" (deleted in Task 5 round 9) is gone from
  `acceptance_predicate.outside_the_grader`.
- The six `.kicad_dru`, regenerated by `circuits/h7-seed-stack/layout/drc-rules.ts`: rule `"courtyards touch, never
  overlap (G369)"`, `courtyard_clearance` min 0mm at error. `integration/circuits/h7-seed-stack-drc-rules.test.ts` ports
  the bench's two G341 tests to the bypass board (R9 / R10). MEASURED, the bench's figures exactly: raised to 1 mm in a
  scratch copy, each pair fails naming the rule at DRC's own gap (0.0000, 0.0000, 0.0500, 0.3500 at offsets -0.2, -0.1,
  -0.05, 0.25); at the committed min 0, a 0.0000 gap (touching included) fails at error and 0.05 and 0.35 pass. So DRC
  holds a positive gap, a hair stricter than "may touch"; the placer's 0.25 is clear of both.
- Status lines: approved in G367 at 49f3b87f... (rules) and f3bb40db... (policy); this revision awaits the owner. No
  `APPROVAL.md` is edited: each now names hashes the files no longer have, so the runner refuses a run until he rules.

**Derived from 2.0 and left unchanged** (G369 keeps sizes, zones and anchors; each entry now says it was derived at 2.0):
- The board sizes (`board_sizes`, `MODULE_SIZES`): found as the least at which the zone-fit packing packs at 2.0. MEASURED
  by `integration/circuits/h7-seed-stack-zone-fit.test.ts`. Since review fix S3 it checks the zones at the placer's gap,
  0.25, read from the policy: the stricter of that and the rules' 0, and the gap the placer will actually place at. At 0.25
  every zone packs at the committed sizes (fills 4 to 58 %, courtyards grown 0.25; the most is audio in's level_stage).
  Power, audio in, audio out and I/O each pack one mm shallower, and I/O one mm narrower, so the sizes are the least at 2.0
  and not under G369. The test holds the size controls and the C23 C27 negative control at `SIZED_AT_GAP_MM` 2.0, the gap
  they were found at. A second negative control at 0.25 shows the cut strip leaving R29 and R37 unplaced: at 0.25 the caps
  fit beside J38 (about 9.6 wide, not 6.98). The one-mm-smaller check now throws on a resolver refusal rather than passing
  having packed nothing. Red run: with the Seed board added to that check, it passed on a refusal before the fix and failed
  after it.
- The zones, drawn at 2.0: power's north strip depth 5.5 (half the 2.0 gap in it), the Seed board's `seed_side` south of y
  44.0 (MH3's courtyard plus 2.0), the strip beside J38.
- The standoff holes' columns 13.5 and 46.5 (`anchors.ts` `HOLE_COURTYARD_GAP` 2.0, and its test in
  `tests/circuits/h7-seed-stack-anchors.test.ts`), and the Seed's pose (searched at 2.0). Anchors; clear under G369 too.
- The decoupling bound 10.0, derived at 2 mm (kept, as the bench kept it under G341).
- The socket-spacing records (`least_totals_mm2.c`'s courtyards grown 1.0 a side; reading a's 3.77), a search at 2.0.

**The six `floorplan-intent.json` files' prose** (controller ruling, option 1): `g369text.py` in that directory was run
once on the committed intents. It changes text only, in `context.status`, `context.decap_rule`,
`context.legality_budget_reasoning`, `context.height_and_spacing` and the `why_each_zone` notes that cite 2.0. A sentence
that stated 2.0 as the spacing in force now says G369's. A figure a zone was derived at keeps its 2.0 and says "derived
at G315's 2.0, kept under G369". A semantic JSON diff against the previous commit changes only string leaves at those
paths. `.tools/krt` reads none of them: it reads only `context.budget_withheld` from `context`. The resolver
(`tools/pcb/resolve-intent-zones.ts`) reads only `outline_derivation.zones` and `header_edge`.

**The six intents' G367 hashes are broken too.** Review fix S2 (`g369status.py` in that directory, text only, the
semantic diff changing `context.status` alone) gives each intent's status the rules' and policy's treatment: approved in
G367 at its `APPROVAL.md` hash, with this revision awaiting the owner. All six intents therefore go back to him with the
rules, the policy, the fab floor (its status comment changed, no key or value) and the six `.kicad_dru`.
`differences_from_the_bench[0]` is dropped from the policy, since the placer's clearance is no longer a difference.

**WARNING: the scripts in `docs/h7-seed-stack/header-arrangement/round-8/` do not replay to the committed intents.**
`gen12.py` reproduces round 8 (4c3e1919); rounds 9 to 11 (9355433e, 65ae6eb6, 564f78cc) were in-place patches. Re-running
any of them would undo G362 and G363 and bring back the G315 text (that directory's README).

**Cost if wrong.** If the owner meant a non-zero gap, every candidate placed at 0.25 is too tight by that much and is
re-run. If the reading is right but too generous for hand assembly, the boards are harder to build where parts now pack
closest (the busiest zones were 86-97 % full at 2.0).

## G370: the keep-out step (controller rulings, 2026-12-18; implemented in f6c3ec58, 1eac956b, ce0f0fb7)

> **SUPERSEDED IN PART BY THE OWNER'S G373 (2026-12-18): the keep-out now covers U2's whole courtyard, pad row
> included.** Power seed 8's Net-(U1-OUT) tracks entered the band this section left open, at the far side of the pad
> row and at leg 1's corner (depths 0.0025 to 0.25), legal at the router's 0.25 pad clearance because pads 2 and 3 are
> oval inside rectangular courtyard legs; the `route-keepouts` check passed (it judges only the drawn area) and KiCad
> DRC failed the board on G357 (docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts-execution/diag372.md, part
> A). Asked, the owner chose *"Close whole courtyard (Recommended)"*. Power's `pcb-board.json` now declares
> `{ "reference": "U2", "layer": "F.Cu", "keepPadRowOpen": false, "source": "G373" }`; `tools/pcb/route-keepouts.ts`
> `regionArgv` then passes no `--pad-row-clearance`, so the area is the courtyard itself (no code changed). The policy
> gate still passes (`--pad-row-clearance` is only allowed, never required; checked with the runner's
> `requireRouteKeepoutPolicy`). **REFUTED:** the band bullet's *"a narrower band would block nothing more"* - that
> analysis looked only at vias; diag372 part A is the evidence. U2's own /GND, /VIN_9V and /VA_PROTO now reach its pads
> from B.Cu (G373: *"U2's own supply and ground then reach its pads from the back copper"*). The text below is the G370
> record as written, kept visible; each passage G373 overturns is marked **[superseded by G373]**.
>
> **Scratch route with the whole courtyard** (`integration/pcb/route-keepout-power.test.ts` after G373, run 5's
> placement, the same argv): 14 nets routed, 0 failed, 26 vias, 0 DRC errors, 0 unconnected, no track or via in the
> area; the negative control as before (23 vias, G357's 11 track and 1 via items_not_allowed, 1 hole_clearance at
> 11.6019 for 12.05). One placement, one router run each. diag372 part A measured the eight preview seeds with the
> whole courtyard: 0 G357 errors on all eight, vias by seed 0/1/4/1/2/0/6/0 against the runs' 0/0/4/1/2/0/4/0.

The owner chose a runner keep-out step over the power board's laid-down U2 (G370), because the router reads only
clearance rules from the `.kicad_dru` and so never sees G357's (task-6-diagnosis.md cause 2). What was built, and each
choice with its source and its cost if wrong:

- **The board declares it, in `pcb-board.json`** (`"routeKeepouts": [{ "reference": "U2", "layer": "F.Cu",
  "keepPadRowOpen": true, "source": "G370" }]` **[superseded by G373: `keepPadRowOpen` false, `source` "G373"]**,
  `tools/pcb/route-keepout-config.ts`). It is a declaration of a runner
  step, not a criterion: `APPROVAL.md` binds the intent, rules, policy, fab floor and `.kicad_dru`
  (`tools/pcb/approval-record.ts`), not `pcb-board.json`, and the `.kicad_dru` still judges the board. Every key is
  required and refused by name. *Cost if wrong:* if the owner wants a runner step's presence on a board to be approved
  like a criterion, the declaration moves into an approved file and the approval binds it.
- **The policy must list the step.** The runner refuses a board that declares keep-outs, at preflight (before anything
  is written) and again at the step, unless `placement-policy.json` has `operations.route-keepout`, and holds each
  region argv to that entry's flag lists as every engine step is held (`tools/pcb/route-keepouts.ts`
  `requireRouteKeepoutPolicy`). **Corrected after review:** this said the power board was refused for want of that
  entry; the drafter added `operations.route-keepout` in be968260, and the power board's keep-out now passes the gate
  (checked). What stops a power run now is only its `APPROVAL.md`, stale against the revised intent, rules and policy
  until the owner's verdict on them is recorded (G370: "the policy changes and comes back to you with the boards").
  *Cost if wrong:* none to the boards; if the owner rules the step needs no policy entry, the gate is deleted.
- **Where the region comes from: KiCad's pcbnew on the PLACED board** (`tools/pcb/route-keepout.py region`), not a
  coordinate: the part's courtyard on its side as KiCad builds it for DRC (the polygon `intersectsFrontCourtyard('U2')`
  tests), less a band over its pad row **[superseded by G373: no band; the area is the courtyard]**, intersected with KiCad's own polygon boolean.
- **The band [superseded by G373; its cost-if-wrong claim REFUTED by diag372 part A].** The pad row is the line through the part's plated through-hole pads (refused unless collinear to 0.001);
  its body side is the side the courtyard's centre is on. The band is every point nearer the row, toward the body, than
  the pads' own reach toward the body (from each pad's polygon: 1.0 for U2, half the library's 2.0 pad height) plus the
  fab floor's copper `clearance` (0.25, `drafted/h7-seed-stack/layout-criteria/route-fab-floor.txt`), across the row's
  whole length. For U2 the area's edge is 1.25 from the pad centres toward the body: the body (10.5 x 16.15) and the
  three legs to 1.25 above the pads. No figure was chosen. *Cost if wrong:* the clearance read from the floor is the
  router's own pad clearance, so a narrower band would block nothing more; a wider one would wall off pad entries from the
  body side, which the router does not need.
- **The area forbids tracks and vias only**, on F.Cu; pads, pours and footprints are allowed (U2 sits in it; the GND pour
  is on B.Cu). The router blocks vias in it on every layer (`obstacle_map.py` add_rule_area_keepout_obstacles).
- **When:** after the placement grade (the grader does not see the area) and before the pour, on a staged copy of the
  placement (`runs/<seed>/route-keepout/`); recorded in `run.json` as `routeKeepouts` (decl, band figures, polygon,
  areas) and as the `route-keepout-<n>` steps. **The check** `route-keepouts`, after routing: each area is on the final
  board by name, a rule area on its one layer forbidding tracks and vias with the outline drawn (to 0.001), and no track
  on its layer or via of any net touches it (`route-keepout.py survey`, pcbnew collision at zero clearance).

**The figures for the power board [the band's figures superseded by G373; the area is now the 196.0113 mm2 courtyard]** (run 5's placement, U2 at 29.711, 90.475, 0 degrees): courtyard 196.0113 mm2, the
area 177.9898 mm2, the band's 18.0215 mm2 left open. **G357's 12.05 mm hole_clearance region** (the circle 1.75 + 12.05
about the tab hole) is 598.28 mm2; 171.06 mm2 of it is in the courtyard, all of that inside the area, and none of the
courtyard's open band is in it (the band is 13.66 from the hole's edge). The other 427.22 mm2 lies outside the courtyard,
where the rule does not apply (its condition is `intersectsFrontCourtyard('U2')`). The tab hole is wholly inside the
area. Measured with shapely on the region `route-keepout.py` printed.

**What the area does not cover, which the `.kicad_dru` still judges [superseded by G373: with the whole courtyard closed
there is no open band, so the area covers everything G357's track and via rules test].** G357's via rule names the whole courtyard; the open
band is in the courtyard, so a via there would still be a DRC error. The router keeps a via 0.25 from a pad's copper; KiCad's
courtyard reaches 0.245 beyond the pads' long sides and 0.2525 beyond the outer pads' ends, so a via at the router's
clearance can overlap the courtyard only at the row's ends, by about 0.003: measured on the scratch route, none did. U2's own GND, VIN_9V and VA_PROTO stay off its body on F.Cu, which G357 allows: the accepted cost.

**Scratch route** (`integration/pcb/route-keepout-power.test.ts`, run 5's placement committed as
`tests/fixtures/pcb/route-keepout/h7-seed-stack-power-run5-placement.kicad_pcb`, the run's pour and route argv): with the
area, 14 nets routed, 0 failed, 26 vias, 0 DRC errors, 0 unconnected, no track or via in the area, no via under U2; without
it, 14 routed, 23 vias, G357's 11 track and 1 via items_not_allowed and 1 hole_clearance (11.6019 for 12.05), run 5's 13
errors. One placement, one router run each; it shows the router honours the area, not that every placement routes.

## Task 7: the cross-board checks (controller rulings, 2026-12-22)

`tools/stack/stack-check.ts` and `tools/stack/routed-board.ts` check the six approved routed boards (each
LAYOUT-APPROVAL.md `kicad-pcb` row, held to its sha256), and
`integration/circuits/h7-seed-stack-routed-boards.test.ts` holds them. No figure is chosen here. Each item below is a
reading the implementer made where the plan left one open, ruled by the controller, with its cost if wrong:

- **The overhang region is read from the routed outlines.** The F-face limit (`heightLimit()`, 13.6) holds where
  another board can stand over a part, by the approved rule's own test (G359, placement-rules.json
  `heights.where_it_binds`). The other board's width and depth are read from ITS routed file's Edge.Cuts, the board
  that will be fabricated, rather than from `MODULE_SIZES`, which the rule names. The check's outline test holds every
  routed outline equal to `MODULE_SIZES` to 0.01, so the two give the same region today. *Cost if wrong:* none while
  the outline test holds. If a board were ever routed at another size, the outline finding fires first, and the
  height region follows what is fabricated, not what was planned.
- **Two depth figures, each stating what it includes.** `modules`, 105.054: from the frontmost module board's B face to
  the top of the rearmost board's tallest part. That is 5 x the 17.6 pitch, plus the Seed board's 1.6, plus the seated
  Seed's 15.454. `withFrontReach`, 115.644: `modules` plus the longest reach past B on any board, the largest of every
  board's ESQ tails and trimmed leads (the tails' 10.59), since any of the five boards in front of the Seed board may be
  frontmost. Both exclude the controls board (G356), whose distance behind the panel and own thickness are undecided
  and are to be added. *Cost if wrong:* the stack's real depth is larger by the controls board's distance and
  thickness. Against a 406.4 case that leaves 290 mm for them, so no reading of either figure changes the outcome.
- **The case depth is taken from the bench's `EURORACK_MAX_DEPTH_MM`.** That is 406.4, the owner's 16 in, G336, in
  circuits/h7-seed-bench/layout/outline-size.ts. Plan 3 Task 1's case record (circuits/h7-seed-stack/panel/case.ts) is
  released and carries no depth. The stack spec's owner decision 2 repeats the same case's figure ("there's at least
  16 inches of depth behind the front panel"). *Cost if wrong:* if the stack is ever fitted to another case, the figure
  is the wrong case's. It belongs in case.ts then, by a change to the released panel file that goes back to the owner.
- **Review Focus 2's negative control acts on the height record.** A part's height is not in the `.kicad_pcb`: the
  check reads it by reference from the census (`heights.ts` `heightCensus`), injected as a `HeightSource`. So the
  control raises the record of power C5 (CP_Radial_D8.0mm, 13.0) to the limit plus 1.0, 14.6, and checks a copy of the
  power board, which is otherwise unchanged. *Cost if wrong:* a fault in reading a part's height from the board itself
  would not be exercised. There is no such reading: a height is a property of the footprint and part, not of the
  placement, and the census and the board-model check hold every footprint to the model.
