"""The h7 Seed stack's bus page: its placement, in mils, sheet coordinates (x east, y south). One layout for all seven
boards (plan 2 Task 3): every board's `bus` draft is the same bytes, so every board's bus page is drawn from this file,
and the sheets differ only in their title (`02-wire.py` writes `<board>: bus`).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`, each given this
directory as the block directory. Nothing here is computed from the draft.

REDRAWN 2026-12-17 FOR THE SPLIT HEADER (G360, approved at 3915e0b0). The page held J38 2 x 20 and J39 2 x 19 until then;
`circuits/h7-seed-stack/bus.ts` (BUS_HEADER_PARTS, AUDIO_COLUMNS, DIGITAL_COLUMNS) is the authority for what follows.

The page holds the header's two parts: J38, `Connector_Generic:Conn_02x14_Odd_Even` (the audio socket, bus pins 1-28),
and J39, `Connector_Generic:Conn_02x32_Odd_Even` (the digital socket, bus pins 29-92, numbered 1-64 on the part), side by
side, J38 west of J39, each upright with pin 1 at the top, odd pins facing west and even pins east, as before. As on the
bench's seed page (`drafted/h7-seed-bench/h7-seed-bench/repair/seed/layout.py`), each pad with a one-pin port runs out by
one stub to its label, so each part has two label columns, one per side. J38's last row is level with J39's row 30, so
both parts' ground returns meet one trunk under the page.

The nine nets with more than one pin on the page are drawn as wire, with one label each:

- GND, twenty pads on both parts, one wire. J38's west pads (13-25, rows 7-13) run past the west label column to a
  vertical run (X_GND), its label on a stub west of the run level with J38.13. J38's east pads (2-12, rows 1-6) run to a
  vertical run east of J38's east label column (X_E38). J39's west pads 55, 59, 63 and east pads 56, 60, 64 (rows 28,
  30, 32) each run past their label column to a vertical run (X_W39B, X_E39B). J39.18 (east, row 9) runs east past the
  pair loops below to a vertical run of its own (X_G39). Each of the five runs goes down to one horizontal trunk under
  both parts (Y_TRUNK). J39.18's stub crosses the six pair loops' east sides: every path from row 9 to row 28 must cross
  every loop joining a row between them, so the six crossings are the fewest a wired GND has here.
- VA_PROTO, J38.27 and J38.28, a pair across J38's last row: a loop under J38, the west pad's stub out and down, under
  the part, up and into the east pad, its label on a stub below the loop's bottom run (the old page's J39 loop).
- VREF_A (J39.1/.2, row 1) and the six pairs across J39's rows 10 to 15 (VIN_MOD, power_VIN_JACK, 3V3_PU, V_LED,
  V_MIDI, V_COIL): each a loop OVER the top of J39, the west pad's stub out and up, over the part, down and into the east
  pad. The loops nest, the upper row inside (LOOP_STEP apart at the sides, LOOP_ROW apart at the top), so no loop
  crosses another, and each pair's label sits on a stub above its own loop's top run, in line with J39's west pads.

J39's pins 51-54 (bus 79-82, rows 26 and 27, the reserved pads with no net) take the intent's no-connect markers.
"""
import json
import pathlib

from page import above, below

# ref: (x, y, rotation, mirror). Conn_02x14_Odd_Even / Conn_02x32_Odd_Even at rotation 0: odd pins 200 mil west of the
# origin, even pins 300 mil east, 100 mil pitch; pin 1 600 mil (2 x 14) or 1500 mil (2 x 32) above the origin.
PARTS = {
    "J38": (2500, 4700, 0, "none"),
    "J39": (6500, 4000, 0, "none"),
}
WEST = 200            # odd pin ends, west of each part's origin
EAST = 300            # even pin ends, east of each part's origin
STUB = 300            # each one-pin pad's wire out to its label
FAR_LABEL = 100       # the stub from a vertical run out to its net's label

Y_TRUNK = 6100        # GND's trunk under both parts (J39's last pad row is 5600)
X_GND = 1100          # J38's west GND run, west of J38's west label column and its text
X_E38 = 4000          # J38's east GND run, east of J38's east label column and its text
X_W39B = 5100         # J39's west GND run for rows 28-32, west of J39's west label column
X_E39B = 8000         # J39's east GND run for rows 28-32, east of J39's east label column
X_G39 = 9100          # J39.18's GND run, east of the outermost pair loop

LOOP_UNDER_38 = 150   # VA_PROTO's loop: its sides 150 mil out from J38's pin ends
Y_LOOP_38 = 5700      # VA_PROTO's bottom run (J38's last pad row is 5400)
UNDER_STUB = 150      # VA_PROTO's label stub, down from its bottom run

PAIR_ROWS = (1, 10, 11, 12, 13, 14, 15)   # J39's rows holding one net on both pads, innermost loop first
LOOP_OUT = 1200       # the innermost loop's sides, out from J39's pin ends, past rows 2-9's label text
LOOP_STEP = 150       # each loop further out than the one inside it, at the sides
Y_LOOP_TOP = 2200     # the innermost loop's top run (J39's first pad row is 2500)
LOOP_ROW = 200        # each loop's top run this much above the one inside it
TOP_STUB = 100        # each loop's label stub, up from its top run; the label's text stands in the gap above

# J38's fields centred above it (pin 1 is 15.24 mm above the origin), as the bench's seed sockets'; J39's below it
# (its last pin is 40.64 mm below the origin), since its pair loops are over its top.
FIELDS = {
    "J38": above(21.59, 19.05),
    "J39": below(44.45, 46.99),
}
# The group rectangle (mm): around both parts, their labels' text, the GND runs and trunk, the loops and their labels.
RECT = (16.51, 17.78, 234.95, 158.75)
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
