"""The h7-seed-bench seed page's placement, in mils, sheet coordinates (x east, y south).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`. Nothing here is
computed from the draft.

The bench's seed block (`circuits/h7-seed-bench/blocks/seed.ts`, forked from the box version's) is built through the same
`socketPads` as the h7 pedal's interface block, with the same two `Connector_Generic:Conn_01x20`
parts and the same part number, so this page takes the pedal's interface placement
(`drafted/h7-platform/h7-pedal/repair/interface/layout.py`) unchanged: the same parts at the same
places, the same stubs, the same GND row and the same group rectangle. Two things differ: socket A's
pads 16-19 carry the Seed-audio nets (PROTOTYPE_RESERVED_NETS, spec "The contract"), so every pad of
both sockets has a label and none has a no-connect; and the page carries the pin 11 note
(`PAGE_NOTES.seed`, `circuits/h7-seed-bench/board.ts`) under the rectangle.

The bench adds two test pads (CR-BENCH-TEST-POINTS), each on a rail the Seed's socket carries: TP15 on
VREF_A (J2.1, the top pad) and TP14 on 3V3_D (J2.18). TP15 stands on a branch rising from J2.1's stub,
above the top pad; J2's fields move up clear of it. 3V3_D's stub runs west to TP14's column and turns up
into TP14: since the owner's G343 3V3_D is the block's own net (its port pruned, ruling R37e) and has no
label; until then the run went on west to its label, with TP14 on a branch.

The page holds the two 1 x 20 Seed sockets, J1 (contract pins 1-20) and J2 (contract pins 21-40),
side by side, J1 west of J2, each upright with pin 1 at the top and its pins facing west. Each pad
runs west by one stub to its hierarchical label, so the labels stand in two columns, one per
socket. The two GND pads, J1.20 and J2.20, are the one net on the page with two pins: GND's label
is J1.20's, and J2.20 joins it along a row under both sockets.
"""
import json
import pathlib

from page import above, fields

# ref: (x, y, rotation, mirror). Connector_Generic:Conn_01x20 at rotation 0: pins on the west side,
# 200 mil west of the origin, pin 1 at the top (900 mil above the origin), 100 mil pitch.
PARTS = {
    "J1": (4700, 4200, 0, "none"),
    "J2": (7300, 4200, 0, "none"),
    # Connector:TestPoint at rotation 0: pin 1 at the origin, its circle 130 mil above it.
    "TP15": (6950, 3100, 0, "none"),
    "TP14": (6100, 4800, 0, "none"),
}
X_3V3D_TAP = 6100     # TP14's column, where 3V3_D's run turns up into it

STUB = 300            # each pad's wire west to its label
TEE = 150             # where J2.20's return meets J1.20's stub, west of J1.20
Y_GND_BELOW = 300     # the GND return row, this far below pad 20

# Both fields centred above each header (pin 1 is 22.86 mm above the origin), clear of the GND
# return row under the headers.
FIELDS = {
    "J1": above(29.21, 26.67),
    # J2's are 7.62 mm higher than J1's, clear of TP15 over J2's top pad.
    "J2": above(36.83, 34.29),
    # Each test pad's fields west of its circle, Reference over Value.
    "TP15": fields((-1.524, -4.064, "right"), (-1.524, -1.778, "right")),
    "TP14": fields((-1.524, -4.064, "right"), (-1.524, -1.778, "right")),
}
# The module's rectangle, its east edge moved 7.62 mm east: the pedal's Value, the socket's part
# number 801-43-020-10-012000, is centred above J2 and is wider than the module header's, and at the
# module's 195.58 mm edge the render showed it crossing the rectangle.
RECT = (63.5, 63.5, 203.2, 148.59)
TITLE = "h7-seed-stack-seed: seed"
PWR_FLAGS = 0
# Every signal pad's port reaches one pin, so copperhead drafted no wire for it and the draft gives
# its net no stroke. Each takes copperhead's stroke for a net of no colour family, the stroke the
# draft's one drawn net (GND) carries: the draft has no wire for these nets to read a family from.
# The ports are ports.json's, which the replay generates from the model before this is read.
UNDRAWN_STROKE = "(stroke (width 0.254) (type default))"
PORTS = json.loads((pathlib.Path(__file__).resolve().parent / "ports.json").read_text())
UNDRAWN_STROKES = {p["name"]: UNDRAWN_STROKE for p in PORTS if not p["drafted"]}

# The pin 11 note (`PAGE_NOTES.seed`, circuits/h7-seed-bench/board.ts, which takes it from
# blocks/io.ts USB_NOTES), wrapped at word boundaries into one-line strings for `page.Wiring.note`;
# tests/circuits/h7-seed-bench-page-notes.test.ts holds the committed sheet's note lines, joined
# with spaces, to the board's text. Placed under the group rectangle, left-aligned with it.
NOTES = [
    ([
        "Contract pin 11 USB_EN_N drives nothing on this board: the TS3USB221 isolation switch it enables in the",
        "full design (R-14) is leadless and not carried; its Seed socket pad is the only thing on the net.",
    ], (2500, 6100)),
]
