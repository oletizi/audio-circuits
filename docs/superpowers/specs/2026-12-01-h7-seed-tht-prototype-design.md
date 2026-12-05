Through-hole Daisy Seed pedal prototype
=======================================

**Status** APPROVED by the owner, 2026-12-01. Asked *"Does the design capture
what you want?"* with the controller's six calls listed, the owner: *"yes.
proceed"*. Revised after review issue 36 and the owner's answers on firmware
loading and the Seed's USB, then approved again: *"ok, good. design approved"*.
**Next** an implementation plan.
**Amended 2026-12-05** by the owner's G333 (a bench board, wired to its
controls and jacks); see **Amendment: a bench board** below. The amendment is
awaiting the owner's review.

## Amendment: a bench board (G333)

**The owner, 2026-12-05** (`docs/known-gaps.md` G333): *"the purpose of
building a more expansive tht prototype is to manufacture a pcb that i can
populate and test on the bench to ensure the circuit works properly. As such, I
don't want to be constrained by the enclosure; this version will not be fitted
to an enclosure. It is purely to test and debug the circuit. Controls and jacks
will be attached with wire to board junctions."*

Why: an independent packing check found the through-hole board inside the box
outline cannot hold its parts. A through-hole part's leads come out on the
other face, so the 185 through-hole parts share the room free on both faces:
about 4,000 mm² against about 7,600 mm² needed. The board the placement
criteria were first approved on packed worse.

**What it changes:**

- **The job.** The board tests and debugs the circuit on the bench. The physical
  layout in the box is no longer under test.
- **No enclosure.** The 1590BB-size box, layout B, the lid and the back plate
  no longer constrain the board. Goal 2, anti-goal 1 and the decisions "Not in a
  box immediately, but fit-ready" and "The 1590BB-size box and layout B" are
  withdrawn for this prototype. The small-pots decisions G329-G331, which
  existed to fit the box, go with them.
- **Controls and jacks are wired.** Each control position, footswitch and jack
  (audio in and out, expression, MIDI in and out, 9 V) is wired to a group of
  junction pads on the board, labelled on the silkscreen.
- **The outline** is sized to the parts and their routing, not to the box.
- **Height** is no longer limited by a lid or a back plate.
- **Placement** still follows industry standard practice (G332): parts near the
  circuit they serve, and each part's face chosen by its physical constraints.

**Controller rulings (the owner may override):**

1. **Junctions.** Each wired item gets its own group of through-hole pads on a
   0.1 in pitch, holes large enough for 22 AWG stranded wire. A pin header or
   a bare wire fits. Each group carries the item's name and its pin names on
   the silkscreen. Groups sit on the board edges, near the circuit they serve.
2. **A control position** keeps both choices, a pot or a button, through one
   junction group carrying the pot's three connections. A button uses two of
   them, as the full design's EC-CONTROL-POSITIONS does.
3. **Footswitches** are wired like the other controls. The hung footswitch
   boards and their stack-up are dropped.
4. **The panel USB-C receptacle stays on the board**, at an edge. USB data
   carried over loose wires breaks the cable's matched-impedance pair, so a
   connector mounted on the board is standard practice. The USB data links and
   their operating rule are unchanged.
5. **The two status LEDs stay on the board.** They are indicators, not
   controls, and a bench board shows them where the circuit is.
6. **All fitted parts on the top face**, the usual practice for a hand-soldered
   through-hole board: one face to solder from, the other to inspect. The board
   codec's unfitted surface-mount footprints may go on either face, by room.
7. **The Seed** stays in its two 1 × 20 sockets. Its position is the layout's,
   keeping its USB port and its debug connection reachable on the bench.
8. **The board size.** Use the smallest rectangle on which the placer and the
   router both succeed at the policy's clearances. Report it, with the bare-board
   price break at 100 × 100 mm noted.

