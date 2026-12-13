"""Write op-list 02 for the h7 Seed stack's bus page, on any of the seven boards (`draughting/pages/page.py`, `Wiring`).

Every pad with a one-pin port runs out by one stub to a LOCAL label of its port's name - an odd pad west, an even pad
east - which op-list 04 (`tools/draught/hierarchical-labels.ts`) turns into the block's hierarchical label at the same
place. The nine nets with more than one pin on the page are drawn as wire, as `layout.py` says: GND's run west of J38,
VA_PROTO's and VREF_A's runs east of it, and the six pairs across J39's rows 12-17 as nested loops under J39, each
label on a stub below its loop. The reserved pads take the intent's no-connects. The title is `<board>: bus`; the rest
of the title block is the page's own (`title_block.py` beside this file), so the seven boards' sheets differ only in
their title.

usage: python3 02-wire.py <board> <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out> > 02-wire.json
  <board> is the board's name, as boards/<board>/ names it (h7-seed-stack-seed, ...).
"""
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path.insert(0, str(ROOT / "draughting" / "pages"))
sys.path.insert(0, str(HERE))
import page  # noqa: E402
import title_block  # noqa: E402
from layout import (EAST, FAR_LABEL, LADDER_STUB, LOOP_ROW, LOOP_STEP, PAIR_ROWS, STUB, TITLE, WEST, X_FAR_E,  # noqa: E402
                    X_GND, Y_BOT38, Y_LOOP_17)

if len(sys.argv) != 6:
    raise SystemExit("usage: python3 02-wire.py <board> <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out>")
board = sys.argv[1]
if not board.startswith("h7-seed-stack-") or not (ROOT / "boards" / board / "perfboard.json").is_file():
    raise SystemExit(f"02-wire.py: {board} is not an h7 Seed stack board with a boards/{board}/perfboard.json; "
                     "the title names the board, so it is not guessed")
w = page.Wiring(sys.argv[2], HERE / "intent.json", sys.argv[3])
DRAWN = ("GND", "VA_PROTO", "VREF_A")
PAIRS = {}
for row in PAIR_ROWS:
    odd, even = f"J39.{2 * row - 1}", f"J39.{2 * row}"
    net = w.pin_net.get(odd)
    if net is None or w.pin_net.get(even) != net:
        raise SystemExit(f"02-wire.py: {odd} and {even} are not one net ({net}, {w.pin_net.get(even)}); "
                         "layout.PAIR_ROWS draws each of those rows as one net's loop")
    PAIRS[row] = net

# One-pin ports: each pad out by one stub to its label, odd pads west, even pads east.
for port in sorted(w.port_names):
    if port in DRAWN or port in PAIRS.values():
        continue
    [pin] = [q for q, net in w.pin_net.items() if net == port]
    px, py = w.p(pin)
    west = int(pin.split(".")[1]) % 2 == 1
    end = (px - STUB, py) if west else (px + STUB, py)
    w.path(port, pin, end)
    w.label(port, end, 180 if west else 0)

# GND: the west pads to the run at X_GND, its label west of the run level with the top pad; J38.32 east, under J38,
# and up into the run's foot.
gnd_west = sorted((q for q, net in w.pin_net.items() if net == "GND" and int(q.split(".")[1]) % 2 == 1), key=w.y)
[gnd_east] = [q for q, net in w.pin_net.items() if net == "GND" and int(q.split(".")[1]) % 2 == 0]
for q in gnd_west:
    w.path("GND", q, (X_GND, w.y(q)))
ys = [w.y(q) for q in gnd_west]
for a, b in zip(ys, ys[1:] + [Y_BOT38]):
    w.path("GND", (X_GND, a), (X_GND, b))
w.path("GND", (X_GND, ys[0]), (X_GND - FAR_LABEL, ys[0]))
w.label("GND", (X_GND - FAR_LABEL, ys[0]), 180)
ex, ey = w.p(gnd_east)
w.path("GND", gnd_east, (X_FAR_E, ey), (X_FAR_E, Y_BOT38), (X_GND, Y_BOT38))

# VA_PROTO and VREF_A: both east pads out to a run at X_FAR_E, the label east of it level with the upper pad.
for net in ("VA_PROTO", "VREF_A"):
    upper, lower = sorted((q for q, n in w.pin_net.items() if n == net), key=w.y)
    w.path(net, upper, (X_FAR_E, w.y(upper)))
    w.path(net, lower, (X_FAR_E, w.y(lower)), (X_FAR_E, w.y(upper)))
    w.path(net, (X_FAR_E, w.y(upper)), (X_FAR_E + FAR_LABEL, w.y(upper)))
    w.label(net, (X_FAR_E + FAR_LABEL, w.y(upper)), 0)

# J39's pairs: nested loops under J39, the lowest row innermost; each label on a stub below its loop, in line with
# J39's west pads.
last = max(PAIR_ROWS)
for row, net in PAIRS.items():
    odd, even = f"J39.{2 * row - 1}", f"J39.{2 * row}"
    out = LOOP_STEP * (last + 1 - row)
    bottom = Y_LOOP_17 + LOOP_ROW * (last - row)
    x0, x1 = w.x(odd), w.x(even)
    if x1 - x0 != WEST + EAST:
        raise SystemExit(f"02-wire.py: {odd} and {even} are {x1 - x0} mil apart, not layout's {WEST + EAST}")
    w.path(net, odd, (x0 - out, w.y(odd)), (x0 - out, bottom), (x0, bottom))
    w.path(net, (x0, bottom), (x1 + out, bottom), (x1 + out, w.y(even)), even)
    w.path(net, (x0, bottom), (x0, bottom + LADDER_STUB))
    w.label(net, (x0, bottom + LADDER_STUB), 0)

print(w.op_list(sys.argv[4], f"{board}: {TITLE}", title_block, sys.argv[5]))
