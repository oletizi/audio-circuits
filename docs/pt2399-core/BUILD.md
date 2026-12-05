# pt2399-core - build guide

**This file is generated. Do not edit it.** Every designator, value, hole spacing, net and clearance below
is read off `circuits/pt2399-core/pt2399-core.kicad_pcb` - the board that was sent to the fabricator - and
off `circuits/pt2399-core/pt2399-core.ts`, the circuit model, on the run that wrote it. Regenerate with:

```
make build-guide-pt2399-core
```

That target also writes a 1:1 printable assembly plot to `build/pcb/pt2399-core/assembly-top.pdf`, straight from
the same board with the pinned `kicad-cli`. Print it and keep it beside you; the designators below are the
ones silkscreened on the board itself.

The board is 45 x 100 mm, two layers, all through-hole.

## 1. What you are fitting

8 resistors, 1 IC socket, 10 ceramic capacitors, 1 pin header, 4 electrolytic capacitors. The PT2399 sits in a DIP-16 socket (`boards/pt2399-core/bom.json` carries the socket as an extra), so what gets soldered at U1 is the socket.

**Hole spacing is measured off the board**, so it is what the holes actually are, not what a
catalogue page says a part usually is. Bend axial leads to the spacing in the table.

| Value | Qty | Designators | Hole spacing | Footprint |
| --- | --- | --- | --- | --- |
| 10K | 2 | R1, R7 | 10.16 mm | R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal |
| 15K | 4 | R2, R3, R6, R8 | 10.16 mm | R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal |
| 100K | 1 | R4 | 10.16 mm | R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal |
| 2.7K | 1 | R5 | 10.16 mm | R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal |
| PT2399 | 1 | U1 | 2.54 mm | DIP-16_W7.62mm |
| .1uF | 5 | C1, C4, C5, C13, C14 | 2.5 mm | C_Disc_D5.0mm_W2.5mm_P2.50mm |
| 560pF | 2 | C6, C11 | 2.5 mm | C_Disc_D5.0mm_W2.5mm_P2.50mm |
| 5600pF | 2 | C8, C12 | 2.5 mm | C_Disc_D5.0mm_W2.5mm_P2.50mm |
| .01uF | 1 | C9 | 2.5 mm | C_Disc_D5.0mm_W2.5mm_P2.50mm |
| Conn_01x05 | 1 | J1 | 2.54 mm | PinHeader_1x05_P2.54mm_Vertical |
| 100uF | 1 | C2 | 2 mm | CP_Radial_D5.0mm_P2.00mm |
| 47uF | 1 | C3 | 2.5 mm | CP_Radial_D6.3mm_P2.50mm |
| 4.7uF | 1 | C7 | 2.5 mm | CP_Radial_D5.0mm_P2.50mm |
| 10uF | 1 | C10 | 2.5 mm | CP_Radial_D5.0mm_P2.50mm |

`boards/pt2399-core/BOM.md` is the sourcing list for the same circuit, with the parts that have
been chosen and priced and the ones that have not. Regenerate it with `make bom`.

### What each one does

From the circuit model's own names for them (`DESIGNATORS` in `circuits/pt2399-core/pt2399-core.ts`).

| Ref | Value | Role |
| --- | --- | --- |
| C1 | .1uF | supply bypass local |
| C2 | 100uF | supply bulk |
| C3 | 47uF | reference bypass |
| C4 | .1uF | oscillator cc1 bypass |
| C5 | .1uF | oscillator cc0 bypass |
| C6 | 560pF | lpf1 feedback cap |
| C7 | 4.7uF | input coupling cap |
| C8 | 5600pF | lpf1 node filter cap |
| C9 | .01uF | output node filter cap |
| C10 | 10uF | output coupling cap |
| C11 | 560pF | lpf2 feedback cap |
| C12 | 5600pF | regen node filter cap |
| C13 | .1uF | op2 feedback cap |
| C14 | .1uF | op1 feedback cap |
| J1 | Conn_01x05 | power signal header |
| R1 | 10K | lpf1 input resistor |
| R2 | 15K | lpf1 feedback resistor |
| R3 | 15K | input mix resistor |
| R4 | 100K | input bias resistor |
| R5 | 2.7K | output mix resistor |
| R6 | 15K | regen feedback resistor |
| R7 | 10K | regen input resistor |
| R8 | 15K | op2 mix resistor |
| U1 | PT2399 | delay ic |

## 2. Order of work

Lowest body first. A tall part fitted early props the board up off the bench and you end up
working around it for the rest of the build.

**1. Resistors** - they lie flat on the board, leads bent down at each end.

`R1`, `R2`, `R3`, `R4`, `R5`, `R6`, `R7`, `R8`

**2. IC socket** - the socket is what gets soldered; the IC goes into it once the board is finished.

`U1`

**3. Ceramic capacitors** - they stand upright, either way round.

`C1`, `C4`, `C5`, `C6`, `C8`, `C9`, `C11`, `C12`, `C13`, `C14`

**4. Header** - plastic body flat against the board, pins through.

`J1`

**5. Electrolytic capacitors** - they stand upright, and they are POLARISED - see the next section.

`C2`, `C3`, `C7`, `C10`

**6. The PT2399 goes into its socket last**, after everything is soldered and after the continuity checks below. Its notch goes the same end as the socket's notch.

## 3. Which way round

These are the parts that can go in backwards. Everything else on the board is symmetrical and
either way round is the same.

