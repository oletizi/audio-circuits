"""The pcbnew half of measure.ts: every pad on the board, and every rule area (keepout), in board coordinates.

Run by measure.ts with KiCad's bundled Python (-I). Argument: the .kicad_pcb path.
Prints one JSON object {"pads": [{"ref", "side", "pad", "x", "y", "bbox": [xMin, yMin, xMax, yMax]}],
"ruleAreas": [{"name", "layers", "bbox"}]}. Coordinates are KiCad board millimetres: on the main board the box frame,
on a hung board the panel frame (panel = box + the hung board's dy, circuits/h7-seed-prototype/layout/panel.ts).
A pad's bbox is its copper's bounding box as pcbnew reports it.
"""
import json
import sys

import pcbnew


def mm(v):
    return round(pcbnew.ToMM(v), 4)


def box(b):
    return [mm(b.GetLeft()), mm(b.GetTop()), mm(b.GetRight()), mm(b.GetBottom())]


def main(path):
    board = pcbnew.LoadBoard(path)
    pads = []
    for fp in board.GetFootprints():
        side = "bottom" if fp.IsFlipped() else "top"
        for p in fp.Pads():
            pos = p.GetPosition()
            pads.append({"ref": fp.GetReference(), "side": side, "pad": p.GetNumber(), "x": mm(pos.x), "y": mm(pos.y), "bbox": box(p.GetBoundingBox())})
    areas = []
    for z in board.Zones():
        if z.GetIsRuleArea():
            areas.append({"name": z.GetZoneName(), "layers": [board.GetLayerName(l) for l in z.GetLayerSet().Seq()], "bbox": box(z.GetBoundingBox())})
    print(json.dumps({"pads": pads, "ruleAreas": areas}))


if __name__ == "__main__":
    main(sys.argv[1])
