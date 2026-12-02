"""Write op-list 02 for the h7-seed-prototype bypass page (`draughting/pages/page.py`, `Wiring`). See layout.py.

The h7 pedal's jacks_byp wiring for the parts this block shares with it (references, Q1's pin numbers
and the coil net mapped; no ESD diodes, no PF_TRIP pull-down). Each label is LOCAL here; op-list 04
makes it the block's hierarchical label. The jacks' unused contacts carry the intent's no-connects.
Every segment ends at the next tap, since a wire end inside another segment is refused.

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
from layout import (TITLE, X_COIL_LABEL, X_DRV_E, X_DRV_W, X_FX_IN, X_FX_OUT, X_GND_E, X_GND_LABEL,  # noqa: E402
                    X_GND_W, X_LABEL_W, X_SLEEVE_E, X_SLEEVE_W, X_TIP_L, X_TIP_L_E, Y_COIL, Y_COIL_LABEL,
                    Y_DRV, Y_GATE, Y_GND, Y_GND_TOP, Y_TIP_L, Y_TIP_R)

if len(sys.argv) != 5:
    raise SystemExit("usage: python3 02-wire.py <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out>")
w = page.Wiring(sys.argv[1], HERE / "intent.json", sys.argv[2])


def on_row(pin, y, what):
    if w.y(pin) != y:
        raise SystemExit(f"02-wire: {pin} at {w.p(pin)} is not on {what} ({y})")


for pin in ("J5.T", "K1.6", "K2.6", "J7.T"):
    on_row(pin, Y_TIP_R, "the right channel's tip row")
for pin in ("K1.3", "K2.3"):
    on_row(pin, Y_TIP_L, "the left channel's tip row")
for pin in ("K1.1", "K2.1", "D4.2", "D6.2", "K1.8", "K2.8"):
    on_row(pin, Y_COIL, "the coil row")
for pin in ("D3.2", "D5.2", "Q1.3"):
    on_row(pin, Y_DRV, "the RELAY_DRV row")
for pin in ("Q1.2", "R10.1", "R9.2", "R9.1"):
    on_row(pin, Y_GATE, "the gate row")
for a, b in (("K1.2", "K2.2"), ("K1.7", "K2.7"), ("K1.4", "K2.4"), ("K1.5", "K2.5")):
    if w.y(a) != w.y(b):
        raise SystemExit(f"02-wire: {a} and {b} are not on one row")

# The right channel: J5's T straight east to K1's COM 6; K2's COM 6 straight east to J7's T.
w.path("IN_TIP_R", "J5.T", "K1.6")
w.path("OUT_JACK_R", "K2.6", "J7.T")

# The left channel: J5's TN and J4's T join on a vertical, which runs east to K1's COM 3; K2's COM 3
# east, down to J6's T.
w.path("IN_TIP_L", "J5.TN", (X_TIP_L, w.y("J5.TN")))
w.path("IN_TIP_L", "J4.T", (X_TIP_L, w.y("J4.T")))
w.path("IN_TIP_L", (X_TIP_L, w.y("J5.TN")), (X_TIP_L, Y_TIP_L), (X_TIP_L, w.y("J4.T")))
w.path("IN_TIP_L", (X_TIP_L, Y_TIP_L), "K1.3")
w.path("OUT_JACK_L", "K2.3", (X_TIP_L_E, Y_TIP_L), (X_TIP_L_E, w.y("J6.T")), "J6.T")

# Across the gap: BYP_R and BYP_L straight from K1 to K2; the NO pins each to its label.
w.path("BYP_R", "K1.7", "K2.7")
w.path("BYP_L", "K1.2", "K2.2")
for net, pin in (("FX_IN_R", "K1.5"), ("FX_IN_L", "K1.4")):
    w.path(net, pin, (X_FX_IN, w.y(pin)))
    w.label(net, (X_FX_IN, w.y(pin)), 0)
for net, pin in (("FX_OUT_R", "K2.5"), ("FX_OUT_L", "K2.4")):
    w.path(net, pin, (X_FX_OUT, w.y(pin)))
    w.label(net, (X_FX_OUT, w.y(pin)), 180)

# V_COIL: the coil row from K1's coil 1 past the two suppressors to K2's; its label hangs between them.
w.path("V_COIL", "K1.1", "D4.2", (X_COIL_LABEL, Y_COIL), "D6.2", "K2.1")
w.path("V_COIL", (X_COIL_LABEL, Y_COIL), (X_COIL_LABEL, Y_COIL_LABEL))
w.label("V_COIL", (X_COIL_LABEL, Y_COIL_LABEL), 270)

# Each suppressor: the Zener's cathode down to the 1N4148's.
w.path("SUP_IN", "D4.1", "D3.1")
w.path("SUP_OUT", "D6.1", "D5.1")

# RELAY_DRV: K1's coil 8 west and down to the row, east past D3, Q1's drain and D5, and up to K2's coil 8.
w.path("RELAY_DRV", "K1.8", (X_DRV_W, Y_COIL), (X_DRV_W, Y_DRV), "D3.2", "Q1.3", "D5.2", (X_DRV_E, Y_DRV),
       (X_DRV_E, Y_COIL), "K2.8")

# The driver: Q1's gate row west past R10 to R9; R9's far end west to RELAY_EN's label.
w.path("RELAY_GATE", "Q1.2", "R10.1", "R9.2")
w.path("RELAY_EN", "R9.1", (X_LABEL_W, Y_GATE))
w.label("RELAY_EN", (X_LABEL_W, Y_GATE), 180)

# GND: over each upper jack a short row takes its sleeve and runs to a vertical down the page's outer
# edge to the bottom row; the bottom row takes the lower jacks' sleeves and the driver. GND's label
# at the row's west end.
w.path("GND", "J5.S", (X_SLEEVE_W, w.y("J5.S")), (X_SLEEVE_W, Y_GND_TOP), (X_GND_W, Y_GND_TOP), (X_GND_W, Y_GND))
w.path("GND", "J7.S", (X_SLEEVE_E, w.y("J7.S")), (X_SLEEVE_E, Y_GND_TOP), (X_GND_E, Y_GND_TOP), (X_GND_E, Y_GND))
w.path("GND", "J4.S", (X_SLEEVE_W, w.y("J4.S")), (X_SLEEVE_W, Y_GND))
w.path("GND", "J6.S", (X_SLEEVE_E, w.y("J6.S")), (X_SLEEVE_E, Y_GND))
drops = ("R10.2", "Q1.1")
for pin in drops:
    w.path("GND", pin, (w.x(pin), Y_GND))
row = [(X_GND_LABEL, Y_GND), (X_GND_W, Y_GND), (X_SLEEVE_W, Y_GND)] + [(w.x(p), Y_GND) for p in drops]
w.path("GND", *row, (X_SLEEVE_E, Y_GND), (X_GND_E, Y_GND))
w.label("GND", (X_GND_LABEL, Y_GND), 180)

print(w.op_list(sys.argv[3], TITLE, title_block, sys.argv[4]))
