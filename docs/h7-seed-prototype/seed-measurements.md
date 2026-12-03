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
| C, USB socket | 0.98 past the board edge. *Misread as micro-USB at first; the owner, 2026-12-02: "its a usb-c jack", and the model's socket (8.65 x 3.31) is USB-C size* | 3 | jaws on the socket face and the board edge | read; type corrected by the owner |
| D, debug connector | a 2 x 5 pin header on the chip side, between the BOOT and RESET buttons, at the USB end (visible in photos 1, 3, 6) | 1, 3, 6 | | read |
| D, position | 15.27 | 1 | jaws from the USB-end edge to about the far side of the header | **unsure** which edge each jaw sits on |
| D, height | 3.56 | 2 | the Seed seen edge-on, jaws across the board and the header | **unsure** whether this is the header's height above the board or includes the board |
| E, bottom side | not measured | | | open |
| F, pin insulator height | not measured | | | open |
| G, plugs | not measured | | | open |
| H, box walls | not measured | | | open |
| I, revision | Rev7 (printed "Rev7 Daisy"), "Seed 1.2" | 1, 6 | | read |

**H, the box walls: from the Hammond model the owner pointed to.** The owner, 2026-12-02: *"there is a
step 3d model of the hammond enclosure in the pedals repo you can use for those measurements"*. The file is
`164_1590BBS.stp` (Hammond, Autodesk Inventor 2020 export dated 2020-05-22; the same bytes in several
pedals-repo directories, sha256 `426ebf96b8c2b6b11ed05883de56589c8d92d351582be53c30771833f92161a5`, read
from `/Users/orion/work/pedals-work/enclosure-spec/fuzz/models/`). Measured with `tools/step_walls.py`
(OpenCascade, lines cast through the body solid at 1 mm steps of depth):

- **Wall thickness, side and end walls alike: 2.25 at every depth** (for example 59.006 - 56.756 across x
  and 46.256 - 44.006 across the other axis, 4 mm below the panel). Both inner and outer faces carry the
  same draft, so the thickness does not change with depth. The top panel is 2.25 thick away from the centre
  (2.05 at the very centre), which agrees with the 2.25 `mechanical-and-controls.md` uses.
