h7 Seed bench board: a through-hole lab-test version of the Seed prototype
==========================================================================

**Status** DRAFT, for the owner's review.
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
   the circuit the SMD version will carry.
2. **Hand-buildable:** every part the owner fits is through-hole, as in the
   parent (its goal 3 and the population check). The board codec's path stays
   as unfitted surface-mount footprints.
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
3. **A control position** keeps both choices, a pot or a button, through one
   three-pad group carrying the pot's three connections. A button uses two of
   them, as the full design's EC-CONTROL-POSITIONS does.
4. **The USB-C receptacle stays on the board**, at an edge. USB data on loose
   wires loses the cable's matched-impedance pair, so a board-mounted connector
   is standard practice. The USB data links and their operating rule are as the
   parent states.
5. **The two status LEDs and the two bypass relays stay on the board.** They
   are part of the circuit under test, not panel controls.
6. **Every fitted part on the top face**, the usual practice for a hand-soldered
   through-hole board: one face to solder from, the other to inspect. The board
   codec's unfitted surface-mount footprints may go on either face, by room.
7. **The Seed** sits in its two 1 × 20 sockets, placed so its own USB port and
   its debug connection stay reachable on the bench.
8. **The board size** is the smallest rectangle on which the placer and the
   router both succeed at the policy's clearances. It is reported with the
   bare-board price break at 100 × 100 mm noted.
9. **Test points.** Each power rail and each audio stage's output gets a labelled
   test pad, and ground gets a few loops for a scope probe's clip.
10. **Schematic pages.** The bench board's pages are drawn from its own model,
    and each goes to the owner for a verdict (`EVALUATING-DRAWINGS.md`). The
    circuit is the prototype's, so the pages differ from the approved prototype
    pages mainly where panel parts become junction groups. Each page still gets
    its own verdict.

## The layout

- **Tooling:** the through-hole place-and-route discipline already on this
  branch (plan 2's Tasks 1, 2, 8 and 9). It is reused, not copied. Where a tool
  holds the prototype's box data, the bench board passes its own data.
- **Outline:** a rectangle sized to the parts (ruling 8), with four corner
  mounting holes for bench standoffs.
- **No panel anchors.** The engine places every part except the Seed sockets.
  Their position is left to the placement, subject to ruling 7.
- **Criteria:** new intent, rules and policy files for this board, drafted,
  reviewed independently and approved by the owner before they bind. The box
  version's approved files are not touched.
- **Output:** renders for the owner's verdict, then a gerber package for PCBWay
  or similar, bare boards, as in the parent.

## What is left to the builder

How the model copy is made and named inside `circuits/h7-seed-bench/`; the
junction footprints, verified against the KiCad libraries on disk; test-point
footprints; the mounting-hole size; the plan's task breakdown.
