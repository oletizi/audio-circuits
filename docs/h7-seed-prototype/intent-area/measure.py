"""THE MAIN BOARD'S AREA BUDGET, measured with pcbnew (plan 2 Task 7). Run through measure.ts, which supplies the
inputs from the layout model; run with KiCad's bundled Python, the only one that imports pcbnew.

    python3 measure.py <board.kicad_pcb> <inputs.json>

inputs.json: {"outline": [{x, y}...] the main outline, closed; "keepouts": [{"polygon": [{x, y}...], "faces": "FB"}]
the board keep-outs; "seed": [[{x, y}...]...] the Seed's own volumes' plan polygons (underside only); "levers":
{"pots": [ref...]} the anchors whose top-face courtyards the under-pot lever opens; "placed": [ref...] the parts the
intent places; "sides": {ref: "F"|"B"|"E"} each placed part's face as its block declares, "E" for either; "spacings":
[mm...]; "placer_clearance": mm, the policy's required place --clearance, which is one of the spacings and is the one
the placer works to (courtyards 0.25 apart; R25's own bound, 0, is measured beside it)}.

For each part-to-part spacing s, free area per face is what is left of the main outline after removing, grown by s/2:
every fixed part's courtyard on that face (fixed = locked, or the owner-placed J1/J2) and every fixed part's hole pad
(a through-hole lead occupies both faces); and, not grown, the board keep-outs, and on the underside the Seed's
volumes. Demand is each placed part's courtyard bounding box grown by s/2 a side, (w + s)(h + s), so two neighbours
sit s apart. Two LEVERS are reported beside the base figure: "pots open" frees the top face under the pots'
courtyards, keeping every hole (the pots' leg holes) and each position's button courtyard (its land) - the room
ruling R27 opens, citing G319 ("parts *will* fit under them"), but ONLY to parts seated 0.6 or less (R45), which this area
figure does not check (no height is applied here; see placement-rules.json faces.under_a_pot_body) - and "seed open" frees the underside under the Seed's own volumes (keeping its sockets).

TWO METHODS, both reported: "grid" counts 0.5 mm grid points, keep-outs and hole pads as bounding boxes, so it reads
low; "polygon" subtracts the exact shapes with pcbnew's polygon booleans (the method of the Task 7 review). Neither
packs: aggregate free area against aggregate demand is a necessary condition for a fit, not a sufficient one.
"""
import json
import sys

import pcbnew

board = pcbnew.LoadBoard(sys.argv[1])
inputs = json.load(open(sys.argv[2]))
outline = inputs["outline"]
keepouts = inputs["keepouts"]
seed = inputs["seed"]
pots = set(inputs["levers"]["pots"])
placed = inputs["placed"]
sides = inputs["sides"]
STEP = 0.5
MAXERR = pcbnew.FromMM(0.005)


def poly_of(points):
    s = pcbnew.SHAPE_POLY_SET()
    s.NewOutline()
    for p in points[:-1] if points[0] == points[-1] else points:
        s.Append(pcbnew.FromMM(p["x"]), pcbnew.FromMM(p["y"]))
    return s


def inside(poly, x, y):
    hit = False
    j = len(poly) - 1
    for i in range(len(poly)):
        a, b = poly[i], poly[j]
        if (a["y"] > y) != (b["y"] > y) and x < (b["x"] - a["x"]) * (y - a["y"]) / (b["y"] - a["y"]) + a["x"]:
            hit = not hit
        j = i
    return hit


footprints = {fp.GetReference(): fp for fp in board.GetFootprints()}
fixed = [fp for fp in footprints.values() if fp.IsLocked() or fp.GetReference() in ("J1", "J2")]
courtyards = []  # (face, ref, SHAPE_POLY_SET)
holes = []  # SHAPE_POLY_SET of each fixed hole pad
for fp in fixed:
    for layer, face in ((pcbnew.F_CrtYd, "F"), (pcbnew.B_CrtYd, "B")):
        poly = fp.GetCourtyard(layer)
        if poly.OutlineCount() > 0:
            courtyards.append((face, fp.GetReference(), poly))
    for pad in fp.Pads():
        if pad.GetAttribute() in (pcbnew.PAD_ATTRIB_PTH, pcbnew.PAD_ATTRIB_NPTH):
            shape = pcbnew.SHAPE_POLY_SET()
            pad.TransformShapeToPolygon(shape, pcbnew.F_Cu, 0, MAXERR, pcbnew.ERROR_OUTSIDE)
            holes.append(shape)


def grown(shape, g):
    c = shape.CloneDropTriangulation()
    if g > 0:
        c.Inflate(pcbnew.FromMM(g), pcbnew.CORNER_STRATEGY_ROUND_ALL_CORNERS, MAXERR)
    return c


def bbox(shape):
    b = shape.BBox()
    return (pcbnew.ToMM(b.GetX()), pcbnew.ToMM(b.GetY()), pcbnew.ToMM(b.GetX() + b.GetWidth()), pcbnew.ToMM(b.GetY() + b.GetHeight()))


def area(shape):
    return shape.Area() / 1e12


