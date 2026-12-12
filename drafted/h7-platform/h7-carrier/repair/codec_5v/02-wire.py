"""Write op-list 02 for the h7-carrier codec_5v page (`draughting/pages/page.py`, `Wiring`).

The LDO section is the pedal ldo_vmid page's (`../../../h7-pedal/repair/ldo_vmid/02-wire.py`), with
its references mapped (layout.py says how) and R21 gone. VIN_IN runs east along its row from its
label, taking C44 and the riser into U12's IN and EN. GND runs east along its row from its label,
taking C44, U12's GND and PowerPAD (one point), C46, R42, C45 and R43. 5V_A_CODEC runs from U12's
OUT east to its label, taking R41, C47, C45 and TP9. LDO_FB runs from U12's FB down to the FB row and
east under R41 and C47, R42 hanging from it; LDO_NR from U12's NR/SS to C46, whose drop to GND
crosses the FB row. PF_TRIP runs from its label east past TP10 into R43. U12's NC (3) and DNC (7) are
the intent's no-connects. Each label is LOCAL here; op-list 04 makes it the block's hierarchical label.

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
from layout import TITLE, X_FB, X_OUT, X_PF_LABEL, X_VTAP, X_WEST, Y_5V, Y_FB, Y_GND, Y_PF, Y_VIN  # noqa: E402

if len(sys.argv) != 5:
    raise SystemExit("usage: python3 02-wire.py <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out>")
w = page.Wiring(sys.argv[1], HERE / "intent.json", sys.argv[2])

w.path("VIN_IN", (X_WEST, Y_VIN), (w.x("C44.1"), Y_VIN), (X_VTAP, Y_VIN))
w.label("VIN_IN", (X_WEST, Y_VIN), 180)
w.path("VIN_IN", (w.x("C44.1"), Y_VIN), "C44.1")
w.path("VIN_IN", (X_VTAP, Y_VIN), (X_VTAP, w.y("U12.8")), (X_VTAP, w.y("U12.5")), "U12.5")
w.path("VIN_IN", (X_VTAP, w.y("U12.8")), "U12.8")

hang = ["C44.2", "U12.4", "C46.2", "R42.2", "C45.2", "R43.2"]
w.path("GND", (X_WEST, Y_GND), *[(w.x(pin), Y_GND) for pin in hang])
w.label("GND", (X_WEST, Y_GND), 180)
for pin in hang:
    w.path("GND", pin, (w.x(pin), Y_GND))

taps = ["R41.1", "C47.1", "C45.1"]
w.path("5V_A_CODEC", "U12.1", *[(w.x(pin), Y_5V) for pin in taps], "TP9.1", (X_OUT, Y_5V))
w.label("5V_A_CODEC", (X_OUT, Y_5V), 0)
for pin in taps:
    w.path("5V_A_CODEC", (w.x(pin), Y_5V), pin)

w.path("LDO_FB", "U12.2", (X_FB, w.y("U12.2")), (X_FB, Y_FB), (w.x("R41.2"), Y_FB), (w.x("C47.2"), Y_FB))
w.path("LDO_FB", (w.x("R41.2"), Y_FB), "R41.2")
w.path("LDO_FB", (w.x("C47.2"), Y_FB), "C47.2")
w.path("LDO_FB", (w.x("R42.1"), Y_FB), "R42.1")

w.path("LDO_NR", "U12.6", "C46.1")

w.path("PF_TRIP", (X_PF_LABEL, Y_PF), "TP10.1", "R43.1")
w.label("PF_TRIP", (X_PF_LABEL, Y_PF), 180)
print(w.op_list(sys.argv[3], TITLE, title_block, sys.argv[4]))
