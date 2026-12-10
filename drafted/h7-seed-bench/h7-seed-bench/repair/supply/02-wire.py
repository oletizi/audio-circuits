"""Write op-list 02 for the h7-seed-bench supply page (`draughting/pages/page.py`, `Wiring`). See layout.py.

The h7 pedal's ldo_vmid page's LDO-section wiring, references and nets mapped (layout.py says how).
Each label is LOCAL here; op-list 04 makes it the block's hierarchical label. U15's NC and DNC carry
the intent's no-connects. Every segment ends at the next tap, since a wire end inside another
segment is refused.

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
from layout import TITLE, X_FB, X_OUT, X_TP, X_VTAP, X_WEST, Y_5V, Y_CODEC, Y_FB, Y_GND, Y_VIN  # noqa: E402

if len(sys.argv) != 5:
    raise SystemExit("usage: python3 02-wire.py <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out>")
w = page.Wiring(sys.argv[1], HERE / "intent.json", sys.argv[2])

# VIN_9V: the row from its label east past C58 to the riser into IN and EN.
w.path("VIN_9V", (X_WEST, Y_VIN), (w.x("C58.1"), Y_VIN), (X_VTAP, Y_VIN))
w.label("VIN_9V", (X_WEST, Y_VIN), 180)
w.path("VIN_9V", (w.x("C58.1"), Y_VIN), "C58.1")
w.path("VIN_9V", (X_VTAP, Y_VIN), (X_VTAP, w.y("U15.8")), (X_VTAP, w.y("U15.5")), "U15.5")
w.path("VIN_9V", (X_VTAP, w.y("U15.8")), "U15.8")

# GND: the row from its label east to C59, and a drop from each tap.
hang = ["C58.2", "U15.4", "C60.2", "R73.2", "C59.2"]
w.path("GND", (X_WEST, Y_GND), *[(w.x(pin), Y_GND) for pin in hang])
w.label("GND", (X_WEST, Y_GND), 180)
for pin in hang:
    w.path("GND", pin, (w.x(pin), Y_GND))

# 5V_A: OUT east to its label, R72, C61, C59 and R74 hanging from it.
taps = ["R72.1", "C61.1", "C59.1", "R74.1"]
w.path("5V_A", "U15.1", *[(w.x(pin), Y_5V) for pin in taps], (X_TP, Y_5V), (X_OUT, Y_5V))
w.path("5V_A", (X_TP, Y_5V), "TP27.1")
w.label("5V_A", (X_OUT, Y_5V), 0)
for pin in taps:
    w.path("5V_A", (w.x(pin), Y_5V), pin)

# 5V_A_CODEC: R74's foot down and east to its label.
w.path("5V_A_CODEC", "R74.2", (w.x("R74.2"), Y_CODEC), (X_TP, Y_CODEC), (X_OUT, Y_CODEC))
w.path("5V_A_CODEC", (X_TP, Y_CODEC), "TP28.1")
w.label("5V_A_CODEC", (X_OUT, Y_CODEC), 0)

# LDO_FB: FB east and down to the FB row, then east under R72 and C61; R73 hangs from it.
w.path("LDO_FB", "U15.2", (X_FB, w.y("U15.2")), (X_FB, Y_FB), (w.x("R72.2"), Y_FB), (w.x("C61.2"), Y_FB))
w.path("LDO_FB", (w.x("R72.2"), Y_FB), "R72.2")
w.path("LDO_FB", (w.x("C61.2"), Y_FB), "C61.2")
w.path("LDO_FB", (w.x("R73.1"), Y_FB), "R73.1")

# LDO_NR: NR/SS east to C60.
w.path("LDO_NR", "U15.6", "C60.1")
print(w.op_list(sys.argv[3], TITLE, title_block, sys.argv[4]))
