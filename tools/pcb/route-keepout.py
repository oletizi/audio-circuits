"""The route keep-out over one placed part (G370), read and checked with KiCad's own pcbnew.

Two verbs, each printing one JSON object on stdout. `./route-keepouts.ts` runs both; it writes the rule area itself.

  region <board> --reference <ref> --layer <F.Cu|B.Cu> [--pad-row-clearance <mm>]
      The part's courtyard on its own side, as KiCad builds it for DRC (the same polygon `intersectsFrontCourtyard`
      tests), less a band over its pad row when `--pad-row-clearance` is given. THE BAND: the pad row is the line
      through the part's plated through-hole pads (collinear, or refused). Its body side is the side the courtyard's
      centre lies on. The band is every point nearer the row, measured toward the body, than the farthest any of those
      pads' copper reaches toward the body (read from each pad's own polygon) plus the clearance given; it runs the full
      length of the row, so nothing of the courtyard is left beside the outer pads. What is kept is one polygon with no
      hole, or the verb refuses.

  survey <board> <areas.json>
      For each area in the file (`[{"name", "layer", "polygon": [[x, y], ...]}]`): whether the board carries a rule
      area of that exact name, on that one layer, forbidding tracks and vias, with that outline (to 0.001 mm); and every
      track on that layer and every via whose copper touches the outline, of any net.

Refusals exit 2 with the reason on stderr; they are never an empty result.
"""
import argparse
import json
import math
import sys

import pcbnew

LAYERS = {"F.Cu": pcbnew.F_Cu, "B.Cu": pcbnew.B_Cu}
# How far a pad centre may sit off the row line and still be in the row, and how far an outline point may move.
COLLINEAR_MM = 0.001
SAME_POINT_MM = 0.001
# The half-plane's extent along and away from the row: larger than any board here, so only the row side cuts, and
# within KiCad's 32-bit nanometre coordinates (about 2147 mm).
FAR_MM = 1000.0


def refuse(message):
    sys.stderr.write(f"route-keepout.py: {message}\n")
    sys.exit(2)


def mm(v):
    return pcbnew.ToMM(v)


def nm(v):
    return int(round(pcbnew.FromMM(v)))


def ring(poly, i):
    chain = poly.Outline(i)
    return [[round(mm(chain.CPoint(k).x), 4), round(mm(chain.CPoint(k).y), 4)] for k in range(chain.PointCount())]


def load(path):
    try:
        board = pcbnew.LoadBoard(path)
    except Exception as error:  # pcbnew raises its own IO errors; each is a refusal, not a traceback
        refuse(f"KiCad could not load {path}: {error}")
    if board is None:
        refuse(f"KiCad could not load {path}")
    return board


def region(args):
    board = load(args.board)
    fp = board.FindFootprintByReference(args.reference)
    if fp is None:
        refuse(f"{args.board} has no footprint {args.reference}")
    side = "B" if fp.IsFlipped() else "F"
    if args.layer != f"{side}.Cu":
        refuse(f"{args.reference} is on the {side} side, and the keep-out is declared on {args.layer}; its courtyard is on {side}.Cu's side, so the area would keep nothing out from under it")
    courtyard = pcbnew.SHAPE_POLY_SET(fp.GetCourtyard(pcbnew.B_CrtYd if side == "B" else pcbnew.F_CrtYd))
    if courtyard.OutlineCount() != 1 or courtyard.HoleCount(0) != 0:
        refuse(f"{args.reference}'s {side} courtyard is {courtyard.OutlineCount()} outline(s); the keep-out is drawn from one outline with no hole")
    courtyard_area = courtyard.Area() / 1e12
    out = {"reference": args.reference, "side": side, "layer": args.layer, "courtyardAreaMm2": round(courtyard_area, 4)}
    kept = courtyard
    if args.pad_row_clearance is not None:
        if not args.pad_row_clearance >= 0:
            refuse(f"--pad-row-clearance {args.pad_row_clearance} is negative")
        pads = [p for p in fp.Pads() if p.GetAttribute() == pcbnew.PAD_ATTRIB_PTH]
        if len(pads) < 2:
            refuse(f"{args.reference} has {len(pads)} plated through-hole pad(s); a pad row needs two or more to have a direction")
        centres = [(mm(p.GetPosition().x), mm(p.GetPosition().y)) for p in pads]
        # The row's direction: between the two centres farthest apart, so the pads' order in the file does not matter.
        a, b = max(((p, q) for p in centres for q in centres), key=lambda pq: math.dist(pq[0], pq[1]))
        length = math.dist(a, b)
        d = ((b[0] - a[0]) / length, (b[1] - a[1]) / length)
        n = (-d[1], d[0])
        off = [abs((c[0] - a[0]) * n[0] + (c[1] - a[1]) * n[1]) for c in centres]
        if max(off) > COLLINEAR_MM:
            refuse(f"{args.reference}'s plated pads are not in one row: a centre is {max(off):.4f} mm off the line through the outer two")
        box = courtyard.BBox()
        centre = (mm(box.Centre().x), mm(box.Centre().y))
        toward = (centre[0] - a[0]) * n[0] + (centre[1] - a[1]) * n[1]
        if abs(toward) <= COLLINEAR_MM:
            refuse(f"{args.reference}'s courtyard centre lies on its pad row, so the row has no body side to keep out")
        if toward < 0:
            n = (-n[0], -n[1])
        reach = []
        for p in pads:
            poly = p.GetEffectivePolygon(pcbnew.F_Cu if side == "F" else pcbnew.B_Cu, pcbnew.ERROR_OUTSIDE)
            for i in range(poly.OutlineCount()):
                reach.extend((x - a[0]) * n[0] + (y - a[1]) * n[1] for x, y in ring(poly, i))
        band = max(reach) + args.pad_row_clearance
        corners = [(-FAR_MM, band), (FAR_MM, band), (FAR_MM, FAR_MM), (-FAR_MM, FAR_MM)]
        half = pcbnew.SHAPE_POLY_SET()
        half.NewOutline()
        for u, v in corners:
            half.Append(nm(a[0] + u * d[0] + v * n[0]), nm(a[1] + u * d[1] + v * n[1]))
        kept = pcbnew.SHAPE_POLY_SET(courtyard)
        kept.BooleanIntersection(half)
        kept.Simplify()
        out["padRow"] = {
            "pads": [{"number": p.GetNumber(), "net": p.GetNetname(), "x": round(c[0], 4), "y": round(c[1], 4)} for p, c in zip(pads, centres)],
            "direction": [round(d[0], 6), round(d[1], 6)],
            "towardBody": [round(n[0], 6), round(n[1], 6)],
            "padReachMm": round(max(reach), 4),
            "clearanceMm": args.pad_row_clearance,
            "bandMm": round(band, 4),
        }
    if kept.OutlineCount() == 0:
        refuse(f"{args.reference}'s courtyard less its pad row leaves nothing to keep out (no outline)")
    if kept.OutlineCount() != 1 or kept.HoleCount(0) != 0:
        refuse(f"{args.reference}'s courtyard less its pad row is {kept.OutlineCount()} outline(s); the keep-out is one polygon with no hole")
    # Exactly zero only: no threshold is stated anywhere for a "too small" keep-out, so none is invented here.
    if kept.Area() <= 0:
        refuse(f"{args.reference}'s courtyard less its pad row leaves nothing to keep out (area 0)")
    out["polygon"] = ring(kept, 0)
    out["areaMm2"] = round(kept.Area() / 1e12, 4)
    json.dump(out, sys.stdout)


