# pt2399-core build guide

**This file is generated. Do not edit it.** Every designator, value, hole spacing, net and clearance in it is
read off the board and the circuit model on the run that writes it.

- **Board**: `45 x 100 mm, two layers, all through-hole`
- **Layout**: `circuits/pt2399-core/pt2399-core.kicad_pcb`
- **Circuit**: `circuits/pt2399-core/pt2399-core.ts`
- **Schematic**: `circuits/pt2399-core/pt2399-core.kicad_sch`
- **Regenerate**: `make build-guide-pt2399-core`

## 1. Parts to have in front of you

8 resistors, 1 IC socket, 10 ceramic capacitors, 1 pin header, 4 electrolytic capacitors. The PT2399 goes in a DIP-16 socket, so what is soldered at U1 is the socket and the chip goes in at the end.

*Hole spacing is measured off the board, not read off a catalogue page. Bend axial leads to it.*

| Done | Value | Qty | Designators | Hole spacing | Footprint |
| --- | --- | --- | --- | --- | --- |
| [ ] | 10K | 2 | R1, R7 | 10.16 mm | R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal |
| [ ] | 15K | 4 | R2, R3, R6, R8 | 10.16 mm | R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal |
| [ ] | 100K | 1 | R4 | 10.16 mm | R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal |
| [ ] | 2.7K | 1 | R5 | 10.16 mm | R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal |
| [ ] | PT2399 | 1 | U1 | 2.54 mm | DIP-16_W7.62mm |
| [ ] | .1uF | 5 | C1, C4, C5, C13, C14 | 2.5 mm | C_Disc_D5.0mm_W2.5mm_P2.50mm |
| [ ] | 560pF | 2 | C6, C11 | 2.5 mm | C_Disc_D5.0mm_W2.5mm_P2.50mm |
| [ ] | 5600pF | 2 | C8, C12 | 2.5 mm | C_Disc_D5.0mm_W2.5mm_P2.50mm |
| [ ] | .01uF | 1 | C9 | 2.5 mm | C_Disc_D5.0mm_W2.5mm_P2.50mm |
| [ ] | Conn_01x05 | 1 | J1 | 2.54 mm | PinHeader_1x05_P2.54mm_Vertical |
| [ ] | 100uF | 1 | C2 | 2 mm | CP_Radial_D5.0mm_P2.00mm |
| [ ] | 47uF | 1 | C3 | 2.5 mm | CP_Radial_D6.3mm_P2.50mm |
| [ ] | 4.7uF | 1 | C7 | 2.5 mm | CP_Radial_D5.0mm_P2.50mm |
| [ ] | 10uF | 1 | C10 | 2.5 mm | CP_Radial_D5.0mm_P2.50mm |

`boards/pt2399-core/BOM.md` is the sourcing list for the same circuit - which parts have been chosen and priced, and which have not. Regenerate it with `make bom`.

## 2. The board

Directions are in the frame of the drawing: component side up, board portrait, silkscreen text upright. In that view the four mounting holes are at the corners and J1 runs down the left-hand side.

Component side. Designators are silkscreened on the board itself. The drawing is `build/pcb/pt2399-core/assembly-top.pdf`, written by the same command that writes this file; print it at 100% and it lies 1:1 against the board.

## 3. Fit the parts, in this order

Lowest body first: a tall part fitted early holds the board off the bench and you work around it for the rest of the build. Tick each part as it goes in. Directions are in the drawing's frame, as above.

**1. Resistors** - they lie flat on the board, leads bent down at each end.

| Done | Ref | Value | What it is | Which way round |
| --- | --- | --- | --- | --- |
| [ ] | R1 | 10K | lpf1 input resistor | - |
| [ ] | R2 | 15K | lpf1 feedback resistor | - |
| [ ] | R3 | 15K | input mix resistor | - |
| [ ] | R4 | 100K | input bias resistor | - |
| [ ] | R5 | 2.7K | output mix resistor | - |
| [ ] | R6 | 15K | regen feedback resistor | - |
| [ ] | R7 | 10K | regen input resistor | - |
| [ ] | R8 | 15K | op2 mix resistor | - |

**2. IC socket** - the socket is what gets soldered; the IC goes into it once the board is finished.

| Done | Ref | Value | What it is | Which way round |
| --- | --- | --- | --- | --- |
| [ ] | U1 | PT2399 | delay ic | pin 1 (square pad) to the top-left |

**3. Ceramic capacitors** - they stand upright, either way round.

| Done | Ref | Value | What it is | Which way round |
| --- | --- | --- | --- | --- |
| [ ] | C1 | .1uF | supply bypass local | - |
| [ ] | C4 | .1uF | oscillator cc1 bypass | - |
| [ ] | C5 | .1uF | oscillator cc0 bypass | - |
| [ ] | C6 | 560pF | lpf1 feedback cap | - |
| [ ] | C8 | 5600pF | lpf1 node filter cap | - |
| [ ] | C9 | .01uF | output node filter cap | - |
| [ ] | C11 | 560pF | lpf2 feedback cap | - |
| [ ] | C12 | 5600pF | regen node filter cap | - |
| [ ] | C13 | .1uF | op2 feedback cap | - |
| [ ] | C14 | .1uF | op1 feedback cap | - |

**4. Header** - plastic body flat against the board, pins through.

| Done | Ref | Value | What it is | Which way round |
| --- | --- | --- | --- | --- |
| [ ] | J1 | Conn_01x05 | power signal header | pin 1 (square pad) to the top |

