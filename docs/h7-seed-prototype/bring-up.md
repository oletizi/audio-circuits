h7 Seed prototype: assembly and bring-up notes
=============================================

For whoever builds and first powers the through-hole Daisy Seed prototype board (`circuits/h7-seed-prototype/`,
drawn in `drafted/h7-seed-prototype/`). Each check says what to do, what to measure and what to expect, and names
where the expectation comes from. The rulings cited as `CR-SEED-*` are in
[`decisions.md`](decisions.md); the spec is
[`2026-12-01-h7-seed-tht-prototype-design.md`](../superpowers/specs/2026-12-01-h7-seed-tht-prototype-design.md).

**Where a figure here and its source disagree, the source wins.** Most figures are left in their source and
pointed at. Where one is copied, the source is named beside it; the tests named in `decisions.md` recompute
those figures on every run, so the copy here is the one that can go out of date.

**Part references.** A reference such as `RV1` or `J8` is the board's designator, from `DESIGNATORS` in
`circuits/h7-seed-prototype/designators.ts`; the drawn pages carry the same references. The Seed sits in two
sockets: **J1** holds the Seed's pins 1-20 (pad *n* is pin *n*) and **J2** its pins 21-40 (pad *n* is pin
*n* + 20) (`SEED_IN_PAD`, `SEED_OUT_PAD` and the SAI table in `circuits/h7-seed-prototype/manifest.ts`;
`architecture.md:127`).

**Firmware is the owner's** (spec, Non-goals). Several steps below need the Seed running firmware that does a
particular thing (energise the relays, pass audio through, play a tone, report a level). These notes say what
the board needs; they do not supply or check the firmware.

Contents:

