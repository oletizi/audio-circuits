"""Cast vertical lines through a STEP model at given (x, y) points and print every z crossing.

Usage: occ-venv/bin/python -I step_rays.py <file.step> x1,y1 x2,y2 ...
"""
import sys

from OCP.STEPControl import STEPControl_Reader
from OCP.IFSelect import IFSelect_RetDone
from OCP.BRepIntCurveSurface import BRepIntCurveSurface_Inter
from OCP.gp import gp_Lin, gp_Pnt, gp_Dir

r = STEPControl_Reader()
if r.ReadFile(sys.argv[1]) != IFSelect_RetDone:
    raise SystemExit("cannot read")
r.TransferRoots()
shape = r.OneShape()
for arg in sys.argv[2:]:
    x, y = (float(v) for v in arg.split(","))
    inter = BRepIntCurveSurface_Inter()
    inter.Init(shape, gp_Lin(gp_Pnt(x, y, -50), gp_Dir(0, 0, 1)), 1e-6)
    zs = []
    while inter.More():
        zs.append(round(inter.Pnt().Z(), 3))
        inter.Next()
    print(f"({x}, {y}): {sorted(zs)}")