**5. Electrolytic capacitors** - they stand upright, and they are POLARISED - every row below says which way.

| Done | Ref | Value | What it is | Which way round |
| --- | --- | --- | --- | --- |
| [ ] | C2 | 100uF | supply bulk | + (square pad, marked) to the bottom |
| [ ] | C3 | 47uF | reference bypass | + (square pad, marked) to the right |
| [ ] | C7 | 4.7uF | input coupling cap | + (square pad, marked) to the right |
| [ ] | C10 | 10uF | output coupling cap | + (square pad, marked) to the top |

**6. The chip** - Last of all, after the continuity checks further down.

| Done | Ref | Value | What it is | Which way round |
| --- | --- | --- | --- | --- |
| [ ] | U1 | PT2399 | delay ic | pin 1 (square pad) to the top-left; notch the same end |

## 4. Pinouts

`J1` is the only connection between this board and anything else. Pin 1 is the square pad, at the top of the header.

| J1 pin | Net | Circuit port | Everything else on that net |
| --- | --- | --- | --- |
| 1 | +5V | vcc | C1.1, C2.1, U1.1 |
| 2 | GND | gnd | C1.2, C12.2, C2.2, C3.2, C4.2, C5.2, C8.1, C9.2, R4.2, U1.3, U1.4 |
| 3 | VCO | vco | U1.6 |
| 4 | OUTPUT | output | C10.2 |
| 5 | INPUT | input | C7.2, R4.1 |

`U1` (PT2399), straight off the board:

| U1 pin | Net |
| --- | --- |
| 1 | +5V |
| 2 | Net-(U1-REF) |
| 3 | GND |
| 4 | GND |
| 5 | not connected |
| 6 | VCO |
| 7 | Net-(U1-CC1) |
| 8 | Net-(U1-CC0) |
| 9 | Net-(U1-OP1-OUT) |
| 10 | Net-(U1-OP1-IN) |
| 11 | Net-(U1-OP2-IN) |
| 12 | Net-(U1-OP2-OUT) |
| 13 | Net-(U1-LPF2-IN) |
| 14 | Net-(U1-LPF2-OUT) |
| 15 | Net-(U1-LPF1-OUT) |
| 16 | Net-(U1-LPF1-IN) |

## 5. Before you power it up

All of these with the PT2399 **out of its socket** and nothing connected to J1.

| Done | Probe | To | What it should do |
| --- | --- | --- | --- |
| [ ] | J1.1 (+5V) | J1.2 (GND) | settle high - the electrolytics charge while you measure, so watch the reading climb rather than reading it the instant you touch down. A dead short is a solder bridge |
| [ ] | J1.1 (+5V) | C1.1, C2.1, U1.1 | continuous to all 3 |
| [ ] | J1.2 (GND) | C1.2, C12.2, C2.2, C3.2, C4.2, C5.2, C8.1, C9.2, R4.2, U1.3, U1.4 | continuous to all 11 |

Then fit the PT2399, apply 5 V to J1 pin 1, and check the current draw before you listen to anything.

> **Note.** There is no expected-voltage table here, and that is deliberate. This repository has a mechanism for one (tools/guide/power-up.ts) and it takes its figures from a DC operating-point simulation. There is no PT2399 model to simulate, which circuits/pt2399-core/pt2399-core.ts records in full. Printing node voltages would mean quoting a datasheet nothing here has transcribed.

## 6. Mounting hardware

Four M3 holes, 3.2 mm drill, one near each corner. The hardware the board was laid out for is an M3 screw with a 7 mm flat washer, covering a 3.5 mm radius around each hole.

*How close copper comes to each hole, measured on this board (tools/pcb/washer-clearance.ts).*

| Hole | Corner | Nearest copper | What it is | Against the washer |
| --- | --- | --- | --- | --- |
| MH1 | top-left | 1.85 mm | pour on B.Cu | inside the washer by 1.65 mm |
| MH2 | top-right | 1.85 mm | pour on B.Cu | inside the washer by 1.65 mm |
| MH3 | bottom-right | 1.85 mm | pour on B.Cu | inside the washer by 1.65 mm |
| MH4 | bottom-left | 1.85 mm | pour on B.Cu | inside the washer by 1.65 mm |

> **Note.** Copper sits under the washer at 4 of the 4 holes. The solder-mask opening at each hole is 3.2 mm against a 3.2 mm drill (pad 3.2 mm, pad-to-mask clearance 0 mm), so nothing but the hole is uncovered. So the copper under a washer is under mask rather than bare, and a washer bears on solder mask over the ground plane. The owner has ruled that this is not a question for this board - it is a prototype - so nothing above is a defect and nothing needs doing about it. On a board going into an enclosure it would be worth settling, because a washer on mask over the ground plane is a chassis-to-ground bond waiting to happen if the mask ever wears through.

## 7. Two things about this board in particular

**Ground pads need more heat than the rest.** The back of the board is a GND pour and the board is set to connect pads to it solidly rather than through thermal spokes, so each of the 12 GND pads is joined to the whole plane. Give them a longer dwell and expect the solder to take a moment to flow. A ground joint that looks dull beside its neighbours is usually just cold.

**No two part outlines overlap**, so nothing has to be fitted in a particular order just to fit.

That is measured off the footprints' courtyards and nothing more. The 2 mm part-to-part spacing rule this project applies to agent-placed boards was withdrawn for this board by its owner (`docs/known-gaps.md` G316), so it is a measurement and not a pass.
