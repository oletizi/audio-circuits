"""The h7-seed-stack-controls panel page's six control positions, as two stacks of three (positions 1-3 west, 4-6 east).

COPIED FROM THE BOX VERSION'S (`drafted/h7-seed-prototype/h7-seed-prototype/repair/tools/positions.py`) and edited for
the stack (h7 Seed stack plan 2, Task 8): each button is `Switch:SW_SPDT`, not `SW_Push` (plan 2 decision 11), so its
placement and wiring are redone. SW_SPDT's pin 2 (the common, the model's pin 1) goes on the node, where SW_Push's
node pin stood: at 270 on an unmirrored position (pin 2 north, pins 1 and 3 200 south, 100 east and west of the axis),
at 90 on the mirrored one (pin 2 south, pins 1 and 3 200 north, 100 west and east). Pin 1 (the pressed terminal, the
model's pin 2) goes to R_BTN, which stands 100 mil off the box version's column under it and 100 mil further from the
node (its pin 2 now on the GND row, so the GND drop it had is gone and a 200 mil wire joins pin 1 to it); pin 3 (the
rest terminal) is on no net, its no-connect marker from the intent. Every other part and wire is the box version's.

Each stack is the h7 pedal's three-position arrangement (`drafted/h7-platform/h7-pedal/repair/tools/
controls_page.py`, the controls_a and controls_b pages) at an x offset, with the prototype's pull-up
rail 3V3_PU for the pedal's 3V3_D, and its rows 100 mil higher. The same
per-position circuit (`circuits/h7-seed-prototype/blocks/panel.ts`): the pot RV (ccw 1 on GND, wiper 2
on POSn_NODE, cw 3 on VREF_A); R_PU (pin 1 3V3_PU, pin 2 the node); the button SW (model pin 1, symbol
pin 2, the node; model pin 2, symbol pin 1, POSn_BTN; symbol pin 3 on no net); R_BTN (pin 1 POSn_BTN, pin 2 GND); R_POS (pin 1 the node, pin 2 POSn); C_POS (pin 1
POSn, pin 2 GND).

In each stack, VREF_A runs down a bus west of the pots and 3V3_PU down a bus east of the POS labels;
position 2's GND row runs east across the 3V3_PU bus to an outer vertical down to position 3's
(the K3,3 crossing the pedal's pages record: three positions each joining three rails). The page's
`02-wire.py` joins the two stacks' rails.

Symbol geometry (read from this board's panel draft's lib_symbols), at rotation 0, unmirrored:
Device:R_Potentiometer pin 1 150 north, pin 3 150 south, wiper (2) 150 east (mirrored top to bottom,
pin 1 south and pin 3 north). Switch:SW_SPDT pin 2 200 west, pin 1 200 east 100 north, pin 3 200 east
100 south (at 270: pin 2 200 north, pin 1 100 east 200 south, pin 3 100 west; at 90: pin 2 200 south,
pin 1 100 west 200 north, pin 3 100 east). Device:R and Device:C pin 1 150 north, pin 2 150 south (at 90, pin 1 west; at 180,
pin 1 south).
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[5] / "draughting" / "pages"))
from page import above, below, east, fields, west  # noqa: E402

# x of each column, relative to the stack's offset.
X_VB = 2000        # the VREF_A bus
XP = 2400          # the pots (wiper 150 east)
XU = 2900          # R_PU
XS = 3300          # the button, and R_BTN under or over it
XR = 3800          # R_POS, at rotation 90 (pins 150 west and east)
XC = 4300          # C_POS
X_POS_LABEL = 4700  # each POSn label
X_DB = 5300        # the 3V3_PU bus
X_GL = 4900        # the GND link between positions 1 and 2
X_GB = 5700        # the outer GND vertical down to position 3

# SW_SPDT's pins 1 and 3 stand this far either side of its axis (pin 2's column).
SW_THROW = 100
# The buttons' fields, east of the body clear of pin 1 (the box version's east(2.54) for SW_Push, whose body
# was narrower): Reference over Value.
SW_FIELDS = fields((5.08, -1.27, "left"), (5.08, 1.27, "left"))

# Each position's node row; position 2 is mirrored top to bottom.
Y_NODE = (1800, 3800, 4800)
MIRRORED = (False, True, False)


def rows(i):
    """(VREF_A stub, 3V3_PU stub, node, GND row) of position index i (0, 1, 2)."""
    y = Y_NODE[i]
    s = -1 if MIRRORED[i] else 1
    return y - 400 * s, y - 300 * s, y, y + 900 * s


def parts(positions, dx):
    """layout.PARTS for one stack of three positions at x offset dx."""
    out = {}
    for i, p in enumerate(positions):
        y = Y_NODE[i]
        if MIRRORED[i]:
            out[p["pot"]] = (XP + dx, y, 0, "none")
            out[p["pu"]] = (XU + dx, y + 150, 180, "none")
            out[p["sw"]] = (XS + dx, y - 200, 90, "none")      # pin 2 on the node; pin 1 at XS - 100, 400 up
            out[p["rbtn"]] = (XS + dx - SW_THROW, y - 750, 180, "none")  # pin 1 (BTN) 200 over SW pin 1; pin 2 on GND
            out[p["cpos"]] = (XC + dx, y - 300, 180, "none")
        else:
            out[p["pot"]] = (XP + dx, y, 0, "x")
            out[p["pu"]] = (XU + dx, y - 150, 0, "none")
            out[p["sw"]] = (XS + dx, y + 200, 270, "none")     # pin 2 on the node; pin 1 at XS + 100, 400 down
            out[p["rbtn"]] = (XS + dx + SW_THROW, y + 750, 0, "none")  # pin 1 (BTN) 200 under SW pin 1; pin 2 on GND
            out[p["cpos"]] = (XC + dx, y + 300, 0, "none")
        out[p["rpos"]] = (XR + dx, y, 90, "none")
    return out


def field_plan(positions):
    """layout.FIELDS, as the pedal's controls pages place them."""
    out = {}
    for i, p in enumerate(positions):
        out[p["pot"]] = west(3.81)
        out[p["pu"]] = east(1.778)
        out[p["sw"]] = SW_FIELDS
        out[p["rbtn"]] = east(1.778)
        out[p["cpos"]] = east(2.794)
        out[p["rpos"]] = below(2.159, 4.445) if MIRRORED[i] else above(4.445, 2.159)
    return out


