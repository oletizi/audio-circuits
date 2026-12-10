"""Write op-list 02 for the h7-seed-prototype panel page (`draughting/pages/page.py`, `Wiring`). See layout.py.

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
from layout import (DX_EAST, FSWS, LEDS, POS_E, POS_W, PORTS_E, PORTS_W, TITLE, X_GND_LABEL, X_GW,  # noqa: E402
                    X_PU_LABEL, X_VLED_LABEL, X_VREF_LABEL, Y_F3V3, Y_FG, Y_FJ, Y_FN, Y_LG, Y_LGND, Y_LR, Y_LV,
                    Y_VREF_LINK)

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
# 3V3_PU: the west bus's top east to the east stack's first stub (across its VREF_A bus); the east bus's
# top east to the label; the west bus carried down to the footswitches' row.
(pw, pyw), (pe, pye) = west["pu_top"], east_["pu_top"]
east_pu1 = POS_E[0]["pu"] + ".1"
w.path("3V3_PU", (pw, pyw), east_pu1)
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

# The footswitches.
f3v3 = []
fgnd = []
for xf, r_pu, c, sw, j_main, j_hung, r_ser, port in FSWS:
    node = f"{port}_SW"
    for pin in (f"{r_pu}.2", f"{c}.1", f"{sw}.1", f"{r_ser}.1"):
        on_row(pin, Y_FN, f"the {node} row")
    for pin in (f"{j_main}.1", f"{j_main}.2", f"{j_hung}.1", f"{j_hung}.2"):
        on_row(pin, Y_FJ, f"{port}'s header pins")
    xm, xh = w.x(f"{j_main}.1"), w.x(f"{j_hung}.1")
    w.path(node, f"{r_pu}.2", f"{c}.1", f"{sw}.1", (xm, Y_FN), (xh, Y_FN), f"{r_ser}.1")
    w.path(node, (xm, Y_FN), f"{j_main}.1")
    w.path(node, (xh, Y_FN), f"{j_hung}.1")
    w.path(port, f"{r_ser}.2", (w.x(f"{r_ser}.2") + 200, Y_FN))
    w.label(port, (w.x(f"{r_ser}.2") + 200, Y_FN), 0)
    w.path("3V3_PU", (w.x(f"{r_pu}.1"), Y_F3V3), f"{r_pu}.1")
    f3v3.append((w.x(f"{r_pu}.1"), Y_F3V3))
    for pin in (f"{c}.2", f"{sw}.2"):
        w.path("GND", pin, (w.x(pin), Y_FG))
        fgnd.append((w.x(pin), Y_FG))
    for j in (j_main, j_hung):
        xg = w.x(f"{j}.2") - 100
        w.path("GND", f"{j}.2", (xg, Y_FJ), (xg, Y_FG))
        fgnd.append((xg, Y_FG))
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
print(w.op_list(sys.argv[3], TITLE, title_block, sys.argv[4]))
