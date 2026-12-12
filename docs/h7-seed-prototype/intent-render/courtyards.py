"""Print the courtyard outlines of the named footprints on a board, as JSON {ref: {"side": "F"|"B", "rings": [[[x, y]...]]}}.
Read with pcbnew (KiCad's own courtyard, as DRC sees it). Usage: python3 courtyards.py <board.kicad_pcb> <ref>..."""
import json
import sys

import pcbnew

board = pcbnew.LoadBoard(sys.argv[1])
want = set(sys.argv[2:])
out = {}
for fp in board.GetFootprints():
    ref = fp.GetReference()
    if ref not in want:
        continue
    side = "B" if fp.IsFlipped() else "F"
    poly = fp.GetCourtyard(pcbnew.B_CrtYd if side == "B" else pcbnew.F_CrtYd)
    rings = []
    for i in range(poly.OutlineCount()):
        chain = poly.Outline(i)
        rings.append([[pcbnew.ToMM(chain.CPoint(k).x), pcbnew.ToMM(chain.CPoint(k).y)] for k in range(chain.PointCount())])
    out[ref] = {"side": side, "rings": rings}
missing = sorted(want - set(out))
if missing:
    raise SystemExit("not on the board: " + ", ".join(missing))
json.dump(out, sys.stdout)