**What this leaves of the layout work.** Box-derived code and data goes, under
"supersede means delete": the box, the lid depth, the panel anchors, the hung
boards, the height limits, the small-pot studies, the G332 packing and the
criteria amendment drafts. The approved intent, rules and policy files were
written for the box. New ones are drafted, reviewed independently and put to
the owner before they bind, as before. The plan gets an amendment saying which
tasks change.

## Intent

The owner wants a physical prototype of the digital pedal platform in hand,
because *"It's easier for me to envision solutions when I can hold the object in
my hands"* (2026-11-30). The designed h7-pedal board is almost wholly
surface-mount and its contract is not frozen, so the first prototype is a
smaller, separate, through-hole board built around a real Daisy Seed, soldered
by the owner. Its job, in the owner's words: *"I want to test that everything
actually works as expected with a daisy seed"*, and *"Part of the purpose of
the prototype is to test (and potentially iterate on) physical layout."*

The pedal platform *"is specifically designed to land in a guitar pedal form
factor"*, unlike the pt2399 core board, which is a general prototyping board
for many effects and form factors including Eurorack. So the box is a design
input from the start: the board is shaped by the enclosure, not sized to its
parts.

The owner's decisions on the way here are recorded verbatim in
`docs/h7-platform/decisions.md`: OWNER-PROTOTYPE-FIRST,
OWNER-PROTOTYPE-LAYOUT-BEFORE-FREEZE and OWNER-PROTOTYPE-THT-SEED.

## Goals

1. **Every function on the list below works with a fitted Daisy Seed**, which the
   owner establishes with firmware they write.
2. **WITHDRAWN by G333 (see the amendment above).** **Every panel-mating part sits at its layout B position**, so the board can be
   fitted into the 1590BB-size box later without redesign, and the physical
   layout itself can be tried and iterated.
3. **Hand-buildable by the owner:** every part the owner fits is through-hole.
   The full pedal's codec path is on the board as unfitted surface-mount
   footprints (see **The audio paths**); nothing surface-mount is needed for the
   prototype to work.
4. **Firmware carries over:** each function sits on the Seed pin the contract
   (`circuits/h7-platform/module-interface.json`) assigns it, so firmware written
   for the prototype runs on the full pedal's pin map unchanged, except where
   this document names a difference.

**The functions** (the owner confirmed this list, *"yes"*): stereo audio in and
out; the six control positions POS1-POS6; two footswitches and two LEDs; relay
true bypass; an expression-pedal jack; MIDI in and out; USB; 9 V power.

## Non-goals

- **Firmware.** The owner: *"Don't worry about firmware. I'll take care of that
  separately."*
- **The full pedal's power protection and power-fail circuits, and the I²C
  expansion bus.** The Seed's own regulator stands in for the power circuits.
  The codec path is on the board but not fitted (see **The audio paths**).
- **Any change to the h7-pedal, h7-module or bring-up carrier** models, pages or
  contract. The prototype is a new circuit beside them.
- **The contract freeze.** Its five open blockers concern the h7-module's own
  parts or the record's accuracy; none holds this prototype
  (OWNER-PROTOTYPE-LAYOUT-BEFORE-FREEZE).
- **Surface-mount assembly, a turnkey BOM, an enclosure drilling drawing or panel
  art.** The board goes out as a bare board; the owner sources and solders.

## Anti-goals: what would make this a failure even if it worked

1. **WITHDRAWN by G333.** **A panel part off its layout B position** without that being the owner's
   call. The point is to test layout B, and a silently moved jack tests
   something else.
2. **A pin assignment differing from the contract that nobody named.** Firmware
   written against the prototype would then break on the full pedal.
3. **A surface-mount part the prototype needs fitted.** The owner cannot build
   it. The unfitted footprints of the board's codec path are the owner's own
   call (Decisions) and are not needed for the prototype to work.
4. **A drawing or layout adopted without the owner seeing it.**
   `EVALUATING-DRAWINGS.md` binds the schematic pages and the layout renders.