- **The model is a 1590BBS, and it is not the box the design is drawn to** in three figures, so nothing
  else is taken from it:
  - inside depth from the top panel's inner face to the rim: 35.85, where the owner measured 30.0 on the
    reference box (F-5, `mechanical-and-controls.md` line 136);
  - inside plan at the rim: 115.0 x 89.5, where the design has 113.83 x 89.50 (Hammond's 1590BB drawing);
  - lid-screw boss centres: 109.5 x 84.0 apart, where the design has 103.50 x 78.00.
  Controller ruling (the owner may override): **the layout takes the wall thickness, 2.25, from this model
  and nothing else**; the plan sizes, depths and boss positions stay the design's (O-17, R-62 on F-5).

**The Seed Rev7 model the owner supplied.** The owner then sent `ES_Daisy_Seed_Rev7-1.step` (in a zip,
2026-12-02, no text; Electrosmith's model, exported 2025-02-20; sha256
`704ba5e05340692ed94b9c85c3808bdea6cb7d908decaa592d760267f98e3323`). It is not committed (a 10 MB
third-party file); the figures below are read from it with `tools/step_parts.py` (every solid's tight box,
output in `tools/seed-rev7-solids.txt`) and `tools/step_rays.py` (vertical lines cast through it). Model
frame: x across the board 0..18.00, y along it from the USB end 0..51.15, z up from the board's bottom face;
the chips are on +z.

| Item | From the model | Agrees with the photos? |
| --- | --- | --- |
| A, board | 18.00 x 51.15 x 1.115 thick | width 18.01 yes; length 51.51 in photo 7 is 0.36 longer (the jaw is probably not on the board edge) |
| B, pin 1 | first pin centre 1.429 from the USB-end edge; row centres at x 1.409 and 16.649 (1.41 from each long edge, 15.24 apart) | 1.43 and 1.43, yes |
| C, USB | **USB-C** (the owner: *"its a usb-c jack"*; the readings drawing sent to the owner said micro-USB, the controller's misreading) on the chip side, x 4.675..13.325 (8.65 wide, centred on the board), y -1.301..4.593 (**1.30 past the board edge**), z 0.59..3.90 | photo 3 reads 0.98 past the edge; the layout takes the model's 1.30, the larger |
| D, debug connector | a 2 x 5 header on the chip side between the BOOT and RESET buttons: body x 7.31..10.76, y 8.60..14.75, body top at z 3.134 (2.02 above the board's top face); **its two rows of pins stand above the body, x 6.285..11.785, to z 6.934 (5.82 above the board's top face), the Seed's tallest point** (`tools/seed-rev7-solids.txt` lines 216-220 and 299-303; line 1, the whole model's z max). *Corrected 2026-12-02 (plan 2 Task 3 fix round 1): this row gave only the body's top, which understated the connector's height by 3.80* | 15.27 in photo 1 is close to its far side (14.75); 3.56 in photo 2 is not this figure, so the model's binds |
| E, bottom side | yes: parts down to 1.97 below the board (the largest 6.23 x 5.00 at x 4.08..10.32, y 11.58..16.58) | not in the photos |
| F, pin insulator | 2.54 (z -2.541..0), so the bottom-side parts (1.97) sit inside it; pins 8.04 below the board's bottom face | not in the photos |
| Buttons | RESET x 2.62..5.82 and BOOT x 12.27..15.47, y 9.69..13.89, caps to z 3.82. *Corrected 2026-12-02 (plan 2 Task 3 fix round 1): this row named them the other way round. Photo 6 prints BOOT beside the pin-1 row and RESET beside the pin-40 row, and the STEP puts the pin-1 strip (`1X20_NO_SILK_SQR`, the square pad) at x 15.379..17.919 and the PWR LED (`DIODE_0603:DPWR`, printed beside pin 40 in photo 6) at x 2.996..3.796, so the high-x button is BOOT. The model's frame is not mirrored; pin 1 is at x 16.649 (Task 3 review, part names read from the STEP)* | photo 6 |

Controller ruling (the owner may override): **where the model and a photo reading differ, the layout takes
the model's figure**, because it is the maker's geometry for this revision and the photo readings carry jaw
placement; the larger USB overhang (1.30) is also the one that keeps more room in front of the port.

**The data sheet's drawing.** Asked for the plug sizes, the owner asked *"what plugs?"*, then, after the
question was explained, sent a screenshot of the Electrosmith Daisy Seed data sheet's "Technical Drawing"
(page 10): board 51.15 x 18; USB socket 8 wide, 3 tall, 1 past the board edge; pins 8.4 below; tallest part
5.6; a 1.6 figure at the board. These agree with the model to within the drawing's rounding (USB 1 against
the model's 1.30 and photo 3's 0.98); the model's figures stand, by the ruling above.

**G, the plugs: no owner figures; sized by controller ruling (the owner may override).** The owner did not
give plug sizes and is not asked again. The layout keeps clear, in front of the Seed's USB-C socket, the
largest USB-C plug body the USB Type-C specification allows, and around the 2 x 5 debug header the body of
a 10-pin 1.27 mm cable connector, each from a fetched document with its figures cited (plan 2). If the
space in front of the USB-C socket cannot hold a straight plug where layout B puts the Seed, the render
shows it and the owner decides.

**Pin 1.** With the chip side up and the USB end on the left, the photos show "1" printed at the bottom-left
corner pin and "40" at the top-left, so pin 1 is the USB-end pin of the lower row in that view. The request
drawing had put pin 1 at the top-left; the readings drawing corrects it.
