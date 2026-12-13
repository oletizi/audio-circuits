h7 Seed stack: the bench prototype as separate module boards on a common bus, with a test rig
=============================================================================================

**Status** APPROVED by the owner, 2026-12-12. Asked *"Does the revised design capture what you want?"*, the owner:
*"yes"* (`docs/known-gaps.md` G348).
**Next** an implementation plan. Builder check done; its three owner questions answered (decisions 10-12).
Revised after third-party review issue 41 (bus derivation, watch-mode isolation, rig measurement evidence).
**Parent** `docs/superpowers/specs/2026-12-05-h7-seed-bench-board-design.md` (the bench board, one board, approved
layout G346). The box-fitted prototype (`docs/superpowers/specs/2026-12-01-h7-seed-tht-prototype-design.md`) stays
paused (G334).

## Intent

The owner, 2026-12-12: *"I feel like building this large, monolithic pcb will make debugging and troubleshooting very
hard. Can we decompose it into multiple, independently testable (and replaceable) sub-module boards that can be
connected together with ribbon cables?"*

And, describing what they picture: *"I envision being able to mount the controls on a dedicated pcb--with the controls
exposed via a front panel that will fit into my eurorack case. I also envision stacking the modules with standoffs and
connected with ribbon cables. You can tell me if there's a better solution than ribbon cables. I also want facilities
for testing each board--maybe a test rig that i can use a microcontroller to run a hardware unit test suite on each
module"*

The point is debugging. When something does not work, the owner wants to narrow it to one board, test that board
alone, and swap it, instead of hunting across one 165 x 108 mm board.

## What the owner decided in the conversation (their words)

1. **Power stays 9 V.** *"keep the 9 volt supply. I'll be mounting it into my eurorack case, but that's for ergonomics.
   I won't be powering it with a eurorack power supply."* It is the pedal circuit at pedal levels; it does not touch the
   Eurorack bus.
2. **The case.** *"my eurorack case is a custom-built 19" rack unit with an open back--there's at least 16 inches of
   depth behind the front panel"*. Depth does not limit the stack.
3. **The panel.** *"The panel will be aluminum sheet, not a pcb. The controls will be mounted mechanically to the panel
   and soldered from the rear into a dedicated pcb. We can mount the seed at the end of the stack so it's easy to reach
   from behind."*
4. **Nothing functional is removed.** *"Since this is a testing prototype, I don't want to remove anything functional
   that will be on the final pedal."* So the panel USB-C stays, and every function of the bench board's circuit stays.
5. **A common bus, any order.** *"I assume the connection between the modules is a common bus so they can be attached in
   any order"*.
6. **Stacked pass-through bus (approach A, below).** *"option A sounds right."*
7. **The rig is on the bus.** *"I suppose we can attach the test rig to the common bus?"* (yes).
8. **The rig talks to the computer.** *"probably connected to my computer so you can talk to it"*.
9. **Footswitches.** Shown two momentary panel buttons with their LEDs in place of the stomp switches, the owner said
   *"Everything sounds right, except the seed won't be panel mounted."* The two buttons are taken as agreed.
10. **Both are built.** Asked whether the stack replaces the 165 x 108 bench board: *"I'll likely build both"*. So a
    circuit fix found on either has to reach the other (and the paused SMD version): the stack keeps a fork record
    against the bench board, as the bench board keeps one against the prototype (`circuits/h7-seed-bench/FORK.md`), and an
    equivalence check that fails when the two circuits differ anywhere not named in that record.
11. **Each control position takes either fit.** Asked whether each of the six positions is a knob, a button, or either:
    *"either, same as the pedal"*. Each position on the controls board carries both a pot footprint and a button
    footprint, at the same centre as in the pedal's layout, and one is fitted per effect; the panel template marks both
    hole sizes at each position, and the owner drills the one fitted.
12. **The owner makes the panels.** *"I make my own panels"*. The panel deliverable is a 1:1 printable drilling template
    (PDF, with a scale check bar) and the same outline as a DXF: every hole centre and diameter, the four mounting slots,
    and the legends. Holes are sized for hand drilling, with clearance around each bushing chosen by the builder and
    stated on the template.

## Goals

1. **The circuit is the bench board's circuit.** Every function of `circuits/h7-seed-bench/` works, on the same Seed
   pins, with the same values. Nothing is redesigned; it is redrawn and laid out across boards. Where a function's
   physical form changes (stomp switch to panel button, junction to panel part) the electrical function does not.
