"""The panel page's six control positions, as two stacks of three (positions 1-3 west, 4-6 east).

Each stack is the h7 pedal's three-position arrangement (`drafted/h7-platform/h7-pedal/repair/tools/
controls_page.py`, the controls_a and controls_b pages) at an x offset, with the prototype's pull-up
rail 3V3_PU for the pedal's 3V3_D, and its rows 100 mil higher. The same
per-position circuit (`circuits/h7-seed-prototype/blocks/panel.ts`): the pot RV (ccw 1 on GND, wiper 2
on POSn_NODE, cw 3 on VREF_A); R_PU (pin 1 3V3_PU, pin 2 the node); the button SW (pin 1 the node,
pin 2 POSn_BTN); R_BTN (pin 1 POSn_BTN, pin 2 GND); R_POS (pin 1 the node, pin 2 POSn); C_POS (pin 1
POSn, pin 2 GND).

In each stack, VREF_A runs down a bus west of the pots and 3V3_PU down a bus east of the POS labels;
position 2's GND row runs east across the 3V3_PU bus to an outer vertical down to position 3's
(the K3,3 crossing the pedal's pages record: three positions each joining three rails). The page's
`02-wire.py` joins the two stacks' rails.

Symbol geometry (read from the panel draft's lib_symbols), at rotation 0, unmirrored:
Device:R_Potentiometer pin 1 150 north, pin 3 150 south, wiper (2) 150 east (mirrored top to bottom,
pin 1 south and pin 3 north). Switch:SW_Push pin 1 200 west, pin 2 200 east (at 90, pin 1 south; at
270, pin 1 north). Device:R and Device:C pin 1 150 north, pin 2 150 south (at 90, pin 1 west; at 180,
pin 1 south).
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[5] / "draughting" / "pages"))
from page import above, below, east, west  # noqa: E402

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
            out[p["sw"]] = (XS + dx, y - 200, 90, "none")
            out[p["rbtn"]] = (XS + dx, y - 650, 180, "none")
            out[p["cpos"]] = (XC + dx, y - 300, 180, "none")
        else:
            out[p["pot"]] = (XP + dx, y, 0, "x")
            out[p["pu"]] = (XU + dx, y - 150, 0, "none")
            out[p["sw"]] = (XS + dx, y + 200, 270, "none")
            out[p["rbtn"]] = (XS + dx, y + 650, 0, "none")
            out[p["cpos"]] = (XC + dx, y + 300, 0, "none")
        out[p["rpos"]] = (XR + dx, y, 90, "none")
    return out


def field_plan(positions):
    """layout.FIELDS, as the pedal's controls pages place them."""
    out = {}
    for i, p in enumerate(positions):
        out[p["pot"]] = west(3.81)
        out[p["pu"]] = east(1.778)
        out[p["sw"]] = east(2.54)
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
        on(f"{p['sw']}.1", (XS + dx, y), "the node row")
        on(f"{p['rpos']}.1", (XR + dx - 150, y), "the node row")
        on(f"{p['pu']}.1", (XU + dx, y_d), "the 3V3_PU stub row")
        w.path(node, f"{p['pot']}.2", f"{p['pu']}.2", f"{p['sw']}.1", f"{p['rpos']}.1")
        w.path(f"{port}_BTN", f"{p['sw']}.2", f"{p['rbtn']}.1")
        w.path(port, f"{p['rpos']}.2", (XC + dx, y), (X_POS_LABEL + dx, y))
        w.path(port, (XC + dx, y), f"{p['cpos']}.1")
        w.label(port, (X_POS_LABEL + dx, y), 0)
        w.path("VREF_A", f"{p['pot']}.3", (XP + dx, y_v))
        for pin in (f"{p['pot']}.1", f"{p['rbtn']}.2", f"{p['cpos']}.2"):
            w.path("GND", pin, (w.x(pin), y_g))

    (v1, d1, _, g1), (v2, d2, _, g2), (v3, d3, _, g3) = (rows(0), rows(1), rows(2))
    xs = [XP + dx, XS + dx, XC + dx]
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
    w.path("GND", *[(x, g1) for x in xs], (X_GL + dx, g1), (X_GL + dx, g2))
    w.path("GND", *[(x, g2) for x in xs], (X_GL + dx, g2), (X_GB + dx, g2), (X_GB + dx, g3))
    w.path("GND", *[(x, g3) for x in xs], (X_GB + dx, g3))
    return {"vref_top": (X_VB + dx, v1), "pu_top": (X_DB + dx, d1), "pu_bottom": (X_DB + dx, d3),
            "gnd_west": (XP + dx, g3), "gnd_east": (X_GB + dx, g3)}
