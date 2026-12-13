"""The pcbnew half of board-area.ts: the main board's free area and the area the parts still to place need, by exact
polygon arithmetic on the committed board (no grid). Run by board-area.ts with KiCad's bundled Python (-I):

    python3 -I area.py <board.kicad_pcb> <inputs.json>

inputs.json (written by board-area.ts from the layout modules and the intent, nothing typed in):
  "outline":  [[x, y]...]   the main board's outline (MAIN_OUTLINE)
  "seed":     [[[x, y]...]] the Seed's own volumes at the owner's pose, in plan (OWNER_SEED_VOLUMES)
  "open_top": [ref...]      the pots and buttons whose courtyards the "opened" figure treats as open ground
  "placed":   [ref...]      the parts still to place (every intent block but seed and enclosure_anchors)
  "growths":  [g...]        half-spacings to measure the free area at (g = s / 2)

THE METHOD, the reviewer's (task-7-review.md, "THE FIT CLAIM, MEASURED INDEPENDENTLY"):
  main board = the board's Edge.Cuts polygon intersected with the main outline;
  free, per face = main board
      minus every fixed part's courtyard on that face grown by g (fixed = locked, or the owner-placed J1/J2),
      minus every fixed part's plated and non-plated pad shape grown by g, on both faces (a lead passes through),
      minus the board's rule areas that forbid footprints, on the copper layers each names,
      minus, on the underside only, the plan of the Seed's own volumes.
  opened: the same with the pots' and buttons' courtyards left out on the top face (their pads still taken), and the
      Seed's plan left out on the underside (the sockets J1/J2 still taken).
  demand per part: its courtyard's bounding box on its own face, (w + s)(h + s).
Prints JSON: areas, the free and opened regions as rings (for shading), the fixed parts' courtyards, pads and keep-outs
(for drawing), and each placed part's courtyard box. A missing part or courtyard refuses.
"""
import json
import sys

import pcbnew

ERR = pcbnew.FromMM(0.002)


def mm2(sps):
    return sps.Area() / 1e12


def poly_from(points):
    sps = pcbnew.SHAPE_POLY_SET()
    sps.NewOutline()
    for x, y in points:
        sps.Append(pcbnew.FromMM(x), pcbnew.FromMM(y))
    return sps


def chain_pts(chain):
    return [[round(pcbnew.ToMM(chain.CPoint(k).x), 4), round(pcbnew.ToMM(chain.CPoint(k).y), 4)] for k in range(chain.PointCount())]


def rings(sps):
    """Every outline and hole of a polygon set, each as a list of points; an SVG even-odd fill reproduces the set."""
    out = []
    for i in range(sps.OutlineCount()):
        out.append(chain_pts(sps.Outline(i)))
        for j in range(sps.HoleCount(i)):
            out.append(chain_pts(sps.Hole(i, j)))
    return out


def grown(sps, g):
    c = pcbnew.SHAPE_POLY_SET(sps)
    if g > 0:
        c.Inflate(pcbnew.FromMM(g), pcbnew.CORNER_STRATEGY_ROUND_ALL_CORNERS, ERR)
    return c


def union(parts):
    acc = pcbnew.SHAPE_POLY_SET()
    for p in parts:
        acc.BooleanAdd(p)
    return acc