def polygon_free(g):
    out = {}
    board_poly = poly_of(outline)
    for face in ("F", "B"):
        base = pcbnew.SHAPE_POLY_SET()
        lever = pcbnew.SHAPE_POLY_SET()
        for f, ref, c in courtyards:
            if f != face:
                continue
            (lever if (face == "F" and ref in pots) else base).BooleanAdd(grown(c, g))
        for h in holes:
            base.BooleanAdd(grown(h, g))
        for k in keepouts:
            if face in k["faces"]:
                base.BooleanAdd(poly_of(k["polygon"]))
        if face == "B":
            for s in seed:
                lever.BooleanAdd(poly_of(s))
        opened = board_poly.CloneDropTriangulation()
        opened.BooleanSubtract(base)
        closed = opened.CloneDropTriangulation()
        closed.BooleanSubtract(lever)
        out[face] = {"base": round(area(closed), 1), "lever_open": round(area(opened), 1)}
    return out


def grid_free(g):
    boxes = {"F": [], "B": []}
    lever_boxes = {"F": [], "B": []}
    shapes = {"F": [], "B": []}
    lever_shapes = {"F": []}
    for f, ref, c in courtyards:
        (lever_shapes["F"] if (f == "F" and ref in pots) else shapes[f]).append(c)
    for h in holes:
        x0, y0, x1, y1 = bbox(h)
        for face in ("F", "B"):
            boxes[face].append((x0 - g, y0 - g, x1 + g, y1 + g))
    for k in keepouts:
        xs = [p["x"] for p in k["polygon"]]
        ys = [p["y"] for p in k["polygon"]]
        for face in k["faces"]:
            boxes[face].append((min(xs), min(ys), max(xs), max(ys)))
    for s in seed:
        xs = [p["x"] for p in s]
        ys = [p["y"] for p in s]
        lever_boxes["B"].append((min(xs), min(ys), max(xs), max(ys)))
    grow = pcbnew.FromMM(g)
    free = {"F": [0.0, 0.0], "B": [0.0, 0.0]}
    xs = [p["x"] for p in outline]
    ys = [p["y"] for p in outline]
    y = min(ys) + STEP / 2
    while y < max(ys):
        x = min(xs) + STEP / 2
        while x < max(xs):
            if inside(outline, x, y):
                pt = pcbnew.VECTOR2I(pcbnew.FromMM(x), pcbnew.FromMM(y))
                for face in ("F", "B"):
                    if any(b[0] <= x <= b[2] and b[1] <= y <= b[3] for b in boxes[face]):
                        continue
                    if any(p.Collide(pt, grow) for p in shapes[face]):
                        continue
                    free[face][1] += STEP * STEP
                    if any(b[0] <= x <= b[2] and b[1] <= y <= b[3] for b in lever_boxes[face]):
                        continue
                    if face == "F" and any(p.Collide(pt, grow) for p in lever_shapes["F"]):
                        continue
                    free[face][0] += STEP * STEP
            x += STEP
        y += STEP
    return {f: {"base": round(v[0], 1), "lever_open": round(v[1], 1)} for f, v in free.items()}


def demand(s):
    out = {"F": 0.0, "B": 0.0, "E": 0.0}
    for ref in placed:
        fp = footprints.get(ref)
        if fp is None:
            raise SystemExit(f"{ref} is placed by the intent but is not on the board")
        poly = fp.GetCourtyard(pcbnew.B_CrtYd if fp.IsFlipped() else pcbnew.F_CrtYd)
        if poly.OutlineCount() == 0:
            raise SystemExit(f"{ref} has no courtyard; its area cannot be counted")
        x0, y0, x1, y1 = bbox(poly)
        out[sides[ref]] += (x1 - x0 + s) * (y1 - y0 + s)
    return {k: round(v, 1) for k, v in out.items()}


def summary(need_by_face, free):
    """The aggregate figures the intent and the rules quote, from the polygon method: fill is need over free."""
    need = sum(need_by_face.values())
    base = free["F"]["base"] + free["B"]["base"]
    pots = free["F"]["lever_open"] + free["B"]["base"]
    both = free["F"]["lever_open"] + free["B"]["lever_open"]
    return {
        "need": round(need),
        "free": round(base),
        "fill_percent": round(100 * need / base),
        "pot_room": round(free["F"]["lever_open"] - free["F"]["base"], 1),
        "seed_room": round(free["B"]["lever_open"] - free["B"]["base"], 1),
        "free_pot_room_open": round(pots),
        "fill_pot_room_open_percent": round(100 * need / pots),
        "free_pot_and_seed_room_open": round(both),
        "fill_pot_and_seed_room_open_percent": round(100 * need / both),
    }


result = {"placed_parts": len(placed), "placer_clearance": inputs["placer_clearance"], "by_spacing": {}}
for s in inputs["spacings"]:
    d = demand(s)
    free = polygon_free(s / 2)
    result["by_spacing"][str(s)] = {"demand": d, "free_polygon": free, "free_grid": grid_free(s / 2), "summary": summary(d, free)}
print(json.dumps(result, indent=1))
