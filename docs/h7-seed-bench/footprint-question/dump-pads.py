"""Print the pads of the named footprints, and every footprint's position, as KiCad itself computes them (JSON).

Run with KiCad's own Python (it imports pcbnew):
  /Applications/KiCad/KiCad.app/Contents/Frameworks/Python.framework/Versions/Current/bin/python3 dump-pads.py <board> REF...

Each pad: ref, number, net, absolute centre x/y (mm), absolute bounding box (mm), drill w/h (mm, 0 for SMD),
size w/h (mm, unrotated), orientation. Each footprint: ref, footprint name, x, y, bounding box of its courtyard-less body.
Part of docs/h7-seed-bench/footprint-question/ (the h7 Seed bench board plan, Task 10, ruling R30).
"""
import json
import sys

import pcbnew

if len(sys.argv) < 3:
    raise SystemExit("usage: dump-pads.py <board.kicad_pcb> REF [REF ...]")
board = pcbnew.LoadBoard(sys.argv[1])
want = set(sys.argv[2:])
mm = pcbnew.ToMM
pads = []
fps = []
for fp in board.GetFootprints():
    ref = fp.GetReference()
    bb = fp.GetBoundingBox(False)
    fps.append({
        "ref": ref,
        "fpid": str(fp.GetFPID().GetUniStringLibId()),
        "x": mm(fp.GetPosition().x),
        "y": mm(fp.GetPosition().y),
        "bbox": [mm(bb.GetLeft()), mm(bb.GetTop()), mm(bb.GetRight()), mm(bb.GetBottom())],
    })
    if ref not in want:
        continue
    for pad in fp.Pads():
        pb = pad.GetBoundingBox()
        drill = pad.GetDrillSize()
        size = pad.GetSize()
        pads.append({
            "ref": ref,
            "number": pad.GetNumber(),
            "net": pad.GetNetname(),
            "x": mm(pad.GetPosition().x),
            "y": mm(pad.GetPosition().y),
            "bbox": [mm(pb.GetLeft()), mm(pb.GetTop()), mm(pb.GetRight()), mm(pb.GetBottom())],
            "drill": [mm(drill.x), mm(drill.y)],
            "size": [mm(size.x), mm(size.y)],
            "angle": pad.GetOrientationDegrees(),
        })
missing = want - {p["ref"] for p in pads}
if missing:
    raise SystemExit("no pads found for " + ", ".join(sorted(missing)) + " - is the reference on this board?")
edge = board.GetBoardEdgesBoundingBox()
print(json.dumps({
    "pads": pads,
    "footprints": fps,
    "edge": [mm(edge.GetLeft()), mm(edge.GetTop()), mm(edge.GetRight()), mm(edge.GetBottom())],
}))
