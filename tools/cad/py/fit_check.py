"""Geometric fit measurements on an assembly STEP: fit_check.py measure <job.json>

job: {step, passes: [pass, ...]}, the STEP read once and measured once per pass, where
pass: {name, moves: {body: [dx, dy, dz]}, only: [body...] | null,
       distances: [[a, b], ...], probes: [{name, origin, dir, radius, length, exclude}],
       segments: [{name, origin, dir, length, exclude}]}

Each pass translates the bodies named in `moves` (a state of the build: the board at the
face-part fit, a control lifted up its pins to a mounting height) and prints, per pass,
  {name, bodies: [name...], shell_only: [name...],
   overlaps: [{a, b, volume, box}],   pairs whose solids share volume (mm^3); box is the common
                                      solid's [xmin, ymin, zmin, xmax, ymax, zmax]
   distances: [{a, b, mm, p1, p2}],   least distance between the named bodies (0 when they touch
                                      or overlap), with the nearest point on each
   probes: [{name, hits: [{body, depth}]}],
   segments: [{name, hits: [{body, mm}]}]}  every body's least distance to a line segment
The whole result is printed as {passes: [...]} on the last line.

`only`: when given, an overlap is measured only for a pair with at least one body in it (a pass
that moves a few bodies need not re-measure the pairs that did not move).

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


def xyz(p):
    return [p.X(), p.Y(), p.Z()]


def distance(a, b, what):
    d = BRepExtrema_DistShapeShape(a, b)
    if not d.IsDone() or d.NbSolution() < 1:
        raise SystemExit(f"the distance {what} could not be measured")
    return d


def run_pass(step, base, p):
    moves = p.get("moves", {})
    names_in = {n for n, _ in base}
    for n in moves:
        if n not in names_in:
            raise SystemExit(f"{step} has no body {n} to move")
    bodies = [(n, moved(s, moves[n]) if n in moves else s) for n, s in base]
    names = [n for n, _ in bodies]
    shapes = dict(bodies)
    boxes = {n: box(s) for n, s in bodies}
    shell_only = [n for n, s in bodies if len(cq.Shape.cast(s).Solids()) == 0]
    only = p.get("only")
    only = None if only is None else set(only)
    overlaps = []
    for i in range(len(bodies)):
        for j in range(i + 1, len(bodies)):
            a, b = names[i], names[j]
            if only is not None and a not in only and b not in only:
                continue
            if a in shell_only or b in shell_only or boxes[a].IsOut(boxes[b]):
                continue
            c = common(shapes[a], shapes[b])
            v = c.Volume()
            if v > VOLUME_FLOOR_MM3:
                cb = box(c.wrapped)
                overlaps.append({"a": a, "b": b, "volume": v, "box": list(cb.Get())})
    distances = []
    for a, b in p.get("distances", []):
        for n in (a, b):
            if n not in shapes:
                raise SystemExit(f"{step} has no body {n}")
        d = distance(shapes[a], shapes[b], f"from {a} to {b}")
        distances.append({"a": a, "b": b, "mm": d.Value(), "p1": xyz(d.PointOnShape1(1)), "p2": xyz(d.PointOnShape2(1))})
    probes = []
    for pr in p.get("probes", []):
        o, dr = cq.Vector(*pr["origin"]), cq.Vector(*pr["dir"]).normalized()
        cyl = cq.Solid.makeCylinder(pr["radius"], pr["length"], o, dr)
        cbox = box(cyl.wrapped)
        hits = []
        for n, s in bodies:
            if n in pr.get("exclude", []) or boxes[n].IsOut(cbox):
                continue
            c = common(cyl.wrapped, s)
            verts = c.Vertices()
            if not verts:
                continue
            hits.append({"body": n, "depth": min((v.Center() - o).dot(dr) for v in verts)})
        probes.append({"name": pr["name"], "hits": sorted(hits, key=lambda h: h["depth"])})
    segments = []
    for sg in p.get("segments", []):
        o, dr = cq.Vector(*sg["origin"]), cq.Vector(*sg["dir"]).normalized()
        edge = cq.Edge.makeLine(o, o + dr * sg["length"])
        hits = []
        for n, s in bodies:
            if n in sg.get("exclude", []):
                continue
            hits.append({"body": n, "mm": distance(edge.wrapped, s, f"from segment {sg['name']} to {n}").Value()})
        segments.append({"name": sg["name"], "hits": sorted(hits, key=lambda h: h["mm"])})
    return {"name": p.get("name", ""), "bodies": names, "shell_only": shell_only, "overlaps": overlaps, "distances": distances, "probes": probes, "segments": segments}


def measure(job):
    base = components(job["step"])
    print(json.dumps({"passes": [run_pass(job["step"], base, p) for p in job["passes"]]}))


if len(sys.argv) != 3 or sys.argv[1] != "measure":
    raise SystemExit("usage: fit_check.py measure <job.json>")
with open(sys.argv[2]) as f:
    measure(json.load(f))
