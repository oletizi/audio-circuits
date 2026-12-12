"""Write op-list 02 for the h7-seed-bench audio_out page (`draughting/pages/page.py`, `Wiring`). See layout.py.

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
from layout import (D_TP_SO, TEST_PADS, X_TP_OA, X_TP_SO, D_CODEC, D_COM, D_FB, D_GND, D_OUT, D_R33, D_VBIAS, D_VMID, D_WIPER, DY, TITLE,  # noqa: E402
                    X_CODEC, X_CODEC_LABEL, X_FX_LABEL, X_G, X_GND_LABEL, X_HDR, X_INV, X_LOOP_W, X_OCOM,
                    X_R33, X_SEED, X_SO, X_TAP, X_VA_LABEL, X_VB, X_VM, X_VMID_IN, X_VMID_LABEL, Y_GND_S, Y_L,
                    Y_VA)

if len(sys.argv) != 5:
    raise SystemExit("usage: python3 02-wire.py <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out>")
w = page.Wiring(sys.argv[1], HERE / "intent.json", sys.argv[2])


def on_row(pin, y, what):
    if w.y(pin) != y:
        raise SystemExit(f"02-wire: {pin} at {w.p(pin)} is not on {what} ({y})")


# (suffix, level row, R_SO_BLEED, C_SO, R_OLIN, R_OLF, trimmer, U6 +, U6 -, U6 OUT, selector, R_COBIAS,
#  R_OBIAS, C_OIN, R_OCBIAS, U7 +, U7 -, U7 OUT, R_S, C_O, C_DC, R_B)
BANDS = (
    ("L", Y_L, "R29", "C23", "R30", "R31", "RV3", "U6.3", "U6.2", "U6.1", "J10", "R32", "R33", "C24", "R34",
     "U7.3", "U7.2", "U7.1", "R35", "C25", "C26", "R36"),
    ("R", Y_L + DY, "R37", "C27", "R38", "R39", "RV4", "U6.5", "U6.6", "U6.7", "J11", "R40", "R41", "C28", "R42",
     "U7.5", "U7.6", "U7.7", "R43", "C29", "C30", "R44"),
)
rows = []
for (x, y, r_bl, c_so, r_olin, r_olf, rv, a_plus, a_minus, a_out, sel, r_cob, r_ob, c_oin, r_ocb, b_plus,
     b_minus, b_out, r_s, c_o, c_dc, r_b) in BANDS:
    yc, yv, yb, yg = y + D_COM, y + D_VMID, y + D_VBIAS, y + D_GND
    for pin in (f"{c_so}.1", f"{c_so}.2", f"{r_olin}.1", f"{r_olin}.2", f"{r_bl}.1", a_minus):
        on_row(pin, y, f"the {x} level row")
    for pin in (f"{r_olf}.1", f"{r_olf}.2", f"{rv}.1", f"{rv}.3"):
        on_row(pin, y + D_FB, f"the {x} feedback row")
    for pin in (f"{c_oin}.1", f"{c_oin}.2", f"{r_ocb}.1", b_plus):
        on_row(pin, yc, f"the {x} common row")
    for pin in (b_out, f"{r_s}.1", f"{r_s}.2", f"{c_o}.1", f"{c_dc}.1", f"{c_dc}.2", f"{r_b}.1"):
        on_row(pin, yc + 100, f"the {x} output row")
    on_row(f"{r_ocb}.2", yb, f"the {x} VBIAS row")
    on_row(a_out, y + D_OUT, f"U6's OUT ({x})")
    # The level stage.
    w.path(f"SEED_AUDIO_OUT_{x}", (X_SEED, y), f"{r_bl}.1", f"{c_so}.1")
    w.label(f"SEED_AUDIO_OUT_{x}", (X_SEED, y), 180)
    w.path(f"OLVL_IN_{x}", f"{c_so}.2", f"{r_olin}.1")
    w.path(f"OLVL_INV_{x}", f"{r_olin}.2", (X_INV, y), a_minus)
    w.path(f"OLVL_INV_{x}", (X_INV, y), (X_INV, y + D_FB), f"{r_olf}.1")
    w.path(f"OLVL_FB_{x}", f"{r_olf}.2", f"{rv}.1")
    # SEL_OUT_SEED_x: U6's OUT east past the riser and up into pin 1; the trimmer's far end and wiper
    # onto the riser.
    w.path(f"SEL_OUT_SEED_{x}", a_out, (X_SO, y + D_OUT), (w.x(f"{sel}.1"), y + D_OUT), f"{sel}.1")
    tp_so, tp_oa = TEST_PADS[x]
    w.path(f"SEL_OUT_SEED_{x}", f"{rv}.3", (X_SO, y + D_FB), (X_SO, y + D_WIPER), (X_SO, y + D_TP_SO),
           (X_SO, y + D_OUT))
    w.path(f"SEL_OUT_SEED_{x}", (X_SO, y + D_TP_SO), f"{tp_so}.1")
    w.path(f"SEL_OUT_SEED_{x}", f"{rv}.2", (w.x(f"{rv}.2"), y + D_WIPER), (X_SO, y + D_WIPER))
    # CODEC_OUT_x: pin 3 down and east past R32's foot to its label.
    w.path(f"CODEC_OUT_{x}", f"{sel}.3", (w.x(f"{sel}.3"), y + D_CODEC), (X_CODEC, y + D_CODEC),
           (X_CODEC_LABEL, y + D_CODEC))
    w.path(f"CODEC_OUT_{x}", (X_CODEC, y + D_CODEC), f"{r_cob}.1")
    w.label(f"CODEC_OUT_{x}", (X_CODEC_LABEL, y + D_CODEC), 0)
    # OUT_COMMON_x: pin 2 straight down past R33's tap to the common row, east into C24.
    w.path(f"OUT_COMMON_{x}", f"{sel}.2", (X_HDR, y + D_R33), (X_HDR, yc), f"{c_oin}.1")
    w.path(f"OUT_COMMON_{x}", (X_HDR, y + D_R33), f"{r_ob}.1")
    # OCOM_IN_x: C24 east past R34's foot into U7's +IN.
    w.path(f"OCOM_IN_{x}", f"{c_oin}.2", f"{r_ocb}.1", b_plus)
    # OUT_OA_x: U7's OUT east past the tap into R35; the loop under the body into -IN.
    w.path(f"OUT_OA_{x}", b_out, (X_TAP, yc + 100), (X_TP_OA, yc + 100), f"{r_s}.1")
    w.path(f"OUT_OA_{x}", (X_TP_OA, yc + 100), f"{tp_oa}.1")
    w.path(f"OUT_OA_{x}", (X_TAP, yc + 100), (X_TAP, yc + 400), (X_LOOP_W, yc + 400), (X_LOOP_W, w.y(b_minus)),
           b_minus)
    w.path(f"OUT_S_{x}", f"{r_s}.2", f"{c_o}.1", f"{c_dc}.1")
    w.path(f"FX_OUT_{x}", f"{c_dc}.2", f"{r_b}.1", (X_FX_LABEL, yc + 100))
    w.label(f"FX_OUT_{x}", (X_FX_LABEL, yc + 100), 0)
    # VMID: U6's +IN, R32's top and R33's far end to the band's VMID row, east to X_VM.
    w.path("VMID_PROTO", (X_VMID_IN, yv), (X_VMID_IN, w.y(a_plus)), a_plus)
    w.path("VMID_PROTO", f"{r_cob}.2", (X_CODEC, yv))
    w.path("VMID_PROTO", f"{r_ob}.2", (X_R33, y + D_R33), (X_R33, yv))
    vmid = [(X_VMID_IN, yv), (X_CODEC, yv), (X_R33, yv), (X_VM, yv)]
    if x == "L":
        w.path("VMID_PROTO", (X_VMID_LABEL, yv), *vmid)
        w.label("VMID_PROTO", (X_VMID_LABEL, yv), 180)
    else:
        w.path("VMID_PROTO", *vmid)
    # GND drops onto the band's row.
    for pin in (f"{r_bl}.2", f"{c_o}.2", f"{r_b}.2"):
        w.path("GND", pin, (w.x(pin), yg))
    rows.append((x, yb, yg, [(w.x(p), yg) for p in (f"{r_bl}.2", f"{c_o}.2", f"{r_b}.2")], r_ocb))

(_, yb_l, yg_l, gnd_l, r_ocb_l), (_, yb_r, yg_r, gnd_r, r_ocb_r) = rows
# VBIAS_OUT: each band's row from R34's (R42's) top east to X_VB; the right band's past R46 and C35 and
# R45's top; X_VB joins the two rows.
w.path("VBIAS_OUT", f"{r_ocb_l}.2", (X_VB, yb_l), (X_VB, yb_r))
w.path("VBIAS_OUT", f"{r_ocb_r}.2", "R46.1", "C35.1", (w.x("R45.2"), yb_r), (X_VB, yb_r))
w.path("VBIAS_OUT", "R45.2", (w.x("R45.2"), yb_r))
for pin in ("R46.2", "C35.2"):
    w.path("GND", pin, (w.x(pin), yg_r))
# The VMID vertical joins the two bands' rows.
w.path("VMID_PROTO", (X_VM, Y_L + D_VMID), (X_VM, Y_L + DY + D_VMID))

# The supply: VA_PROTO from its label east past both supply units and C31 to C34 to R45's foot; GND
# under them east to X_G.
caps = ["C31", "C32", "C33", "C34"]
for pin in ("U6.8", "U7.8", "R45.1"):
    on_row(pin, Y_VA, "the VA_PROTO row")
for pin in ("U6.4", "U7.4"):
    on_row(pin, Y_GND_S, "the supply's GND row")
w.path("VA_PROTO", (X_VA_LABEL, Y_VA), "U6.8", "U7.8", *[(w.x(f"{c}.1"), Y_VA) for c in caps], "R45.1")
w.label("VA_PROTO", (X_VA_LABEL, Y_VA), 180)
for c in caps:
    w.path("VA_PROTO", (w.x(f"{c}.1"), Y_VA), f"{c}.1")
    w.path("GND", f"{c}.2", (w.x(f"{c}.2"), Y_GND_S))

# GND: the left band's row from its label east to X_G; the right band's row (taking R46 and C35) east
# to X_G; the supply's row east to X_G; X_G down from the left band's row to the supply's.
w.path("GND", (X_GND_LABEL, yg_l), *gnd_l, (X_G, yg_l), (X_G, yg_r), (X_G, Y_GND_S))
w.label("GND", (X_GND_LABEL, yg_l), 180)
w.path("GND", *gnd_r, (w.x("R46.2"), yg_r), (w.x("C35.2"), yg_r), (X_G, yg_r))
w.path("GND", "U6.4", "U7.4", *[(w.x(f"{c}.2"), Y_GND_S) for c in caps], (X_G, Y_GND_S))
print(w.op_list(sys.argv[3], TITLE, title_block, sys.argv[4]))
