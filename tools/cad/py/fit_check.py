"""Geometric fit measurements on an assembly STEP: fit_check.py measure <job.json>

job: {step, distances: [[a, b], ...], probes: [{name, origin, dir, radius, length, exclude}],
      moves: {name: [dx, dy, dz]}}

Reads the STEP's named bodies (xcaf.py), translates each body named in `moves` (the build
state: parts raised off the board to the face), and prints
  {bodies: [name...],
   overlaps: [{a, b, volume}],    every pair of bodies whose solids share volume (mm^3)
   distances: [{a, b, mm}],       minimum distance between the named bodies (0 when they touch or overlap)
   probes: [{name, hits: [{body, depth}]}]}
A probe is a cylinder of `radius` starting at `origin` and running `length` along `dir`;
each body (not in `exclude`) that it meets is listed with `depth`, the least distance along
`dir` from `origin` at which the body enters the cylinder.

Overlap: every pair whose bounding boxes meet is intersected (BRepAlgoAPI_Common) and the
common volume measured. A pair is listed when that volume exceeds VOLUME_FLOOR_MM3, a cube
of one micrometre side: the numerical sliver a boolean of two solids that only touch can
leave. It is a measurement floor, not an acceptance limit; every listed overlap, however
small, is judged by tools/cad/fit.ts.
A body made of open shells (no solid) has no volume and cannot overlap here; its name is
listed in `shell_only` so the report can say so.
"""
import json
import sys

import cadquery as cq
from OCP.Bnd import Bnd_Box
from OCP.BRepAlgoAPI import BRepAlgoAPI_Common
from OCP.BRepBndLib import BRepBndLib
from OCP.BRepExtrema import BRepExtrema_DistShapeShape
from OCP.gp import gp_Trsf, gp_Vec
from OCP.TopLoc import TopLoc_Location

from xcaf import components

VOLUME_FLOOR_MM3 = 1e-9


def box(shape):
    b = Bnd_Box()
    BRepBndLib.Add_s(shape, b)
    return b


def common(a, b):
    op = BRepAlgoAPI_Common(a, b)
    op.Build()
    if not op.IsDone():
        raise SystemExit("a boolean intersection failed; the overlap cannot be measured")
    return cq.Shape.cast(op.Shape())


def moved(shape, v):
    t = gp_Trsf()
    t.SetTranslation(gp_Vec(*v))
    return shape.Moved(TopLoc_Location(t))


def measure(job):
    moves = job.get("moves", {})
    bodies = components(job["step"])
    names_in = {n for n, _ in bodies}
    for n in moves:
        if n not in names_in:
            raise SystemExit(f"{job['step']} has no body {n} to move")
    bodies = [(n, moved(s, moves[n]) if n in moves else s) for n, s in bodies]
    names = [n for n, _ in bodies]
    shapes = dict(bodies)
    boxes = {n: box(s) for n, s in bodies}
    shell_only = [n for n, s in bodies if len(cq.Shape.cast(s).Solids()) == 0]
    overlaps = []
    for i in range(len(bodies)):
        for j in range(i + 1, len(bodies)):
            a, b = names[i], names[j]
            if a in shell_only or b in shell_only or boxes[a].IsOut(boxes[b]):
                continue
            v = common(shapes[a], shapes[b]).Volume()
            if v > VOLUME_FLOOR_MM3:
                overlaps.append({"a": a, "b": b, "volume": v})
    distances = []
    for a, b in job.get("distances", []):
        for n in (a, b):
            if n not in shapes:
                raise SystemExit(f"{job['step']} has no body {n}")
        d = BRepExtrema_DistShapeShape(shapes[a], shapes[b])
        if not d.IsDone():
            raise SystemExit(f"the distance from {a} to {b} could not be measured")
        distances.append({"a": a, "b": b, "mm": d.Value()})
    probes = []
    for p in job.get("probes", []):
        o, d = cq.Vector(*p["origin"]), cq.Vector(*p["dir"]).normalized()
        cyl = cq.Solid.makeCylinder(p["radius"], p["length"], o, d)
        cbox = box(cyl.wrapped)
        hits = []
        for n, s in bodies:
            if n in p.get("exclude", []) or boxes[n].IsOut(cbox):
                continue
            c = common(cyl.wrapped, s)
            verts = c.Vertices()
            if not verts:
                continue
            hits.append({"body": n, "depth": min((v.Center() - o).dot(d) for v in verts)})
        probes.append({"name": p["name"], "hits": sorted(hits, key=lambda h: h["depth"])})
    print(json.dumps({"bodies": names, "shell_only": shell_only, "overlaps": overlaps, "distances": distances, "probes": probes}))


if len(sys.argv) != 3 or sys.argv[1] != "measure":
    raise SystemExit("usage: fit_check.py measure <job.json>")
with open(sys.argv[2]) as f:
    measure(json.load(f))
