# Ported from drafted/h7-platform/h7-pedal/repair/codec_sup/ by repair/tools/port_pedal_block.py: every
# reference on this block rewritten to its h7-seed-bench designator; a reference in a comment to a
# part on another page is the PEDAL's, not this board's.
"""Write op-list 02 for the h7-pedal codec_sup page (`draughting/pages/page.py`, `Wiring`). See layout.py for the plan.

Each label is LOCAL here; op-list 04 makes it the block's hierarchical label. U9's pin 4 (NC) carries
the intent's no-connect. Every segment ends at the next tap, since a wire end inside another segment
is refused.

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
from layout import (TITLE, X_TP, X_CLAMP_A, X_CLAMP_K, X_EN, X_LABEL_E, X_LABEL_W, X_GATE_TIE,  # noqa: E402
                    X_XO_LABEL, Y_CLAMP, Y_GATE, Y_GND, Y_RAIL, Y_RST)

if len(sys.argv) != 5:
    raise SystemExit("usage: python3 02-wire.py <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out>")
w = page.Wiring(sys.argv[1], HERE / "intent.json", sys.argv[2])


def on_row(pin, y, what):
    if w.y(pin) != y:
        raise SystemExit(f"02-wire: {pin} at {w.p(pin)} is not on {what} ({y})")


for pin in ("C42.1", "U9.1", "U9.5", "C43.1", "R53.1", "C44.1", "U10.4", "C45.1", "U11.3", "R54.2"):
    on_row(pin, Y_RAIL, "the rail row")
for pin in ("U10.1", "U10.3", "U11.2", "R54.1", "Q2.3"):
    on_row(pin, Y_RST, "the XO_OUT and CODEC_RST_N row")
for pin in ("D7.1", "D7.2"):
    on_row(pin, Y_CLAMP, "D7's row")
on_row("Q2.1", Y_GATE, "Q2's gate row")

# 5V_A_CODEC: from its label east past C42, D7's cathode tap and EN's tap into U9's IN; EN up to the
# row; D7's cathode up from its tap.
w.path("5V_A_CODEC", (X_LABEL_W, Y_RAIL), "C42.1", (X_CLAMP_K, Y_RAIL), (X_EN, Y_RAIL), "U9.1")
w.label("5V_A_CODEC", (X_LABEL_W, Y_RAIL), 180)
w.path("5V_A_CODEC", "U9.3", (X_EN, w.y("U9.3")), (X_EN, Y_RAIL))
w.path("5V_A_CODEC", (X_CLAMP_K, Y_RAIL), (X_CLAMP_K, Y_CLAMP), "D7.1")

# 3V3_CODEC: the rail from U9's OUT east past every load to its label; D7's anode down to it, U10's ST
# up to it from the west.
rail = ["U9.5", (X_CLAMP_A, Y_RAIL), "C43.1", "R53.1", "C44.1", (w.x("U10.1"), Y_RAIL), "U10.4", "C45.1", "U11.3",
        "R54.2", (X_TP, Y_RAIL), (X_LABEL_E, Y_RAIL)]
w.path("3V3_CODEC", *rail)
w.label("3V3_CODEC", (X_LABEL_E, Y_RAIL), 0)
w.path("3V3_CODEC", (X_TP, Y_RAIL), "TP24.1")
w.path("3V3_CODEC", "D7.2", (X_CLAMP_A, Y_CLAMP), (X_CLAMP_A, Y_RAIL))
w.path("3V3_CODEC", "U10.1", (w.x("U10.1"), Y_RAIL))

# XO_OUT: U10's OUT east to its label.
w.path("XO_OUT", "U10.3", (X_XO_LABEL, Y_RST))
w.label("XO_OUT", (X_XO_LABEL, Y_RST), 0)

# CODEC_RST_N: U11's RESET east past R54 and Q2's drain to its label.
w.path("CODEC_RST_N", "U11.2", "R54.1", "Q2.3", (X_LABEL_E, Y_RST))
w.label("CODEC_RST_N", (X_LABEL_E, Y_RST), 0)

# Q2's gate is tied to GND inside the block on this board (CR-SEED-PF-TRIP as amended in CR-SEED-BOARD,
# docs/h7-seed-bench/decisions.md): it runs west to X_GATE_TIE, where the pedal's PF_TRIP label
# stood, and down to the GND row.
w.path("GND", "Q2.1", (X_GATE_TIE, Y_GATE), (X_GATE_TIE, Y_GND))

# GND: each drop down to the row, which runs from GND's label east to Q2's source, taking the gate tie.
drops = ("C42.2", "U9.2", "C43.2", "R53.2", "C44.2", "U10.2", "C45.2", "U11.1", "Q2.2")
for pin in drops:
    w.path("GND", pin, (w.x(pin), Y_GND))
w.path("GND", (X_LABEL_W, Y_GND), *sorted({(w.x(p), Y_GND) for p in drops} | {(X_GATE_TIE, Y_GND)}))
w.label("GND", (X_LABEL_W, Y_GND), 180)
print(w.op_list(sys.argv[3], TITLE, title_block, sys.argv[4]))
