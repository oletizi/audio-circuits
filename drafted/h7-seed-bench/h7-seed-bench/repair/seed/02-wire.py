"""Write op-list 02 for the h7-seed-bench seed page (the pedal's interface wiring, with the page note) (`draughting/pages/page.py`, `Wiring`).

Every pad runs west by one stub to a LOCAL label of its port's name, which op-list 04
(`tools/draught/hierarchical-labels.ts`) turns into the block's hierarchical label at the same
place. The two test pads stand on branches: TP15 rises from the middle of VREF_A's stub, and 3V3_D's
stub runs on west to its label with TP14 rising from that run (layout.py). GND is the other net with two pins: its label is on J1.20's stub, and J2.20 drops to a row
under both sockets and comes up to meet that stub west of J1.20. The pin 11 note is layout.NOTES.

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
from layout import NOTES, STUB, TEE, TITLE, X_3V3D_LABEL, X_3V3D_TAP, Y_GND_BELOW  # noqa: E402

if len(sys.argv) != 5:
    raise SystemExit("usage: python3 02-wire.py <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out>")
w = page.Wiring(sys.argv[1], HERE / "intent.json", sys.argv[2])

for port in sorted(w.port_names):
    if port in ("GND", "VREF_A", "3V3_D"):
        continue
    [pin] = [q for q, net in w.pin_net.items() if net == port]
    px, py = w.p(pin)
    w.path(port, pin, (px - STUB, py))
    w.label(port, (px - STUB, py), 180)

# VREF_A: J2.1's stub, TP15 on a branch rising from its middle.
vx, vy = w.p("J2.1")
w.path("VREF_A", "J2.1", (vx - TEE, vy), (vx - STUB, vy))
w.label("VREF_A", (vx - STUB, vy), 180)
w.path("VREF_A", (vx - TEE, vy), "TP15.1")
# 3V3_D: J2.18's stub on west past the label column to its label, TP14 rising from the run.
dx, dy = w.p("J2.18")
w.path("3V3_D", "J2.18", (X_3V3D_TAP, dy), (X_3V3D_LABEL, dy))
w.label("3V3_D", (X_3V3D_LABEL, dy), 180)
w.path("3V3_D", (X_3V3D_TAP, dy), "TP14.1")

x1, y1 = w.p("J1.20")
x2, y2 = w.p("J2.20")
y_row = y1 + Y_GND_BELOW
w.path("GND", "J1.20", (x1 - TEE, y1), (x1 - STUB, y1))
w.label("GND", (x1 - STUB, y1), 180)
w.path("GND", "J2.20", (x2 - TEE, y2), (x2 - TEE, y_row), (x1 - TEE, y_row), (x1 - TEE, y1))
for lines, at in NOTES:
    w.note(lines, at)
print(w.op_list(sys.argv[3], TITLE, title_block, sys.argv[4]))
