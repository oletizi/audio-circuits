"""The drilled enclosure: enclosure.py build <spec.json> <holes.json> <outdir>
                         enclosure.py probe <body.step> <rays.json>

Enclosure coordinates (mm): X the short axis, Y the long axis, Z up; the lid's outer face
is z = 0, the front panel's outer face is z = outer.z. The box's open end faces -Z and is
closed by a flat lid plate of lid_mm.

build: the body is a drafted, filleted shell (taper = draft_deg, wider at the open end),
with a floor of floor_mm, its walls wall_mm, then one through-hole per entry of holes.json
([{origin:[x,y,z], outward:[x,y,z], dia}], origin a point on the outer face of the panel).
Writes body.step and lid.step; prints JSON {body, lid}.

probe: for each ray {origin, dir, length} prints the length of material the ray meets in the
body ({lengths:[...]}), so a hole is "through" when its ray meets none.
"""
import json
import os
import sys

import cadquery as cq
from OCP.BRepAlgoAPI import BRepAlgoAPI_Common


def rounded(w, l, r):
    return cq.Sketch().rect(w, l).vertices().fillet(r)


def build(spec, holes, outdir):
    ox, oy, oz = spec["outer"]
    wall, lid, floor = spec["wall_mm"], spec["lid_mm"], spec["floor_mm"]
    depth = oz - lid
    plane = cq.Plane(origin=(0, 0, lid), xDir=(1, 0, 0), normal=(0, 0, 1))
    body = cq.Workplane(plane).placeSketch(rounded(ox, oy, spec["outer_radius_mm"])).extrude(depth, taper=spec["draft_deg"])
    cavity = (
        cq.Workplane(plane)
        .placeSketch(rounded(ox - 2 * wall, oy - 2 * wall, spec["inner_radius_mm"]))
        .extrude(depth - floor, taper=spec["draft_deg"])
    )
    body = body.cut(cavity)
    for h in holes:
        o, d = cq.Vector(*h["origin"]), cq.Vector(*h["outward"])
        cutter = cq.Solid.makeCylinder(h["dia"] / 2, 20, o - d * 10, d)
        body = body.cut(cq.Workplane().add(cutter))
    lidp = cq.Workplane("XY").placeSketch(rounded(ox, oy, spec["outer_radius_mm"])).extrude(lid)
    os.makedirs(outdir, exist_ok=True)
    out = {"body": os.path.join(outdir, "body.step"), "lid": os.path.join(outdir, "lid.step")}
    cq.exporters.export(body, out["body"])
    cq.exporters.export(lidp, out["lid"])
    print(json.dumps(out))


def probe(step, rays):
    solid = cq.importers.importStep(step).solids().vals()[0]
    lengths = []
    for r in rays:
        o, d = cq.Vector(*r["origin"]), cq.Vector(*r["dir"])
        edge = cq.Edge.makeLine(o, o + d.normalized() * r["length"])
        common = BRepAlgoAPI_Common(solid.wrapped, edge.wrapped)
        common.Build()
        lengths.append(sum(e.Length() for e in cq.Shape.cast(common.Shape()).Edges()))
    print(json.dumps({"lengths": lengths}))


if sys.argv[1] == "build":
    build(json.load(open(sys.argv[2])), json.load(open(sys.argv[3])), sys.argv[4])
elif sys.argv[1] == "probe":
    probe(sys.argv[2], json.load(open(sys.argv[3])))
else:
    raise SystemExit("usage: enclosure.py build <spec> <holes> <outdir> | probe <body.step> <rays>")
