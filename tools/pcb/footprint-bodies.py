"""Print every footprint on a board as the layout checks read it, as JSON.

{"footprints": [{"ref", "fpid", "side": "F"|"B", "x", "y", "rotation", "locked", "boardOnly",
                 "courtyard": [[[x, y], ...], ...],
                 "pads": [{"number", "net", "x", "y", "through", "island"}]}]}

Read with KiCad's own pcbnew, so a courtyard is the one DRC sees (on the footprint's own side, after its pose and any
flip) and a pad's copper connection is KiCad's connectivity, zones included as the file holds their fills.

`through` is true for a plated or unplated through-hole pad (its lead or hole passes both faces). `island` numbers the
copper-connected group the pad belongs to: two pads share an island exactly when KiCad's connectivity joins them through
tracks, vias, zones or other pads. A pad on no net gets its own island. A footprint with no courtyard on its side prints
an empty `courtyard`; the caller refuses it rather than this script inventing an outline.

Usage: python3 footprint-bodies.py <board.kicad_pcb>
"""
import json
import sys

import pcbnew

if len(sys.argv) != 2:
    raise SystemExit("usage: footprint-bodies.py <board.kicad_pcb>")
board = pcbnew.LoadBoard(sys.argv[1])
board.BuildConnectivity()
conn = board.GetConnectivity()

pads = []
index = {}
for fp in board.GetFootprints():
    for pad in fp.Pads():
        index[pad.m_Uuid.AsString()] = len(pads)
        pads.append(pad)

parent = list(range(len(pads)))


def find(i):
    while parent[i] != i:
        parent[i] = parent[parent[i]]
        i = parent[i]
    return i


for i, pad in enumerate(pads):
    if pad.GetNetCode() <= 0:
        continue
    for item in conn.GetConnectedItems(pad):
        if item.GetClass() != "PAD":
            continue
        j = index.get(item.m_Uuid.AsString())
        if j is not None:
            parent[find(i)] = find(j)

THROUGH = (pcbnew.PAD_ATTRIB_PTH, pcbnew.PAD_ATTRIB_NPTH)
out = []
for fp in board.GetFootprints():
    side = "B" if fp.IsFlipped() else "F"
    poly = fp.GetCourtyard(pcbnew.B_CrtYd if side == "B" else pcbnew.F_CrtYd)
    rings = []
    for i in range(poly.OutlineCount()):
        chain = poly.Outline(i)
        rings.append([[pcbnew.ToMM(chain.CPoint(k).x), pcbnew.ToMM(chain.CPoint(k).y)] for k in range(chain.PointCount())])
    pos = fp.GetPosition()
    pad_out = []
    for pad in fp.Pads():
        p = pad.GetPosition()
        pad_out.append({
            "number": pad.GetNumber(),
            "net": pad.GetNetname() if pad.GetNetCode() > 0 else "",
            "x": pcbnew.ToMM(p.x),
            "y": pcbnew.ToMM(p.y),
            "through": pad.GetAttribute() in THROUGH,
            "island": find(index[pad.m_Uuid.AsString()]),
        })
    out.append({
        "ref": fp.GetReference(),
        "fpid": fp.GetFPIDAsString(),
        "side": side,
        "x": pcbnew.ToMM(pos.x),
        "y": pcbnew.ToMM(pos.y),
        "rotation": fp.GetOrientationDegrees(),
        "locked": fp.IsLocked(),
        "boardOnly": bool(fp.GetAttributes() & pcbnew.FP_BOARD_ONLY),
        "courtyard": rings,
        "pads": pad_out,
    })
json.dump({"footprints": out}, sys.stdout)
