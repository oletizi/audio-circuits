"""Write op-list 02 for the h7-seed-stack-controls panel page (`draughting/pages/page.py`, `Wiring`). See layout.py.

COPIED FROM THE BOX VERSION'S (`drafted/h7-seed-prototype/h7-seed-prototype/repair/panel/02-wire.py`) and edited for
the stack (h7 Seed stack plan 2, Task 8): the footswitch headers J12-J15 and their wiring (each header's pin 1 off the
FSWf_SW row and pin 2's GND round its body) are gone; each footswitch's MB2011 is `Switch:SW_SPDT`, its pin 2 (the
model's pin 1) on the FSWf_SW row and its pin 1 (the model's pin 2) down to the GND row, where SW_Push's pin 2 went;
the control buttons' wiring is redone in `../tools/positions.py`; the one-fit note (layout.NOTES) is added. Every other
wire is the box version's.

Each label is LOCAL here; op-list 04 makes it the block's hierarchical label. Every segment ends at
the next tap, since a wire end inside another segment is refused.

usage: python3 02-wire.py <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out> > 02-wire.json
"""
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[4] / "draughting" / "pages"))
sys.path.insert(0, str(HERE.parent / "tools"))
sys.path.insert(0, str(HERE))
import page  # noqa: E402
import positions  # noqa: E402
import title_block  # noqa: E402
from layout import (DX_EAST, FSWS, LEDS, NOTES, POS_E, POS_W, PORTS_E, PORTS_W, TITLE, X_GND_LABEL, X_GW,  # noqa: E402
                    X_PU_LABEL, X_VLED_LABEL, X_VREF_LABEL, Y_F3V3, Y_FG, Y_FN, Y_LG, Y_LGND, Y_LR, Y_LV,
                    Y_PU_LINK, Y_VREF_LINK)

if len(sys.argv) != 5:
    raise SystemExit("usage: python3 02-wire.py <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out>")
w = page.Wiring(sys.argv[1], HERE / "intent.json", sys.argv[2])


def on_row(pin, y, what):
    if w.y(pin) != y:
        raise SystemExit(f"02-wire: {pin} at {w.p(pin)} is not on {what} ({y})")


west = positions.wire(w, POS_W, PORTS_W, 0)
east_ = positions.wire(w, POS_E, PORTS_E, DX_EAST)

# VREF_A: the row over both stacks joins their buses; the label at its west end.
(xw, yw), (xe, ye) = west["vref_top"], east_["vref_top"]
w.path("VREF_A", (X_VREF_LABEL, Y_VREF_LINK), (xw, Y_VREF_LINK), (xe, Y_VREF_LINK), (xe, ye))
w.path("VREF_A", (xw, Y_VREF_LINK), (xw, yw))
w.label("VREF_A", (X_VREF_LABEL, Y_VREF_LINK), 180)
# 3V3_PU: the west bus's top up to the link row and east along it, over the east stack's first pot, down onto
# that position's R_PU (across the east stack's VREF_A bus); the east bus's top east to the label; the west bus
# carried down to the footswitches' row. The box version ran the link along position 1's 3V3_PU stub row, which
# crossed both the east VREF_A bus and the east pot's VREF_A stub (two crossings, measured); along Y_PU_LINK,
# above that stub's top, it crosses the bus alone.
(pw, pyw), (pe, pye) = west["pu_top"], east_["pu_top"]
east_pu1 = POS_E[0]["pu"] + ".1"
w.path("3V3_PU", (pw, pyw), (pw, Y_PU_LINK), (w.x(east_pu1), Y_PU_LINK), east_pu1)
w.path("3V3_PU", (pe, pye), (X_PU_LABEL, pye))
w.label("3V3_PU", (X_PU_LABEL, pye), 0)
(bw, byw) = west["pu_bottom"]
w.path("3V3_PU", (bw, byw), (bw, Y_F3V3))
# GND: the two stacks' bottom rows joined; the west row carried to the west vertical, down to the
# footswitches' GND row; the east row's end down to the LEDs' GND row.
(gw_x, gw_y), (ge_x, ge_y) = west["gnd_west"], west["gnd_east"]
(gw2_x, _), (ge2_x, ge2_y) = east_["gnd_west"], east_["gnd_east"]
w.path("GND", (ge_x, ge_y), (gw2_x, ge_y))
w.path("GND", (gw_x, gw_y), (X_GW, gw_y), (X_GW, Y_FG))
w.path("GND", (ge2_x, ge2_y), (ge2_x, Y_LGND))

