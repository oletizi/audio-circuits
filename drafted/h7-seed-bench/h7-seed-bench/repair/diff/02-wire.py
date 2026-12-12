"""Write op-list 02 for the h7-seed-bench diff page (`draughting/pages/page.py`, `Wiring`). See layout.py.

The h7 pedal's out page's difference-amplifier wiring for the two bands (references mapped), the
output ending at CODEC_OUT_x's label, the two VMID rows joined into VMID_PROTO, and the supply unit
on its own rows. Each label is LOCAL here; op-list 04 makes it the block's hierarchical label. Every
segment ends at the next tap, since a wire end inside another segment is refused.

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
from layout import (DY, TEST_PADS, TITLE, X_INV, X_LABEL_OUT, X_LABEL_SUP, X_LABEL_VMID, X_LABEL_VOUT,  # noqa: E402
                    X_OA, X_TP, X_VMID_E, Y_FO, Y_FO2, Y_GND, Y_INV, Y_NI, Y_OUT, Y_VM)

if len(sys.argv) != 5:
    raise SystemExit("usage: python3 02-wire.py <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out>")
w = page.Wiring(sys.argv[1], HERE / "intent.json", sys.argv[2])


def on_row(pin, y, what):
    if w.y(pin) != y:
        raise SystemExit(f"02-wire: {pin} at {w.p(pin)} is not on {what} ({y})")


# (suffix, band offset, C_A+, C_A-, R_D1, R_D2, R_FO, C_FO, R_GO, C_GO, +IN, -IN, OUT)
BANDS = (
    ("L", 0, "C62", "C63", "R75", "R76", "R77", "C64", "R78", "C65", "U16.3", "U16.2", "U16.1"),
    ("R", DY, "C66", "C67", "R79", "R80", "R81", "C68", "R82", "C69", "U16.5", "U16.6", "U16.7"),
)
for x, dy, c_ap, c_am, r_d1, r_d2, r_fo, c_fo, r_go, c_go, plus, minus, out in BANDS:
    yvm, yni, yout, yinv, yfo, yfo2 = (v + dy for v in (Y_VM, Y_NI, Y_OUT, Y_INV, Y_FO, Y_FO2))
    for pin in (f"{c_am}.1", f"{c_am}.2", f"{r_d2}.1", f"{r_d2}.2", f"{r_go}.1", f"{c_go}.1", plus):
        on_row(pin, yni, f"the OUT_NI_{x} row")
    for pin in (f"{c_ap}.1", f"{c_ap}.2", f"{r_d1}.1", f"{r_d1}.2", minus):
        on_row(pin, yinv, f"the OUT_INV_{x} row")
    on_row(out, yout, f"the {x} output row")
    on_row(f"{r_fo}.1", yfo, "R_FO's loop")
    on_row(f"{c_fo}.1", yfo2, "C_FO's loop")
    # The upper leg: VOUTx-'s label, C_A-, R_D2, past R_GO and C_GO into +IN.
    w.path(f"VOUT{x}-", f"{c_am}.1", (X_LABEL_VOUT, yni))
    w.label(f"VOUT{x}-", (X_LABEL_VOUT, yni), 180)
    w.path(f"OUT_AM_{x}", f"{c_am}.2", f"{r_d2}.1")
    w.path(f"OUT_NI_{x}", f"{r_d2}.2", f"{r_go}.1", f"{c_go}.1", plus)
    # The lower leg: VOUTx+'s label, C_A+, R_D1, the node into -IN.
    w.path(f"VOUT{x}+", f"{c_ap}.1", (X_LABEL_VOUT, yinv))
    w.label(f"VOUT{x}+", (X_LABEL_VOUT, yinv), 180)
    w.path(f"OUT_AP_{x}", f"{c_ap}.2", f"{r_d1}.1")
    w.path(f"OUT_INV_{x}", f"{r_d1}.2", (X_INV, yinv), minus)
    # The feedback: from the node down past R_FO's loop to C_FO's; east through each to the OUT tap.
    w.path(f"OUT_INV_{x}", (X_INV, yinv), (X_INV, yfo), (X_INV, yfo2), f"{c_fo}.1")
    w.path(f"OUT_INV_{x}", (X_INV, yfo), f"{r_fo}.1")
    # CODEC_OUT_x: OUT east past the tap to its label; the tap down to the two loops.
    w.path(f"CODEC_OUT_{x}", out, (X_OA, yout), (X_TP, yout), (X_LABEL_OUT, yout))
    w.path(f"CODEC_OUT_{x}", (X_TP, yout), f"{TEST_PADS[x]}.1")
    w.label(f"CODEC_OUT_{x}", (X_LABEL_OUT, yout), 0)
    w.path(f"CODEC_OUT_{x}", (X_OA, yout), (X_OA, yfo), (X_OA, yfo2), f"{c_fo}.2")
    w.path(f"CODEC_OUT_{x}", f"{r_fo}.2", (X_OA, yfo))
    # R_GO and C_GO up to the band's VMID row.
    w.path("VMID_PROTO", f"{r_go}.2", (w.x(f"{r_go}.2"), yvm))
    w.path("VMID_PROTO", f"{c_go}.2", (w.x(f"{c_go}.2"), yvm))

# VMID_PROTO: the upper row from its label east past R_GO and C_GO to the vertical, down to the lower
# row, which runs west to the lower band's C_GO and R_GO.
(_, _, _, _, _, _, _, _, r_go_l, c_go_l, _, _, _), (_, _, _, _, _, _, _, _, r_go_r, c_go_r, _, _, _) = BANDS
y_up, y_lo = Y_VM, Y_VM + DY
w.path("VMID_PROTO", (X_LABEL_VMID, y_up), (w.x(f"{r_go_l}.2"), y_up), (w.x(f"{c_go_l}.2"), y_up), (X_VMID_E, y_up),
       (X_VMID_E, y_lo), (w.x(f"{c_go_r}.2"), y_lo), (w.x(f"{r_go_r}.2"), y_lo))
w.label("VMID_PROTO", (X_LABEL_VMID, y_up), 180)

# VA_PROTO and GND: the supply unit's V+ east past C70 and C71 to VA_PROTO's label; V- east past their
# feet to GND's label.
on_row("U16.8", Y_NI, "the VA_PROTO row")
on_row("U16.4", Y_GND, "the GND row")
w.path("VA_PROTO", "U16.8", (w.x("C70.1"), Y_NI), (w.x("C71.1"), Y_NI), (X_LABEL_SUP, Y_NI))
w.label("VA_PROTO", (X_LABEL_SUP, Y_NI), 0)
for pin in ("C70.1", "C71.1"):
    w.path("VA_PROTO", (w.x(pin), Y_NI), pin)
w.path("GND", "U16.4", (w.x("C70.2"), Y_GND), (w.x("C71.2"), Y_GND), (X_LABEL_SUP, Y_GND))
w.label("GND", (X_LABEL_SUP, Y_GND), 0)
for pin in ("C70.2", "C71.2"):
    w.path("GND", pin, (w.x(pin), Y_GND))
print(w.op_list(sys.argv[3], TITLE, title_block, sys.argv[4]))
