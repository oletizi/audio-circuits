"""Write op-list 02 for the h7-seed-stack-io board's io page (`draughting/pages/page.py`, `Wiring`). See layout.py.

Copied from the bench's (`drafted/h7-seed-bench/h7-seed-bench/repair/io/02-wire.py`) less J35, J36, J37 and J19 (h7
Seed stack plan 2, Task 7): each of the thirteen nets that reached them, the block's port here, runs from the pin it
reaches to its port label LABEL_RUN away on the pin's row (`port_end`), in place of to the junction or connector; the
sleeves' and J19's runs to GND are gone; the shield and the bottom band's GND rows stand at layout.py's Y_SHIELD and
Y_G3; the top and middle bands' GND rows join down X_GJ12, east of C86; and V_MIDI's PWR_FLAG stands at its label.
Nothing else changed.

Each label is LOCAL here; op-list 04 makes it the block's hierarchical label. The intent's no-connects are drawn by
`Wiring`. Every segment ends at the next tap, since a wire end inside another segment is refused.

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
from layout import (LABEL_RUN, NOTES, PWR_FLAGS, TITLE, X_GJ12, X_GJ23, X_VM_LABEL, Y_G1, Y_G2, Y_G3,  # noqa: E402
                    Y_SHIELD, Y_T, Y_VM, Y_VREF)

if len(sys.argv) != 5:
    raise SystemExit("usage: python3 02-wire.py <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out>")
w = page.Wiring(sys.argv[1], HERE / "intent.json", sys.argv[2])
g1, g2, g3, vm, vref = [], [], [], [], []


def drop(pin, y, acc, net="GND"):
    """The pin straight up or down to the row at y; the row's point is collected in acc."""
    if w.y(pin) != y:
        w.path(net, pin, (w.x(pin), y))
    acc.append((w.x(pin), y))


def label(net, at, rot, *pts):
    w.path(net, *pts, at)
    w.label(net, at, rot)


def port_end(net, pin, east):
    """A port net that reached J35, J36, J37 or J19 on the bench: its label LABEL_RUN from `pin` on the pin's row, east
    of it pointing east, or west of it pointing west, one wire between."""
    x = w.x(pin) + (LABEL_RUN if east else -LABEL_RUN)
    label(net, (x, w.y(pin)), 0 if east else 180, pin)


# ---- the top band: expression ----
port_end("io_EXP_TIP_J", "R112.1", east=False)
w.path("EXP_TIP_RC", "R112.2", "C81.1", "R113.1", "R114.1")
w.path("EXP_IN", "R114.2", "U17.3")
w.path("EXP_BUF", "U17.1", (5450, w.y("U17.1")), "R115.1")
w.path("EXP_BUF", (5450, w.y("U17.1")), (5450, 1900), (4600, 1900), (4600, w.y("U17.2")), "U17.2")
w.path("EXPR_TIP", "R115.2", "C83.1")
label("EXPR_TIP", (6350, w.y("C83.1")), 0, "C83.1")
# The ring: its label west of C80, onto C80 and R111.
w.path("io_EXP_RING", "C80.1", "R111.2")
port_end("io_EXP_RING", "C80.1", east=False)
w.path("REF_OUT", "R111.1", "D11.1", "D10.1")
drop("D10.2", Y_VREF, vref, "VREF_A")
# The ring-normal: its label east of R116, onto EXPR_DETECT, R117 hanging from it and the label on a stub rising
# from it.
port_end("io_EXP_RN", "R116.1", east=True)
w.path("EXPR_DETECT", "R116.2", "R117.1")
label("EXPR_DETECT", (w.x("R116.2"), w.y("R116.2") - 200), 90, "R116.2")
for pin in ("C80.2", "R117.2", "D11.2", "C81.2", "R113.2", "C83.2"):
    drop(pin, Y_G1, g1)
# HW_REV, U17's supply and spare units.
drop("U17.8", Y_VREF, vref, "VREF_A")
drop("U17.4", Y_G1, g1)
drop("C82.1", Y_VREF, vref, "VREF_A")
drop("C82.2", Y_G1, g1)
drop("R118.1", Y_VREF, vref, "VREF_A")
w.path("HW_REV", "R118.2", (w.x("R118.2"), w.y("R119.1")), "R119.1", "C84.1")
label("HW_REV", (8500, w.y("C84.1")), 0, "C84.1")
for pin in ("R119.2", "C84.2"):
    drop(pin, Y_G1, g1)
w.path("GND", "U17.5", (8450, w.y("U17.5")), (8450, Y_G1))
g1.append((8450, Y_G1))
w.path("EXP_SPARE", "U17.7", (9450, w.y("U17.7")), (9450, 2850), (8600, 2850), (8600, w.y("U17.6")), "U17.6")
for n, port in enumerate(("SPARE1", "SPARE2", "SPARE3", "SPARE4", "SPARE5", "EXP_I2C_SCL", "EXP_I2C_SDA"), 1):
    label(port, (9700, w.y(f"J21.{n}")), 180, f"J21.{n}")
# U18's gates 2-4: A up to the top band's GND row, OE down to V_MIDI.
for a, oe in (("U18.5", "U18.4"), ("U18.9", "U18.10"), ("U18.12", "U18.13")):
    drop(a, Y_G1, g1)
    drop(oe, Y_VM, vm, "V_MIDI")
w.path("VREF_A", (1000, Y_VREF), *sorted(set(vref)))
w.label("VREF_A", (1000, Y_VREF), 180)
w.path("GND", (800, Y_G1), *sorted(set(g1) | {(X_GJ12, Y_G1)}))
w.label("GND", (800, Y_G1), 180)
w.path("GND", (X_GJ12, Y_G1), (X_GJ12, Y_G2))

