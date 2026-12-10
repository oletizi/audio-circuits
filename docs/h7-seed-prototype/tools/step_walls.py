"""Measure the Hammond 1590BBS STEP model by casting lines through each solid.

Usage: occ-venv/bin/python -I step_walls.py <file.stp>
Prints each solid's tight bounding box, then, for the box body, the wall crossings along x (at z = 0) and
along z (at x = 0) at a series of depths along y, and the depth profile along y at the centre.
"""
import sys

from OCP.STEPControl import STEPControl_Reader
from OCP.IFSelect import IFSelect_RetDone
from OCP.TopExp import TopExp_Explorer
from OCP.TopAbs import TopAbs_SOLID
from OCP.Bnd import Bnd_Box
from OCP.BRepBndLib import BRepBndLib
from OCP.BRepGProp import BRepGProp
from OCP.GProp import GProp_GProps
from OCP.BRepIntCurveSurface import BRepIntCurveSurface_Inter
from OCP.gp import gp_Lin, gp_Pnt, gp_Dir


def bbox(shape):
    b = Bnd_Box()
    BRepBndLib.AddOptimal_s(shape, b, False, False)
    lo, hi = b.CornerMin(), b.CornerMax()
    return (lo.X(), lo.Y(), lo.Z(), hi.X(), hi.Y(), hi.Z())


def hits(shape, origin, direction):
    inter = BRepIntCurveSurface_Inter()
    inter.Init(shape, gp_Lin(gp_Pnt(*origin), gp_Dir(*direction)), 1e-6)
    out = []
    while inter.More():
        p = inter.Pnt()
        out.append((p.X(), p.Y(), p.Z()))
        inter.Next()
    return out


r = STEPControl_Reader()
if r.ReadFile(sys.argv[1]) != IFSelect_RetDone:
    raise SystemExit("cannot read STEP file")
r.TransferRoots()
shape = r.OneShape()
solids = []
ex = TopExp_Explorer(shape, TopAbs_SOLID)
while ex.More():
    solids.append(ex.Current())
    ex.Next()
for i, s in enumerate(solids):
    p = GProp_GProps()
    BRepGProp.VolumeProperties_s(s, p)
    print("solid", i, "bbox", [round(v, 3) for v in bbox(s)], "volume", round(p.Mass(), 1))

body = solids[int(sys.argv[2])] if len(sys.argv) > 2 else solids[0]
x0, y0, z0, x1, y1, z1 = bbox(body)
print("body tight bbox", [round(v, 3) for v in (x0, y0, z0, x1, y1, z1)])

print("profile along y at the centre (x=0, z=0):", [round(p[1], 3) for p in sorted(hits(body, (0, y0 - 10, 0), (0, 1, 0)), key=lambda q: q[1])])
print("profile along y at x=30, z=20:", [round(p[1], 3) for p in sorted(hits(body, (30, y0 - 10, 20), (0, 1, 0)), key=lambda q: q[1])])

y = y0
while y <= y1 + 1e-9:
    xs = sorted(round(p[0], 3) for p in hits(body, (x0 - 10, y, 0), (1, 0, 0)))
    zs = sorted(round(p[2], 3) for p in hits(body, (0, y, z0 - 10), (0, 0, 1)))
    print(f"y {y:8.3f}  x crossings {xs}  z crossings {zs}")
    y += 1.0
