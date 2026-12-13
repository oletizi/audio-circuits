"""The pcbnew half of measure.ts: every pad's copper outline, every track and via, on the committed board.

Run by measure.ts with KiCad's bundled Python (-I). Argument: the .kicad_pcb path.
Prints one JSON object:
  {"pads": [{"ref", "fpid", "side", "pad", "net", "x", "y", "shape", "poly": [[x, y], ...]}],
   "tracks": [{"net", "layer", "kind", "x1", "y1", "x2", "y2", "width"}]}
Coordinates are KiCad board millimetres (the box frame on the main board; the panel frame, box + dy, on a hung board).
A pad's `poly` is its copper outline on F.Cu (B.Cu for a pad with no F.Cu copper), from pcbnew's own
GetEffectivePolygon, so a round pad's distance is measured round and not as its bounding box.
"""
import json
import sys

import pcbnew


def mm(v):
    return round(pcbnew.ToMM(v), 4)


def outline(pad, layer):
    polys = pad.GetEffectivePolygon(layer, pcbnew.ERROR_OUTSIDE)
    if polys.OutlineCount() != 1:
        raise SystemExit(f"pad {pad.GetParentFootprint().GetReference()}.{pad.GetNumber()} has {polys.OutlineCount()} outlines on layer {layer}; measure.ts reads one")
    o = polys.Outline(0)
    return [[mm(o.CPoint(i).x), mm(o.CPoint(i).y)] for i in range(o.PointCount())]


def main(path):
    board = pcbnew.LoadBoard(path)
    pads = []
    for fp in board.GetFootprints():
        side = "bottom" if fp.IsFlipped() else "top"
        for p in fp.Pads():
            layer = pcbnew.F_Cu if p.IsOnLayer(pcbnew.F_Cu) else pcbnew.B_Cu
            if not p.IsOnLayer(layer):
                continue
            pos = p.GetPosition()
            pads.append({
                "ref": fp.GetReference(), "fpid": f"{fp.GetFPID().GetLibNickname()}:{fp.GetFPID().GetLibItemName()}", "side": side, "pad": p.GetNumber(),
                "net": p.GetNetname(), "x": mm(pos.x), "y": mm(pos.y), "shape": int(p.GetShape(layer)),
                "poly": outline(p, layer),
            })
    tracks = []
    for t in board.GetTracks():
        kind = "via" if t.GetClass() == "PCB_VIA" else "track"
        s, e = t.GetStart(), t.GetEnd()
        tracks.append({"net": t.GetNetname(), "layer": board.GetLayerName(t.GetLayer()), "kind": kind, "x1": mm(s.x), "y1": mm(s.y), "x2": mm(e.x), "y2": mm(e.y), "width": mm(t.GetWidth() if kind == "track" else t.GetWidth(pcbnew.F_Cu))})
    print(json.dumps({"pads": pads, "tracks": tracks}))


if __name__ == "__main__":
    main(sys.argv[1])
