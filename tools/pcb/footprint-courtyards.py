"""Print every footprint's courtyard outline on a board, as JSON {ref: {"side": "F"|"B", "rings": [[[x, y], ...], ...]}}.

Read with KiCad's own pcbnew, so a courtyard is the one DRC sees, on the footprint's own side, after its pose and any
flip. A footprint with no courtyard on its side prints an empty `rings` list; the caller says so rather than this
script inventing an outline. The box view (`./box-view.ts`) draws these.

Usage: python3 footprint-courtyards.py <board.kicad_pcb>
"""
import json
import sys

import pcbnew

if len(sys.argv) != 2:
    raise SystemExit("usage: footprint-courtyards.py <board.kicad_pcb>")
board = pcbnew.LoadBoard(sys.argv[1])
out = {}
for fp in board.GetFootprints():
    side = "B" if fp.IsFlipped() else "F"
    poly = fp.GetCourtyard(pcbnew.B_CrtYd if side == "B" else pcbnew.F_CrtYd)
    rings = []
    for i in range(poly.OutlineCount()):
        chain = poly.Outline(i)
        rings.append([[pcbnew.ToMM(chain.CPoint(k).x), pcbnew.ToMM(chain.CPoint(k).y)] for k in range(chain.PointCount())])
    out[fp.GetReference()] = {"side": side, "rings": rings}
json.dump(out, sys.stdout)