5. **A layout's acceptance criteria authored by the agent producing it** (the
   CLAUDE.md invariant). Layout B's positions are the owner's and enter as
   anchors; any other rule goes through independent review and the owner.

## Decisions

| Decision | Who | Why |
| --- | --- | --- |
| Prototype first, layout before the contract freezes | owner, 2026-11-30 and 2026-12-01 | OWNER-PROTOTYPE-FIRST, OWNER-PROTOTYPE-LAYOUT-BEFORE-FREEZE |
| A smaller through-hole board around a Daisy Seed, hand-assembled | owner, 2026-12-01 (*"Let's do A"*) | OWNER-PROTOTYPE-THT-SEED; *"I need to assemble the prototype by hand"* |
| The functions list above | owner (*"yes"*) | the controller proposed it from the full design's functions |
| Not in a box immediately, but fit-ready | owner: *"I want the option to fit it to an enclosure, so the jacks, controls, leds, etc, that have a mating connection to the enclosure must be placed appropriately"* | |
| The 1590BB-size box and layout B | owner: *"yes. Part of the purpose of the prototype is to test (and potentially iterate on) physical layout."* | the box and layout the owner chose on 2026-10-05 (O-17, O-18; `mechanical-and-controls.md` EC-ENCLOSURE, EC-LAYOUT-B, §4.1) |
| Firmware out of scope | owner | quoted under Non-goals |
| MIDI in and out on 3.5 mm TRS jacks, Type A wiring | owner, 2026-12-01, asked *"What kind of MIDI sockets do you want?"* (5-pin DIN, 3.5 mm TRS, or an internal header): *"TRS--type A"* | settles Open question 2's connector form; their panel positions stay with Open question 3 |
| Both audio paths on the board, chosen by jumpers; the board's own codec not fitted for the prototype | owner, 2026-12-01: *"Can we keep the codec on the audio board and not populate it for the prototype, using the compute module or the audio board's codec in a configurable way?"*; asked *"Should I add this to the prototype design and draw the jumper arrangement for you to look at?"*, the owner: *"yes"*. Shown the drawing `2026-12-01-h7-seed-tht-prototype/audio-jumpers.png` and asked *"Is this jumper arrangement what you meant?"*, the owner: *"looks great. proceed"*. Redrawn after review issue 36 (the difference amplifier on the codec side of each output selector) and asked *"Is this revised jumper arrangement still what you meant?"*, the owner: *"Yes."* | settles Open question 1. Before it, the controller laid out moving the codec onto our module (amending O-2); the owner did not take that and kept O-2 |
| The USB-C socket, MIDI IN and MIDI OUT on the rear wall, between the relays | owner, 2026-12-01: shown `2026-12-01-h7-seed-tht-prototype/panel-positions.png` and asked *"Where should the USB-C socket, the MIDI IN jack and the MIDI OUT jack go: in space A, B or C, or somewhere else?"*, the owner: *"Space A--the rear wall"* | settles Open questions 2 and 3. Their order and spacing along the wall: controller ruling (the owner may override), left to the layout, which shows it to the owner as a render |
| The Seed's own USB port reached from the underside of the box, with no panel connection | owner, 2026-12-01: *"i can reach the usb port on the seed from the underside of the pedal enclosure. I don't want to add an external connection to the daisy usb port through the already crowded enclosure interface"* | settles Open question 5 for the USB port; the ST-Link follows it as a controller ruling (the owner may override) |
| Spare pins to a 0.1 in header | controller ruling (the owner may override) | cheap, and the owner wants to iterate; put to the owner in the approval hand-over rather than as a separate question |
| Contract pin assignments | controller default; owner *"That looks right"* | goal 4 |
| The full design's circuits where a through-hole realisation exists; a named substitution where not | controller default; owner *"That looks right"* | the prototype then tests the real design wherever it can |
| Both footprints (pot and button) at every control position | controller default; owner *"That looks right"* | the full design's EC-CONTROL-POSITIONS does the same |
| Soft footswitches: the PBS-24-MP actuator over a tact switch on a hung board | controller default; owner *"That looks right"* | the owner's own choice for the full pedal (EC-FOOTSWITCH). The Schurter LSH is gull-wing, surface-mount (`mechanical-and-controls.md` line 335), so a through-hole 6 × 6 tact switch replaces it, and the rest-gap and stack-up figures (§5) are re-worked for its height and travel (builder check, 2026-12-01) |
| 9 V barrel jack feeding the Seed's VIN; no protection or power-fail circuits | controller default; owner *"That looks right"* | contract `seedExceptions` S-1: Seed benches run on 9-12 V only. A series reverse-polarity diode is the builder's to add |
| Schematic first, owner verdict per page; then layout with the through-hole tooling | controller default; owner *"That looks right"* | the drawing loop in `TOOLING.md`; the PCB tooling of `2026-11-12-agent-pcb-place-and-route-design.md` |

