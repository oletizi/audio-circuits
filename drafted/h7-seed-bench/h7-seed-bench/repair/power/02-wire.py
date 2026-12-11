"""Write op-list 02 for the h7-seed-bench power page (`draughting/pages/page.py`, `Wiring`). See layout.py.

Each label is LOCAL here; op-list 04 makes it the block's hierarchical label. Each test pad stands on
a branch from its net. Every segment ends at the next tap, since a wire end inside another segment is
refused.

usage: python3 02-wire.py <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out> > 02-wire.json
"""
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[4] / "draughting" / "pages"))
sys.path.insert(0, str(HERE.parent / "tools"))
sys.path.insert(0, str(HERE))
import page  # noqa: E402
import title_block  # noqa: E402
from layout import (X_TP_3V3, X_TP_LINK, X_TP_MOD, X_TP_VA, X_TP_VIN, Y_TP_VMID,  # noqa: E402
                    TITLE, X_BUF, X_BUS, X_GND_LABEL, X_JNODE, X_LINK_LABEL, X_LOOP_E, X_LOOP_W,  # noqa: E402
                    X_MOD_LABEL, X_U1_DROP, X_U2_DROP, X_VA_LABEL, X_VIN_LABEL, Y_DIV, Y_GND, Y_LINK,
                    Y_LOOP_A, Y_LOOP_B, Y_MOD, Y_REG, Y_VA_LABEL, Y_VIN, Y_VIN_LABEL, Y_VMID_LABEL)

if len(sys.argv) != 5:
    raise SystemExit("usage: python3 02-wire.py <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out>")
w = page.Wiring(sys.argv[1], HERE / "intent.json", sys.argv[2])


def on_row(pin, y, what):
    if w.y(pin) != y:
        raise SystemExit(f"02-wire: {pin} at {w.p(pin)} is not on {what} ({y})")


for pin in ("J22.+9V", "D2.1", "D2.2"):
    on_row(pin, Y_VIN, "the VIN row")
for pin in ("D1.1", "D1.2"):
    on_row(pin, Y_MOD, "D1's row")
for pin in ("U1.1", "U1.3", "C3.1", "C4.1", "U2.1", "U2.3", "C5.1", "C7.1", "C8.1", "R5.1", "U3.8", "R6.1"):
    on_row(pin, Y_REG, "the regulators' rows")
for ref, y in zip(("R1", "R2", "R3", "R4"), Y_LINK):
    on_row(f"{ref}.1", y, f"{ref}'s row")
for pin in ("R8.1", "R8.2", "U3.3"):
    on_row(pin, Y_DIV, "the VMID_DIV row")

# VIN_JACK: J22's +9V east to the node; up and east into D1, and east into D2.
w.path("VIN_JACK", "J22.+9V", (X_JNODE, Y_VIN), "D2.2")
w.path("VIN_JACK", (X_JNODE, Y_VIN), (X_JNODE, Y_MOD), "D1.2")
# VIN_MOD: D1's cathode east to its label.
w.path("VIN_MOD", "D1.1", (X_TP_MOD, Y_MOD), (X_MOD_LABEL, Y_MOD))
w.path("VIN_MOD", (X_TP_MOD, Y_MOD), "TP4.1")
w.label("VIN_MOD", (X_MOD_LABEL, Y_MOD), 0)

# VIN_9V: D2's cathode east past C1, C2, the flag stub and U1's drop to U2's drop. Since G343 VIN_9V is the block's
# own net (its port was pruned, ruling R37e): the stub that carried its label carries its PWR_FLAG, appended to this
# op-list below (`VIN_9V_FLAG`).
w.path("VIN_9V", "D2.1", (w.x("C1.1"), Y_VIN), (w.x("C2.1"), Y_VIN), (X_VIN_LABEL, Y_VIN), (X_U1_DROP, Y_VIN),
       (X_TP_VIN, Y_VIN), (X_U2_DROP, Y_VIN))
w.path("VIN_9V", (X_TP_VIN, Y_VIN), "TP3.1")
for pin in ("C1.1", "C2.1"):
    w.path("VIN_9V", (w.x(pin), Y_VIN), pin)
w.path("VIN_9V", (X_VIN_LABEL, Y_VIN), (X_VIN_LABEL, Y_VIN_LABEL))
w.path("VIN_9V", (X_U1_DROP, Y_VIN), (X_U1_DROP, Y_REG), "U1.1")
w.path("VIN_9V", (X_U2_DROP, Y_VIN), (X_U2_DROP, Y_REG), "U2.1")

# 3V3_PROTO: U1's OUT east past C3 and C4 to the bus, down the links' rows into each link.
w.path("3V3_PROTO", "U1.3", "C3.1", "C4.1", (X_TP_3V3, Y_REG), (X_BUS, Y_REG), "R1.1")
w.path("3V3_PROTO", (X_TP_3V3, Y_REG), "TP8.1")
w.path("3V3_PROTO", *[(X_BUS, y) for y in Y_LINK])
for ref, y in zip(("R2", "R3", "R4"), Y_LINK[1:]):
    w.path("3V3_PROTO", (X_BUS, y), f"{ref}.1")
