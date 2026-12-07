"""Write op-list 02 for the h7-seed-bench panel page (`draughting/pages/page.py`, `Wiring`). See layout.py.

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
import title_block  # noqa: E402
from layout import (D_GND, D_POS_LABEL, FSWS, LEDS, POSITIONS, TITLE, X_FG_RISE, X_GND_E, X_GND_LABEL,  # noqa: E402
                    X_PU_W, X_VLED_LABEL, X_VREF_LABEL, Y_3V3, Y_F3V3, Y_FG, Y_FN, Y_FTURN, Y_GND, Y_LG, Y_LGND,
                    Y_LR, Y_LV, Y_NODE, Y_TURN, Y_VREF)

if len(sys.argv) != 5:
    raise SystemExit("usage: python3 02-wire.py <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out>")
w = page.Wiring(sys.argv[1], HERE / "intent.json", sys.argv[2])


def on_row(pin, y, what):
    if w.y(pin) != y:
        raise SystemExit(f"02-wire: {pin} at {w.p(pin)} is not on {what} ({y})")


# The positions.
vref = []
pu = []
gnd = []
for x, j, r_pu, r_btn, r_pos, c_pos, port in POSITIONS:
    node = f"{port}_NODE"
    for pin in (f"{r_pu}.2", f"{r_pos}.1", f"{r_pos}.2", f"{c_pos}.1"):
        on_row(pin, Y_NODE, f"{port}'s node row")
    # VREF rises to the VREF_A row; NODE to the node row, east past R_PU into R_POS.
    w.path("VREF_A", f"{j}.VREF", (w.x(f"{j}.VREF"), Y_VREF))
    vref.append((w.x(f"{j}.VREF"), Y_VREF))
    w.path(node, f"{j}.NODE", (w.x(f"{j}.NODE"), Y_NODE), f"{r_pu}.2", f"{r_pos}.1")
    w.path("3V3_PU", f"{r_pu}.1", (w.x(f"{r_pu}.1"), Y_3V3))
    pu.append((w.x(f"{r_pu}.1"), Y_3V3))
    # POSn: R_POS east past C_POS to the label; C_POS down to the GND row.
    label_x = x + D_POS_LABEL
    w.path(port, f"{r_pos}.2", f"{c_pos}.1", (label_x, Y_NODE))
    w.label(port, (label_x, Y_NODE), 0)
    w.path("GND", f"{c_pos}.2", (w.x(f"{c_pos}.2"), Y_GND))
    gnd.append((w.x(f"{c_pos}.2"), Y_GND))
    # BTN rises, turns west and drops into R_BTN, which drops to the GND row.
    xb = w.x(f"{r_btn}.1")
    w.path(f"{port}_BTN", f"{j}.BTN", (w.x(f"{j}.BTN"), Y_TURN), (xb, Y_TURN), f"{r_btn}.1")
    w.path("GND", f"{r_btn}.2", (xb, Y_GND))
    gnd.append((xb, Y_GND))
    # GND rises, turns east and drops to the GND row.
    xg = x + D_GND
    w.path("GND", f"{j}.GND", (w.x(f"{j}.GND"), Y_TURN), (xg, Y_TURN), (xg, Y_GND))
    gnd.append((xg, Y_GND))

# VREF_A: the row across the top, its label at the west end.
w.path("VREF_A", (X_VREF_LABEL, Y_VREF), *vref)
w.label("VREF_A", (X_VREF_LABEL, Y_VREF), 180)
# 3V3_PU: the row under it, from the west vertical east past every R_PU to the label at its east end;
# the west vertical down to the footswitches' 3V3_PU row.
x_pu_label = pu[-1][0] + 250
w.path("3V3_PU", (X_PU_W, Y_3V3), *pu, (x_pu_label, Y_3V3))
w.label("3V3_PU", (x_pu_label, Y_3V3), 0)
f3v3 = []
for xf, r_pu, _, _, _, _ in FSWS:
    f3v3.append((w.x(f"{r_pu}.1"), Y_F3V3))
w.path("3V3_PU", (X_PU_W, Y_3V3), (X_PU_W, Y_F3V3), *f3v3)

# The footswitches.
fgnd = []
for xf, r_pu, c, j, r_ser, port in FSWS:
    sw_node = f"{port}_SW"
    for pin in (f"{r_pu}.2", f"{c}.1", f"{r_ser}.1", f"{r_ser}.2"):
        on_row(pin, Y_FN, f"the {sw_node} row")
    on_row(f"{r_pu}.1", Y_F3V3, "the footswitches' 3V3_PU row")
    xs = w.x(f"{j}.SW")
    w.path(sw_node, f"{r_pu}.2", f"{c}.1", (xs, Y_FN), f"{r_ser}.1")
    w.path(sw_node, (xs, Y_FN), f"{j}.SW")
    label_x = w.x(f"{r_ser}.2") + 200
    w.path(port, f"{r_ser}.2", (label_x, Y_FN))
    w.label(port, (label_x, Y_FN), 0)
    w.path("GND", f"{c}.2", (w.x(f"{c}.2"), Y_FG))
    fgnd.append((w.x(f"{c}.2"), Y_FG))
    xg = w.x(f"{j}.GND") - 100
    w.path("GND", f"{j}.GND", (w.x(f"{j}.GND"), Y_FTURN), (xg, Y_FTURN), (xg, Y_FG))
    fgnd.append((xg, Y_FG))
w.path("GND", (X_GND_LABEL, Y_FG), *sorted(fgnd), (X_FG_RISE, Y_FG), (X_FG_RISE, Y_GND))
w.label("GND", (X_GND_LABEL, Y_FG), 180)

# The LEDs, as the box version's page wires them.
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
w.path("GND", *sorted(lg), (X_GND_E, Y_LGND), (X_GND_E, Y_GND))

# The positions' GND row, from the westmost drop east to the LEDs' riser, past the footswitches' riser.
w.path("GND", *sorted(set(gnd) | {(X_FG_RISE, Y_GND), (X_GND_E, Y_GND)}))
print(w.op_list(sys.argv[3], TITLE, title_block, sys.argv[4]))