Directions are in the frame of the plot: **component side up, board portrait, silkscreen text
upright**. In that view the four mounting holes are at the corners and J1 runs down the left side.

| Ref | Value | Which pin | How it is marked | Which end of the part | Net |
| --- | --- | --- | --- | --- | --- |
| C2 | 100uF | pin 1 (+) | `+` on the silkscreen, square pad | bottom | +5V |
| C3 | 47uF | pin 1 (+) | `+` on the silkscreen, square pad | right | Net-(U1-REF) |
| C7 | 4.7uF | pin 1 (+) | `+` on the silkscreen, square pad | right | Net-(C7-Pad1) |
| C10 | 10uF | pin 1 (+) | `+` on the silkscreen, square pad | top | Net-(C10-Pad1) |
| J1 | Conn_01x05 | pin 1 | square pad | top | +5V |
| U1 | PT2399 | pin 1 | square pad | top-left | +5V |

## 4. The IC

`U1` (PT2399). Pin 1 is the square pad, at the top-left of the footprint. Fit the socket with its notch at that end, and the chip with its notch the same way.

What each pin is wired to, straight off the board:

| Pin | Net |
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

## 5. J1 - everything that leaves the board

`J1` is the only connection between this board and anything else. Pin 1 is the square pad, at the top of the header.

| Pin | Net | Circuit port | Everything else on that net |
| --- | --- | --- | --- |
| 1 | +5V | vcc | C1.1, C2.1, U1.1 |
| 2 | GND | gnd | C1.2, C12.2, C2.2, C3.2, C4.2, C5.2, C8.1, C9.2, R4.2, U1.3, U1.4 |
| 3 | VCO | vco | U1.6 |
| 4 | OUTPUT | output | C10.2 |
| 5 | INPUT | input | C7.2, R4.1 |

## 6. Before you power it up

All of these are with the PT2399 **out of its socket** and nothing connected to J1.

1. **`+5V` to `GND`** - across J1 pins 1 and 2. No resistor on this board joins these two nets, so this should settle high - the electrolytics will charge while you measure, so watch the reading climb rather than reading it the instant you touch down. A dead short is a solder bridge.
2. **Rail reaches the chip** - continuity from J1 pin 1 to the 3 other pads on `+5V`: C1.1, C2.1, U1.1.
3. **Ground reaches the chip** - continuity from J1 pin 2 to the 11 other pads on `GND`: C1.2, C12.2, C2.2, C3.2, C4.2, C5.2, C8.1, C9.2, R4.2, U1.3, U1.4.

Then fit the PT2399, apply 5 V to J1, and check the current before you listen to anything.

**There is no expected-voltage table in this guide, and that is deliberate.** The repository has a mechanism
for one (`tools/guide/power-up.ts`), and it takes its figures from a DC operating-point simulation. There is
no PT2399 model to simulate, which `circuits/pt2399-core/pt2399-core.ts` records in full. Printing node
voltages here would mean quoting a datasheet nothing in this repository has transcribed.

## 7. Mounting hardware

Four M3 holes, 3.2 mm drill, one near each corner. The hardware the board was laid out for
is an M3 screw with a 7 mm flat washer, which covers a 3.5 mm radius around each hole.

**How close copper comes to each hole, measured on this board** (`tools/pcb/washer-clearance.ts`):

| Hole | Corner | Nearest copper | What it is | Against the washer |
| --- | --- | --- | --- | --- |
| MH1 | top-left | 1.85 mm | pour on B.Cu | inside the washer by 1.65 mm |
| MH2 | top-right | 1.85 mm | pour on B.Cu | inside the washer by 1.65 mm |
| MH3 | bottom-right | 1.85 mm | pour on B.Cu | inside the washer by 1.65 mm |
| MH4 | bottom-left | 1.85 mm | pour on B.Cu | inside the washer by 1.65 mm |

Copper sits under the washer at 4 of the 4 holes. The solder-mask opening at each hole is 3.2 mm against a 3.2 mm drill (pad 3.2 mm, pad-to-mask clearance 0 mm), so nothing but the hole is uncovered. The copper under the washer is therefore under mask rather than bare: a washer bears on solder mask over the ground plane. Whether that is wanted depends on the enclosure - it is a chassis-to-ground bond waiting to happen if the mask ever wears through, which is what you want if the enclosure is meant to be bonded to ground and not what you want if it is meant to be isolated. A nylon or shoulder washer at these holes settles it either way. The keepouts that previously held copper clear of this area were removed when the board was hand-laid; `tests/pcb/settled-mounting-holes.test.ts` re-measures the figures above on every run.

## 8. Soldering this board in particular

**Ground pads need more heat than the rest.** The back of the board is a GND pour, and the board is set
to connect pads to it solidly rather than through thermal spokes, so each of the 12 GND pads
is joined to the whole plane. They sink heat accordingly: give them a longer dwell and expect the solder to
take a moment to flow. A ground joint that looks dull next to its neighbours is usually just cold.

**No two part outlines overlap**, so nothing has to be fitted in a particular order just to fit.

That is measured off the footprints' courtyards and nothing more. The 2 mm part-to-part spacing rule this
project applies to agent-placed boards was withdrawn for this board by its owner (`docs/known-gaps.md` G315),
so what is above is a measurement and not a pass.

The schematic for this circuit is `circuits/pt2399-core/pt2399-core.kicad_sch`.