# The footswitches: R_PU, C, the MB2011's pin 2 and R_FSW on the FSWf_SW row; the MB2011's pin 1 and C's
# pin 2 down to the GND row.
f3v3 = []
fgnd = []
for xf, r_pu, c, sw, r_ser, port in FSWS:
    node = f"{port}_SW"
    for pin in (f"{r_pu}.2", f"{c}.1", f"{sw}.2", f"{r_ser}.1"):
        on_row(pin, Y_FN, f"the {node} row")
    w.path(node, f"{r_pu}.2", f"{c}.1", f"{sw}.2", f"{r_ser}.1")
    w.path(port, f"{r_ser}.2", (w.x(f"{r_ser}.2") + 200, Y_FN))
    w.label(port, (w.x(f"{r_ser}.2") + 200, Y_FN), 0)
    # R_PU's pin 1 stands on the 3V3_PU row here (the box version's row was 300 mil above it, with a drop).
    on_row(f"{r_pu}.1", Y_F3V3, "the footswitches' 3V3_PU row")
    f3v3.append((w.x(f"{r_pu}.1"), Y_F3V3))
    for pin in (f"{c}.2", f"{sw}.1"):
        w.path("GND", pin, (w.x(pin), Y_FG))
        fgnd.append((w.x(pin), Y_FG))
w.path("3V3_PU", *sorted(f3v3), (bw, Y_F3V3))
w.path("GND", (X_GND_LABEL, Y_FG), (X_GW, Y_FG), *sorted(fgnd))
w.label("GND", (X_GND_LABEL, Y_FG), 180)

# The LEDs.
lv = []
lg = []
for x0, r_led, led, q, r_g, r_gpd, port in LEDS:
    k = port[-1]
    for pin in (f"{r_led}.1", f"{r_led}.2", f"{led}.2", f"{led}.1", f"{q}.3"):
        on_row(pin, Y_LR, f"the {port} row")
    for pin in (f"{r_g}.1", f"{r_g}.2", f"{r_gpd}.1", f"{q}.2"):
        on_row(pin, Y_LG, f"the {port} gate row")
    w.path("V_LED", (x0, Y_LV), (x0, Y_LR), f"{r_led}.1")
    lv.append((x0, Y_LV))
    w.path(f"LED{k}_A", f"{r_led}.2", f"{led}.2")
    w.path(f"LED{k}_K", f"{led}.1", f"{q}.3")
    w.path(port, f"{r_g}.1", (x0, Y_LG))
    w.label(port, (x0, Y_LG), 180)
    w.path(f"LED{k}_G", f"{r_g}.2", f"{r_gpd}.1", f"{q}.2")
    for pin in (f"{r_gpd}.2", f"{q}.1"):
        if w.y(pin) != Y_LGND:
            w.path("GND", pin, (w.x(pin), Y_LGND))
        lg.append((w.x(pin), Y_LGND))
w.path("V_LED", (X_VLED_LABEL, Y_LV), *lv)
w.label("V_LED", (X_VLED_LABEL, Y_LV), 180)
w.path("GND", *sorted(lg), (ge2_x, Y_LGND))

for lines, at in NOTES:
    w.note(lines, at)
print(w.op_list(sys.argv[3], TITLE, title_block, sys.argv[4]))
