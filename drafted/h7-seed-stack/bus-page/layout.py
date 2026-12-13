"""The h7 Seed stack's bus page: its placement, in mils, sheet coordinates (x east, y south). One layout for all seven
boards (plan 2 Task 3): every board's `bus` draft is the same bytes, so every board's bus page is drawn from this file,
and the sheets differ only in their title (`02-wire.py` writes `<board>: bus`).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`, each given this
directory as the block directory. Nothing here is computed from the draft.

The page holds the header's two parts (`circuits/h7-seed-stack/bus.ts`, BUS_HEADER_PARTS): J38,
`Connector_Generic:Conn_02x20_Odd_Even` (bus pins 1-40), and J39, `Connector_Generic:Conn_02x19_Odd_Even` (bus pins
41-78, numbered 1-38 on the part), side by side, J38 west of J39, each upright with pin 1 at the top, odd pins facing
west and even pins east. As on the bench's seed page (`drafted/h7-seed-bench/h7-seed-bench/repair/seed/layout.py`),
each pad with a one-pin port runs out by one stub to its label, so each part has two label columns, one per side.

The nine nets with more than one pin on the page are drawn as wire:

- GND (J38.3, .9, .15, .21, .27 west; J38.32 east): each west pad's stub runs past the west label column to a vertical
  run (X_GND), clear of the labels' text; J38.32's stub runs east past the east label column, down below J38 (Y_BOT38),
  west under it and up into that run. GND's label is on a stub west of the run, level with J38.3.
- VA_PROTO (J38.2, .6) and VREF_A (J38.8, .12), each two east pads with one other pad between: both stubs run past the
  east label column to a vertical run (X_FAR_E), and the net's label is on a stub east of it, level with the upper pad.
- V_LED, V_MIDI, 3V3_PU, V_COIL, VIN_MOD and power_VIN_JACK, each a pair across one row of J39 (rows 12 to 17, pins 23
  to 34): each pair is a loop under J39, the west pad's stub out and down, under the part, up and into the east pad.
  The loops nest, the lower row inside (LOOP_STEP apart at the sides, LOOP_ROW apart at the bottom), and each pair's
  label hangs on a stub (LADDER_STUB) below its own loop's bottom run, in line with J39's west pads.

J39's pins 35-38 (bus 75-78, the reserved spares) carry no net and take the intent's no-connect markers.
"""
import json
import pathlib

from page import above

# ref: (x, y, rotation, mirror). Conn_02x20_Odd_Even / Conn_02x19_Odd_Even at rotation 0: odd pins 200 mil west of
# the origin, even pins 300 mil east, pin 1 900 mil above the origin, 100 mil pitch.
PARTS = {
    "J38": (3500, 3200, 0, "none"),
    "J39": (7100, 3200, 0, "none"),
}
WEST = 200            # odd pin ends, west of each part's origin
EAST = 300            # even pin ends, east of each part's origin
STUB = 300            # each one-pin pad's wire out to its label

X_GND = 2100          # GND's vertical run, west of J38's west label column and its text
X_FAR_E = 5000        # VA_PROTO's and VREF_A's vertical runs, east of J38's east label column and its text
FAR_LABEL = 100       # the stub from a vertical run out to its net's label
Y_BOT38 = 4400        # J38.32's GND return row, under J38 (its last pad row is 4200)

PAIR_ROWS = range(12, 18)   # J39's rows holding one net on both pads, pins 23/24 to 33/34
LOOP_STEP = 150       # the loops' sides: the row-17 loop 150 mil out from J39's pin ends, each row above 150 further
Y_LOOP_17 = 4400      # the row-17 loop's bottom run (J39's last pad row is 4100)
LOOP_ROW = 200        # each loop above the row-17 loop runs this much lower
LADDER_STUB = 150     # each loop's label stub, down from its bottom run

# Both fields centred above each header (pin 1 is 22.86 mm above the origin), as the bench's seed sockets'.
FIELDS = {
    "J38": above(29.21, 26.67),
    "J39": above(29.21, 26.67),
}
# The group rectangle (mm): around both parts, their labels' text, the GND run, the loops and their labels. Its top
# is 10.16 mm above J38's and J39's References so the caption (copperhead's, at the rectangle's top left) stands clear
# of them; at 50.8 mm the first render showed the caption over J38's Reference and Value. Its west edge is 5.08 mm west
# of GND's label text, which the first render showed touching the edge at 45.72 mm.
RECT = (40.64, 41.91, 223.52, 147.32)
# The page's name; 02-wire.py writes the title `<board>: bus`, the board being its argument.
TITLE = "bus"
PWR_FLAGS = 0
# A port reaching one pin is not in the intent, so copperhead drafted no wire for it and the draft gives its net no
# stroke. Each takes copperhead's stroke for a net of no colour family, the stroke the draft's GND carries (the
# bench's seed page does the same). The ports are ports.json's, which a board's replay generates from its model and
# holds to the committed copy beside this file.
UNDRAWN_STROKE = "(stroke (width 0.254) (type default))"
PORTS = json.loads((pathlib.Path(__file__).resolve().parent / "ports.json").read_text())
UNDRAWN_STROKES = {p["name"]: UNDRAWN_STROKE for p in PORTS if not p["drafted"]}
