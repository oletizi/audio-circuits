"""The pcbnew half of pot-terminals.ts: each panel pot's pads and F.Fab body circle, read from the board.

Run by pot-terminals.ts with KiCad's bundled Python (-I). Argument: the .kicad_pcb path. Prints one JSON object.
Coordinates are KiCad board millimetres, which on this board are the box frame (circuits/h7-seed-prototype/layout/box.ts).
A pot that is missing, or whose F.Fab layer does not carry exactly one circle, refuses.
"""
import json
import sys

import pcbnew

POTS = ["RV5", "RV6", "RV7", "RV8", "RV9", "RV10"]


def mm(v):
    return round(pcbnew.ToMM(v), 4)


def main(path):
    board = pcbnew.LoadBoard(path)
    out = {}
    for ref in POTS:
        fp = board.FindFootprintByReference(ref)
        if fp is None:
            raise SystemExit(f"board-pots.py: {ref} is not on {path}; the drawing needs every panel pot")
        pads = []
        for pad in fp.Pads():
            pos = pad.GetPosition()
            pads.append({
                "number": pad.GetNumber(),
                "x": mm(pos.x),
                "y": mm(pos.y),
                "size": mm(pad.GetSize(pcbnew.F_Cu).x),
                "drill": mm(pad.GetDrillSize().x),
            })
        circles = []
        for item in fp.GraphicalItems():
            if item.GetLayer() == pcbnew.F_Fab and item.GetShape() == pcbnew.SHAPE_T_CIRCLE:
                c = item.GetCenter()
                circles.append({"cx": mm(c.x), "cy": mm(c.y), "r": mm(item.GetRadius())})
        if len(circles) != 1:
            raise SystemExit(f"board-pots.py: {ref} has {len(circles)} F.Fab circles; the body circle must be exactly one")
        out[ref] = {
            "footprint": fp.GetFPIDAsString(),
            "orientation": round(fp.GetOrientationDegrees(), 4),
            "side": "bottom" if fp.IsFlipped() else "top",
            "pads": pads,
            "body": circles[0],
        }
    print(json.dumps(out))


if __name__ == "__main__":
    main(sys.argv[1])
