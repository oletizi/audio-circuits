"""Write op-list 02 for the h7-seed-stack-controls connectors page (`draughting/pages/page.py`, `Wiring`). See layout.py.

Laid out fresh (h7 Seed stack plan 2, Task 8). Each label is LOCAL here; op-list 04 makes it the block's hierarchical
label. Every segment ends at the next tap, since a wire end inside another segment is refused.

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
from layout import (COLUMN_A, COLUMN_B, GND_JOG, GND_RISE, TITLE, X_BUS_A, X_BUS_B, X_GND_LABEL, X_LABEL_A,  # noqa: E402
                    X_LABEL_B, X_LABEL_C, X_LINK, Y_GND)

if len(sys.argv) != 5:
    raise SystemExit("usage: python3 02-wire.py <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out>")
w = page.Wiring(sys.argv[1], HERE / "intent.json", sys.argv[2])


def port_end(net, pin, x_label):
    """A port reaching `pin`: a wire east along the pin's row to its label at `x_label`, pointing east."""
    w.path(net, pin, (x_label, w.y(pin)))
    w.label(net, (x_label, w.y(pin)), 0)


def sleeve(pin, x_bus, taps):
    """A GND pin, the top pin of its part: east GND_JOG, up GND_RISE, west to the column's bus; the bus tap noted."""
    x, y = w.p(pin)
    top = (x + GND_JOG, y - GND_RISE)
    w.path("GND", pin, (x + GND_JOG, y), top, (x_bus, top[1]))
    taps.append(top[1])


# Column A: the audio jacks. J5's tip-normal down the link to J4's tip, which runs on to bypass_IN_TIP_L's label.
bus_a = []
for ref, _ in COLUMN_A:
    sleeve(f"{ref}.S", X_BUS_A, bus_a)
port_end("bypass_IN_TIP_R", "J5.T", X_LABEL_A)
port_end("bypass_OUT_JACK_L", "J6.T", X_LABEL_A)
port_end("bypass_OUT_JACK_R", "J7.T", X_LABEL_A)
y_tn, y_tl = w.y("J5.TN"), w.y("J4.T")
w.path("bypass_IN_TIP_L", "J5.TN", (X_LINK, y_tn), (X_LINK, y_tl))
w.path("bypass_IN_TIP_L", "J4.T", (X_LINK, y_tl))
w.path("bypass_IN_TIP_L", (X_LINK, y_tl), (X_LABEL_A, y_tl))
w.label("bypass_IN_TIP_L", (X_LABEL_A, y_tl), 0)

# Column B: the expression jack, MIDI OUT, MIDI IN (no sleeve: its S is on no net) and the DC jack.
bus_b = []
for ref, pin in (("J16", "S"), ("J17", "S"), ("J3", "1")):
    sleeve(f"{ref}.{pin}", X_BUS_B, bus_b)
port_end("io_EXP_RING", "J16.R", X_LABEL_B)
port_end("io_EXP_RN", "J16.RN", X_LABEL_B)
port_end("io_EXP_TIP_J", "J16.T", X_LABEL_B)
port_end("io_MIDI_OUT_RING", "J17.R", X_LABEL_B)
port_end("io_MIDI_OUT_TIP", "J17.T", X_LABEL_B)
port_end("io_MIDI_IN_RING", "J18.R", X_LABEL_B)
port_end("io_MIDI_IN_TIP", "J18.T", X_LABEL_B)
port_end("power_VIN_JACK", "J3.2", X_LABEL_B)

# Column C: J19. The D- pair and the D+ pair each joined end to end, their labels from B7 and A6, one above the other.
port_end("io_VBUS", "J19.A4", X_LABEL_C)
port_end("io_USB_CC1", "J19.A5", X_LABEL_C)
port_end("io_USB_CC2", "J19.B5", X_LABEL_C)
w.path("io_USB_C_DM", "J19.A7", "J19.B7")
port_end("io_USB_C_DM", "J19.B7", X_LABEL_C)
w.path("io_USB_C_DP", "J19.A6", "J19.B6")
port_end("io_USB_C_DP", "J19.A6", X_LABEL_C)
xs, ys = w.p("J19.SH")
w.path("io_USB_SHIELD", "J19.SH", (xs, ys + 100), (xs - 200, ys + 100))
w.label("io_USB_SHIELD", (xs - 200, ys + 100), 180)

# GND: each column's bus from its top tap down to the bottom row; J19's GND pins down to it; the label at the west end.
for x_bus, taps in ((X_BUS_A, bus_a), (X_BUS_B, bus_b)):
    w.path("GND", *[(x_bus, y) for y in sorted(taps)], (x_bus, Y_GND))
x_g = w.x("J19.A1")
w.path("GND", "J19.A1", (x_g, Y_GND))
w.path("GND", (X_GND_LABEL, Y_GND), (X_BUS_A, Y_GND), (X_BUS_B, Y_GND), (x_g, Y_GND))
w.label("GND", (X_GND_LABEL, Y_GND), 180)

print(w.op_list(sys.argv[3], TITLE, title_block, sys.argv[4]))
