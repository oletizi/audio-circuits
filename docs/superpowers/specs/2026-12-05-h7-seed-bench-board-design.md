h7 Seed bench board: a through-hole lab-test version of the Seed prototype
==========================================================================

**Status** APPROVED by the owner, 2026-12-07. Revised after review issue 38 and
asked *"Does the revised bench board design capture what you want?"*, the
owner: *"yes, proceed"*.
**Next** an implementation plan.
**Amended** 2026-12-11 under the owner's decision G343 (`docs/known-gaps.md`):
goals 1 and 2, ruling 6 and the Decisions table. The amendment is shown to the
owner with the pages and criteria it changes.
**Parent** `docs/superpowers/specs/2026-12-01-h7-seed-tht-prototype-design.md`
(the box-fitted prototype, paused).

## Intent

The owner, 2026-12-05 (`docs/known-gaps.md` G333): *"the purpose of building a
more expansive tht prototype is to manufacture a pcb that i can populate and
test on the bench to ensure the circuit works properly. As such, I don't want to
be constrained by the enclosure; this version will not be fitted to an
enclosure. It is purely to test and debug the circuit. Controls and jacks will
be attached with wire to board junctions."*

And (G334): *"keep the work we've done on the layout we have done thus far--we
will return to it when we are satisfied that the circuit works as expected, at
which time we will use smd components which are more likely to fit in the
space needed. For the prototype that is intended solely for lab testing, let's
create a separate version so we don't get them confused and we can iterate on
them independently"*

So there are two versions:

- **The box-fitted prototype** (`circuits/h7-seed-prototype/`, its spec and plan
  2): kept as it stands, paused. It resumes, with surface-mount parts, once the
  bench board has shown that the circuit works.
- **The bench board** (this document): a separate version for lab testing only.

Why the bench board exists: an independent packing check found that the
through-hole parts cannot fit inside the box outline. Through-hole leads come
out on the other face, so the 185 through-hole parts share the room that is
free on both faces: about 4,000 mm², against about 7,600 mm² needed
(`.superpowers/sdd/2026-12-02-h7-seed-prototype-layout/fit-verify-report.md`).

## Goals

1. **The circuit is the prototype's circuit.** Every function of the parent
   spec (its Goals list, The audio paths, the USB note, the per-function table)
   works with a fitted Daisy Seed, on the same Seed pins. The bench board tests
   the circuit the SMD version will carry, except the board codec's path, which
   is tested only on the SMD version (G343, below).
2. **Hand-buildable:** every part the owner fits is through-hole, as in the
   parent (its goal 3 and the population check). The board codec's path is not
   on this board (G343): its footprints, the parts of
   `circuits/h7-seed-bench/manifest.ts`'s former `CODEC_PATH_IDS`, are left off.
   *Amended under G343; this goal read "The board codec's path stays as unfitted
   surface-mount footprints."*
3. **Easy to probe and rework on the bench.** Parts sit near the circuit they
   serve (G332). Test access and labels count for more here than compactness.

## Non-goals

- **An enclosure, layout B, panel positions, a lid or back-plate height limit,
  hung footswitch boards.** None of these constrain this board.
- **Changing the box-fitted prototype.** Its model, pages, layout data, criteria
  and studies are not edited by this work (G334).
- Everything the parent lists as a non-goal: firmware, the full pedal's power
  protection, surface-mount assembly, a turnkey BOM.

## Anti-goals

1. **The two versions confused.** That means a file, name or check that serves
   both and so changes both, or the bench board's work editing the box version.
   The owner asked for them kept apart.
2. **A circuit difference from the prototype that nobody named.** The bench
   board would then prove a different circuit from the one the SMD version
   resumes with.
3. **Criteria authored by the agent producing the layout** (the CLAUDE.md
   invariant), and a drawing or layout adopted without the owner seeing it, as
   in the parent.

## Decisions

| Decision | Who | Why |
| --- | --- | --- |
| A bench board, not fitted to an enclosure; controls and jacks wired to board junctions | owner, G333 | quoted above |
| A separate version; the box layout work kept for the SMD version | owner, G334 | quoted above |
| Placement by industry standard practice | owner, G332 | carried over: parts near their circuit, face by physical constraint |
| The bench board leaves the board codec's unfitted surface-mount footprints off; this spec amended to say so (goals 1 and 2, ruling 6) | owner, G343 | *"let's go with your recommendation"*: the parts are surface-mount on a board built by hand from through-hole parts, so the owner never fits them here, and every routing failure measured at 405 x 108 was among them. Cost: the board-codec path is tested only on the SMD version, whose layout work G334 keeps |
| The rulings below | controller rulings (the owner may override) | listed for the owner's review |

**Controller rulings (the owner may override):**

1. **A separate copy, with a recorded fork point.** The bench board gets its own
   circuit directory, `circuits/h7-seed-bench/`, its own pages under
   `drafted/h7-seed-bench/`, and its own layout files, criteria and plan. Its
   model starts as a copy of the prototype's model at a named commit, so the two
   versions can change independently, as the owner asked. When the SMD version
   resumes, the bench board's circuit changes since that commit are carried
   across as one reviewed step (a diff against the fork point). Cost if wrong:
   the alternative, shared circuit blocks, would carry every bench fix into the
   paused version automatically, at the price of the two versions changing
   together.