## The board

**Authority:** model-authoritative. A new `Network` model under
`circuits/h7-seed-prototype/` (the name is the builder's), composed with
`include()` per CLAUDE.md; it may reuse h7-pedal blocks where their parts are
through-hole, and otherwise declares its own.

**The model is the whole physical board, and population is a checked list**
(review issue 36, finding 3). The board carries parts the prototype build
leaves off, so the h7-pedal's convention, that the model is the default fitted
build and not-fitted parts are left out of it (CR-PEDAL-POPULATION,
`circuits/h7-platform/pedal/population.ts`), does not fit this board and is not
used here. Instead:

- the model holds every part with a footprint on the board, the board codec's
  path included, so the schematic, the netlist and the layout all describe the
  board that is fabricated;
- a population manifest beside the model names each configuration this board
  actually has, and no others: **Seed default** (the board codec's path and its
  support parts not fitted, the four audio selectors on the Seed side, the USB
  data links as the build sets them) and **board codec** (those parts fitted,
  the selectors on the codec side);
- a check derives each configuration's fitted network from the model and the
  manifest and asserts: in Seed default, **every fitted part is through-hole**
  and the Seed audio path is connected jack to jack in both channels; in board
  codec, the PCM3060 path is connected jack to SAI pins 32-35 and back; in
  both, no net is driven by two codec outputs at once;
- the check has negative controls that must fail it: a surface-mount part the
  Seed default needs (for example an SMD resistor on the Seed path), and an
  unfitted codec footprint left off the board or wired to the wrong net;
- the fabricated board is checked separately: the layout's netlist against the
  whole model (every pad, fitted or not), and DRC on the complete board.

**The Seed** sits in two 1 × 20 female sockets at the full design's module
position (layout B: the module outline turned 90° under the middle, §4.1). The
Seed's header posts are longer than the socket bore, so the Seed stands higher
than our module would (`mechanical-and-controls.md` FIG-SEED-IN-SOCKETS); the
prototype must show the Seed clears the back plate in the box, or say plainly
that it does not.

**Per function:**

| Function | Contract pins | What the prototype carries |
| --- | --- | --- |
| Audio, stereo in and out | 16-19 (the Seed's codec) or 32-35 (the board's codec), by jumper | input and output buffering with through-hole op-amps; jacks at layout B's wall positions (J_IN_L/R right wall, J_OUT_L/R left wall). See **The audio paths** |
| Relay true bypass | 8 RELAY_EN | two through-hole DPDT relays at layout B's rear corners, driven as the full design drives them, with a through-hole driver. The relay coil supply is the builder's (contract S-2: the Seed's 3V3 pin has no published rating) |
| Control positions | 22-27 POS1-POS6; 21 VREF_A | an RV16AF-41 pot and an HCTL TC-6610-17-100G button footprint at each layout B position, as EC-CONTROL-POSITIONS |
| Footswitches | 6 FSW1, 9 FSW2 | the hung switch boards at layout B's positions, with the full design's series resistance (S-5) |
| LEDs | 4 LED2, 5 LED1 | WP7113ID at layout B's positions, series resistors |
| Expression | 28 EXPR_TIP, 30 EXPR_DETECT | J_EXP at layout B's left-wall position; the full design's input network in through-hole parts |
| MIDI in and out | 14 MIDI_UART_TX, 15 MIDI_UART_RX | the full design's MIDI circuits with through-hole optocoupler and driver substitutes; two 3.5 mm TRS jacks, Type A, on the rear wall (Decisions) |
| USB | 36 USB_DM, 37 USB_DP; 31 USB_VBUS_SENSE | a through-hole USB-C receptacle on the rear wall (Decisions), wired to pins 36/37 as the full design wires it, **without** the TS3USB221 isolation switch (leadless, R-14), so pin 11 USB_EN_N drives nothing; removable USB data links instead. See the note below |
| Power | 39 VIN_MOD; 20, 40 GND | J_DC at layout B's position; GND pins 20 and 40 joined (S-4) |
| Hardware revision | 29 HW_REV | a divider giving the prototype its own HW_REV value, so firmware can tell it from the full pedal (the builder picks a value the full design does not use) |
| Spare pins | 1, 2, 3, 7, 10 SPARE1-5; 12, 13 I²C | brought to a 0.1 in header for experiments (controller ruling, the owner may override; listed for the owner at approval) |
| Reserved in the contract | 16-19 | used here, through the jumpers: a named departure from the contract (goal 4), see **The audio paths** |

**The audio paths.** The owner's decision (Decisions): the board carries both.

- **The module's codec path:** the input buffers feed Seed pins 16 and 17 (audio
  in L, R) and Seed pins 18 and 19 (audio out L, R) feed the output buffers.
  With a Seed fitted, its onboard codec does the audio. Our own module has no
  codec, so with it fitted this path is silent.
- **The board's codec path:** the full pedal's PCM3060 codec on SAI2, pins
  32-35, with its oscillator, its VDD regulator and the SAI isolation buffers,
  as the full design draws them (`analog.md` §13, the `codec`, `codec_sup` and
  `sai_iso` blocks), and on the output side the full design's difference
  amplifier (`analog.md` §7.1), which turns the codec's two output legs per
  channel (VOUT+ and VOUT−, the DAC in differential mode) into one signal. **Not fitted on the prototype**; the footprints are there
  so the parts can be fitted later, by hand or by an assembler. Whether a
  through-hole 12.288 MHz 3.3 V oscillator can stand in for the leadless one is
  the builder's to find; if one exists, its footprint goes beside the leadless
  one.
- **Selection:** one through-hole 3-pin header with a shunt per audio line,
  four in all (in L, in R, out L, out R). One shunt can join only one side, so
  two codecs never drive the same line. The two output lines matter most here,
  since both codecs drive them; the input lines are selected the same way so an
  unselected codec input does not load the buffer.
- **What each selector pin carries** (review issue 36, finding 1). Every
  selector switches **one single-ended signal per side**, never a differential
  pair:
  - *Output selectors:* the codec-side pin is the **difference amplifier's
    output**, so the conversion from the PCM3060's two legs happens before the
    selector; the Seed-side pin is Seed pin 18 or 19 after its own level stage;
    the centre pin feeds a **common output stage** (DC block, series resistor,
    RF filter and bleed, as `analog.md` §7.3-7.4) to the relay. The board codec
    stays in differential mode, as the full design has it; nothing is dropped.
  - *Input selectors:* the centre pin is the common input stage's output; the
    codec-side pin is the PCM3060's single-ended VIN (the full design's ADC
    driver arrangement, `analog.md` §6); the Seed-side pin goes to Seed pin 16
    or 17 through its own level stage.
  - *DC level:* both outer pins of a selector sit at the same DC level, and the
    common stage is AC-coupled, so moving a shunt does not put a DC step on the
    stage. The Seed's pins 16-19 are AC-coupled on the Seed (2.2 µF, `SCH-R5`
    sheet 4); the full design's codec nodes sit at mid-supply.
