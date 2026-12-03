Plan 2 survey: geometric inputs for the h7 Seed prototype layout (layout B, 1590BB-size box)
=========================================================================================

Read-only survey of branch feature/digital-pedal-platform at a796c430, 2026-12-02. No repo file was edited.

Provenance tags used on every figure:
- [OWNER] an owner measurement or owner decision (F-n, O-n, quoted words).
- [DATASHEET] a vendor drawing / data-sheet figure (as transcribed by the pedals envelope study or by this repo).
- [DERIVED] controller / paper-analysis arithmetic (the pedals S1 envelope study, a controller ruling, or my own arithmetic here, which is marked "this survey").
- [KICAD] read from an installed KiCad footprint on disk (/Applications/KiCad/KiCad.app/Contents/SharedSupport/footprints), by script; graphic extents, not a data sheet.

Abbreviations: MC = docs/h7-platform/mechanical-and-controls.md; SPEC = docs/superpowers/specs/2026-12-01-h7-seed-tht-prototype-design.md; PD = docs/h7-seed-prototype/decisions.md; HD = docs/h7-platform/decisions.md; LCF = docs/h7-platform/layout-carry-forward.md; OI = docs/h7-platform/open-items.md; SVG = docs/h7-platform/layout-B.svg.

**No machine-readable copy of layout B exists.** The grep over *.ts/*.json/*.py for "layout b|layoutB|LAYOUT_B" and for the coordinates 84.16 / 112.66 / 87.16 finds only prose, SVG and `docs/superpowers/specs/2026-12-01-h7-seed-tht-prototype/panel-positions.py` (a drawing script, hard-coded numbers). circuits/h7-platform has no coordinates. MC §8 line 428: the pedals analysis code (`controlLayout.ts`, `enclosure.ts`, ...) "stays behind: no code crosses". The plan must transcribe the MC §4.1 table (and SVG lines 114-162) into an anchor file itself, citing them.

-------------------------------------------------------------------------------
1. The box
-------------------------------------------------------------------------------

| Item | Value | Source | Tag |
|---|---|---|---|
| Model | Hammond 1590BB size, landscape; designed to the owner's Tayda 1590BB-style reference box | MC:42-44; HD O-17 (HD:199-212), R-62 (HD:1313-1320) | [OWNER] box choice; R-62 is a controller ruling on owner facts |
| Prototype uses it | "The 1590BB-size box and layout B" | SPEC:90 | [OWNER] |
| Inside plan at the top panel | 112.66 x 87.16 | MC:141 (Hammond drawing SECTION B-B / A-A) | [DATASHEET] |
| Wall draft | inside 113.83 x 89.50 at the rim (Hammond's drawn rim, 27.75 down) | MC:141, MC:46 | [DATASHEET] |
| Inside plan at the board (10.7-12.3 down) | ~113.11-113.18 x 88.06-88.20 by linear interpolation of the draft | this survey | [DERIVED], not stated anywhere in the repo |
| Top panel thickness | 2.25 | MC:140 | [DATASHEET] |
| Box rim (bottom of walls) below top panel inner face | 30.0 | MC:136; F-5 (HD:477-482) | [OWNER] |
| Back plate lip top | 28.0 (posts measured ~28.3; 28.0 taken) | MC:137; R-62 | [OWNER] + [DERIVED] |
| Back plate inner face inside the lip | 31.0 | MC:138 | [OWNER] arithmetic |
| Lip band width | within 4 of the inside wall, ASSUMED, not measured | MC:139; OI:108 ENCLOSURE-FIRST-BUILD | [DERIVED] assumption |
| Lid-screw bosses | 4x 6-32 UNC, centres 103.50 x 78.00 apart (so each 4.58 from both walls); boss diameter NOT dimensioned | MC:142; OI:109 | [DATASHEET] |
| Corner allowance | 9.58 x 9.58 square in each corner (boss centre + 5.0), provisional | MC:142; SVG:119-122 | [DERIVED] |
| Wall thickness (side and rear walls) | NOT IN THE REPO | - | gap (see 8) |
| Board top face z | 10.7 below the top panel's inner face (RV16AF-41 mounting face seats on the panel, D = 10.7) | MC:50-52 EC-BOARD-HEIGHT; F-1 | [OWNER] intent ("about 10mm") + [DATASHEET] pot depth |
| Board thickness / underside | 1.6; underside 12.3 down | MC:50-51 | [DATASHEET] PCBWay |
| Room below the underside: centre (to back plate) | 18.7 | MC:146-154 FIG-ROOM-UNDER-BOARD | [DERIVED] from [OWNER] |
| Room below the underside: over the lip band (within 4 of a wall) | 15.7 | MC:153 | [DERIVED] |
| Room below the underside: to the rim (wall below a wall opening) | 17.7 | MC:154 | [DERIVED] |
| Room above the top face | 10.7 to the panel's inner face; under each pot body only 1.6 (pot body rear face 10.7 - 9.1) | MC:50, MC:251 (FIG-SOCKET-TAILS) | [DATASHEET] RV16AF-41 side view |
| Under a footswitch collar (14.05 square keep-out) on the top face | parts at most 4.70 (stack-up a) / 2.61 (stack-up b) | MC:396 | [DERIVED] |
| Mechanical tolerance | 1 mm on every position; margins quoted "after the tolerance" | MC:13, MC:285 | [DERIVED] rule |
| Powder coat allowance on holes | +0.4 | MC:158, MC:393 | [DERIVED] |

Not in force (do not use): Hammond's inside height 29.75 / rim 27.75 and their 17.45 / 15.45 room (MC:46).

-------------------------------------------------------------------------------
2. The audio board outline, origin and axes, mounting
-------------------------------------------------------------------------------

**Frame** (MC:21): "the box frame for plan positions is layout B's: seen from above, x 0 ... 112.66 from the left wall, y 0 ... 87.16 from the rear wall toward the player, at the top panel". Rear wall at y = 0, front (player) wall at y = 87.16. If KiCad's view is "from above" with the rear wall at the top, box y = KiCad y (both grow downward on screen) and underside parts go on B.Cu. [DERIVED, this survey's reading.]

**Outline: no coordinates exist in the repo.** SPEC:307-310 defines it in words: "the full design's audio board outline in layout B (the room inside the 1590BB-size box, the lid-screw bosses' allowances, MC §2 and §4.1), plus the two hung footswitch boards, which are separate small boards", and SPEC:377-380 leaves "the board outline, from the box sizes and the corner allowances" to the builder. Figures it is computed from:
- the inside rectangle 0..112.66 x 0..87.16 at the top panel (larger at board depth, see 1);
- the four 9.58 x 9.58 corner notches: (0..9.58, 0..9.58), (103.08..112.66, 0..9.58), (0..9.58, 77.58..87.16), (103.08..112.66, 77.58..87.16) (SVG:119-122);
- an edge clearance to the walls: **not stated anywhere** (only the general 1 mm tolerance, MC:285). Layout B puts the jack and relay bodies at x = 0 / 112.66 and y = 1.5, so the board edge can sit inside the jack bodies' wall end.
- Ø7.0 hole through the audio board on each footswitch axis, (25.50, 77) and (87.16, 77) (MC:394; OI:112). [DERIVED]

**Mounting holes:** none in layout B. "The board is located by the pot bushings in their own panel holes" (MC:412) and the jack nuts. [DERIVED] Note: an all-button fit (no pot fitted) leaves the board located only by the jack and DC-jack fixings; no source addresses it.

-------------------------------------------------------------------------------
3. Every panel-mating part in layout B, mapped to the prototype
-------------------------------------------------------------------------------

All positions are the MC §4.1 table (MC:267-277), cross-checked against SVG:114-162; SVG gives body rectangles. "Owner" here means the position is layout B, which the owner chose (O-18, HD:216-224; "Every control, footswitch, LED, jack and relay position is the one he saw", HD:221) [OWNER]; sizes are the envelope study's [DERIVED/DATASHEET]. Rotations are not stated in the source; the rotation column is this survey's reading from the footprints on disk [KICAD + DERIVED].

| Layout B part | Prototype id -> designator (designators.ts) | Box x, y | Face | Panel hole / mating | Rotation note |
|---|---|---|---|---|---|
| J_OUT_L | bypass_j_out_l -> J6 | body x 0..20.86, y 11.05..29.75, centre y 20.4 (left wall) | underside | left wall, Ø11.4 + 0.4 = Ø11.8, axis 8.14 below the underside (20.44 below panel), hole spans 2.24..14.04 below the underside | NMJ6HCD2 footprint front (bushing) is +x of pad T; rotate 180 so the bushing points to -x (left wall) |
| J_OUT_R | bypass_j_out_r -> J7 | x 0..20.86, y 30.85..49.55, centre 40.2 | underside | as J_OUT_L | as J_OUT_L |
| J_EXP | io_j_exp -> J16 | x 0..20.86, y 50.65..69.35, centre 60.0 | underside | as J_OUT_L | as J_OUT_L |
| J_IN_L | bypass_j_in_l -> J4 | x 91.80..112.66, y 11.05..29.75, centre 20.4 (right wall) | underside | right wall, Ø11.8 | bushing to +x, rotation 0 |
| J_IN_R | bypass_j_in_r -> J5 | x 91.80..112.66, y 30.85..49.55, centre 40.2 | underside | right wall, Ø11.8 | as J_IN_L |
| J_DC | power_j_dc -> J3 | x 98.11..112.66, y 52.25..61.75, centre 57.0 (right wall) | underside | "its whole 9.00 x 11.00 front face + 0.4", spans -0.2..11.2 below the underside; plug axis 6.50 from the board; front face 13.75 ahead of pin 1 (so pin 1 at x ~98.91) | project footprint: pin 1 at origin, front face at -13.75 along -x; so rotate 180 for the right wall |
| POS1, POS2, POS3 (rear row) | panel_rv_pos1..3 -> RV5, RV6, RV7; panel_sw_btn1..3 -> SW1..SW3 (+ R_PU R83, R86, R89) | shaft axes (28.50, 22), (56.33, 22), (84.16, 22); pot pin row 16 FORWARD of the shaft (y 38) | top face | pot: M7 bushing hole (size NOT in the repo; per-effect drilling, O-18); button: Ø4.0 drilled, axis within 0.25 of hole centre | RV16AF-41 project footprint: origin pad 1, pins at 5 pitch along x, shaft axis at (5, -16) in footprint coords (pins +16 in y from the axis), so rear row = rotation 0; SW_PUSH_6mm pads 6.5 along x, 4.5 along y, centred on the axis, rotation 0 (matches SVG lead fields 8.3 x 6.5 at SVG:149-160) |
| POS4, POS5, POS6 (front row) | panel_rv_pos4..6 -> RV8, RV9, RV10; panel_sw_btn4..6 -> SW4..SW6 (+ R92, R95, R98) | (28.50, 49), (56.33, 49), (84.16, 49); pin row 16 REARWARD (y 33) | top face | as above | pot rotated 180 |
| LED1 | panel_led1 -> D8 | (42.00, 77) | top face | LED hole size NOT in the repo; "LED spacers" an open G-L1 item | LED_D5.0mm: pad 1 at origin, pad 2 at +2.54; body centre at +1.27 |
| LED2 | panel_led2 -> D9 | (70.66, 77) | top face | as LED1 | |
| FSW1 actuator axis | (hung board) panel_sw_fsw1 -> SW7, panel_j_fsw1_hung -> J13; main-board header panel_j_fsw1 -> J12 | axis (25.50, 77); collar 14.05 square (y 69.97..84.03) | top panel | Ø13.4 + ISO 7089 M12 washer under the outside nut (R-55, MC:393); audio-board Ø7.0 hole on the axis | |
| FSW2 actuator axis | SW8, J15; main-board J14 | (87.16, 77) | top panel | as FSW1 | |
| FSW1_BOARD (hung) | J13 + SW7 on their own small board | x 13.5..37.5, y 70.5..85.5 (24 x 15, provisional) | below the audio board on spacers | none | switch turned 90 deg, pads across the board |
| FSW2_BOARD (hung) | J15 + SW8 | x 75.16..99.16, y 70.5..85.5 | below | none | |
| K_BYP_OUT (left rear corner) | bypass_k_byp_out -> K2 | x 12.25..22.75, y 1.5..8.5 | underside | none | long axis along x |
| K_BYP_IN (right rear corner) | bypass_k_byp_in -> K1 | x 89.91..100.41, y 1.5..8.5 | underside | none | |
| Module outline, turned 90 deg | Seed sockets seed_j_seed_a -> J1 (contract 1-20), seed_j_seed_b -> J2 (21-40) | outline x 28.85..83.82, y 10.70..65.82 (55 x 55; SVG has x 28.84); socket bodies x 30.53..81.83, y 11.70..14.74 (J_MOD_A) and 26.94..29.98 (J_MOD_B) | underside | none | rows run along x, 15.24 apart; row A pins at y 13.22, row B at y 28.46 |

Sources: positions MC:269-277; jack hole and heights MC:164-165, MC:177, MC:188; DC jack LCF:73 and PD:432-464; button hole MC:412; footswitch MC:393-396; hung boards MC:277, MC:397; relays MC:166, MC:275; module MC:276, MC:212, MC:253; prototype ids `circuits/h7-seed-prototype/designators.ts` lines 14, 16, 22, 74-86, 87, 92-93; hung boards `circuits/h7-seed-prototype/blocks/panel.ts:147-150`.

Derived spacings (MC:279, from `layouts.md`): knob centres 27.83 across, 27 front-to-back; footswitches 61.66 apart, 10.16 from the inside front wall; LEDs 16.5 inboard of each footswitch. Plan-check rules (MC:283-290): clearance 1; knobs at least 4 apart; knob to footswitch nut at least 10; relay to its jacks within 10; LED to its footswitch within 20; pot leg row 16 off the shaft.

**Seed pin positions in the box frame** [DERIVED, this survey; read with the handedness caveat below]. The envelope's own numbers fix the module-frame -> box-frame map: FIG-USB-PLUG-COLUMN's column (box x 28.97..35.97, y 30.31..43.16, MC:259) is the 12.85 x 7 section centred on J_USB_MOD (module frame x 18..29.03, y 45.23..50.47, MC:210), which solves to box x = 80.32 - my, box y = 13.22 + mx. So contract pin 1 lands at box (80.32, 13.22), pin n (1..20) at x = 80.32 - (n-1) x 2.54 on y 13.22; pin 21 opposite pin 20 at (32.06, 28.46), pin 40 opposite pin 1 at (80.32, 28.46) (numbering, module-interface.json:17-20; architecture.md:127-128). Pin 1 is at "the USB-connector end" of a Seed (module-interface.json:20), so on this reading the Seed's USB end is at the right (x ~81), facing J_IN_L.
- **Handedness caveat, to settle before placing J1/J2.** The module frame is "seen from the module's component face" (MC:21) and that face points toward the back plate, while the box frame is "seen from above"; a map between those two views should be a reflection, but the envelope's numbers give a pure rotation. Either the envelope ignored handedness or there is an unstated convention. OI:112 (AUDIO-BOARD-MECH-LAYOUT) carries the open requirement: "the socket footprints on the back layer, each contract pin checked to land on its socket position with the module plugged in from below"; architecture.md:128 warns "A mirrored footprint would put VIN on a signal pin". The plan should derive pin 1's box position from the Seed's top-view pinout flipped face-down, not from the envelope's numbers, and say which end the Seed's USB lands at.
- Useful for routing order (same caveat): pins 36/37 (USB_DM/DP, J2 pads 16/17) at x ~70.16 / 72.70 on y 28.46; pins 14/15 (MIDI TX/RX) at x ~47.30 / 44.76 on y 13.22.

-------------------------------------------------------------------------------
4. The rear wall between the relays (panel USB-C, MIDI IN, MIDI OUT)
-------------------------------------------------------------------------------

- Owner: "Space A--the rear wall" (SPEC:94). Order and spacing: "controller ruling (the owner may override), left to the layout, which shows it to the owner as a render" (SPEC:94). [OWNER] position, controller order.
- The question's drawing defines space A as x 24..89, y 0..10, "about 65 wide", "approximate; the layout would confirm each fit" (panel-positions.py:20, :60-61). [DERIVED]
- Exact free span between the relay bodies: x 22.75..89.91 = 67.16; less 1 mm each side, 23.75..88.91 = 65.16. [DERIVED, this survey]
- **Free depth from the rear wall is the binding figure, and it is small.** On the underside, between x 28.85 and 83.82 the module outline starts at y 10.70 (9.70 after the 1 mm clearance); the Seed socket bodies start at y 11.70 (x 30.53..81.83). Outside the module outline, the strips x 23.75..27.85 and 84.82..88.91 are ~4 wide. Relays occupy y 1.5..8.5 only at x < 22.75 and x > 89.91. [DERIVED]
- The parts [KICAD, footprint graphics, not the data sheets]:
  - SJ1-3523N (`Connector_Audio:Jack_3.5mm_CUI_SJ1-3523N_Horizontal`): body 12.0 wide (x -6..6), 11.0 deep (y -7.7..3.3) plus a shoulder 9 wide to y 4.5 and a nose 6 wide to y 6.3: **14.0 deep overall**; courtyard 12.5 x 14.5. The footprint carries an Edge.Cuts reference at y 3.1..4.5 (board edge just behind the nose). Height and axis height not in the footprint.
  - USB4085 (`Connector_USB:USB_C_Receptacle_GCT_USB4085`): body 8.95 wide x 9.17 deep (Fab x -1.5..7.45, y -0.56..8.61; a Fab line at y 6.1, probably the board-edge / mouth reference); courtyard 10.55 x 10.17. Height and which edge is the mouth: data sheet.
- **Consequence [DERIVED, this survey]:** a 14.0-deep TRS jack on the underside, at any x between the relays, either crosses the module outline (y 10.70) / Seed socket bodies (y 11.70) or needs an x strip wider than the ~4-6 available outside them. The USB4085 (9.17) fits in front of the module outline only with its mouth at the wall. Options the geometry allows, for the controller (not made here): (a) the TRS jacks on the **top face**, rear strip: pot bodies (Ø17 at y 22, 1.6 above the board) leave a 12-wide jack clear in plan when centred between pot columns (for example x ~42.4 and ~70.2: at y 15 the POS1 body spans x 23.7..33.3 and POS2 51.5..61.2), height under the 10.7 to the panel; (b) relax the module-outline keep-out to the Seed's own outline (only if the board need not take our own module; SPEC:165-166 says "with it fitted this path is silent", which reads as the board taking our module, so this is a ruling, not a given); (c) move a relay. Each changes something the owner saw, so the render goes to him.
- The full design's USB-C position rule (LCF:69, "this document's reading"): "the connector then sits where that path to the socket is short", i.e. near pins 36/37 (x ~70 on the reading in 3). Not binding on the prototype; a hint for the order.
- Wall openings for the three parts: none exist in layout B (SPEC:357-363); their sizes and z are the layout's. A USB-C plug's shell must reach the receptacle through the wall, so wall thickness decides whether the mouth sits flush with the inner face or must protrude into the wall (gap, 8).

-------------------------------------------------------------------------------
5. The hung footswitch boards
-------------------------------------------------------------------------------

Full design (MC §5, R-56 HD:355-363):
- Outline 24 x 15 (provisional), FSW1 board x 13.5..37.5 y 70.5..85.5, FSW2 x 75.16..99.16 y 70.5..85.5, so the board centre is 1 mm forward of the axis (y 78 vs 77) (MC:277; OI:112 "provisional"). [DERIVED]
- Switch on the hung board's top face, centred on the actuator axis, turned 90 deg, pads across the board, 1.80 from each spacer (MC:397). [DERIVED]
- Attachment: two Würth WA-SMSI 9774050360R M3 **SMT** spacers, 5 mm, soldered to the audio board's underside; shims (ISO 7092 M3, 0.5 each) on the screws; hung board screwed to the spacers from below (MC:352, MC:398). Spacer centre positions are **not given numerically** anywhere. [DERIVED]
- Connection in the full design: a 2-pin straight TSW header soldered through BOTH boards at final assembly; audio-board holes 7.75 along (toward the wall) and 6.0 toward the player from each axis, i.e. FSW1 (17.75, 83.0), FSW2 (94.91, 83.0) (MC:398; OI:112). [DERIVED]
- **The prototype connects differently**: a 1 x 2 TSW-102-07-G-S on each hung board AND a 1 x 2 on the main board, "joined by a two-wire lead, which is not a board part" (PD:1122-1128; panel.ts:26-28, :140-150). So the main-board header (J12, J14) is not tied to the 7.75 / 6.0 position, and the stack-up no longer depends on a straight-through header's post length. [controller ruling]
- **The SMT spacers conflict with anti-goal 3** (every fitted part through-hole) if they are fitted on the audio board; the model carries no spacer part (designators.ts has none). A through-hole standoff or screw-through scheme is unruled. A screw head on the audio board's top face lands inside the collar keep-out (<= 4.70 / 2.61, MC:396). [gap: controller ruling]

Stack-up figures (MC §5) and what the B3F-1000 rework needs:

| Figure | Full design value | Source | B3F-1000 (prototype, PD:278-292) |
|---|---|---|---|
| Spring tip below the panel, stack-up (a) collar on panel | 11.00 Alpha / 10.90 PBS-24-MP | MC:330 | unchanged (actuator figure) |
| Spring tip, stack-up (b) panel between nuts | 13.00 / 13.09 | MC:331 | unchanged |
| Spring rate bound | 0.87..1.63 N/mm | MC:341 | unchanged |
| Cap travel | 5.1 / 4.97 | MC:322 | unchanged |
| Switch height | LSH 7.00 (build A), 4.30 (build B) | MC:358-359 | 4.3 +/-0.2 (A070-E1-08 p. 4) [DATASHEET as transcribed in PD:287-288] |
| Switch force | 1.6 +/-0.5 N (1.1..2.1) | MC:335 | 0.98 +/-0.29 N (0.69..1.27) (PD:287) |
| Switch travel | 0.25 +0.2/-0.1 (largest 0.45) | MC:335 | pretravel 0.25 (PD:288); tolerance and total travel NOT transcribed |
| Actuator diameter | 3.6 taken | MC:335 | NOT in the repo (spring tip reaches 1.75 from the axis, MC:395, so the plunger radius must be >= 1.75 + margin) |
| End-stop / static load rating | 50 N / 3 s | MC:335, MC:367-368 | NOT in the repo; must cover 8.42 N (spring max) and 32.36 N (actuator figure at worst) |
| Operating temperature | -20..70 C | MC:371 | NOT in the repo; needs >= 57 C envelope |
| Rest-gap rule 1 (preload) | <= 0.2 (0.33 N = 30 % of LSH 1.1 N) | MC:345 | 30 % of 0.69 N = 0.21 N -> 0.127 mm at 1.63 N/mm [DERIVED, this survey]: the window floor moves |
| Rest-gap rule 2 (full stomp) | weakest spring pushes >= 2.1 N | MC:345 | >= 1.27 N |
| Windows | Alpha 0.80..1.22, PBS 0.80..1.09 | MC:347 | to recompute with the two rules above |
| Switch top below panel | 12.30 + spacer + shims - switch height; A 11.80, B 14.00 | MC:352-359 | build B: 12.30 + 5 + 1.0 - 4.3 = 14.00, same as the LSH build B [DERIVED]; build A needs spacer + shims = 3.8, not a 0.5-step sum on a 5 mm spacer; a 4 mm spacer gives 12.00 (PBS gap 1.10, 0.01 outside its old window) [DERIVED, this survey] |
| Depth chain | collar, board 10.70, tip, switch top, underside 12.30, switch body top, hung board top 18.80 (A) / 18.30 (B), underside 20.40 / 19.90, lip 28.00 | MC:377-387 | add the B3F's lead length below the hung board (THT) against the 28.0 lip |
| Hung board over the lip | 7.60 (A) / 8.10 (B), 6.60 / 7.10 after tolerance | MC:167, MC:397 | add THT lead protrusion |
| Audio-board hole | Ø7.0 on each axis (spring Ø5.0 + 1 a side) | MC:394 | unchanged |

Which stack-up (a or b) the prototype targets is not stated: R-56 says design for both (HD:355-363); CR-SEED-FOOTSWITCH chose the height of build B only (PD:289-290: "The rework itself is the layout's").

-------------------------------------------------------------------------------
6. Heights: what to check, against which figure
-------------------------------------------------------------------------------

Faces and rooms: top face 10.7 to the panel (1.6 under a pot body; 4.70 / 2.61 under a footswitch collar); underside 18.7 centre, 15.7 within 4 of a wall, 17.7 to the rim (section 1). Each less the 1 mm tolerance (MC:158).

| Check | Figure | Source |
|---|---|---|
| Seed clears the back plate | Seed tallest part 16.08 below the underside vs 18.7: 2.62 / 1.62 after tolerance. Inputs: datasheet v1.2.0 p. 10 (8.4 underside-to-pin-tip, 5.6 top-to-tallest part), Seed header insulator ASSUMED 2.54, Mill-Max 4.19 insulator, 3.71 bore; Seed 2.15 proud of the sockets; Seed PCB 8.88 below the underside | MC:239-247 FIG-SEED-IN-SOCKETS; SPEC:137-142 ("must show the Seed clears the back plate ... or say plainly that it does not") [DATASHEET + DERIVED] |
| Our module (if the board is to take it) | 15.17 vs 18.7: 3.53 / 2.53 | MC:162, MC:228-237 |
| ¼ in jacks over the lip | 15.67 tall; bottom 27.97 vs lip 28.0: 0.03 / -0.97, accepted only on the owner's reference pedal + first-build check | MC:164, MC:173-180 [OWNER-accepted] |
| ¼ in hole above the lip's top | 1.66 (0.66) | MC:164, MC:169 |
| DC jack | 11.00 tall, axis 6.50: 4.70 / 3.70 | MC:165 |
| Relays | G6K-2F-Y 5.2 vs 15.7: 10.50 / 9.50 (G6K-2P-Y height to read from K106-E1-11 p. 6) | MC:166 |
| Hung boards | 8.1 at the deeper build vs lip | MC:167 |
| Leads of top-face parts over the module/Seed outline | trimmed to <= 1.4 below the board, no lead over the socket bodies | MC:100-104 EC-LEAD-TRIM |
| Seed socket tails under the rear pot bodies | tail 3.18 -> 1.58 above the top face vs 1.6 under the pot body: 0.02; trim to <= 0.6 | MC:249-253 FIG-SOCKET-TAILS |
| **Every underside THT part's leads under a pot body** (new for a THT board) | same 1.6 room above the top face as the socket tails: trim rule needed for any underside THT part inside a pot body's Ø17 | [DERIVED, this survey] from MC:251 |
| Tall THT parts of the prototype (heights NOT recorded; read each data sheet) | LM2940CT-12 TO-220 (U2); R-78E3.3-0.5 (U1); 8 x 11.5 electrolytic UPJ1V101MPD (C5); 5 x 11 electrolytics (C_DC, bulk 10 µF); C_SHLD disc Ø12 2 kV (C87); TSW headers + SNT shunts (selectors J8-J11, links J20, spare J21, FSW J12/J14); DIP-14/8/6 ICs; RM-065 trimmers (RV1-RV4); G6K-2P-Y relays. Top face allows < 9.7; anything taller goes underside outside the module outline or lies down | parts.ts:39-171; PD:229-262, PD:1277-1287; LCF:32 lists the tall electrolytics as a box-depth check |
| Button stem proud of the panel | 17 +/-0.2 stem -> 4.05 proud (2.85 worst) | MC:404-413 |
| Pot nut thickness vs panel; LED height / spacers | open G-L1 items, no figures | LCF:32; OI:112 |

-------------------------------------------------------------------------------
7. The Seed: outline, USB port, debug connector
-------------------------------------------------------------------------------

- **Recorded in the repo:** only heights from datasheet v1.2.0 p. 10 (8.4, 5.6), the drawing showing parts only on the top face (MC:237), the 2.54 / 15.24 pin grid (module-interface.json:17-18), pin 1 at the USB-connector end in the D0-D14 row (module-interface.json:20; architecture.md:128). The insulator height is an assumption (MC:241, MC:247).
- **NOT recorded anywhere:** the Seed's plan outline (length, width, overhang past the end pins), its USB port's type, position and mouth direction, the debug (SWD) connector's type and position, and any measurement of the owner's fitted Seed. grep for Seed outline / SWD / ST-Link geometry in docs/h7-platform, docs/h7-seed-prototype and both circuits trees finds only the owner quotes (SPEC:229-255; bring-up.md:237-247).
- The spec forbids a remembered drawing: "the layout uses the fitted Seed's measured connector and debug-connection positions, never a remembered drawing" (SPEC:251-255). The repo's documents say micro-USB (firmware-facing-requirements.md:31); the owner says USB-C (SPEC:252-253). Unresolved.
- **A likely conflict the layout must check [DERIVED, this survey]:** the Seed's rows run along x (socket bodies x 30.53..81.83), so its USB end faces a side wall. On the section-3 reading the USB end is near x ~81 and J_IN_L's body occupies x 91.80..112.66 over y 11.05..29.75, the same y band as the Seed (rows at 13.22 and 28.46), and 15.67 deep, past the Seed's depth. On the mirrored reading it faces J_OUT_L (x 0..20.86, same y band). Either way the space in front of the port is about 10 mm to a ¼ in jack body, and the owner wants to plug in "from the underside" with the board in the box (SPEC:242-249). Whether a plug fits depends on the port's measured position and the plug the owner uses.
- **What the owner would need to measure** on his fitted Seed (component side up, USB end at the top, pin 1 top-left as the pinout shows):
  1. Board outline: length and width, and the distance from pin 1's centre to each edge.
  2. USB port: connector type (micro-B or C); the mouth's plane relative to pin 1 (along the rows) and how far it overhangs the board edge; its centre across the board relative to pin 1; its height above the Seed PCB.
  3. Debug connector: what it is (header, pads, Tag-Connect, 2 x 5 1.27 mm, etc.), which face it is on, its centre relative to pin 1, its height, and which way the ST-Link cable leaves it.
  4. Anything on the header (bottom) face, since the datasheet drawing shows nothing there and the 1.4 mm lead-trim budget assumes that.
  5. The header insulator height and the proud height once seated (the 2.15 is computed from an assumed 2.54 insulator; OI MODULE-SOCKET-MATE).
  6. The plugs he will use (USB plug overmold length / width / right-angle or straight; ST-Link cable connector), so the clear space in front of each can be drawn.
  7. The Seed revision (Rev5 / Rev7), since the board differs (SPEC:344-350).

-------------------------------------------------------------------------------
8. Gaps: figures the layout needs that the repo does not hold
-------------------------------------------------------------------------------

| Gap | Who can supply it |
|---|---|
| Machine-readable layout B (anchor coordinates) | controller: transcribe MC:267-277 and SVG into a checked data file |
| Board outline coordinates: edge clearance to the walls, corner notch shape (square 9.58 vs boss diameter) | controller ruling; boss diameter from the supplier's drawing or the owner measuring his box (OI:109 ENCLOSURE-DRAWING-CHECKS) |
| Wall thickness (side and rear) | owner measuring his box, or the Hammond/Tayda drawing |
| Box actually matches the reference (rim, posts, lip band width) | owner measuring an ordered box (OI:108) |
| Handedness: which end of the socket rows is contract pin 1 in the box frame | controller derivation from the Seed's top-view pinout flipped face-down; checked in the layout (OI:112) |
| Whether the board must take our own module (keep the 55 x 55 module outline and its USB plug column clear) or only the Seed | controller ruling, possibly owner; SPEC:165-166 implies it does |
| Seed outline, USB port, debug connector, plugs, revision | owner measuring his Seed (section 7) |
| Rear-wall order, spacing, face (top/underside) and z for USB-C and the two TRS jacks; their wall openings | controller ruling, shown to the owner as a render (SPEC:94) |
| SJ1-3523N height, axis height and mouth position; USB4085 height, mouth edge, mating-face offset | data sheets (Same Sky SJ1-352XN 09/12/2024; GCT USB4085 Rev B) |
| G6K-2P-Y body height and lead length | data sheet K106-E1-11 p. 6 |
| B3F-1000 total travel and tolerance, plunger diameter, static load / end-stop rating, temperature, lead length; other B3F heights if build A is to be met | data sheet Omron A070-E1-08 |
| Which footswitch stack-up (a, b or both) the prototype targets | controller (R-56 says both) |
| Hung-board spacers: a through-hole part, positions, screw heads vs the collar keep-out | controller ruling + data sheet |
| Hung-board internal layout: header position, wire lead length | controller |
| Pot panel hole, LED panel hole, LED height / spacer, pot nut thickness vs panel | data sheets (RV16AF-41, WP7113ID) + controller (OI:112 G-L1 items) |
| NMJ6HCD2 rear extent (see 9) | Neutrik drawing |
| Heights of every tall THT part (section 6 list) | data sheets |
| Trim rule for underside THT leads under pot bodies | controller ruling (extends EC-LEAD-TRIM / FIG-SOCKET-TAILS) |
| Mill-Max socket hole size from its drawing (the generic KiCad footprint drills 1.0) | data sheet (OI:112 asks for it) |

-------------------------------------------------------------------------------
9. Do the prototype's parts mate with the panel the way layout B's parts do?
-------------------------------------------------------------------------------

| Part | Layout B part | Prototype part | Same panel-mating geometry? |
|---|---|---|---|
| Pots | Alpha RV16AF-41 B10K | same (CR-SEED-POT, PD:394-430) | Same part, so same D = 10.7, M7 bushing, pins 16 off the axis. Differences: the project footprint leaves out the Ø7.5 and Ø3 holes (panel features, ruled PD:422-430); pad numbering 1-2-3 is read from the circuit diagram, not from a labelled hole, "should check it against a fitted part" (PD:416-419) |
| Buttons | HCTL TC-6610-17-100G | same, footprint SW_PUSH_6mm (PD:333-337) | Same |
| ¼ in jacks, J_EXP | Neutrik NMJ6HCD2 | same, KiCad `Jack_6.35mm_Neutrik_NMJ6HCD2_Horizontal` (PD:330-332) | Same part. **Flag [KICAD]:** the footprint's body runs from the bushing face at x 16.7 back to -3.91, plus a rear block to -6.83 (8.7 wide), i.e. ~23.5 from the bushing face, while layout B gives the jack 20.86 from the wall. If the rear block is real, J_OUT_R (y 30.85..49.55) reaches x ~23.5 and meets POS1's rear-row pot pins (x 23.5..33.5 at y 38; SVG lead field from x 22.3); the same on the right wall for POS3 (pins to x 89.16). Check against the Neutrik drawing |
| DC jack | Same Sky PJ-057AH | same, project footprint (PD:432-464) | Same: body 14.3 x 9.00, front face 13.75 ahead of pin 1, axis 6.50. Layout B's 14.55 x 9.5 allotment matches |
| LEDs | Kingbright WP7113ID | same (PD:326-329) | Same; LED panel hole / spacer never specified for either |
| Relays | Omron G6K-2F-Y DC3 (SMD) | Omron/ARATAS G6K-2P-Y-DC3 (THT) (PD:79-95) | Not panel-mating. Body 6.5 x 10.0 in both KiCad footprints [KICAD]; layout B's 10.5 x 7 allotment holds it. THT leads now pass through to the top face (rear corners, no top-face part above). Height to confirm (5.2 for the 2F) |
| Footswitch switch | Schurter LSH 1301.9316.24 (7.00) / 1301.9314.24 (4.30), SMD | Omron B3F-1000, 4.3, THT (PD:278-292) | Same height as build B; force, travel, rating and plunger differ (section 5); no build-A height chosen |
| Footswitch connection | straight TSW-102 header through both boards | 1 x 2 headers on each board + a two-wire lead (PD:1122-1128) | Different; frees the main-board header position |
| Footswitch spacers | Würth WA-SMSI 9774050360R, SMT, 5 mm | none in the model | Gap (section 5) |
| Seed / module sockets | Mill-Max 801-43-020-10-012000 | same part (PD:205-211), KiCad PinSocket_1x20 footprint (Ø1.0 drill, 3.54 courtyard) | Same stack; hole size not from Mill-Max's drawing as OI:112 asks |
| Module | h7-module (55 x 55, vertical USB-C, plug column at box x 28.97..35.97, y 30.31..43.16) | Daisy Seed | Different outline, USB port direction (horizontal, toward a side wall) and debug access; Seed outline unrecorded (section 7) |
| Panel USB-C | full design: J_USB, no MPN, **no position in layout B** (SPEC:357; LCF:69) | GCT USB4085-GF-A, THT (PD:185-198) | New panel part; no layout B geometry to compare against |
| MIDI jacks | none (full design: unfitted 1 x 4 header) | Same Sky SJ1-3523N x 2 (PD:172-183) | New panel parts; do not fit the underside rear strip in front of the module outline (section 4) |

Files: report written to this path only. Scripts used: scratchpad fpgeom.py and fplayers.py (footprint extents read from KiCad's installed library).
