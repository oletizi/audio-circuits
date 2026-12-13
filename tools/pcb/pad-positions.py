"""Print every pad on a board where KiCad itself puts it, as JSON: the reference against which `pour-read-pads.ts`
places pads read from the file (h7 Seed bench board plan, Task 10 fix round 4, ruling R28).

{"pads": [{"ref", "number", "side": "F"|"B", "fpRotation", "x", "y", "angle", "w", "h"}]}

`x`, `y` are the pad's absolute position in mm (pcbnew GetPosition), `angle` its absolute orientation in degrees
(GetOrientationDegrees), `w`, `h` its size in mm (GetSize), all as KiCad computes them after the footprint's pose and
any flip.

Usage: python3 pad-positions.py <board.kicad_pcb>
"""
import json
import sys

import pcbnew

if len(sys.argv) != 2:
    raise SystemExit("usage: pad-positions.py <board.kicad_pcb>")
board = pcbnew.LoadBoard(sys.argv[1])
mm = pcbnew.ToMM
out = []
for fp in board.GetFootprints():
    for pad in fp.Pads():
        pos = pad.GetPosition()
        size = pad.GetSize()
        out.append({
            "ref": fp.GetReference(),
            "number": pad.GetNumber(),
            "side": "B" if fp.IsFlipped() else "F",
            "fpRotation": fp.GetOrientationDegrees(),
            "x": mm(pos.x),
            "y": mm(pos.y),
            "angle": pad.GetOrientationDegrees(),
            "w": mm(size.x),
            "h": mm(size.y),
        })
print(json.dumps({"pads": out}))