2. **One function per board, each replaceable.** Any module board can be unplugged and replaced without touching another.
3. **Any order on the bus.** Every board carries the same bus connector with the same signal on every pin.
4. **Each board testable alone.** A test rig on the same bus powers one board, drives its inputs, measures its outputs,
   and reports pass or fail to the owner's computer, where an agent can run the suite.
5. **Hand-buildable**, through-hole, as the bench board (its goal 2).

## Non-goals

- Eurorack power or Eurorack signal levels. No ±12 V bus header.
- The board codec's path, which is not on the bench board either (G343).
- Changing the box-fitted prototype or the approved 165 x 108 bench board. Both stay as they are; the bench board is
  still built (decision 10).

## Anti-goals

- A function of the final pedal missing from the prototype (decision 4).
- A bus where a board's position matters (decision 5).
- A test rig that can drive the power lines of a running stack (see The rig, watch mode).

## The boards, front to back

| | Board | Holds (bench-board block) |
| - | - | - |
| 0 | Front panel, aluminium | Mechanical only: holes and legends for every part on board 1 |
| 1 | Controls | The whole `panel` block: the six control positions, two footswitch buttons and two LEDs, with the block's own conditioning parts (each position's R_BTN, R_POS, C_POS and pull-up; each footswitch's pull-up, cap and series resistor; each LED's resistor, MOSFET and gate parts). Plus every panel connector: four audio jacks, the 9 V DC jack, the expression jack, MIDI in and out, the USB-C socket. Panel parts fixed by their nuts to the panel, legs soldered here. The connectors' circuits stay on their own blocks' boards (controller's call: the conditioning sits at the control as in the model, so the bus carries the model's conditioned POSn, FSWn and LEDn nets) |
| 2 | Power | `power`: 9 V entry, reverse protection, regulators, every rail |
| 3 | Bypass | `bypass`: the relays and their drivers |
| 4 | Audio in | `audio-in`: both channels |
| 5 | Audio out | `audio-out`: both channels |
| 6 | I/O | `io`: expression circuit, MIDI circuits, USB data link, spare-pin header |
| 7 | Seed, at the back | `seed`: the two sockets; the Seed reachable from behind, with its own USB |

Boards 2-7 may go in any order (goal 3); placing the Seed last is the owner's choice for access, not a bus requirement.
The controls board is first because the panel holds it.

## The bus

**Approaches considered** (the owner picked A):

- **A. Pass-through header stack.** Each board has a long-pin pass-through header: it plugs into the board in front and
  takes the board behind, on standoffs. Firm, compact, any order. To probe a middle board while running, a **bus
  extender** (a short ribbon with the bus connector at each end) puts one board on the bench with the stack still
  running. *Picked.*
- B. A backplane with edge-on card slots. Every card reachable while running, but not the standoff stack the owner
  pictured, more mechanical work in the rack, and costlier connectors.
- C. One daisy-chained ribbon with a connector per board. Cheap and loose, but audio beside relay and LED lines along a
  long cable picks up noise, and the joints are the least firm.

**What is on it.** The bus is the set of nets that cross from one board to another, derived from the model, not written
by hand. *Revised after review issue 41, finding 1:* this draft said the blocks' `include()` ports are exactly those
nets. That is false for this partition: moving the panel connectors to the controls board makes nets cross that were
private to the power, bypass and I/O blocks (the review counted 18, among them `power_VIN_JACK`, the four jack tips,
the expression, MIDI and USB connector nets; 61 crossing nets with GND). So:

- every component is assigned to one board in one ownership file, after the panel-part substitutions;
- a net is on the bus exactly when its pins sit on two or more boards; each board's bus bindings are generated from that;
- a check fails when a crossing net is not on the bus, when a net on the bus crosses nothing, or when any board's
  pass-through pin map differs from the bus file; its negative controls remove a raw audio net, a raw power net and a
  USB connector net and show each is caught.

The header size follows from that count plus ground and parallel supply pins; the 2 x 30 given to the owner was an
estimate and is likely too small. USB data (D+/D-) crosses the bus as a pair beside ground. Rules the pinout follows:

- every audio line has a ground pin beside it; audio lines are kept apart from switching lines (relay drives, LEDs,
  MIDI, USB);
- every supply rail is on more than one pin, sized for its current;
- a pin is never reused for two nets, and spare pins are reserved, not left floating in the definition;
- the pinout is one source file the model, every board and the rig read; no board restates it.

## The rig

A board on the same bus connector, with a **second Daisy Seed** as its controller (controller's proposal, given to the
owner: its audio-grade inputs and outputs suit measuring an audio board, where an RP2040-class part's do not; whether the
complete rig is good enough is established by its own acceptance test, below), connected to the owner's computer by
USB.