# ---- the middle band: MIDI out ----
label("MIDI_UART_TX", (1000, w.y("R120.1")), 180, "R120.1")
w.path("MIDI_TX_BUF", "R120.2", (1700, w.y("R120.2")), "R121.1")
w.path("MIDI_TX_BUF", (1700, w.y("R120.2")), (1700, 4600), (w.x("U18.1"), 4600), "U18.1")
drop("R121.2", Y_VM, vm, "V_MIDI")
w.path("GND", "U18.2", (w.x("U18.2"), Y_G2))
g2.append((w.x("U18.2"), Y_G2))
w.path("MIDI_GATE", "U18.3", (3000, w.y("U18.3")), "Q5.2")
w.path("MIDI_GATE", (3000, w.y("U18.3")), "R122.1")
drop("R122.2", Y_VM, vm, "V_MIDI")
drop("Q5.1", Y_VM, vm, "V_MIDI")
ladder = ("R123", "R124", "R125", "R126")
w.path("MIDI_DRAIN", "Q5.3", (w.x("Q5.3"), w.y("R123.1")), (3800, w.y("R123.1")), "R123.1")
w.path("MIDI_DRAIN", *[(3800, w.y(f"{r}.1")) for r in ladder])
for r in ladder[1:]:
    w.path("MIDI_DRAIN", (3800, w.y(f"{r}.1")), f"{r}.1")
# The ring: the ladder's ring vertical, and from its tap on R124's row (where the bench's J36 R pad stood) east to
# io_MIDI_OUT_RING's label.
ring = sorted({(4400, w.y(f"{r}.2")) for r in ladder}, key=lambda p: p[1])
w.path("io_MIDI_OUT_RING", *ring)
for r in ladder:
    w.path("io_MIDI_OUT_RING", f"{r}.2", (4400, w.y(f"{r}.2")))
label("io_MIDI_OUT_RING", (4400 + LABEL_RUN, w.y("R124.2")), 0, (4400, w.y("R124.2")))
# The tip: R127's top east to io_MIDI_OUT_TIP's label; R127's foot to GND.
port_end("io_MIDI_OUT_TIP", "R127.1", east=True)
drop("R127.2", Y_G2, g2)
# MIDI in: the ring's label west of D12, onto D12 and U19's LED; the tip's label west of R128.
w.path("io_MIDI_IN_RING", "D12.1", "U19.1")
port_end("io_MIDI_IN_RING", "D12.1", east=False)
port_end("io_MIDI_IN_TIP", "R128.1", east=False)
w.path("MIDI_IN_K", "R128.2", "D12.2", (7200, w.y("D12.2")), (7200, w.y("U19.2")), "U19.2")
w.path("MIDI_UART_RX", "U19.4", (8300, w.y("U19.4")), "R129.1")
label("MIDI_UART_RX", (8600, w.y("U19.4")), 0, (8300, w.y("U19.4")))
drop("R129.2", Y_VM, vm, "V_MIDI")
drop("U19.6", Y_VM, vm, "V_MIDI")
drop("U19.5", Y_G2, g2)
drop("U18.14", Y_VM, vm, "V_MIDI")
drop("U18.7", Y_G2, g2)
for c in ("C85", "C86"):
    drop(f"{c}.1", Y_VM, vm, "V_MIDI")
    drop(f"{c}.2", Y_G2, g2)
w.path("V_MIDI", (X_VM_LABEL, Y_VM), *sorted(set(vm)))
w.label("V_MIDI", (X_VM_LABEL, Y_VM), 180)
w.path("GND", *sorted(set(g2) | {(X_GJ23, Y_G2), (X_GJ12, Y_G2)}))
w.path("GND", (X_GJ23, Y_G2), (X_GJ23, Y_G3))

# ---- the bottom band: USB ----
port_end("io_VBUS", "R133.1", east=False)
w.path("USB_VBUS_SENSE", "R133.2", "R134.1", "C88.1")
label("USB_VBUS_SENSE", (5700, w.y("C88.1")), 0, "C88.1")
port_end("io_USB_CC1", "R130.1", east=False)
port_end("io_USB_CC2", "R131.1", east=False)
port_end("io_USB_C_DM", "J20.2", east=False)
port_end("io_USB_C_DP", "J20.4", east=False)
label("USB_DM", (3900, w.y("J20.1")), 0, "J20.1")
label("USB_DP", (3900, w.y("J20.3")), 0, "J20.3")
# The shield: C87 and R132 on its row, its label east of C87.
if w.y("C87.1") != Y_SHIELD or w.y("R132.1") != Y_SHIELD:
    raise SystemExit("02-wire.py: C87's and R132's tops must stand on the shield row, layout.Y_SHIELD")
w.path("io_USB_SHIELD", "R132.1", "C87.1")
port_end("io_USB_SHIELD", "C87.1", east=True)
for pin in ("R134.2", "C88.2", "R130.2", "R131.2", "C87.2", "R132.2"):
    drop(pin, Y_G3, g3)
w.path("GND", (X_GJ23, Y_G3), *sorted(set(g3)))

for lines, at in NOTES:
    w.note(lines, at)
# V_MIDI's PWR_FLAG at its label, standing north (layout.PWR_FLAGS; repair/tools/pwr-flag-homes.ts). `Wiring` writes no
# flag, so it is appended to its op-list here.
ops = json.loads(w.op_list(sys.argv[3], TITLE, title_block, sys.argv[4]))
if PWR_FLAGS != 1:
    raise SystemExit(f"02-wire.py: layout.PWR_FLAGS is {PWR_FLAGS}; this script places exactly one flag, V_MIDI's")
ops["ops"].append({"op": "place_pwr_flag", "at": [X_VM_LABEL, Y_VM], "rotation": 0})
print(json.dumps(ops, indent=1))
