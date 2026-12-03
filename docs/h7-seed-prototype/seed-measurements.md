Measurements of the owner's Daisy Seed, for plan 2 (the layout)
==============================================================

The spec requires the layout to use *"the fitted Seed's measured connector and debug-connection positions,
never a remembered drawing"* (`docs/superpowers/specs/2026-12-01-h7-seed-tht-prototype-design.md`, "How the
owner will load firmware"). The repository held none, so the owner was sent `measure-seed.png` (2026-12-02)
with the question *"Can you measure items A to I in this drawing on your Seed, your USB and ST-Link plugs,
and your box?"*

The owner replied with seven caliper photos and no text. They are committed in `seed-photos/`
(`photo-1.jpg` to `photo-7.jpg`, in the order sent; metadata stripped, pixels unchanged apart from
auto-orientation).

**The readings below are the controller's reading of those photos, not the owner's statement.** Each is
sent back to the owner in `measure-seed-readings.png` to confirm. Until the owner confirms, a figure marked
"unsure" binds nothing.

| Item | Reading, mm | Photo | What the photo shows | Status |
| --- | --- | --- | --- | --- |
| A, length | 51.51 | 7 | jaws across the two short ends of the board | read; to confirm whether the jaw sits on the board edge or on the USB socket's face |
| A, width | 18.01 | 4 | jaws across the two long edges | read |
| B, pin 1 to the USB-end edge | 1.43 | 6 | jaw on the USB-end edge, other jaw on the end pin's centre | read; consistent with 18.01 wide and the 15.24 row pitch ((18.01 - 15.24) / 2 = 1.385 to a pin centre) |
| B, pin 1 to the long edge | 1.43 | 5 | across the corner pin from the long edge | read |
| C, USB socket | micro-USB (visible); 0.98 past the board edge | 3 | jaws on the socket face and the board edge | read |
| D, debug connector | a 2 x 5 pin header on the chip side, between the BOOT and RESET buttons, at the USB end (visible in photos 1, 3, 6) | 1, 3, 6 | | read |
| D, position | 15.27 | 1 | jaws from the USB-end edge to about the far side of the header | **unsure** which edge each jaw sits on |
| D, height | 3.56 | 2 | the Seed seen edge-on, jaws across the board and the header | **unsure** whether this is the header's height above the board or includes the board |
| E, bottom side | not measured | | | open |
| F, pin insulator height | not measured | | | open |
| G, plugs | not measured | | | open |
| H, box walls | not measured | | | open |
| I, revision | Rev7 (printed "Rev7 Daisy"), "Seed 1.2" | 1, 6 | | read |

**Pin 1.** With the chip side up and the USB end on the left, the photos show "1" printed at the bottom-left
corner pin and "40" at the top-left, so pin 1 is the USB-end pin of the lower row in that view. The request
drawing had put pin 1 at the top-left; the readings drawing corrects it.