- **Unit mode: rig plus one board.** The rig supplies what the missing boards would: the rails, test audio into the
  board's inputs, simulated controls, buttons and Seed signals. It measures what comes back: rail voltages, gain and
  distortion through an audio board, relay switching, a MIDI byte arriving.
- **Watch mode: rig in a full stack.** It only observes: rails and bus signals while the system runs. It must be
  impossible, in hardware, for the rig to drive **any** bus line in this mode: supply outputs, audio stimulus, GPIO and
  control emulation alike (*revised after review issue 41, finding 2*; the draft isolated only the supplies). A physical
  mode switch disconnects every source; firmware is not trusted to, since a Seed's pins are in undocumented states
  through reset and bootloader entry (`docs/h7-platform/firmware-facing-requirements.md` section 7). Sensing stays
  connected through protection with a stated load on the net, and stays harmless with the rig unpowered.
- **A source/sense/disconnected table** states, for each mode and each board under test, which bus lines the rig drives,
  which it only reads and which it leaves alone; for example, unit-testing the power board must not put the rig's
  supplies in parallel with that board's outputs. It is checked with the stack powered while the rig resets, enters its
  bootloader and loses power.
- **The rig is tested before it tests anything** (*review issue 41, finding 3*). Its own acceptance test measures its
  loopback residual (noise and distortion), range calibration, frequency response and uncertainty, at the ranges, loads,
  sample rate and bandwidth the board tests use. The Seed's audio inputs take 3.6 V peak to peak, AC coupled (Electrosmith
  DS120 p. 5), against the bench board's 7.63 V peak to peak at the jacks (`levels.ts`), so the rig's scaling and coupling
  add their own error, and that is in the measured uncertainty. Board thresholds include it. A requirement finer than the
  rig can resolve is reported as "below what the rig can measure", never as a pass.
- **The tests are written down per board** as measurable statements ("with 1 kHz at -10 dBV in, audio in's output reads
  X +/- Y"), with each figure traced to the model or the bench board's levels (`circuits/h7-seed-bench/levels.ts`), and
  run from the computer. The host side is a command in this repository (bun), so an agent can run it and read the report.

## What the controller decided (the owner may reverse any)

- **Name and place:** a new version, `h7-seed-stack`, under `circuits/h7-seed-stack/`, `drafted/h7-seed-stack/`,
  `docs/h7-seed-stack/`, forked from the bench board as the bench board was forked from the prototype. The bench board
  and its fab package stay untouched.
- **Panel width:** to be drawn and shown to the owner before it is fixed. The estimate given was 26 to 30 HP. Eurorack
  3U: panel 128.5 mm tall, 1 HP = 5.08 mm; boards behind the panel kept within the rail clearance (about 108 mm tall).
- **Rig controller:** a Daisy Seed (above).
- **The bus extender** is part of the build.
- **Panel parts may change form, not function.** A board parallel to the panel needs vertical, panel-mount parts with
  threaded bushings. Several bench parts are right-angle parts for a board at right angles to the panel (NMJ6HCD2,
  PJ-057AH, SJ1-3523N, USB4085-GF-A). The builder chooses panel-mount equivalents with the same electrical function and
  records each substitution, with where it differs from the final pedal's part, in `docs/h7-seed-stack/decisions.md`.
- **Who writes each board's tests.** A board's test list is its acceptance criteria, so it is never written by the agent
  that lays the board out (CLAUDE.md). It is written from the model and the bench board's levels, reviewed by another
  agent, and shown to the owner in plain words before it binds. One list per board.
- **Rig firmware is in scope.** The rig's Seed needs firmware (signal generation, measurement, the link to the
  computer), and with it a protocol shared with the host command. The repository has no firmware tree or Daisy toolchain
  today; the plan adds one (libDaisy, C++, its version pinned) under `firmware/h7-seed-rig/`. This is likely the largest
  single piece of the rig work.

## Left to the builder

- Header part, standoff hardware and board spacing; whether each module board is one shape or sized to its contents
  within the panel's height.
- The bus pinout, under the rules above.
- Test points on every board, and the rig's own circuit (signal injection, measurement ranges, current limiting on the
  rails it supplies).
- How the work is split into plans; the boards share the bus file, so it comes first.

## What the owner sees and decides

Per the project's drawing rules, the owner gives the verdict on every drawing: each board's schematic page, the panel
drawing, each board layout, and the bus pinout drawn as a table or figure.