2. **Wiring junctions.** Each wired item gets its own group of through-hole pads
   on a 0.1 in pitch, with holes large enough for 22 AWG stranded wire. A pin
   header or a bare wire fits. Each group carries the item's name and its pin
   names on the silkscreen. Groups sit along the board edges, near the circuit
   they serve. The wired items are:
   - the six control positions;
   - the two footswitches;
   - stereo audio in and out;
   - the expression jack;
   - MIDI in and out;
   - 9 V power.

   A group carries every contact its jack uses, switched contacts included. The
   right input's normalling to the left and the expression jack's detect
   contact need contacts beyond tip and sleeve, and they are kept (review
   issue 38). Each group's pin map is stated beside the model and checked
   against the forked circuit.
3. **A control position** keeps both choices, a pot or a button, through one
   **four-pad** group: GND, POSn_NODE, VREF_A and POSn_BTN (review issue 38,
   finding 1). The circuit is the prototype's, unchanged
   (`circuits/h7-platform/pedal-rulings.ts` `controlPositionNets`). A button
   returns through the always-fitted 1 kΩ R_BTN on the board, which a shared
   ground pad would bypass. The pin maps:

   | Fit | Wired to the control |
   | --- | --- |
   | Pot | GND to the pot's CCW end, POSn_NODE to the wiper, VREF_A to the CW end |
   | Button | POSn_NODE and POSn_BTN to the button's two contacts |

   The 10.0 kΩ pull-up R_PUn is fitted with a button only, as in the
   prototype's population manifest. Checks show, for both fits, that the bench
   board's fitted network equals the forked prototype's, with the control
   joined to its junction pads. (This ruling first gave three pads and said the
   full design does the same. It does not: the full design has separate pot and
   button footprints.)
4. **The USB-C receptacle stays on the board**, at an edge. USB data on loose
   wires loses the cable's matched-impedance pair, so a board-mounted connector
   is standard practice. The USB data links and their operating rule are as the
   parent states.
5. **The two status LEDs and the two bypass relays stay on the board.** They
   are part of the circuit under test, not panel controls.
6. **Every fitted part on the top face**, the usual practice for a hand-soldered
   through-hole board: one face to solder from, the other to inspect.
   *Amended under G343: the second sentence, "The board codec's unfitted
   surface-mount footprints may go on either face, by room.", is struck, because
   those footprints are no longer on the board.*
7. **The Seed** sits in its two 1 × 20 sockets, placed so its own USB port and
   its debug connection stay reachable on the bench. The two sockets are one
   **rigid pair**: rows 15.24 mm apart, pin numbers in the Seed's handedness.
   The layout step chooses the pair's single pose before the engine runs, and
   enters it as a locked anchor that the engine does not move. The pose is
   shown to the owner in the first render. Matching pad nets alone do not show
   the Seed mates, so a check compares the pair's geometry with the Seed's
   (review issue 38).
8. **The board size** fits orthogonally behind a Eurorack front panel in a
   Eurorack frame (owner, G335, G336). The side parallel to the panel is
   **108 mm**, to fit between the frame's rails. That figure is a controller
   ruling from secondary sources (Elby Designs' mechanical specification, revised
   2023-08-17: no greater than 110 mm; the SDIY wiki: 108 to 110 mm); Doepfer
   publishes none. The depth behind the panel may be up to 16 in, 406.4 mm
   (G336). Within those bounds the board is the shortest rectangle on which the
   placer and the router both succeed at the policy's clearances. The size is
   reported; at 108 mm one side already exceeds the 100 × 100 mm bare-board
   price break, so the report says so rather than treating it as a target.
9. **Test points.** Each power rail and each audio stage's output gets a labelled
   test pad, and ground gets a few loops for a scope probe's clip.
10. **Schematic pages.** The bench board's pages are drawn from its own model,
    and each goes to the owner for a verdict (`EVALUATING-DRAWINGS.md`). The
    circuit is the prototype's, so the pages differ from the approved prototype
    pages mainly where panel parts become junction groups. Each page still gets
    its own verdict.

## The layout

- **Tooling:** the through-hole place-and-route discipline already on this
  branch (plan 2's Tasks 1, 2, 8 and 9). It is reused, not copied. Passing
  different data is not enough (review issue 38, finding 2): the layout checks
  always load a box (`tools/pcb/layout-data.ts`, `layout-check-inputs.ts`), and
  the height and volume checks judge against the panel, the back plate and the
  lip. So the shared tooling gets an **enclosure-free mechanical profile**.
  - **It drops:** the panel, back-plate and lip constraints.
  - **It keeps:**
    - part-body and lead interference;
    - the Seed's seating and mating geometry;
    - access to its USB plug and debug connection;
    - the unfitted parts' reserved space;
    - the placement policy;
    - model parity and DRC.
  - **Required tests:**
    - a bench fixture with no enclosure data passes;
    - a fixture with a body or access obstruction still fails;
    - the box profile's results are unchanged.
  - **Forbidden:** an invented oversized box standing in for "no box", and a
    check that did not run reported as a pass.

  The paused box version keeps its own constraint data.
- **Outline:** a rectangle sized to the parts (ruling 8), with four corner
  mounting holes for bench standoffs.
- **No panel anchors.** The engine places every part except the Seed socket
  pair, whose single pose the layout step chooses and locks first (ruling 7).
- **Criteria:** new intent, rules and policy files for this board, drafted,
  reviewed independently and approved by the owner before they bind. The box
  version's approved files are not touched.
- **Output:** renders for the owner's verdict, then a gerber package for PCBWay
  or similar, bare boards, as in the parent.

## What is left to the builder

How the model copy is made and named inside `circuits/h7-seed-bench/`; the
junction footprints, verified against the KiCad libraries on disk; test-point
footprints; the mounting-hole size; the plan's task breakdown.
