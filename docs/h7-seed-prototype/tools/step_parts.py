"""List every solid in a STEP file with its tight bounding box and volume, sorted by z then x.

Usage: occ-venv/bin/python -I step_parts.py <file.step>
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


def bbox(shape):
    b = Bnd_Box()
    BRepBndLib.AddOptimal_s(shape, b, False, False)
    lo, hi = b.CornerMin(), b.CornerMax()
    return (lo.X(), lo.Y(), lo.Z(), hi.X(), hi.Y(), hi.Z())


r = STEPControl_Reader()
if r.ReadFile(sys.argv[1]) != IFSelect_RetDone:
    raise SystemExit("cannot read")
r.TransferRoots()
shape = r.OneShape()
print("whole", [round(v, 3) for v in bbox(shape)])
rows = []
ex = TopExp_Explorer(shape, TopAbs_SOLID)
while ex.More():
    s = ex.Current()
    p = GProp_GProps()
    BRepGProp.VolumeProperties_s(s, p)
    rows.append((bbox(s), p.Mass()))
    ex.Next()
for (x0, y0, z0, x1, y1, z1), v in sorted(rows, key=lambda r: (round(r[0][2], 1), r[0][0])):
    print(f"x {x0:8.3f}..{x1:8.3f}  y {y0:8.3f}..{y1:8.3f}  z {z0:7.3f}..{z1:7.3f}  ({x1-x0:6.2f} x {y1-y0:6.2f} x {z1-z0:5.2f})  vol {v:9.2f}")
print(len(rows), "solids")