- **Levels and polarity:** the Seed's codec (WM8731 on Rev5, PCM3060 on Rev7)
  and the board's PCM3060 take and give different levels. Each path gets its own
  level adjustment, extending the per-revision adjustment the owner approved
  under Open question 1. **The requirement:** with the shunts on either side,
  the full design's input full scale at the jack (7.63 Vp-p, `analog.md` §6.5)
  reaches the selected codec's full scale and no more, and the selected codec's
  full-scale output gives the full design's output level at the jack (`analog.md`
  §7.2), within the adjustment range, for Seed Rev5, Seed Rev7 and the board
  codec; no setting of an adjustment drives any codec pin past its absolute
  maximum. The figures (each codec's full scale, the gain ranges, the coupling
  corners) are derived in the model from the data sheets and asserted in tests,
  not written here. **Polarity:** the full design's path inverts twice, so jack
  to jack it does not invert (`analog.md` §7.1); the Seed path's inversions are
  counted in the model and stated beside it, and where it inverts once, the
  firmware note says the Seed path's samples are negated.
- **Firmware** differs with the jumper setting: the Seed-codec path in one, the
  full pedal's SAI2 path in the other. That is the owner's (Non-goals).
- **The contract:** pins 16-19 are `reservedCompatibility`, *"Unconnected on
  every audio board and on our module; the gate refuses to assign it"*. The
  prototype connects them, as a named departure. Whether the full h7-pedal
  should carry the same jumpers, which would amend the contract, is not decided
  here.