def zone_outline(points):
    poly = pcbnew.SHAPE_POLY_SET()
    poly.NewOutline()
    for x, y in points:
        poly.Append(nm(x), nm(y))
    return poly


def survey(args):
    board = load(args.board)
    with open(args.areas, encoding="utf8") as f:
        areas = json.load(f)
    results = []
    for area in areas:
        name, layer, polygon = area["name"], area["layer"], area["polygon"]
        if layer not in LAYERS:
            refuse(f"area {name!r} is on {layer!r}; a route keep-out is on F.Cu or B.Cu")
        zones = [z for z in board.Zones() if z.GetZoneName() == name]
        found = {"name": name, "count": len(zones)}
        problems = []
        if len(zones) != 1:
            problems.append(f"{len(zones)} zone(s) named {name!r}, not one")
        else:
            z = zones[0]
            layers = [board.GetLayerName(l) for l in z.GetLayerSet().CuStack()]
            outline = ring(z.Outline(), 0) if z.Outline().OutlineCount() == 1 else []
            same = len(outline) == len(polygon) and all(math.dist(p, q) <= SAME_POINT_MM for p, q in zip(outline, polygon))
            if not z.GetIsRuleArea():
                problems.append("it is not a rule area")
            if not z.GetDoNotAllowTracks():
                problems.append("it allows tracks")
            if not z.GetDoNotAllowVias():
                problems.append("it allows vias")
            if layers != [layer]:
                problems.append(f"it is on {layers}, not [{layer!r}]")
            if not same:
                problems.append("its outline is not the one the run drew")
        found["problems"] = problems
        shape = zone_outline(polygon)
        intruders = []
        for t in board.GetTracks():
            via = t.GetClass() == "PCB_VIA"
            if not via and t.GetLayer() != LAYERS[layer]:
                continue
            if via and not t.IsOnLayer(LAYERS[layer]):
                continue
            if shape.Collide(t.GetEffectiveShape(LAYERS[layer]), 0):
                at = [round(mm(t.GetPosition().x), 4), round(mm(t.GetPosition().y), 4)]
                item = {"kind": "via" if via else "track", "net": t.GetNetname(), "at": at}
                if not via:
                    item["end"] = [round(mm(t.GetEnd().x), 4), round(mm(t.GetEnd().y), 4)]
                intruders.append(item)
        found["intruders"] = intruders
        results.append(found)
    json.dump(results, sys.stdout)


def main():
    parser = argparse.ArgumentParser(prog="route-keepout.py")
    verbs = parser.add_subparsers(dest="verb", required=True)
    r = verbs.add_parser("region")
    r.add_argument("board")
    r.add_argument("--reference", required=True)
    r.add_argument("--layer", required=True, choices=sorted(LAYERS))
    r.add_argument("--pad-row-clearance", type=float)
    s = verbs.add_parser("survey")
    s.add_argument("board")
    s.add_argument("areas")
    args = parser.parse_args()
    (region if args.verb == "region" else survey)(args)


if __name__ == "__main__":
    main()
