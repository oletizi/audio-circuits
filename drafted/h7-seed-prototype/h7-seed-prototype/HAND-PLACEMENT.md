# Placing the Daisy Seed's two sockets by hand

You asked to place the Daisy Seed yourself. This board is ready for that. The parts
that meet the box are on the board and locked: the jacks, the knobs and buttons, the
LEDs, the relays, and the USB-C and MIDI jacks at the back. Every other part sits in
a block to the right of the board, and nothing else has been placed.

The board file is one panel. The main board is at the top. The two small footswitch
boards sit in front of it, joined to it by short break-off tabs, each with its switch
and its two screw holes already in place. The footswitch boards are not part of this
step.

## What to open

Open `h7-seed-prototype.kicad_pro` (in this folder) in KiCad. It is the same project
as the schematic pages, so the PCB Editor and the Schematic Editor are linked:
selecting a part in one shows it in the other. Open the PCB Editor. The board is
`h7-seed-prototype.kicad_pcb`.

Please do not run "Update PCB from Schematic" or "Update Footprints from Library" in
this step. The board is already up to date with the pages. Reloading a footprint from
the library would put back board-outline lines on the two MIDI jacks (J17, J18) that
were removed on purpose.

## Which two parts to move

Move only **J1** and **J2**. They are the two long sockets with 20 holes each, at
the top left of the block of parts to the right of the board. The Daisy Seed plugs
into them.

- **J1** holds the Seed's pins 1 to 20.
- **J2** holds the Seed's pins 21 to 40.

## They go on the back of the board

The Seed hangs under the board, so its sockets go on the back (bottom) side. J1 and
J2 are already on the back side. KiCad draws them in the back-side colours, seen
through the board from above.

**Do not flip them.** Flipping turns the pair into its mirror image, and the Seed
would then plug in the wrong way round.

## How to tell pin 1

Each socket has one square hole. The rest are round.

- J1's square hole is the Seed's pin 1.
- J2's square hole is the Seed's pin 21.

The two square holes are at opposite ends of the pair. The Seed's pin 1 is at its
USB-C end, so the end of the pair with J1's square hole is where the Seed's USB-C
socket will be.

## Keep the two rows together

The two rows must stay **15.24 mm apart and parallel**, with the square holes at
opposite ends, as they are now. They are already set up that way.

To keep them so, always move the two together:

1. Select both. Drag a box around them, or click J1 and then Shift-click J2.
2. Press **M** to move them, or drag them.
3. Press **R** to turn them. Turn them only with R, which turns by a quarter turn.

Do not move or turn one socket on its own. If they come apart, put them back
together with Undo (Cmd-Z) rather than lining them up by eye.

## Leave everything else alone

- Do not move anything that is locked. The parts on the board are locked on purpose,
  because the box decides where they go. Do not unlock them.
- Leave the other parts in the block where they are. The placer puts them on the
  board later.

## When you are done

Save the board (Cmd-S) and tell me. I will then read where you put J1 and J2 from
the board, check that the two rows are 15.24 mm apart and the right way round, and
build the rest of the layout around them.