**USB note, a correction to what the owner was told.** The controller said the
panel USB would let firmware load with the board in its box. That holds only
for the owner's own bootloader: the full design's update path over pins 36/37
is *"Our bootloader over the pedal's USB-C"*, while a Seed out of the box loads
through *"The Seed's own micro-USB (Daisy DFU or ST ROM DFU)"*
(`firmware-facing-requirements.md` line 31).

**How the owner will load firmware, and what the Seed's own USB is for.** The
owner, 2026-12-01: *"I will likely flash the daisy seed with an stlink debugger,
but it's good to have the option to connect to the seed's onboard usb c port,
especially for sending and receiving midi and audio under certain
circumstances"*. So, as requirements on the board and its layout:

- **An ST-Link reaches the Seed's debug connection** with the Seed seated in
  its sockets on the board: nothing on the board covers it or blocks its
  cable. That is the expected first-load path.
- **A cable reaches the Seed's own USB port** with the Seed seated, on the
  bench, so the port can carry USB MIDI and audio (with the owner's firmware) as
  well as Daisy or ROM DFU. Nothing on the board covers the port or blocks the
  plug.
- **In the box, from the underside, with no panel connection.** The owner,
  2026-12-01: *"i can reach the usb port on the seed from the underside of the
  pedal enclosure. I don't want to add an external connection to the daisy usb
  port through the already crowded enclosure interface"*. So the Seed's USB port
  gets no panel opening and no extension; it is reached with the back plate
  off. The layout keeps the space in front of the port clear of parts so a plug
  goes in from the underside with the board in the box, and shows that with a
  render. The ST-Link is treated the same way: reached from the underside, no
  panel connection (controller ruling, the owner may override).
- **The connector type is read off the owner's Seed.** This repository's
  documents describe the original Seed's port as micro-USB
  (`firmware-facing-requirements.md` line 31) and the owner calls theirs USB-C;
  the layout uses the fitted Seed's measured connector and debug-connection
  positions, never a remembered drawing.
- The Seed's own port and the panel USB-C are two separate USB ports. The panel
  one (pins 36/37) can also carry USB MIDI and audio once the owner's firmware
  runs and the USB data links are fitted; both stay available.

**Omitting the USB switch** costs the protection R-14 bought, and it bought it
against **two** states, not one (review issue 36, finding 2; this paragraph
first named only the first):

- the Daisy bootloader may run a USB host on pins 36/37 during its grace period
  (S-5);
- **the ST ROM bootloader drives pin 36 (PB14) as USART1_TX**, a push-pull
  output idling high. A host on the panel USB-C reads that as a device attaching
  and resets the port by driving both lines low through 28-49.5 Ω against it,
  putting more than 20 mA through the pin, past its absolute maximum (contract
  pin 36 notes; AN2606 Rev 70 Table 135). ROM DFU over the Seed's own USB port
  stays available on this board (above), even though the owner expects to load
  firmware with an ST-Link, so this state is a normal one, not a corner case.

**What the prototype does instead** (controller ruling, the owner may
override). A through-hole 2 × 2 header with two shunts, **USB data links**,
between Seed pins 36/37 and the USB-C, the shunts **left off by default**, so
the safe state is the one the board is built in. **The operating rule**, in this
design and in the assembly and bring-up notes the plan produces: the panel
USB-C data links are open, or the panel USB cable is unplugged, before any
reset or bootloader entry and for as long as the ROM or Daisy bootloader runs;
the panel USB is joined only once the owner's application firmware is running
and has set pins 36/37 up as the USB device. The bring-up notes carry that as a
step the owner runs on the bench. Firmware itself stays the owner's (Non-goals);
this design does not claim to verify it.

**Parts:** every part the Seed default fits is through-hole (anti-goal 3, the
population check above); the board codec's parts are surface-mount footprints,
not fitted. Footprints are verified
against the installed KiCad libraries, never written from memory. The parts
list is the owner's to buy from, so it names a real orderable part per line;
a fully specified assembly BOM is not required (G245).

## The layout

- **Tooling:** the through-hole place-and-route discipline on branch
  `feature/pt2399-core` (`docs/superpowers/specs/2026-11-12-agent-pcb-place-and-route-design.md`,
  its Phase 1 executed and the pt2399-core board fabricated). It must be brought
  onto this branch; how is the plan's. **Its spec excludes three things this
  board needs**, and the plan extends it for each: panel anchors and a fixed
  outline (above), and **surface-mount footprints and not-fitted parts** (*"Not
  SMD. No surface-mount footprint library, ... no DNP handling"*, that spec's
  "What this is not"; review issue 36, finding 3). The extension is only what
  this board uses: SMD pads placed, routed and kept clear like any other part,
  and the not-fitted parts placed and routed in full. A footprint-substitution
  layer and an assembly BOM stay out. The plan shows, with a test, that the
  routed board keeps every unfitted part's pads, its routing and its space.
- **Outline:** SUPERSEDED by G333: sized to the parts (amendment, ruling 8). Was: fixed by the box, not by the parts. It is the full design's audio
  board outline in layout B (the room inside the 1590BB-size box, the lid-screw
  bosses' allowances, `mechanical-and-controls.md` §2 and §4.1), plus the two
  hung footswitch boards, which are separate small boards.
- **Anchors:** SUPERSEDED by G333: controls and jacks are wired to junctions (amendment). Was: every panel-mating part (jacks, pots and buttons, LEDs, J_DC, the
  footswitch boards) is anchored at its layout B position, and the USB-C and the
  two MIDI jacks on the rear wall between the relays (the owner's, Decisions).
  These are the owner's positions; the placement engine does not move them.
- **The rest is placed and routed by the engine** inside that outline, with the
  intent, rules and policy files the discipline requires, drafted by the agent,
  reviewed independently and approved by the owner before they bind.
- **Height:** SUPERSEDED by G333: no lid or back plate limits it. Was: the full design keeps everything tall on the underside and trims
  leads over the module (EC-LEAD-TRIM). The prototype's tall parts and the Seed
  must be checked against the room under the board (FIG-ROOM-UNDER-BOARD).
- **Output:** renders for the owner's verdict, then a gerber package for
  PCBWay or similar, bare boards.

## Open questions

1. **Which codec does the prototype's audio run through?** **Settled by the
   owner, 2026-12-01: both paths, chosen by jumpers, the board's codec not
   fitted** (Decisions; **The audio paths**). The question as it was put:
   *(The owner's: it
   changes the board and the firmware.)* The controller told the owner the
   prototype would rely on the Seed's own codec, and missed that the contract
   forbids it: Seed pins 16-19 carry the Seed's onboard codec's analog audio,
   and the contract reserves them, *"Unconnected on every audio board and on our
   module; the gate refuses to assign it"* (contract pin 16, `seedExceptions`
   S-3). The full pedal runs its audio through its own PCM3060 codec on SAI2,
   pins 32-35.
   - **A. The Seed's onboard codec, pins 16-19.** All through-hole. The audio
     firmware differs from the full pedal's (a different codec path), against
     goal 4, and the prototype does not test the full pedal's audio path.
   - **B. The full pedal's codec on the board, pins 32-35.** Matches the full
     pedal and its firmware. But the PCM3060 is TSSOP-28 at 0.65 mm pitch and its
     oscillator is leadless, against goal 3 unless it goes on a pre-assembled
     adapter, which this design has not found.
   This question goes to the owner with a drawing of both paths.
   If A, the Seed revision matters too: the onboard codec is a WM8731 on Rev5
   and a PCM3060 on Rev7 (contract `seedExceptions` S-11), which changes the
   buffer levels and the firmware's codec set-up (builder check, 2026-12-01).
   **Settled:** the controller proposed designing for either revision, with an
   on-board level adjustment covering both, so the owner need not check theirs;
   the owner: *"ok, good. proceed"* (2026-12-01).
2. **The MIDI connectors.** The full design names none: its MIDI is an unfitted
   1 × 4 header (`architecture.md` line 341), and its MIDI OUT connector is the
   open item MIDI-OUT-CONNECTOR (`open-items.md` line 128). 5-pin DIN, 3.5 mm
   TRS, or an internal header is the owner's choice; a panel connector also
   needs a position. **Settled by the owner, 2026-12-01:** 3.5 mm TRS, Type A,
   on the rear wall (Decisions).
3. **The panel USB-C's position.** Layout B has none (`mechanical-and-controls.md`
   §4.1 lists no USB-C; `layout-carry-forward.md` line 69 marks its placement
   as that document's own reading), and both side walls carry jacks. Under
   anti-goals 1 and 5 a panel position is the owner's. The same holds for any
   panel MIDI connector. These go to the owner with a drawing of the box.
   **Settled by the owner, 2026-12-01:** the rear wall, between the relays
   (Decisions).
4. **Spare pins to a header:** a controller ruling (the owner may override),
   listed for the owner at approval (Decisions).
5. **Where the Seed's USB plug and the ST-Link cable go** in the box.
   **Settled by the owner, 2026-12-01:** from the underside, with no panel
   connection (see **How the owner will load firmware**); the layout shows the
   plug's clear space.

**Review issue 36** (third-party design review, 2026-12-01) raised three
findings, all taken; the controller's replies are on the issue. Where the
review asked for figures in this document, the requirement is stated here and
the figures go in the model and its tests (CLAUDE.md: a measurement goes in a
tool or a test that re-runs it).

**Left to the builder by the builder check:** the supplies for the LEDs and the
MIDI OUT loop as well as the relay coils (the full design runs them from a
surface-mount 3.3 V buck); the board outline, from the box sizes and the
corner allowances; extending the PCB tooling, whose spec has no panel anchors
and no fixed outline.

## What is left to the builder

Circuit values and through-hole substitutes, each named against the full-design
part it replaces; the relay coil supply; the reverse-polarity diode; the HW_REV
value; how the PCB tooling comes onto this branch; the model's file layout under
`circuits/`.
