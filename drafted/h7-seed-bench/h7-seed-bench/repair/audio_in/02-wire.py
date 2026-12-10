"""Write op-list 02 for the h7-seed-bench audio_in page (`draughting/pages/page.py`, `Wiring`). See layout.py.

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
from layout import (TEST_PADS, X_TP_IN, X_TP_LVL, D_CODEC, D_COMP, D_FB, D_GND, D_INV, D_LOOP, D_LVL, D_VMID, D_WIPER, TITLE, X_AC,  # noqa: E402
                    X_CODEC_LABEL, X_E, X_FX, X_G, X_GND_LABEL, X_INV, X_LOOP_W, X_R15, X_SEED, X_SEED_LABEL,
                    X_SEL, X_SENSE, X_T, X_TAP, X_VA_LABEL, X_VMID_IN, X_VMID_LABEL, Y_GND_S, Y_VA, DY, Y_L)

if len(sys.argv) != 5:
    raise SystemExit("usage: python3 02-wire.py <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out>")
w = page.Wiring(sys.argv[1], HERE / "intent.json", sys.argv[2])


def on_row(pin, y, what):
    if w.y(pin) != y:
        raise SystemExit(f"02-wire: {pin} at {w.p(pin)} is not on {what} ({y})")


# (suffix, main row, R_RF, C_RF, R_PD, C_IN, C1, R1, C_T, R2, U4 +, U4 -, U4 OUT, selector, R_CBIAS, R_LIN,
#  R_LF, trimmer, U5 +, U5 -, U5 OUT, R_S, C_SEED, R_BLEED)
BANDS = (
    ("L", Y_L, "R11", "C9", "R12", "C10", "C11", "R13", "C12", "R14", "U4.3", "U4.2", "U4.1", "J8", "R15", "R16",
     "R17", "RV1", "U5.3", "U5.2", "U5.1", "R18", "C13", "R19"),
    ("R", Y_L + DY, "R20", "C14", "R21", "C15", "C16", "R22", "C17", "R23", "U4.5", "U4.6", "U4.7", "J9", "R24",
     "R25", "R26", "RV2", "U5.5", "U5.6", "U5.7", "R27", "C18", "R28"),
)
gnd_rows = []
for (x, y, r_rf, c_rf, r_pd, c_in, c_1, r_1, c_t, r_2, a_plus, a_minus, a_out, sel, r_cb, r_lin, r_lf, rv,
     b_plus, b_minus, b_out, r_s, c_seed, r_bleed) in BANDS:
    for pin in (f"{r_rf}.1", f"{r_rf}.2", f"{c_rf}.1", f"{r_pd}.1", f"{c_in}.1", f"{c_in}.2", f"{r_1}.1",
                f"{r_1}.2", f"{c_t}.1", f"{r_2}.1", a_plus, f"{sel}.1"):
        on_row(pin, y, f"the {x} main row")
    for pin in (b_out, f"{r_s}.1", f"{r_s}.2", f"{c_seed}.1", f"{c_seed}.2", f"{r_bleed}.1"):
        on_row(pin, y + D_LVL, f"the {x} level row")
    for pin in (f"{r_lin}.1", f"{r_lin}.2", b_minus):
        on_row(pin, y + D_INV, f"the {x} LVL_INV row")
    for pin in (f"{r_lf}.1", f"{r_lf}.2", f"{rv}.1", f"{rv}.3"):
        on_row(pin, y + D_FB, f"the {x} feedback row")
    on_row(f"{c_1}.1", y + D_COMP, f"C11's loop ({x})")
    on_row(f"{sel}.2", w.y(a_out), f"the {x} IN_COMMON row")
    yv, yg = y + D_VMID, y + D_GND
    # The input stage on the main row.
    w.path(f"FX_IN_{x}", f"{r_rf}.1", (X_FX, y))
    w.label(f"FX_IN_{x}", (X_FX, y), 180)
    w.path(f"IN_RF_{x}", f"{r_rf}.2", f"{c_rf}.1", f"{r_pd}.1", f"{c_in}.1")
    w.path(f"IN_AC_{x}", f"{c_in}.2", (X_AC, y), f"{r_1}.1")
    w.path(f"IN_AC_{x}", (X_AC, y), (X_AC, y + D_COMP), f"{c_1}.1")
    w.path(f"IN_T_{x}", f"{r_1}.2", (X_T, y), f"{c_t}.1", f"{r_2}.1", a_plus)
    w.path(f"IN_T_{x}", f"{c_1}.2", (X_T, y + D_COMP), (X_T, y))
    # The follower: OUT east past the tap into the selector's pin 2; the loop under the body into -IN.
    w.path(f"IN_COMMON_{x}", a_out, (X_TAP, w.y(a_out)), f"{sel}.2")
    tp_in, tp_lvl = TEST_PADS[x]
    w.path(f"IN_COMMON_{x}", (X_TP_IN, y + D_LOOP), f"{tp_in}.1")
    w.path(f"IN_COMMON_{x}", (X_TAP, w.y(a_out)), (X_TAP, y + D_LOOP), (X_TP_IN, y + D_LOOP), (X_LOOP_W, y + D_LOOP),
           (X_LOOP_W, w.y(a_minus)), a_minus)
    # The Seed side: pin 1 west, up and east through R_LIN onto the LVL_INV node into U5's -IN.
    w.path(f"SEL_SEED_{x}", f"{sel}.1", (X_SEL, y), (X_SEL, y + D_INV), f"{r_lin}.1")
    w.path(f"LVL_INV_{x}", f"{r_lin}.2", (X_INV, y + D_INV), b_minus)
    # The feedback: the node down to the feedback row, R_LF, the trimmer; the trimmer's far end east to
    # the LVL_SENSE riser, its wiper up and east onto it.
    w.path(f"LVL_INV_{x}", (X_INV, y + D_INV), (X_INV, y + D_FB), f"{r_lf}.1")
    w.path(f"LVL_FB_{x}", f"{r_lf}.2", f"{rv}.1")
    w.path(f"LVL_SENSE_{x}", f"{rv}.3", (X_SENSE, y + D_FB), (X_SENSE, y + D_WIPER), (X_SENSE, y + D_LVL))
    w.path(f"LVL_SENSE_{x}", f"{rv}.2", (w.x(f"{rv}.2"), y + D_WIPER), (X_SENSE, y + D_WIPER))
    # The output: U5's OUT through R_S onto LVL_SENSE, through C_SEED onto SEED_AUDIO_IN_x to its label.
    w.path(f"LVL_OUT_{x}", b_out, (X_TP_LVL, y + D_LVL), f"{r_s}.1")
    w.path(f"LVL_OUT_{x}", (X_TP_LVL, y + D_LVL), f"{tp_lvl}.1")
    w.path(f"LVL_SENSE_{x}", f"{r_s}.2", (X_SENSE, y + D_LVL), f"{c_seed}.1")
    w.path(f"SEED_AUDIO_IN_{x}", f"{c_seed}.2", f"{r_bleed}.1", (X_SEED_LABEL, y + D_LVL))
    w.label(f"SEED_AUDIO_IN_{x}", (X_SEED_LABEL, y + D_LVL), 0)
    # The codec side: pin 3 west, down and east past R_CBIAS's foot to CODEC_IN_x's label.
    w.path(f"CODEC_IN_{x}", f"{sel}.3", (X_SEL, w.y(f"{sel}.3")), (X_SEL, y + D_CODEC), (X_R15, y + D_CODEC),
           (X_CODEC_LABEL, y + D_CODEC))
    w.path(f"CODEC_IN_{x}", (X_R15, y + D_CODEC), f"{r_cb}.1")
    w.label(f"CODEC_IN_{x}", (X_CODEC_LABEL, y + D_CODEC), 0)
    # VMID: R2 rises and R_CBIAS rises to the VMID row, which runs east past the drop into U5's +IN to X_E.
    w.path("VMID_PROTO", f"{r_2}.2", (w.x(f"{r_2}.2"), yv))
    w.path("VMID_PROTO", f"{r_cb}.2", (X_R15, yv))
    w.path("VMID_PROTO", (X_VMID_IN, yv), (X_VMID_IN, w.y(b_plus)), b_plus)
    vmid_row = [(w.x(f"{r_2}.2"), yv), (X_R15, yv), (X_VMID_IN, yv), (X_E, yv)]
    if x == "L":
        w.path("VMID_PROTO", (X_VMID_LABEL, yv), *vmid_row)
        w.label("VMID_PROTO", (X_VMID_LABEL, yv), 180)
    else:
        w.path("VMID_PROTO", *vmid_row)
    # GND drops onto the band's row.
    drops = (f"{c_rf}.2", f"{r_pd}.2", f"{c_t}.2", f"{r_bleed}.2")
    for pin in drops:
        w.path("GND", pin, (w.x(pin), yg))
    gnd_rows.append((yg, [(w.x(p), yg) for p in drops]))

# The VMID vertical joins the two bands' rows.
w.path("VMID_PROTO", (X_E, Y_L + D_VMID), (X_E, Y_L + DY + D_VMID))

# The supply: VA_PROTO from its label east past both supply units and C19 to C22; each down to GND.
supply = ["U4.8", "U5.8", "C19.1", "C20.1", "C21.1", "C22.1"]
for pin in ("U4.8", "U5.8"):
    on_row(pin, Y_VA, "the VA_PROTO row")
w.path("VA_PROTO", (X_VA_LABEL, Y_VA), "U4.8", "U5.8", *[(w.x(p), Y_VA) for p in supply[2:]])
w.label("VA_PROTO", (X_VA_LABEL, Y_VA), 180)
for pin in supply[2:]:
    w.path("VA_PROTO", (w.x(pin), Y_VA), pin)
s_drops = ["U4.4", "U5.4", "C19.2", "C20.2", "C21.2", "C22.2"]
for pin in s_drops[2:]:
    w.path("GND", pin, (w.x(pin), Y_GND_S))
for pin in s_drops[:2]:
    on_row(pin, Y_GND_S, "the supply's GND row")

# GND: the left band's row from its label east to X_G; the right band's row from its first drop east
# to X_G; the supply's row from U4's V- east to X_G; X_G down from the left band's row to the supply's.
(yg_l, row_l), (yg_r, row_r) = gnd_rows
w.path("GND", (X_GND_LABEL, yg_l), *row_l, (X_G, yg_l), (X_G, yg_r), (X_G, Y_GND_S))
w.label("GND", (X_GND_LABEL, yg_l), 180)
w.path("GND", *row_r, (X_G, yg_r))
w.path("GND", "U4.4", "U5.4", *[(w.x(p), Y_GND_S) for p in s_drops[2:]], (X_G, Y_GND_S))
print(w.op_list(sys.argv[3], TITLE, title_block, sys.argv[4]))
