"""The pcbnew half of parts-data.ts: each named footprint's fabrication-layer line segments, in board coordinates.

Run by parts-data.ts with KiCad's bundled Python (-I). Arguments: the .kicad_pcb path, then the references.
Prints one JSON object {ref: {"side": "top"|"bottom", "segments": [[x1, y1, x2, y2], ...]}}.
A bottom-side footprint's fabrication drawing is on B.Fab, a top-side one's on F.Fab; both are read.
Coordinates are KiCad board millimetres, which on this board are the box frame (circuits/h7-seed-prototype/layout/box.ts).
A missing reference refuses.
"""
import json
import sys

import pcbnew


def mm(v):
    return round(pcbnew.ToMM(v), 4)


def main(path, refs):
    board = pcbnew.LoadBoard(path)
    out = {}
    for ref in refs:
        fp = board.FindFootprintByReference(ref)
        if fp is None:
            raise SystemExit(f"board-fab.py: {ref} is not on {path}; the drawing reads it from the board")
        segs = []
        for item in fp.GraphicalItems():
            if item.GetLayer() not in (pcbnew.F_Fab, pcbnew.B_Fab):
                continue
            if not hasattr(item, "GetShape") or item.GetShape() != pcbnew.SHAPE_T_SEGMENT:
                continue
            s = item.GetStart()
            e = item.GetEnd()
            segs.append([mm(s.x), mm(s.y), mm(e.x), mm(e.y)])
        out[ref] = {"side": "bottom" if fp.IsFlipped() else "top", "segments": segs}
    print(json.dumps(out))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
