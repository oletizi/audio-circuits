"""Write op-list 02 for the h7 Seed stack's bus page, on any of the seven boards (`draughting/pages/page.py`, `Wiring`).

Every pad with a one-pin port runs out by one stub to a LOCAL label of its port's name - an odd pad west, an even pad
east - which op-list 04 (`tools/draught/hierarchical-labels.ts`) turns into the block's hierarchical label at the same
place. The nine nets with more than one pin on the page are drawn as wire, as `layout.py` says: GND's five vertical runs
down to one trunk under both parts, VA_PROTO's loop under J38, and VREF_A and the six pairs across J39's rows 10-15 as
nested loops over J39, each label on a stub above its loop. The reserved pads take the intent's no-connects. The title
is `<board>: bus`; the rest of the title block is the page's own (`title_block.py` beside this file), so the seven
boards' sheets differ only in their title.

Redrawn 2026-12-17 for the split header (J38 2 x 14, J39 2 x 32; G360, approved at 3915e0b0). Every net's pads are read
from the intent and the ports, never from this file, and each construct refuses when the pads are not where it draws.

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
from layout import (EAST, FAR_LABEL, LOOP_OUT, LOOP_ROW, LOOP_STEP, LOOP_UNDER_38, PAIR_ROWS, STUB, TITLE,  # noqa: E402
                    TOP_STUB, UNDER_STUB, WEST, X_E38, X_E39B, X_G39, X_GND, X_W39B, Y_LOOP_38, Y_LOOP_TOP, Y_TRUNK)

if len(sys.argv) != 6:
    raise SystemExit("usage: python3 02-wire.py <board> <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out>")
board = sys.argv[1]
if not board.startswith("h7-seed-stack-") or not (ROOT / "boards" / board / "perfboard.json").is_file():
    raise SystemExit(f"02-wire.py: {board} is not an h7 Seed stack board with a boards/{board}/perfboard.json; "
                     "the title names the board, so it is not guessed")
w = page.Wiring(sys.argv[2], HERE / "intent.json", sys.argv[3])


def number(q):
    return int(q.split(".")[1])


def pads(net, ref=None):
    return sorted((q for q, n in w.pin_net.items() if n == net and (ref is None or q.startswith(ref + "."))), key=w.y)


def pair(ref, row):
    """The net on both pads of one row of `ref`; refuses a row that is not one net."""
    odd, even = f"{ref}.{2 * row - 1}", f"{ref}.{2 * row}"
    net = w.pin_net.get(odd)
    if net is None or w.pin_net.get(even) != net:
        raise SystemExit(f"02-wire.py: {odd} and {even} are not one net ({net}, {w.pin_net.get(even)}); "
                         "layout.py draws that row as one net's loop")
    if w.x(even) - w.x(odd) != WEST + EAST:
        raise SystemExit(f"02-wire.py: {odd} and {even} are {w.x(even) - w.x(odd)} mil apart, not layout's {WEST + EAST}")
    return odd, even, net


VA = pair("J38", 14)
LOOPS = [pair("J39", row) for row in PAIR_ROWS]
DRAWN = {"GND", VA[2]} | {net for _, _, net in LOOPS}
if len(DRAWN) != len(LOOPS) + 2:
    raise SystemExit(f"02-wire.py: the drawn nets {sorted(DRAWN)} are not {len(LOOPS) + 2} different nets")
multi = {n for n in set(w.pin_net.values()) if sum(1 for v in w.pin_net.values() if v == n) > 1}
if multi != DRAWN:
    raise SystemExit(f"02-wire.py: the nets with more than one pad are {sorted(multi)}, and layout.py draws {sorted(DRAWN)}")

# One-pin ports: each pad out by one stub to its label, odd pads west, even pads east.
for port in sorted(w.port_names):
    if port in DRAWN:
        continue
    [pin] = [q for q, net in w.pin_net.items() if net == port]
    px, py = w.p(pin)
    west = number(pin) % 2 == 1
    end = (px - STUB, py) if west else (px + STUB, py)
    w.path(port, pin, end)
    w.label(port, end, 180 if west else 0)


def run(x, group, foot):
    """GND pads `group` (sorted by y), each out to a vertical run at x, the run continuing down to `foot`."""
    for q in group:
        w.path("GND", q, (x, w.y(q)))
    ys = [w.y(q) for q in group] + [foot]
    for a, b in zip(ys, ys[1:]):
        w.path("GND", (x, a), (x, b))


# GND: the five runs, each pad group read from the intent and held to the side and the place layout.py draws it.
gnd = pads("GND")
groups = {
    X_GND: [q for q in gnd if q.startswith("J38.") and number(q) % 2 == 1],
    X_E38: [q for q in gnd if q.startswith("J38.") and number(q) % 2 == 0],
    X_W39B: [q for q in gnd if q.startswith("J39.") and number(q) % 2 == 1],
    X_E39B: [q for q in gnd if q.startswith("J39.") and number(q) % 2 == 0 and w.y(q) > w.y("J39.50")],
    X_G39: [q for q in gnd if q.startswith("J39.") and number(q) % 2 == 0 and w.y(q) < w.y("J39.20")],
}
if sum(len(g) for g in groups.values()) != len(gnd) or not all(groups.values()):
    raise SystemExit(f"02-wire.py: GND's pads {gnd} do not fall into layout.py's five runs as {groups}")
for x, group in groups.items():
    run(x, group, Y_TRUNK)
taps = sorted(groups)
for a, b in zip(taps, taps[1:]):
    w.path("GND", (a, Y_TRUNK), (b, Y_TRUNK))
top = groups[X_GND][0]
w.path("GND", (X_GND, w.y(top)), (X_GND - FAR_LABEL, w.y(top)))
w.label("GND", (X_GND - FAR_LABEL, w.y(top)), 180)

# VA_PROTO: a loop under J38, its label on a stub below the loop's bottom run, in line with J38's west pads.
odd, even, net = VA
x0, x1 = w.x(odd), w.x(even)
if Y_LOOP_38 <= w.y(odd):
    raise SystemExit(f"02-wire.py: VA_PROTO's bottom run ({Y_LOOP_38}) is not under {odd} ({w.y(odd)})")
w.path(net, odd, (x0 - LOOP_UNDER_38, w.y(odd)), (x0 - LOOP_UNDER_38, Y_LOOP_38), (x0, Y_LOOP_38))
w.path(net, (x0, Y_LOOP_38), (x1 + LOOP_UNDER_38, Y_LOOP_38), (x1 + LOOP_UNDER_38, w.y(even)), even)
w.path(net, (x0, Y_LOOP_38), (x0, Y_LOOP_38 + UNDER_STUB))
w.label(net, (x0, Y_LOOP_38 + UNDER_STUB), 0)

# J39's pairs: nested loops over J39, the uppermost row innermost; each label on a stub above its loop, in line with
# J39's west pads.
for k, (odd, even, net) in enumerate(LOOPS):
    out = LOOP_OUT + LOOP_STEP * k
    top_y = Y_LOOP_TOP - LOOP_ROW * k
    if top_y >= w.y("J39.1"):
        raise SystemExit(f"02-wire.py: {net}'s top run ({top_y}) is not over J39's first row ({w.y('J39.1')})")
    x0, x1 = w.x(odd), w.x(even)
    w.path(net, odd, (x0 - out, w.y(odd)), (x0 - out, top_y), (x0, top_y))
    w.path(net, (x0, top_y), (x1 + out, top_y), (x1 + out, w.y(even)), even)
    w.path(net, (x0, top_y), (x0, top_y - TOP_STUB))
    w.label(net, (x0, top_y - TOP_STUB), 0)

print(w.op_list(sys.argv[4], f"{board}: {TITLE}", title_block, sys.argv[5]))