for ref, net, y, tp in zip(("R1", "R2", "R3", "R4"), ("V_COIL", "V_LED", "V_MIDI", "3V3_PU"), Y_LINK,
                           ("TP5", "TP6", "TP7", "TP1")):
    w.path(net, f"{ref}.2", (X_TP_LINK, y), (X_LINK_LABEL, y))
    w.path(net, (X_TP_LINK, y), f"{tp}.1")
    w.label(net, (X_LINK_LABEL, y), 0)

# VA_PROTO: U2's OUT east past the label stub, C5, C7, C8, R5 and U3's V+ to R6.
w.path("VA_PROTO", "U2.3", (X_VA_LABEL, Y_REG), "C5.1", (X_TP_VA, Y_REG), "C7.1", "C8.1", "R5.1", "U3.8", "R6.1")
w.path("VA_PROTO", (X_TP_VA, Y_REG), "TP2.1")
w.path("VA_PROTO", (X_VA_LABEL, Y_REG), (X_VA_LABEL, Y_VA_LABEL))
w.label("VA_PROTO", (X_VA_LABEL, Y_VA_LABEL), 90)

# VMID_DIV: R6's foot down past the node to R7; the node east past C6 to R8.
w.path("VMID_DIV", "R6.2", (w.x("R6.2"), Y_DIV), "R7.1")
w.path("VMID_DIV", (w.x("R6.2"), Y_DIV), "C6.1", "R8.1")

# VMID_BUF_IN: R8 east to the buffer node, into unit A's +IN; the node down into unit B's +IN.
w.path("VMID_BUF_IN", "R8.2", (X_BUF, Y_DIV), "U3.3")
w.path("VMID_BUF_IN", (X_BUF, Y_DIV), (X_BUF, w.y("U3.5")), "U3.5")

# The followers: each OUT east to the tap, the loop down, west under the body and up into -IN.
for net, out, minus, loop in (("VMID_PROTO", "U3.1", "U3.2", Y_LOOP_A), ("VMID_SPARE", "U3.7", "U3.6", Y_LOOP_B)):
    y = w.y(out)
    w.path(net, out, (X_LOOP_E, y), (X_LOOP_E, loop), (X_LOOP_W, loop), (X_LOOP_W, w.y(minus)), minus)
w.path("VMID_PROTO", (X_LOOP_E, w.y("U3.1")), (X_LOOP_E, Y_TP_VMID), (X_LOOP_E, Y_VMID_LABEL))
w.path("VMID_PROTO", (X_LOOP_E, Y_TP_VMID), "TP9.1")
w.label("VMID_PROTO", (X_LOOP_E, Y_VMID_LABEL), 90)

# GND: the row from its label east; a drop from every grounded pin.
drops = ["J22.GND", "C1.2", "C2.2", "U1.2", "C3.2", "C4.2", "U2.2", "C5.2", "C7.2", "C8.2", "R5.2", "U3.4", "R7.2", "C6.2"]
for pin in drops:
    w.path("GND", pin, (w.x(pin), Y_GND))
loops = ["TP10.1", "TP11.1", "TP12.1", "TP13.1"]
for pin in loops:
    w.path("GND", (w.x(pin), Y_GND), pin)
w.path("GND", (X_GND_LABEL, Y_GND), *sorted({(w.x(p), Y_GND) for p in drops + loops}))
w.label("GND", (X_GND_LABEL, Y_GND), 180)
# VIN_9V's single PWR_FLAG (G343). U1's and U2's IN pins (pin 1 of each) are KiCad power inputs and nothing on the board
# has a power output on VIN_9V (D2's cathode, C1, C2 and TP3 are passive). Until G343 VIN_9V was this block's port and its
# flag was on the root (../tools/pwr-flag-homes.ts); its port pruned (ruling R37e), VIN_9V is this page's own net, so the
# flag comes here (PRIVATE_FLAGS), as the h7 module's power page flags its VIN_BUCK (ruling CR-MODULE-PWR-FLAGS). It sits
# on the top of the stub that carried VIN_9V's label, pointing up. It is in this op-list, not an op-list 03 of its own,
# because akcli refuses a wire end nothing joins, and the stub's top is joined only by the flag.
VIN_9V_FLAG = {"op": "place_pwr_flag", "at": [X_VIN_LABEL, Y_VIN_LABEL], "rotation": 0}
listing = json.loads(w.op_list(sys.argv[3], TITLE, title_block, sys.argv[4]))
listing["ops"].append(VIN_9V_FLAG)
print(json.dumps(listing, indent=1))