def main(board_path, inputs_path):
    board = pcbnew.LoadBoard(board_path)
    inputs = json.load(open(inputs_path))
    fps = {fp.GetReference(): fp for fp in board.GetFootprints()}

    edge = pcbnew.SHAPE_POLY_SET()
    if not board.GetBoardPolygonOutlines(edge, False):
        raise SystemExit("area.py: the board's Edge.Cuts do not close into a polygon; nothing was measured")
    main_board = pcbnew.SHAPE_POLY_SET(edge)
    main_board.BooleanIntersection(poly_from(inputs["outline"]))
    if main_board.OutlineCount() == 0:
        raise SystemExit("area.py: the main outline does not meet the board's Edge.Cuts")

    fixed = [fp for fp in fps.values() if fp.IsLocked() or fp.GetReference() in ("J1", "J2")]
    for ref in inputs["open_top"]:
        if ref not in fps or not fps[ref].IsLocked():
            raise SystemExit(f"area.py: {ref} is named as a pot or button to open but is not a locked part on the board")
    open_top = set(inputs["open_top"])
    crt = {"F": [], "B": []}
    crt_open = {"F": [], "B": []}
    pads = []
    parts = []
    for fp in fixed:
        ref = fp.GetReference()
        entry = {"ref": ref, "locked": fp.IsLocked(), "courtyards": {}, "pads": []}
        for layer, side in ((pcbnew.F_CrtYd, "F"), (pcbnew.B_CrtYd, "B")):
            c = fp.GetCourtyard(layer)
            if c.OutlineCount() > 0:
                crt[side].append((ref, c))
                if not (side == "F" and ref in open_top):
                    crt_open[side].append((ref, c))
                entry["courtyards"][side] = rings(c)
        for pad in fp.Pads():
            if pad.GetAttribute() in (pcbnew.PAD_ATTRIB_PTH, pcbnew.PAD_ATTRIB_NPTH):
                p = pcbnew.SHAPE_POLY_SET()
                pad.TransformShapeToPolygon(p, pcbnew.F_Cu, 0, ERR, pcbnew.ERROR_INSIDE)
                if p.OutlineCount() == 0:
                    # a non-plated hole with no copper on F.Cu: its drill is the shape
                    pad.TransformHoleToPolygon(p, 0, ERR, pcbnew.ERROR_INSIDE)
                if p.OutlineCount() == 0:
                    raise SystemExit(f"area.py: {ref} pad {pad.GetNumber()} has neither a copper shape nor a hole")
                pads.append(p)
                entry["pads"] += rings(p)
        parts.append(entry)

    rule = {"F": [], "B": []}
    keepouts = []
    for z in board.Zones():
        if not (z.GetIsRuleArea() and z.GetDoNotAllowFootprints()):
            continue
        o = pcbnew.SHAPE_POLY_SET(z.Outline())
        o.BooleanIntersection(main_board)
        if o.OutlineCount() == 0:
            continue
        faces = [s for l, s in ((pcbnew.F_Cu, "F"), (pcbnew.B_Cu, "B")) if z.GetLayerSet().Contains(l)]
        for s in faces:
            rule[s].append(o)
        keepouts.append({"name": z.GetZoneName(), "faces": faces, "rings": rings(o)})
    seed = union(poly_from(v) for v in inputs["seed"])

    def free(face, g, opened):
        f = pcbnew.SHAPE_POLY_SET(main_board)
        taken = [grown(c, g) for _, c in (crt_open if opened else crt)[face]]
        taken += [grown(p, g) for p in pads]
        taken += rule[face]
        if face == "B" and not opened:
            taken.append(seed)
        f.BooleanSubtract(union(taken))
        return f

    measures = []
    regions = {}
    for g in inputs["growths"]:
        row = {"g": g}
        for face in ("F", "B"):
            for opened in (False, True):
                r = free(face, g, opened)
                row[f"{face}{'_opened' if opened else ''}"] = round(mm2(r), 2)
                if g == inputs["growths"][0]:
                    regions[f"{face}{'_opened' if opened else ''}"] = rings(r)
        measures.append(row)

    placed = []
    for ref in inputs["placed"]:
        fp = fps.get(ref)
        if fp is None:
            raise SystemExit(f"area.py: {ref} is placed by the intent but is not on the board")
        c = fp.GetCourtyard(pcbnew.B_CrtYd if fp.IsFlipped() else pcbnew.F_CrtYd)
        if c.OutlineCount() == 0:
            raise SystemExit(f"area.py: {ref} has no courtyard on its own face; its area cannot be counted")
        bb = c.BBox()
        placed.append({"ref": ref, "w": pcbnew.ToMM(bb.GetWidth()), "h": pcbnew.ToMM(bb.GetHeight()),
                       "smd": fp.GetAttributes() & pcbnew.FP_SMD != 0})

    print(json.dumps({
        "board_sha_source": board_path,
        "main_board_mm2": round(mm2(main_board), 2),
        "main_board": rings(main_board),
        "measures": measures,
        "regions": regions,
        "fixed": parts,
        "keepouts": keepouts,
        "placed": placed,
    }))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
