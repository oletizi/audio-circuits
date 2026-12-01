"""Write op-list 02 for the h7-carrier loopback page (`draughting/pages/page.py`, `Wiring`). See layout.py.

Per channel: VOUTx-'s label into its pad; VOUTx+'s label into the series resistor's pin 1; the
series resistor's pin 2 east to the VINx node and on to VINx's label, the shunt's pin 1 up to the
node; the shunt's pin 2 down to the VBIAS_x row, which runs east past the capacitor's and the bottom
resistor's pin 1 to the top resistor's pin 2. 5V_A_CODEC runs east from its label along its row to
each top resistor's pin 1; GND east from its label to each capacitor's and bottom resistor's pin 2.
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
from layout import CHANNELS, D_NODE, D_VIN, TITLE, X_WEST, Y_5V, Y_BIAS, Y_GND, Y_LEG, Y_SIG  # noqa: E402

if len(sys.argv) != 5:
    raise SystemExit("usage: python3 02-wire.py <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out>")
w = page.Wiring(sys.argv[1], HERE / "intent.json", sys.argv[2])

rail_5v = []
rail_gnd = []
for side, (x0, series, shunt, top, bottom, cap, pad, vout_p, vout_n, vin) in CHANNELS.items():
    w.path(vout_n, (x0, Y_LEG), f"{pad}.1")
    w.label(vout_n, (x0, Y_LEG), 180)
    w.path(vout_p, (x0, Y_SIG), f"{series}.1")
    w.label(vout_p, (x0, Y_SIG), 180)
    node = (x0 + D_NODE, Y_SIG)
    w.path(vin, f"{series}.2", node, (x0 + D_VIN, Y_SIG))
    w.label(vin, (x0 + D_VIN, Y_SIG), 0)
    w.path(vin, node, f"{shunt}.1")
    bias = f"VBIAS_{side}"
    w.path(bias, f"{shunt}.2", (x0 + D_NODE, Y_BIAS), (w.x(f"{cap}.1"), Y_BIAS), (w.x(f"{bottom}.1"), Y_BIAS),
           (w.x(f"{top}.2"), Y_BIAS), f"{top}.2")
    for pin in (f"{cap}.1", f"{bottom}.1"):
        w.path(bias, (w.x(pin), Y_BIAS), pin)
    w.path("5V_A_CODEC", f"{top}.1", (w.x(f"{top}.1"), Y_5V))
    rail_5v.append((w.x(f"{top}.1"), Y_5V))
    for pin in (f"{cap}.2", f"{bottom}.2"):
        w.path("GND", pin, (w.x(pin), Y_GND))
        rail_gnd.append((w.x(pin), Y_GND))
w.path("5V_A_CODEC", (X_WEST, Y_5V), *rail_5v)
w.label("5V_A_CODEC", (X_WEST, Y_5V), 180)
w.path("GND", (X_WEST, Y_GND), *sorted(rail_gnd))
w.label("GND", (X_WEST, Y_GND), 180)
print(w.op_list(sys.argv[3], TITLE, title_block, sys.argv[4]))