1. [Before you start](#1-before-you-start)
2. [The two configurations, and where the shunts go](#2-the-two-configurations-and-where-the-shunts-go)
3. [Control positions: one fit per position](#3-control-positions-one-fit-per-position)
4. [Checks before soldering certain parts](#4-checks-before-soldering-certain-parts)
5. [Checks with the board unpowered](#5-checks-with-the-board-unpowered)
6. [First power, no Seed fitted](#6-first-power-no-seed-fitted)
7. [Loading firmware, and the USB operating rule](#7-loading-firmware-and-the-usb-operating-rule)
8. [The bypass relays](#8-the-bypass-relays)
9. [Audio levels: trimmer settings and calibration](#9-audio-levels-trimmer-settings-and-calibration)
10. [Audio: polarity, power-up and power-down](#10-audio-polarity-power-up-and-power-down)
11. [MIDI](#11-midi)
12. [What this board does not have](#12-what-this-board-does-not-have)
13. [The notes printed on the drawn pages](#13-the-notes-printed-on-the-drawn-pages)
14. [Index of carried items](#14-index-of-carried-items)

## 1. Before you start

**Use a 9-12 V adapter, and never more than 17 V with a Seed fitted.** D1 passes the adapter straight to the
Seed's VIN, pin 39 (CR-SEED-POWER-ENTRY), and a Seed's VIN is rated to 17 V with no survival above it, so Seed
benches run on 9-12 V supplies only (contract S-1, `circuits/h7-platform/module-interface.json`,
`seedExceptions`; spec, Decisions table, "9 V barrel jack feeding the Seed's VIN").

**With a Seed fitted, start on a 9 V adapter, and move to 12 V only once section 7.1's measurement is taken.**
The full design's bench rule narrows S-1 to 9 V *"until bring-up measures a Seed's VIN current and capacitance"*
(EC-SEED-BENCH, `docs/h7-platform/power.md`; R-50). Its stated reasons are the full design's own: a switch
(Q_MSW) this board does not carry, and a hot-plug bound computed for the full design's input. This board
follows its measurement order under CR-SEED-BENCH-9V (`docs/h7-seed-prototype/decisions.md`).

**12 V is recommended for the full output level.** On a 9 V adapter everything works, but the output stages
are about 1-1.2 dB short of the full output swing on the op-amp data sheet's guaranteed figures: the output
level stage is 1.04 dB short (CR-SEED-VA-PROTO, "The headroom, and what a 9 V adapter cannot give"), and the
common output follower after it about 1.2 dB (CR-SEED-AUDIO-OUT, "Headroom"). The 9.87 V adapter that
CR-SEED-VA-PROTO gives as the least for full output is the level stage's figure; the follower needs somewhat
more, and no source computes how much. A 12 V adapter gives every stage its full level; the board codec's
output has the same shortfall on 9 V (CR-SEED-CODEC-PATH-SUPPLY). The test
`tests/circuits/h7-seed-prototype-power.test.ts` asserts both the 12 V pass and the 9 V shortfall.

**What the board alone survives, not a usable input:** with no Seed fitted, the board's own parts are protected
up to 26 V, the LM2940's input limit, which holds VA_PROTO at or under 12.6 V; above 26 V the board is not
protected (CR-SEED-VA-PROTO, "The bound"). With a Seed fitted, the 17 V limit above is the one that binds.

**Reverse polarity.** D1 and D2 (1N5819) block a reversed adapter up to 40 V (CR-SEED-POWER-ENTRY).

**Six shunts** come with the board (Samtec SNT-100-BK-G): four for the audio selectors and two for the USB data
links (CR-SEED-HEADERS).

## 2. The two configurations, and where the shunts go

The board has exactly two configurations (`MANIFEST` in `circuits/h7-seed-prototype/manifest.ts`;
CR-SEED-BOARD). Each audio selector is a 3-pin header: **pin 1 is the Seed side, pin 2 the centre, pin 3 the
board codec side** (`SELECTOR_PIN` in `circuits/h7-seed-prototype/population.ts`).

| Header | What it selects | Seed default | Board codec |
|---|---|---|---|
| J8 | input, left | shunt on pins 1-2 | shunt on pins 2-3 |
| J9 | input, right | shunt on pins 1-2 | shunt on pins 2-3 |
| J10 | output, left | shunt on pins 1-2 | shunt on pins 2-3 |
| J11 | output, right | shunt on pins 1-2 | shunt on pins 2-3 |
| J20 | USB data links | **both shunts off** | **both shunts off** |

- **Seed default** is the build this board is made in: the Seed's own codec does the audio, and **every part on
  the six codec-path pages is left off** - the codec, codec_sup, sai_iso, adc_drv, supply and diff pages, whose
  captions say "board codec build only" (`codecCaptions` in `circuits/h7-seed-prototype/board.ts`;
  `MANIFEST.notFitted`, `CODEC_PATH_IDS`). Those parts are surface-mount; every part this configuration fits is
  through-hole.
- **Board codec** fits all of those parts too, and moves the four audio shunts to the codec side. It needs
  different firmware from the Seed default (`firmware-notes.md`, "The two paths need different firmware").
- **One shunt per audio header, never two.** One shunt can join the centre to only one side, so two codecs never
  drive the same line (spec, "Selection").
- **USB data links (J20) are off in both configurations.** When you do fit them, see section 7: each shunt goes
  along a row, never across.

## 3. Control positions: one fit per position

Each of the six control positions has footprints for both a pot and a button, and **exactly one is fitted per
position**: either the pot, or the button **together with its pull-up resistor**. The pull-up belongs to the
button: fitted beside a pot it would pull the wiper towards the digital supply (CR-SEED-PANEL; `CONTROL_FITS` in
`circuits/h7-seed-prototype/blocks/panel.ts`). Which fit each position gets is the owner's choice per effect; it
has no default (`circuits/h7-platform/pedal-population.ts:13`).

| Position | Pot fit | Button fit (both parts) |
|---|---|---|
| 1 | RV5 | SW1 and R83 |
| 2 | RV6 | SW2 and R86 |
| 3 | RV7 | SW3 and R89 |
| 4 | RV8 | SW4 and R92 |
| 5 | RV9 | SW5 and R95 |
| 6 | RV10 | SW6 and R98 |

(Designators copied from `DESIGNATORS`, `panel_rv_pos<n>`, `panel_sw_btn<n>`, `panel_r_pu<n>`.) The other parts
at each position are fitted either way. The board test fits all 64 combinations in both configurations
(`CONTROL_FIT_COMBINATIONS`, `integration/circuits/h7-seed-prototype.test.ts`).

## 4. Checks before soldering certain parts

### 4.1 Pot pin order (RV5-RV10), on the first pot, before soldering all six

**Why:** the pot is the Bourns PTV09A-6 (the owner's G329-G331). Its footprint numbers its three holes 1, 2, 3 as
KiCad's PTV09A-1 footprint does; the datasheet's recommended layout does not say from which face it is drawn, so
the order is not on record (CR-SEED-POT-PTV09, a controller ruling). The model wires pin 1 counter-clockwise end,
2 wiper, 3 clockwise end (`POTENTIOMETER_PIN_NUMBERS`; CR-SEED-SYMBOLS).

**Do:** take one PTV09A-6, and with a meter on resistance turn its shaft fully counter-clockwise (seen from the
shaft end). **Expect:** near 0 Ω between the lead that lands in hole 1 and the lead that lands in hole 2 (the
wiper), and about 10 kΩ between holes 2 and 3; turned fully clockwise, the reverse. If it is the other way
round, stop before soldering the rest: the footprint's pin order is wrong (the knob would turn the wrong way;
swap the two end wires at the bench, and record it against CR-SEED-POT-PTV09).

**Also, on that first pot:** look for the Ø2 boss on the shaft axis behind the body (datasheet p. 3, 3.5 behind
the rear plane). The footprint has no hole for it (CR-SEED-POT-PTV09, open with the owner): if the boss is there,
the body will not sit on the board and the pins will not reach through.

### 4.2 TN0702 pinout (Q1, Q3, Q4), a diode test before fitting

**Why:** which lead is source, gate and drain was read from a photograph with the gate placed by elimination
(CR-SEED-RELAY-DRIVER-PINS). The board's pads are **1 source, 2 gate, 3 drain** (`NFET_PADS`). Q1 drives the
relays; Q3 and Q4 switch the LEDs with the same part and the same pads (CR-SEED-PANEL).

**Do:** first touch all three leads together (for example against a piece of foil), so that no charge left on the
gate holds the part on and makes drain and source conduct both ways. Then, with a meter on diode test, hold the
part with its flat face towards you, leads down. Put red on the left
lead (taken as source) and black on the right lead (taken as drain). **Expect:** the body diode's forward drop,
up to 1.0 V (DSFP-TN0702 p. 2), on that pair and in that direction only; no other pair, either way round, shows a
diode drop. If another pair does, the pad mapping is wrong: do not fit the part, and report it.

### 4.3 Level trimmers (RV1-RV4) set to minimum before fitting

**Why:** every level trimmer starts at minimum gain, so a small first signal cannot overdrive a codec input pin
(CR-SEED-SEED-OVERDRIVE, "Bring-up rule"; CR-SEED-REV7-PROVISIONAL). Minimum gain alone does not make a
full-scale signal safe on a Rev7: that is why section 9.3 uses a small test level first. Each trimmer is wired as a variable
resistance in its stage's feedback between its pin 1 and its joined pins 2 and 3, and minimum gain is zero
resistance there (`circuits/h7-seed-prototype/blocks/audio-in.ts` and `audio-out.ts`; the solver's convention
in `nodal.ts`, trim 0 = no resistance between the counter-clockwise end and the wiper).

**Do:** before soldering RV1, RV2, RV3 and RV4, turn each until the meter reads its minimum between pins 1 and 2.
**Expect:** near 0 Ω (the PT6's residual resistance is 0.5 % of its value: Piher PT6 data sheet p. 1, cited in
CR-SEED-AUDIO-IN-PARTS). Leave them there until section 9 says otherwise.

| Trimmer | Stage | Gain over the travel, minimum to maximum |
|---|---|---|
| RV1, RV2 (10 kΩ) | input level stage, left and right, ahead of Seed pins 16 and 17 | -(15 k + trim × 10 k) / 22 k: 0.682 to 1.136 (CR-SEED-AUDIO-IN) |
| RV3, RV4 (20 kΩ) | output level stage, left and right, after Seed pins 18 and 19 | -(36 k + trim × 20 k) / 20 k: 1.80 to 2.80 (CR-SEED-AUDIO-OUT) |

## 5. Checks with the board unpowered

### 5.1 Bypass continuity, jack to jack

**Do:** no adapter, no Seed. With a meter on continuity, check each input jack's tip to the matching output
jack's tip (J4 to J6 left, J5 to J7 right). **Expect:** continuity, and no continuity from either tip to the
effect path (FX_IN_x, FX_OUT_x). With the relay coils off the input tip reaches the output jack and the effect
path is cut (CR-SEED-BYPASS, "coils off" and "Bring-up for Task 12").

### 5.2 Before a Rev7 Seed is first seated: its input pins' DC resistance

**Why:** a Seed Rev7's network between its pins 16-19 and its codec is unpublished (CR-SEED-REV7-PROVISIONAL).
The board keeps its own mid-rail off those pins with a series capacitor and a 1 MΩ bleed (CR-SEED-SEED-COUPLING),
but whether the Rev7 couples the pin to its codec through a capacitor or directly is not known.

**Do:** on the Rev7 Seed itself, out of the board and unpowered, measure the DC resistance from Seed pin 16 to
the PCM3060's VINL, and from pin 17 to VINR. **Expect:** no figure is predicted. Record both readings: a high
or open reading says the pin is capacitor-coupled; a low reading says it is DC-coupled. Either way it settles
part of CR-SEED-REV7-PROVISIONAL's pin bias, and it feeds the calibration in section 9.3.

### 5.3 Nothing on Seed pin 38 (Seed default)

**Do:** no Seed, no adapter. Measure resistance from J2 pad 18 (Seed pin 38, its 3.3 V output) to GND and to
each supply rail. **Expect:** open: in the Seed default nothing on this board is on pin 38 (CR-SEED-PULL-UPS;
the test `pin38Findings`, `circuits/h7-seed-prototype/pin38.ts`). **In the board codec build** the SAI buffer
U12 and its capacitor C46 are on pin 38, as the full design has them; that load is small and unrated on a Seed
(CR-SEED-BOARD, "Pin 38, qualified"; contract S-2).

## 6. First power, no Seed fitted

Power the board from the adapter with no Seed in J1 and J2, and with the four audio shunts in the Seed default
position and J20 empty.

### 6.1 The 3.3 V rail and its four branches

The R-78E module U1 feeds V_COIL, V_LED, V_MIDI and 3V3_PU through four 0 Ω links R1-R4, so each branch can be
measured by lifting its link (CR-SEED-3V3-RAILS). **Expect** 3.3 V within the module's ±3.0 % typical accuracy,
the only accuracy RECOM publishes (CR-SEED-3V3-RAILS, "Budget").

**Ripple at light load.** With the relays, LEDs and MIDI idle the rail draws under the module's 2 % minimum load,
where RECOM says ripple may exceed its specification without affecting reliability. **Do:** look at the 3.3 V
rail on a scope at idle. **Expect:** no figure is published; record the ripple, and whether any branch misbehaves.
If it matters, the remedy is a load resistor (CR-SEED-3V3-RAILS, "No dummy load"; CR-SEED-VA-PROTO bring-up
item 4).

### 6.2 VA_PROTO, and the LM2940's current in dropout

**Do:** measure VA_PROTO at U2 pin 3. **Expect:** on a 9-12 V adapter the LM2940 does not regulate; VA_PROTO is
the adapter less D2's drop and up to 0.2 V of dropout (CR-SEED-VA-PROTO, "A clamp rather than a supply").

**Do:** measure the LM2940's own (ground) current at the adapter you use: the current into U2 pin 1 less the
current out of pin 3. **Expect:** at or under the 50 mA allowance the supplies carry. That allowance is read
from a typical curve, not a guaranteed figure: the data sheet gives no maximum in dropout. **If it is over 50
mA**, the supply budget for D2, its drop and the headroom table must be re-run (CR-SEED-VA-PROTO, "The LM2940's
quiescent current in dropout" and bring-up item 1).

### 6.3 Oscillation: VA_PROTO, VMID_PROTO and the input level stages

Look at each of these on a scope, AC-coupled, with a wide timebase and a fast one. **Expect:** a steady DC level,
no oscillation.

- **VA_PROTO** (U2 pin 3): the output capacitor C5's lower limit on ESR is not bounded by its catalog, and the
  LM2940 needs at least 100 mΩ (CR-SEED-VA-PROTO, c_va_out and bring-up item 2).
- **VMID_PROTO** (the mid-rail follower U3, its output pin 1): the one buffered mid-rail every Seed-side stage
  and, on the board codec build, both difference amplifiers return to (CR-SEED-VA-PROTO, "VMID_PROTO";
  CR-SEED-CODEC-PATH-SUPPLY).
- **The input level stages' outputs** (U5 pins 1 and 7): R_S 2.2 kΩ sits inside each stage's feedback loop
  (CR-SEED-AUDIO-IN, "The Seed level stage"; CR-SEED-SEED-OVERDRIVE for why it is there), so stray capacitance
  at the header adds a pole inside the loop. `decisions.md` records no stability analysis of it.

## 7. Loading firmware, and the USB operating rule

**The ST-Link is the expected way to load firmware.** The owner, 2026-12-01: *"I will likely flash the daisy
seed with an stlink debugger, but it's good to have the option to connect to the seed's onboard usb c port,
especially for sending and receiving midi and audio under certain circumstances"*. So an ST-Link reaches the
Seed's debug connection with the Seed seated on the board, and *"That is the expected first-load path"* (spec,
lines 229-237).

**The Seed's own USB port is reached from the underside.** The owner: *"i can reach the usb port on the seed from
the underside of the pedal enclosure. I don't want to add an external connection to the daisy usb port through
the already crowded enclosure interface"*. In the box, the Seed's USB port and the ST-Link are reached with the
back plate off; neither has a panel connection (spec, lines 242-250). The Seed's own port and the panel USB-C
(J19) are two separate ports (spec, lines 256-258).

**The USB operating rule**, verbatim from the spec (lines 277-282): the panel USB-C data links are open, or the
panel USB cable is unplugged, before any reset or bootloader entry and for as long as the ROM or Daisy bootloader
runs; the panel USB is joined only once the owner's application firmware is running and has set pins 36/37 up as
the USB device.

**Why it matters, in plain words:** the board has no USB isolation switch (the full design's is leadless). While
the ST ROM bootloader runs, it drives pin 36 as a serial output idling high; a computer on the panel USB-C would
take that for a device attaching and drive both lines low against it, putting more than 20 mA through the pin,
past its absolute maximum (spec, "Omitting the USB switch", lines 260-272; CR-SEED-USB).

On the bench, as steps:

1. **Before** resetting the Seed, entering a bootloader, or loading firmware by any route: J20 has no shunts, or
   the panel USB cable is unplugged.
2. Keep it so for as long as the ROM or Daisy bootloader runs.
3. Only once the owner's application firmware is running, and has set pins 36/37 up as the USB device, fit the
   two J20 shunts (or plug in the panel cable).
4. **Each J20 shunt goes along a row: pads 1-2 and pads 3-4. Never across the rows** (1-3 or 2-4): that joins
   D- to D+ (CR-SEED-USB; `USB_NOTES`).

**Pin 11, USB_EN_N, drives nothing on this board**: the isolation switch it enables in the full design is not
carried, and its socket pad is the only thing on its net (CR-SEED-USB; CR-SEED-BOARD). This is printed on the
seed and io pages (section 13).

### 7.1 The Seed's supply current through D1

**Do:** on a 9 V adapter (section 1), with the Seed fitted and running, measure the current the Seed draws from
VIN (pin 39) through D1, including its surge as the adapter is plugged in.
**Expect:** no published figure bounds it (open item SEED-VIN-SWITCH-ON, `docs/h7-platform/power.md:74`); compare
it with the 1N5819's 1.0 A rating (CR-SEED-POWER-ENTRY, "Not budgeted: d_mod"; CR-SEED-VA-PROTO bring-up item 3).

### 7.2 Seed pin 21 (VREF_A) with every pot fitted

**Why:** pin 21 is the Seed's 3.3 V reference for its analog inputs, and the six pots, the expression input and the
HW_REV divider all draw from it. Electrosmith publish no current rating for it (contract S-2), so this first Seed
bring-up is where it is confirmed. On paper this board draws at most **5.84 mA** from it, **9.39 mA** for a moment
at power-up, and puts **0.1 uF** on it, all inside the limits our own module would guarantee: 10 mA, 15 mA and
4 uF (CR-SEED-PIN21-LOAD).

**Do:**

1. With the Seed seated, all six pots RV5-RV10 fitted, no expression plug in, and the board powered (section 1):
   measure from J2 pad 1 (Seed pin 21) to GND. Write the reading down in the bring-up record.

**Expect:** about 3.3 V (the Seed's nominal; its tolerance is unpublished, S-10). This is a record, not a pass/fail
check: no published figure says how far the Seed's reference may droop under this load, so there is no threshold
to compare against. The reading is kept because every pot reading and the expression input are measured against
this voltage, and the firmware's calibration of them starts from it.

## 8. The bypass relays

Firmware energises the relays by setting RELAY_EN (contract pin 8). With the coils on, the audio passes through
the board's effect path; with them off, the input jack is wired straight to the output jack (CR-SEED-BYPASS).

### 8.1 Drive and pull-in

**Do:** with the coils on, measure RELAY_GATE (Q1's gate) and RELAY_DRV (Q1's drain). **Expect:** RELAY_DRV well
under 0.4 V. **Do:** measure V_COIL; **expect** both relays to pull in at the lowest V_COIL you measure
(CR-SEED-BYPASS, "Bring-up for Task 12"). The computed coil voltage is 2.85 V at 25 °C against the relay's 2.4 V
must-operate (CR-SEED-BYPASS, "Coil voltage").

### 8.2 Hot enclosures: the relays may not pull in

The relay drive is short when the coils are hot: at an 85 °C coil the coil sees 2.80 V against the 2.978 V
it must have to operate (CR-SEED-BYPASS, "Not carried: the full design's hot relay claim"). For the same relay
in the full design, an 85 °C coil is *"70 °C ambient plus self-heating"* (`docs/h7-platform/power.md:448`), so
in a box at about 70 °C the drive is short. Where between room temperature and that the shortfall begins is not
stated in any source. On a bench at room temperature the margin holds. **If the relays fail to pull in when the box is hot,
this is why**; the remedy is a lower-resistance through-hole driver, which is CR-SEED-NFET's choice.

### 8.3 Flyback at turn-off: a scope check

**Do:** put a scope on Q1's drain (pad 3) and switch the relays off. **Expect:** a peak below the TN0702's
breakdown. The computed peak is 18.05 V against a breakdown of 18.5 V at -40 °C, a margin of 0.45 V that rests
on a diode figure not guaranteed at this current; at room temperature the margin is about 1.95 V
(CR-SEED-BYPASS, "Flyback"). Record the peak.

## 9. Audio levels: trimmer settings and calibration

**The audio paths only run with the relays energised** (CR-SEED-BOARD, "The audio paths run with the relays
energised"), so every step here needs firmware that sets RELAY_EN and passes audio. **Never drive the input past
full scale with a Seed fitted** (CR-SEED-SEED-OVERDRIVE, "Bring-up rule"); the trimmers start at minimum
(section 4.3).

**The levels the board is designed to:** 7.63 Vp-p at the input jack reaches the selected codec's full scale
(`JACK_FULL_SCALE_VPP`, `circuits/h7-seed-prototype/levels.ts`), and the selected codec's full-scale output gives
7.59 Vp-p at the output jack into 10 kΩ (`JACK_OUTPUT_VPP`, `circuits/h7-seed-prototype/output-paths.ts`). Use a
1 kHz sine for every level step; that is the frequency the model's gains are taken at.

### 9.1 Seed Rev5

**The model holds no trimmer position.** It holds each stage's gain over the whole trimmer travel and the level
each path must reach, and its check (`levelReach`) shows that some setting reaches it; it does not hold a
setting, and the trimmers' ±20 % tolerance would make a position on the dial only approximate anyway. **So each
Rev5 trimmer is set by measurement to the target below.** What the model does say about where the setting lies:

- **Input, RV1 and RV2.** The jack-to-Seed-pin ratio over the travel is 0.2748 to 0.4580; **Rev5 needs 0.3707**,
  that is 2.828 Vp-p at the pin from 7.63 Vp-p at the jack (CR-SEED-AUDIO-IN, "The Seed level stage"). At every
  setting the pin stays inside its absolute maximum (CR-SEED-AUDIO-IN, check results: seed-rev5 pinSafety
  passes).
  - **Do:** feed a known 1 kHz level well under full scale into the input jack (for example 1 Vp-p) and measure
    the level at Seed pin 16 (J1 pad 16; pin 17, J1 pad 17, for the right). Turn RV1 (RV2) up from minimum.
  - **Expect:** the pin level divided by the jack level reaches 0.3707 partway up the travel. Set it there.
- **Output, RV3 and RV4.** Over the travel the jack level from the WM8731's full scale runs 5.01 to 7.79 Vp-p,
  **against the 7.59 Vp-p wanted**, so the setting is near the top of the travel (CR-SEED-AUDIO-OUT, check results).
  With the trimmer 20 % low the top of the travel gives 0.41 dB under 7.59 Vp-p, inside the 0.5 dB the check
  allows (CR-SEED-AUDIO-OUT-PARTS).
  - **Do:** with a 10 kΩ load on the output jack and the firmware playing a full-scale 1 kHz sine on the Seed's
    codec, turn RV3 (RV4) up from minimum.
  - **Expect:** 7.59 Vp-p at the jack within the travel. Set it there.

### 9.2 The board codec

**The board codec's path has no trimmer.** With the shunts on the codec side, the Seed-side level stages and
their trimmers are off the path (section 2), and the path's gains are fixed by the full design's parts:

- input: 7.63 Vp-p at the jack gives 3.045 Vp-p at the PCM3060's input against its 3.014 Vp-p full scale, +0.09
  dB (CR-SEED-AUDIO-IN, check results, "board");
- output: the PCM3060's full scale gives 7.593 Vp-p at the jack into 10 kΩ (CR-SEED-AUDIO-OUT, check results,
  "board").

**Do** (board codec build only): check those two levels. **Expect:** within 0.5 dB of each figure
(`REACH_TOLERANCE_DB`, `levels.ts`). A 9 V adapter will not give the output its full level on the guaranteed
figures (CR-SEED-CODEC-PATH-SUPPLY, "Headroom").

### 9.3 Seed Rev7, and any check left open: calibrate before any full-scale signal

**Why:** a Rev7's network between pins 16-19 and its codec is unpublished, so the model checks Rev7 against
bounded assumptions, not published figures (CR-SEED-REV7-PROVISIONAL). On the input side **pin safety is open**:
at the worst corner of the assumptions (the codec pin's bias at its low bound and the Seed's own gain at its
high bound) and the trimmer's full travel, the pin would swing to -1.06 V, past its -0.3 V absolute maximum (CR-SEED-AUDIO-IN, check results, "seed-rev7"). That is
the only check Tasks 7 and 8 reported open; the output side passes at every corner of its bounds but rests on a
provisional source level (CR-SEED-AUDIO-OUT, "Rev7, provisional"). Rev5 needs none of this.

**Do this before any full-scale signal with a Rev7 fitted:**

1. **Every Seed-side trimmer starts at minimum gain**: RV1, RV2, RV3, RV4 (section 4.3).
2. **Take section 5.2's DC-resistance readings first**, if not already taken.
3. **With a small, known test level at the input jack** (1 kHz, well under full scale), measure the level at the
   Seed's header pin (J1 pad 16 or 17), and read the level the firmware reports for that input. The firmware is
   the owner's; this step only reads what it reports. Where the PCM3060's pins can be probed on the Seed, also
   measure the 1 kHz level at VINL/VINR, the DC level there with the Seed running, and the codec's VCC: those are
   the measurements CR-SEED-REV7-PROVISIONAL names as settling it (`REV7_SETTLE`, `levels.ts`).
4. **Work out the header-to-codec transfer** from those readings: the level at the codec divided by the level at
   the header pin. **Check it against the provisional bounds in `levels.ts`** (`CODEC_PATHS["seed-rev7"]`:
   `headerToCodecGain`, `inFullScaleVpp`, `pinBiasV`, `pinAbsMax`). A figure outside its bound means the model's
   Rev7 checks do not hold for this Seed: stop, and report it.
5. **Raise the trim towards full scale only within the setting that keeps the pin inside its absolute maximum.**
   At full scale the codec pin swings its bias plus and minus half of (7.63 Vp-p × the jack-to-header ratio at
   that setting × the measured transfer) (`pinSafety`'s definition, `levels.ts`). Keep that swing above -0.3 V
   and below the codec's measured VCC plus 0.3 V (`pinAbsMax`, from SLAS533B p. 2). Approach the setting from
   below, with the small test level, and never turn the trimmer to its end on a Rev7 (CR-SEED-REV7-PROVISIONAL,
   "Until then").
6. **The output side:** with the firmware playing the codec's full scale, measure the 1 kHz level at Seed pin 18
   (J1 pad 18) and 19 (J1 pad 19), unloaded and with this board's level stage on it. That settles the Rev7 output
   level the model bounds at 3.03 to 4.22 Vp-p (CR-SEED-AUDIO-OUT, "Rev7, provisional"). Then set RV3 and RV4
   for 7.59 Vp-p at the jack into 10 kΩ as in section 9.1.
7. **Record the measured figures** with their conditions (which Seed, which instrument, the adapter): the DC
   resistances, the header and codec levels, the transfer, the DC bias at VINL/VINR, the codec's VCC, the pin
   18/19 level. They are what turns each provisional Rev7 figure in `levels.ts` (`CODEC_PATHS["seed-rev7"]`, and
   `rev7SourceVpp` in `output-paths.ts`) into a verified one, with the measurement as its source.

**The overdrive bound, for reference:** if the level stage is driven rail to rail, the current into the Seed's
input pin peaks at 4.98 mA on a Rev5 (unrated: the WM8731 data sheet states no input current) and 5.32 mA on a
Rev7 (inside the PCM3060's ±10 mA) (CR-SEED-SEED-OVERDRIVE, "Results"). That is why the input is not overdriven.

## 10. Audio: polarity, power-up and power-down

### 10.1 Polarity: the firmware does not flip the samples

Both audio paths turn the signal over twice between the input and output jacks, so with the firmware passing
samples straight through, a wave that goes up at the input goes up at the output; **the firmware does not negate
the samples on either path** (`firmware-notes.md`, "Audio polarity: no sample is negated"; the test
`tests/circuits/h7-seed-prototype-audio-out.test.ts`, "polarity matches the firmware note").

**Do:** with the firmware passing samples straight through, feed the input a waveform that is not symmetric (a
sawtooth, or a pulse train with a short duty cycle) and compare input and output on a two-channel scope, once per
path and once per Seed revision fitted. **Expect:** the output the same way up as the input. If one is upside
down, that path's samples are negated in firmware and `firmware-notes.md` is corrected (its "What the count takes
as given" section).

### 10.2 Power-up: a transient at the Seed's input

At power-up VMID_PROTO rises over about 0.5 s and couples through the Seed's input capacitors; on a Rev5 that is
roughly 0.45 V of transient at the codec pin, inside its range when the Seed is powered (CR-SEED-AUDIO-IN, "Open
observation"). Not tested in the model. **If it matters, measure it** at Seed pin 16/17 as the adapter is plugged
in.

### 10.3 Power-down: the pop at the output jacks is not prevented

**The prototype has no early relay release on power failure.** The full design opens the output relay before its
analog rail falls; this board has nothing to do that, so when the adapter is pulled the output stage's stored DC
can step onto the output jack (CR-SEED-BYPASS, "Q_PFG is not carried"). Controller ruling; the owner may
override it.

**Do:** with a 10 kΩ load on each output jack, watch the jack on a scope as the adapter is pulled, at the adapter
you use. **Expect:** a step no larger than the computed bound for that supply (`powerDownStepV`,
`output-paths.ts`; CR-SEED-BYPASS):

| VA_PROTO | Bound on the step |
|---|---|
| 12.6 V (its maximum) | 5.37 V |
| a 12 V adapter 5 % low | 4.61 V |
| a 9 V adapter (8.396 V) | 3.58 V |

Do not pull the adapter with headphones or a sensitive amplifier on the output.

## 11. MIDI

- **The SN74HC125 buffer (U18) has no data-sheet figures at 3.3 V.** Its switching levels at 3.3 V are
  interpolated from the 2 V and 4.5 V rows: VIH 2.42 V and VIL 0.91 V (CR-SEED-MIDI, "The SN74HC125 at 3.3 V has
  no data-sheet row"). **Do:** with MIDI_UART_TX toggling, measure the buffer's 1OE input (U18 pin 1).
  **Expect:** at most 0.562 V with TX low and above 2.42 V with TX high (CR-SEED-MIDI, "TX low", "TX high"); and
  Q5's gate pulled low when TX is low. These are the figures to check against, not guaranteed ones.
- **MIDI OUT loop current.** **Do:** measure the current into a MIDI receiver on the MIDI OUT jack (J17).
  **Expect:** between the computed least, 4.68 mA (`midiLoopCurrentMin`), and the computed highest, 7.96 mA
  (CR-SEED-MIDI).
- **The Seed powered with the board off.** When the Seed runs from an ST-Link or its own USB with the adapter
  unplugged, R_TXS (R120, 1.00 kΩ) limits the current from MIDI_UART_TX into the unpowered board to at most
  3.64 mA (`midiTxSeries`, `circuits/h7-seed-prototype/panel-io-figures.ts`; CR-SEED-MIDI, "Board off, Seed on").
  What that current raises the board's 3.3 V rail to is not computed.
- **MIDI IN** (J18) uses the H11L1M optocoupler (U19), whose turn-on current at 3.3 V is only a typical curve
  (CR-SEED-MIDI, "Not guaranteed"). **Do:** send MIDI from a 3.3 V and a 5 V sender if you have both. **Expect:**
  messages received from each.
- **Both MIDI jacks are TRS Type A**: tip DIN pin 5, ring pin 4, sleeve pin 2 (CR-SEED-MIDI, `MIDI_TRS_TYPE_A`).

## 12. What this board does not have

- **No ESD protection on any jack.** The full design's jack and USB ESD parts have no through-hole form; whether
  to fit a substitute, clamp to the rails, or leave the bench prototype without is open, the owner's decision
  OWN-03 for this board (CR-SEED-OPEN-ESD). Handle the jacks with that in mind.
- **No power-fail circuits** (spec, Non-goals): no early relay release (section 10.3), and on the board codec
  build no codec reset on a power-fail trip (CR-SEED-PF-TRIP).
- **No USB isolation switch** (section 7).
- **No through-hole clock oscillator option** for the board codec: the one found is not orderable, so the
  surface-mount SG-210STF (U10) is the only one (CR-SEED-OSCILLATOR).

## 13. The notes printed on the drawn pages

Every builder-visible note is in `NOTES` in `circuits/h7-seed-prototype/board.ts`, built from `PAGE_NOTES`, and
the repair pass writes them on the committed pages in `drafted/h7-seed-prototype/`.

- **The io page** carries `USB_NOTES` (`circuits/h7-seed-prototype/blocks/io.ts`). Quoted here; the constant is
  the authority if they differ:
  - "Contract pin 11 USB_EN_N drives nothing on this board: the TS3USB221 isolation switch it enables in the full
    design (R-14) is leadless and not carried; its Seed socket pad is the only thing on the net."
  - "The USB data links are off by default. Fit the two shunts only once the owner's application firmware is
    running and has set pins 36/37 up as the USB device; open them, or unplug the panel USB cable, before any
    reset or bootloader entry and while the ROM or Daisy bootloader runs (AN2606 Rev 70 Table 135: PB14 is
    USART1_TX in the ROM bootloader)."
  - "Each shunt goes along a row of the 2 x 2 header (pads 1-2 and 3-4). A shunt across the rows (1-3 or 2-4)
    would join D- to D+."
  - "No USB ESD part is fitted: the full design's USBLC6-2SC6 has no through-hole form, and CR-SEED-OPEN-ESD
    (OWN-03) is open for this board's jacks."
- **The seed page** carries the first of those lines, the pin 11 note.
- **The codec page** carries the h7 pedal's population note unchanged: the codec parts that are not fitted, not
  modelled and not drawn (`NOT_FITTED_PARTS`), and the pedal's sheet note on I2C mode (`CODEC10_SHEET_NOTE`),
  both in `circuits/h7-platform/pedal-population.ts`. It applies because the codec blocks are the pedal's,
  included unchanged (CR-SEED-CODEC-NOTE). It describes the pedal's I2C-mode option; neither configuration of
  this board uses it.

## 14. Index of carried items

Each item the plan's tasks carried to these notes, and where it is.

| # | Item | Ruling | Section |
|---|---|---|---|
| 1 | Rev7: unpowered DC resistance from pin 16/17 to the codec input before seating | CR-SEED-SEED-COUPLING | 5.2 |
| 2 | Trims start at minimum; the input is not overdriven | CR-SEED-SEED-OVERDRIVE | 4.3, 9 |
| 3 | LM2940 current in dropout: measure it | CR-SEED-VA-PROTO | 6.2 |
| 4 | Pot pin order 1-2-3: confirm on a part before soldering all six | CR-SEED-POT | 4.1 |
| 5 | TN0702 pinout: diode test before fitting | CR-SEED-RELAY-DRIVER-PINS | 4.2 |
| 6 | Power-down pop against 5.37 / 4.61 / 3.58 V; not prevented | CR-SEED-BYPASS | 10.3 |
| 7 | Relay flyback: scope check | CR-SEED-BYPASS | 8.3 |
| 8 | Relays may not pull in when hot | CR-SEED-BYPASS | 8.2 |
| 9 | Oscillation: VA_PROTO, VMID_PROTO, the input level stages | CR-SEED-VA-PROTO; CR-SEED-SEED-OVERDRIVE | 6.3 |
| 10 | Rev7 calibration before any full-scale signal | CR-SEED-REV7-PROVISIONAL | 9.3 |
| 11 | USB cross-shunt hazard; pin 11 USB_EN_N; every page note | CR-SEED-USB; CR-SEED-BOARD; CR-SEED-CODEC-NOTE | 7, 13 |
| 12 | A 9-12 V adapter (17 V limit with a Seed); 9 V first with a Seed; 12 V for full output level, 9 V about 1-1.2 dB short | CR-SEED-VA-PROTO; CR-SEED-AUDIO-OUT; S-1; EC-SEED-BENCH | 1, 7.1 |
| 13 | MIDI: HC125 levels at 3.3 V, loop current, R_TXS back-feed | CR-SEED-MIDI | 11 |
| 14 | Pin 38: U12 in the board codec build; nothing in the Seed default | CR-SEED-BOARD; CR-SEED-PULL-UPS | 5.3 |
| 15 | Jack ESD diodes not fitted | CR-SEED-OPEN-ESD | 12 |
| 16 | Firmware does not negate the samples | `firmware-notes.md` | 10.1 |
| 17 | Seed pin 21 (VREF_A): unrated on a Seed; record it with every pot fitted | CR-SEED-PIN21-LOAD; S-2 | 7.2 |