def wire(w, positions, ports, dx):
    """Op-list 02's wiring inside one stack. Returns the stack's rail ends for the page to join:
    {'vref_top': (x, y), 'pu_top': (x, y), 'pu_bottom': (x, y), 'gnd_bottom_west': (x, y),
    'gnd_bottom_east': (x, y)}."""
    def on(pin, xy, what):
        if w.p(pin) != xy:
            raise SystemExit(f"02-wire: {pin} at {w.p(pin)} is not at {xy} ({what})")

    for i, (p, port) in enumerate(zip(positions, ports)):
        y_v, y_d, y, y_g = rows(i)
        node = f"{port}_NODE"
        on(f"{p['pot']}.2", (XP + dx + 150, y), f"{port}'s wiper on the node row")
        on(f"{p['pu']}.2", (XU + dx, y), "the node row")
        on(f"{p['sw']}.2", (XS + dx, y), "the node row")
        on(f"{p['rpos']}.1", (XR + dx - 150, y), "the node row")
        on(f"{p['pu']}.1", (XU + dx, y_d), "the 3V3_PU stub row")
        w.path(node, f"{p['pot']}.2", f"{p['pu']}.2", f"{p['sw']}.2", f"{p['rpos']}.1")
        w.path(f"{port}_BTN", f"{p['sw']}.1", f"{p['rbtn']}.1")
        w.path(port, f"{p['rpos']}.2", (XC + dx, y), (X_POS_LABEL + dx, y))
        w.path(port, (XC + dx, y), f"{p['cpos']}.1")
        w.label(port, (X_POS_LABEL + dx, y), 0)
        w.path("VREF_A", f"{p['pot']}.3", (XP + dx, y_v))
        on(f"{p['rbtn']}.2", (w.x(f"{p['rbtn']}.2"), y_g), f"{port}'s GND row")
        for pin in (f"{p['pot']}.1", f"{p['cpos']}.2"):
            w.path("GND", pin, (w.x(pin), y_g))

    (v1, d1, _, g1), (v2, d2, _, g2), (v3, d3, _, g3) = (rows(0), rows(1), rows(2))
    def xs(i):
        """The GND row's taps on position i: the pot, R_BTN (off the button's axis by SW_THROW) and C_POS."""
        return [XP + dx, XS + dx + (-SW_THROW if MIRRORED[i] else SW_THROW), XC + dx]
    # VREF_A: the bus from position 1's stub down through position 2's to position 3's.
    w.path("VREF_A", (X_VB + dx, v1), (XP + dx, v1))
    w.path("VREF_A", (X_VB + dx, v1), (X_VB + dx, v2), (X_VB + dx, v3))
    w.path("VREF_A", (X_VB + dx, v2), (XP + dx, v2))
    w.path("VREF_A", (X_VB + dx, v3), (XP + dx, v3))
    # 3V3_PU: each stub east to the bus; the bus from position 1's stub down to position 3's.
    w.path("3V3_PU", (XU + dx, d1), (X_DB + dx, d1))
    w.path("3V3_PU", (X_DB + dx, d1), (X_DB + dx, d2), (X_DB + dx, d3))
    w.path("3V3_PU", (XU + dx, d2), (X_DB + dx, d2))
    w.path("3V3_PU", (XU + dx, d3), (X_DB + dx, d3))
    # GND: positions 1 and 2's rows joined at X_GL; position 2's row east across the 3V3_PU bus to the
    # outer vertical, down to position 3's row.
    w.path("GND", *[(x, g1) for x in xs(0)], (X_GL + dx, g1), (X_GL + dx, g2))
    w.path("GND", *[(x, g2) for x in xs(1)], (X_GL + dx, g2), (X_GB + dx, g2), (X_GB + dx, g3))
    w.path("GND", *[(x, g3) for x in xs(2)], (X_GB + dx, g3))
    return {"vref_top": (X_VB + dx, v1), "pu_top": (X_DB + dx, d1), "pu_bottom": (X_DB + dx, d3),
            "gnd_west": (XP + dx, g3), "gnd_east": (X_GB + dx, g3)}
