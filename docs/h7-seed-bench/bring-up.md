h7 Seed bench board: wiring and bring-up notes
==============================================

For whoever builds and first powers the h7 Seed **bench board**: the through-hole lab-test version of the Seed prototype,
not fitted to a box, with its controls and jacks on wires (spec
[`2026-12-05-h7-seed-bench-board-design.md`](../superpowers/specs/2026-12-05-h7-seed-bench-board-design.md); model
`circuits/h7-seed-bench/`; rulings `CR-BENCH-*` in [`decisions.md`](decisions.md)). The layout these notes describe is the
one the owner approved: layout attempt 17 at 165 x 108 mm (`docs/known-gaps.md` G346;
`drafted/h7-seed-bench/h7-seed-bench/LAYOUT-APPROVAL.md`), whose bare-board package is
`drafted/h7-seed-bench/h7-seed-bench/fab/`.

**The circuit is the prototype's circuit**, so the electrical checks in the prototype's notes,
[`docs/h7-seed-prototype/bring-up.md`](../h7-seed-prototype/bring-up.md), apply here: the adapter voltage (its section 1),
the unpowered checks, first power with no Seed, the relays, the audio levels and MIDI. Two differences: the board codec's
path is not on this board (the owner's G343), so every step there about the board-codec configuration, the codec, its
oscillator or its supply does not apply; and the pots, buttons, footswitches and jacks are not on the board but wired to
it, as below. These notes cover what is different on the bench board.

**Which version of the prototype's notes this means.** The prototype's notes will change when work on the boxed version
resumes, and a change there would quietly change what these notes tell you to do. These notes rely on that file as it was
at git commit `f1ee5f6c` (its last change; file blob `c475e865`, the same bytes as at the bench's fork point `62f46517`).
To see whether it has changed since, run `git diff f1ee5f6c -- docs/h7-seed-prototype/bring-up.md`. If that prints
anything, read the changes before following that file for this board, and use `git show f1ee5f6c:docs/h7-seed-prototype/bring-up.md`
for the version these notes were written against.

**Parts of these notes are generated, not typed.** Each region between a `generated:` begin and end marker is written by
`bun circuits/h7-seed-bench/bring-up.ts` from the model and the fab package, and
`tests/circuits/h7-seed-bench-bring-up.test.ts` fails when one of them no longer matches. Edit the prose; rerun the
command for the tables.

A few words used below:

- **Designator**: the short name printed beside each part on the board, such as `R83` or `J27`. The drawn pages use the
  same ones.
- **Junction**: a row of plated holes on the board, one per contact, that a wire is soldered into (or a pin header, if you
  would rather plug wires on). Each junction stands in for one control or jack that is wired to the board instead of
  soldered on it.
- **Pad**: one of those holes. On a junction each pad is named after the contact it carries (`T`, `S`, `GND`...), and
  that name is the pad's own name in the board file, so KiCad shows it when you point at the pad.
- **Net**: the name of the electrical connection a pad is on, as the drawn pages name it.
- **Shunt**: a small removable jumper cap that pushes over two header pins and joins them.

## 1. Which way round the board is

Hold the board top face up (the face with the outlines of the parts printed on it) with the long, 165 mm side running left
to right and the Daisy Seed's sockets, `J1` and `J2`, on the right. Every direction below is in that view, which is also
the view of the approved render `runs/17/render/bench-view.png`. The four mounting holes are `MH1` (top left), `MH2` (top
right), `MH3` (bottom right) and `MH4` (bottom left).

## 2. The Seed: which way it goes in

The Seed plugs into its two 1 x 20 sockets **chip side up, with its USB end at the right edge.** The chip side is the face
of the Seed that carries its large chips and its own USB-C socket; it faces up, away from the board, and the Seed's pins
go down into the sockets.

- `J1`, the upper socket, takes the Seed's pins 1-20; `J2`, the lower, its pins 21-40.
- The Seed's pin 1, at its USB end, goes in `J1`'s square pad, which is at the board's right edge. The Seed's own end is
  flush with that edge, so its USB-C socket overhangs the board slightly and a cable plugs in from the right
  (CR-BENCH-SEED-POSE).
- Its debug connection, for an ST-Link programmer, is at the same USB end on the chip side, so it is reached from above.

On the approved board (`runs/17/final/h7-seed-bench.kicad_pcb`, the board `LAYOUT-APPROVAL.md` names), `J1` pad 1 is
1.4 mm from the right edge and pad 20 about 48 mm to its left, and both sockets are on the top face.
`tests/circuits/h7-seed-bench-bring-up.test.ts` re-reads the approved board on every run.

The board's own USB-C socket, `J19`, is also on the right edge, just below the Seed. It is a second, separate USB port,
joined to the Seed through the USB data links (section 6).

## 3. The wiring tables

One table per junction, in designator order. **"Wire it to"** names the terminal of the wired part (its name in the model
in backticks, then in words). A control position has two tables, one for each way it can be fitted; fit one or the other,
never both.

**Which pad is which, without trusting the printing.** Every junction's first pad, the first row of its table, is the
**square** pad, and the others follow it in table order, 2.54 mm apart along the row (the same test checks this on the
approved board). Where the junctions are:

- **Left edge**, top to bottom: `J23` IN L, `J24` IN R, `J35` EXP, `J25` OUT L, `J26` OUT R. The square pad is the top one
  and the rest run downward. **On these five the printed pad names overlap their own pads in places**: each row is at
  rotation 0 and its printed text at 270 (G345), and `docs/known-gaps.md` G346 records, from the measurement taken when
  the text angle was changed, that some pin names touch pads and that no check refuses it. So read each pad by its
  place and its name in the table: on `J35` the pads from the top are `T`, `R`, `S`, `RN`, and on `J24` they are `T`,
  `S`, `TN`.
- **Top edge**, left to right: `J27` POS1, `J28` POS2, `J29` POS3, `J33` FSW1. The square pad is at the right-hand end
  of each row and the rest run to the left: on a control position, from the right, `GND`, `NODE`, `VREF`, `BTN`.
- **Bottom edge**, left to right: `J30` POS4, `J31` POS5, `J32` POS6, `J34` FSW2, `J36` MIDI OUT, `J37` MIDI IN. As on the
  top edge, the square pad is at the right-hand end.
- **`J22`, 9 V in**, near the top right corner, a few millimetres in from the right edge and about 21 mm down from the
  top: the square pad, `+9V`, on the right, `GND` to its left.

Some words in the tables: a jack's **tip**, **ring** and **sleeve** are the contacts that touch the tip, the ring and the
long shank of the plug; a **switched contact** (tip-normal, ring-normal) is a spring contact inside the jack that touches
the tip or ring contact while no plug is in and lifts away when one goes in. A pot's **wiper** is its moving contact.

**A continuity check** is the meter test used below: set a multimeter to its continuity setting (usually marked with a
sound-wave or diode symbol), and touch its two probes to two metal points. It beeps when the two points are joined and
stays silent when they are not. Do these checks on the part before you solder any wire to it.

**Buttons and footswitches have four legs, not two.** Both the control-position button (TC-6610-17-100G) and the
footswitch's tact switch (B3F-1000) have four legs, joined inside the part in two pairs; pressing the button joins one
pair to the other. Wire one leg from each pair. Wiring both wires to the same pair would read as a button held down all
the time. To find the pairs, with the button **not** pressed, do a continuity check between legs: two legs that beep are
the same pair. Then hold the button down and check one leg from each pair: it should beep only while pressed. In the
tables, "a leg on one side" and "a leg on the other side" mean one leg from each pair, either way round.

**Finding a pot's ends and its wiper.** Look at the pot from the shaft end, the end the knob goes on: "clockwise" and
"anticlockwise" below are as seen from there. Set the meter to resistance. The two end lugs read the pot's full marked
value between them, whatever the shaft's position; the third lug is the wiper. Turn the shaft fully
anticlockwise: the end lug that now reads close to zero against the wiper is the anticlockwise end (`ccw`); the other
end lug is the clockwise end (`cw`).

**Lugs that are not in a table stay unconnected.** The audio and expression jacks have more lugs than the tables use
(their unused ring and switched contacts), and the DC jack has a third, switch lug: leave every lug that no table row
names without a wire. The MIDI IN jack's sleeve is one of them: the MIDI standard keeps the receiver's ground off it
(MMA/AMEI CA-033), which is why `J37` has no `S` pad.

The DC jack is wired centre pin to `GND` and sleeve to `+9V` (centre negative, the usual pedal convention;
CR-SEED-DC-JACK).

<!-- generated:wiring begin -->
### J22: 9V

The part: power_j_dc, PJ-057AH.

| Pad | Net | Wire it to |
| --- | --- | --- |
| +9V | VIN_JACK | `2`: the sleeve (the outer barrel contact) |
| GND | GND | `1`: the centre pin |

### J23: IN L

The part: bypass_j_in_l, NMJ6HCD2.

| Pad | Net | Wire it to |
| --- | --- | --- |
| T | IN_TIP_L | `T`: tip |
| S | GND | `S`: sleeve |

### J24: IN R

The part: bypass_j_in_r, NMJ6HCD2.

| Pad | Net | Wire it to |
| --- | --- | --- |
| T | IN_TIP_R | `T`: tip |
| S | GND | `S`: sleeve |
| TN | IN_TIP_L | `TN`: the tip's switched contact (tip-normal) |

### J25: OUT L

The part: bypass_j_out_l, NMJ6HCD2.

| Pad | Net | Wire it to |
| --- | --- | --- |
| T | OUT_JACK_L | `T`: tip |
| S | GND | `S`: sleeve |

### J26: OUT R

The part: bypass_j_out_r, NMJ6HCD2.

| Pad | Net | Wire it to |
| --- | --- | --- |
| T | OUT_JACK_R | `T`: tip |
| S | GND | `S`: sleeve |

### J27: POS1

If a pot is fitted (panel_rv_pos1, PTV09A-6 B10K):

| Pad | Net | Wire it to |
| --- | --- | --- |
| GND | GND | `ccw`: the end lug the wiper reaches with the shaft turned fully anticlockwise, seen from the shaft end |
| NODE | POS1_NODE | `wiper`: the wiper (the moving contact) |
| VREF | VREF_A | `cw`: the end lug the wiper reaches with the shaft turned fully clockwise, seen from the shaft end |
| BTN | POS1_BTN | not wired in this fit |

If a button is fitted (panel_sw_btn1, TC-6610-17-100G):

| Pad | Net | Wire it to |
| --- | --- | --- |
| GND | GND | not wired in this fit |
| NODE | POS1_NODE | `1`: a leg on one side |
| VREF | VREF_A | not wired in this fit |
| BTN | POS1_BTN | `2`: a leg on the other side |

### J28: POS2

If a pot is fitted (panel_rv_pos2, PTV09A-6 B10K):

| Pad | Net | Wire it to |
| --- | --- | --- |
| GND | GND | `ccw`: the end lug the wiper reaches with the shaft turned fully anticlockwise, seen from the shaft end |
| NODE | POS2_NODE | `wiper`: the wiper (the moving contact) |
| VREF | VREF_A | `cw`: the end lug the wiper reaches with the shaft turned fully clockwise, seen from the shaft end |
| BTN | POS2_BTN | not wired in this fit |

If a button is fitted (panel_sw_btn2, TC-6610-17-100G):

| Pad | Net | Wire it to |
| --- | --- | --- |
| GND | GND | not wired in this fit |
| NODE | POS2_NODE | `1`: a leg on one side |
| VREF | VREF_A | not wired in this fit |
| BTN | POS2_BTN | `2`: a leg on the other side |

### J29: POS3

If a pot is fitted (panel_rv_pos3, PTV09A-6 B10K):

| Pad | Net | Wire it to |
| --- | --- | --- |
| GND | GND | `ccw`: the end lug the wiper reaches with the shaft turned fully anticlockwise, seen from the shaft end |
| NODE | POS3_NODE | `wiper`: the wiper (the moving contact) |
| VREF | VREF_A | `cw`: the end lug the wiper reaches with the shaft turned fully clockwise, seen from the shaft end |
| BTN | POS3_BTN | not wired in this fit |

If a button is fitted (panel_sw_btn3, TC-6610-17-100G):

| Pad | Net | Wire it to |
| --- | --- | --- |
| GND | GND | not wired in this fit |
| NODE | POS3_NODE | `1`: a leg on one side |
| VREF | VREF_A | not wired in this fit |
| BTN | POS3_BTN | `2`: a leg on the other side |

### J30: POS4

If a pot is fitted (panel_rv_pos4, PTV09A-6 B10K):

| Pad | Net | Wire it to |
| --- | --- | --- |
| GND | GND | `ccw`: the end lug the wiper reaches with the shaft turned fully anticlockwise, seen from the shaft end |
| NODE | POS4_NODE | `wiper`: the wiper (the moving contact) |
| VREF | VREF_A | `cw`: the end lug the wiper reaches with the shaft turned fully clockwise, seen from the shaft end |
| BTN | POS4_BTN | not wired in this fit |

If a button is fitted (panel_sw_btn4, TC-6610-17-100G):

| Pad | Net | Wire it to |
| --- | --- | --- |
| GND | GND | not wired in this fit |
| NODE | POS4_NODE | `1`: a leg on one side |
| VREF | VREF_A | not wired in this fit |
| BTN | POS4_BTN | `2`: a leg on the other side |

### J31: POS5

If a pot is fitted (panel_rv_pos5, PTV09A-6 B10K):

| Pad | Net | Wire it to |
| --- | --- | --- |
| GND | GND | `ccw`: the end lug the wiper reaches with the shaft turned fully anticlockwise, seen from the shaft end |
| NODE | POS5_NODE | `wiper`: the wiper (the moving contact) |
| VREF | VREF_A | `cw`: the end lug the wiper reaches with the shaft turned fully clockwise, seen from the shaft end |
| BTN | POS5_BTN | not wired in this fit |

If a button is fitted (panel_sw_btn5, TC-6610-17-100G):

| Pad | Net | Wire it to |
| --- | --- | --- |
| GND | GND | not wired in this fit |
| NODE | POS5_NODE | `1`: a leg on one side |
| VREF | VREF_A | not wired in this fit |
| BTN | POS5_BTN | `2`: a leg on the other side |

### J32: POS6

If a pot is fitted (panel_rv_pos6, PTV09A-6 B10K):

| Pad | Net | Wire it to |
| --- | --- | --- |
| GND | GND | `ccw`: the end lug the wiper reaches with the shaft turned fully anticlockwise, seen from the shaft end |
| NODE | POS6_NODE | `wiper`: the wiper (the moving contact) |
| VREF | VREF_A | `cw`: the end lug the wiper reaches with the shaft turned fully clockwise, seen from the shaft end |
| BTN | POS6_BTN | not wired in this fit |

If a button is fitted (panel_sw_btn6, TC-6610-17-100G):

| Pad | Net | Wire it to |
| --- | --- | --- |
| GND | GND | not wired in this fit |
| NODE | POS6_NODE | `1`: a leg on one side |
| VREF | VREF_A | not wired in this fit |
| BTN | POS6_BTN | `2`: a leg on the other side |

### J33: FSW1

The part: panel_sw_fsw1, B3F-1000.

| Pad | Net | Wire it to |
| --- | --- | --- |
| SW | FSW1_SW | `1`: a leg on one side |
| GND | GND | `2`: a leg on the other side |

### J34: FSW2

The part: panel_sw_fsw2, B3F-1000.

| Pad | Net | Wire it to |
| --- | --- | --- |
| SW | FSW2_SW | `1`: a leg on one side |
| GND | GND | `2`: a leg on the other side |

### J35: EXP

The part: io_j_exp, NMJ6HCD2.

| Pad | Net | Wire it to |
| --- | --- | --- |
| T | EXP_TIP_J | `T`: tip |
| R | EXP_RING | `R`: ring |
| S | GND | `S`: sleeve |
| RN | EXP_RN | `RN`: the ring's switched contact (ring-normal) |

### J36: MIDI OUT

The part: io_j_midi_out, SJ1-3523N.

| Pad | Net | Wire it to |
| --- | --- | --- |
| T | MIDI_OUT_TIP | `T`: tip |
| R | MIDI_OUT_RING | `R`: ring |
| S | GND | `S`: sleeve |

### J37: MIDI IN

The part: io_j_midi_in, SJ1-3523N.

| Pad | Net | Wire it to |
| --- | --- | --- |
| T | MIDI_IN_TIP | `T`: tip |
| R | MIDI_IN_RING | `R`: ring |
<!-- generated:wiring end -->

## 4. The pull-up resistors: fit them with a button only

Each control position has a 10.0 kOhm **pull-up resistor**, R_PU, on the board. A pull-up holds an input at the supply
voltage until something (here, a pressed button) pulls it down, so the Seed reads the button as pressed or not. **Fit a
position's pull-up only when a button is wired to that position; leave it out when a pot is.** Beside a pot it would pull
the pot's wiper towards the digital supply and spoil the pot's reading (spec ruling 3; `CONTROL_FITS`,
`circuits/h7-seed-bench/blocks/panel.ts`). Each position's 1.00 kOhm button return, R_BTN, is fitted either way: a button
returns to ground through it, which is why a button goes to the `BTN` pad and never to `GND`.

<!-- generated:pull-ups begin -->
| Position | Junction | Pull-up (10.0 kOhm) | With a pot | With a button | Button return R_BTN (always fitted) |
| --- | --- | --- | --- | --- | --- |
| POS1 | J27 | R83 | leave R83 out | fit R83 | R84 |
| POS2 | J28 | R86 | leave R86 out | fit R86 | R87 |
| POS3 | J29 | R89 | leave R89 out | fit R89 | R90 |
| POS4 | J30 | R92 | leave R92 out | fit R92 | R93 |
| POS5 | J31 | R95 | leave R95 out | fit R95 | R96 |
| POS6 | J32 | R98 | leave R98 out | fit R98 | R99 |
<!-- generated:pull-ups end -->

## 5. The four audio selectors

The four 3-pin selector headers choose where each audio channel goes. This board is built for one setting, every selector
on the Seed side (the board codec's path is not on this board, G343, so each selector's codec-side pin reaches only a
bias resistor). Pin 1 is each header's square pad.

<!-- generated:selectors begin -->
| Selector | Shunt across |
| --- | --- |
| J8 | pins 1 and 2 (pin 1 is the Seed side, pin 2 the centre) |
| J9 | pins 1 and 2 (pin 1 is the Seed side, pin 2 the centre) |
| J10 | pins 1 and 2 (pin 1 is the Seed side, pin 2 the centre) |
| J11 | pins 1 and 2 (pin 1 is the Seed side, pin 2 the centre) |
<!-- generated:selectors end -->

## 6. The USB data links, and the rule for using them

`J20` is a 2 x 2 header, the **USB data links**, between the Seed's USB pins (36 and 37) and the board's USB-C socket `J19`.
It is built with **no shunts on**: that is the safe state. While the Seed is starting up or running a bootloader (the small
built-in program that loads new firmware), it can drive those pins in a way that a computer on the far end of `J19`'s
cable would fight, pushing more current through a Seed pin than it is rated for. So, as a step on the bench, every time:

1. Before any reset of the Seed, and before putting it into its bootloader, take both shunts off `J20` or unplug the cable
   from `J19`.
2. Keep them off for as long as the bootloader runs. Loading firmware with an ST-Link, or through the Seed's own USB
   socket, does not need `J20` at all.
3. Fit the two shunts only once your own firmware is running and has set pins 36 and 37 up as a USB device.

Each shunt goes **left to right**: one across pads 1 and 2 (the square pad, top left, and the pad to its right), one across
pads 3 and 4 below them. A shunt across top-to-bottom would join the two data lines.

This rule is carried from the parent spec ("What the prototype does instead",
[`2026-12-01-h7-seed-tht-prototype-design.md`](../superpowers/specs/2026-12-01-h7-seed-tht-prototype-design.md)). The notes
the drawn pages carry for this rule say the same, word for word:

<!-- generated:usb-rule begin -->
- The USB data links are off by default. Fit the two shunts only once the owner's application firmware is running and has set pins 36/37 up as the USB device; open them, or unplug the panel USB cable, before any reset or bootloader entry and while the ROM or Daisy bootloader runs (AN2606 Rev 70 Table 135: PB14 is USART1_TX in the ROM bootloader).
- Each shunt goes along a row of the 2 x 2 header (pads 1-2 and 3-4). A shunt across the rows (1-3 or 2-4) would join D- to D+.
<!-- generated:usb-rule end -->

The drawn pages carry these other notes for the builder, also word for word:

<!-- generated:page-notes begin -->
- Contract pin 11 USB_EN_N drives nothing on this board: the TS3USB221 isolation switch it enables in the full design (R-14) is leadless and not carried; its Seed socket pad is the only thing on the net.
- No USB ESD part is fitted: the full design's USBLC6-2SC6 has no through-hole form, and CR-SEED-OPEN-ESD (OWN-03) is open for this board's jacks.
<!-- generated:page-notes end -->

## 7. Test pads

Each power rail and each audio stage's output has a labelled **test pad**, a single plated hole to touch a meter or scope
probe to, and ground has four wire **loops** to hang a scope probe's ground clip on (spec ruling 9; CR-BENCH-TEST-POINTS).
The label is what is printed beside the pad. A stage's label is its op-amp and channel: `U_IN A` is unit A of the input
op-amp `U4` (`A` is the left channel, `B` the right, in the audio stages). The nets are the board's names for them.

<!-- generated:test-pads begin -->
| Pad | Label | Net |
| --- | --- | --- |
| TP1 | 3V3_PU | 3V3_PU |
| TP2 | VA_PROTO | VA_PROTO |
| TP3 | VIN_9V | VIN_9V |
| TP4 | VIN_MOD | VIN_MOD |
| TP5 | V_COIL | V_COIL |
| TP6 | V_LED | V_LED |
| TP7 | V_MIDI | V_MIDI |
| TP8 | 3V3_PROTO | power_3V3_PROTO |
| TP9 | U_VMID A | VMID_PROTO |
| TP10 | GND | GND |
| TP11 | GND | GND |
| TP12 | GND | GND |
| TP13 | GND | GND |
| TP14 | 3V3_D | seed_3V3_D |
| TP15 | VREF_A | VREF_A |
| TP16 | U_IN A | audio_in_IN_COMMON_L |
| TP17 | U_IN B | audio_in_IN_COMMON_R |
| TP18 | U_LVL A | audio_in_LVL_OUT_L |
| TP19 | U_LVL B | audio_in_LVL_OUT_R |
| TP20 | U_OLVL A | audio_out_SEL_OUT_SEED_L |
| TP21 | U_OLVL B | audio_out_SEL_OUT_SEED_R |
| TP22 | U_OCOM A | audio_out_OUT_OA_L |
| TP23 | U_OCOM B | audio_out_OUT_OA_R |
<!-- generated:test-pads end -->

## 8. Board size, and what it costs to make

The bare boards are the fab package `drafted/h7-seed-bench/h7-seed-bench/fab/` (no parts placed by the maker). Its
manifest says:

<!-- generated:size begin -->
```
size: 165 x 108 mm (width x height, kicad-cli pcb export stats)
100 x 100 mm price break: exceeds by 65 x 8
```
<!-- generated:size end -->

Many board makers charge a much lower price for boards up to 100 x 100 mm. This board is wider than that by the figures
above, because the side that fits between a Eurorack frame's rails is already 108 mm (spec ruling 8), so it is priced as a
larger board. That is reported, not treated as a target.

**One thing the board maker is likely to ask about.** Five parts on this board, the USB-C socket J19 and the four small
transistors Q1, Q3, Q4 and Q5, use KiCad's standard footprints, and on those footprints the ring of copper around each
hole is 0.15 mm wide. PCBWay publishes 0.254 mm as its smallest ring for a part's hole
([`docs/standards/pcbway-fab-rules.md`](../standards/pcbway-fab-rules.md)). The owner chose to keep the standard
footprints (`docs/known-gaps.md` G339), so expect the board maker's review of the order to raise these five parts.

**Warnings about the printed lettering (silkscreen).** KiCad's design-rule check on the approved board
(`runs/17/final/h7-seed-bench.kicad_pcb`, the board `LAYOUT-APPROVAL.md` names) finds no errors and these warnings
about the silkscreen:

| Warning type | Count |
| --- | --- |
| `silk_overlap` (two pieces of lettering or outline overlap) | 199, the most KiCad reports of any one type, so there may be more |
| `silk_over_copper` (lettering printed over copper) | 39 |
| `silk_edge_clearance` (lettering close to the board edge) | 6 |

These are counts from the check, measured with `kicad-cli pcb drc` (KiCad 10.0.5), and nothing more. A board maker
trims away silkscreen that would be printed over a pad, so lettering there may come out cut short.
