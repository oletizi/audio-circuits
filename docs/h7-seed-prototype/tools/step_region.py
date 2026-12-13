"""Bounding box of a STEP model's material inside an axis-aligned region (model frame).

Usage: occ-venv/bin/python -I step_region.py <file.step> xmin xmax ymin ymax zmin zmax
"""
import sys

from OCP.STEPControl import STEPControl_Reader
from OCP.IFSelect import IFSelect_RetDone
from OCP.BRepPrimAPI import BRepPrimAPI_MakeBox
from OCP.BRepAlgoAPI import BRepAlgoAPI_Common
from OCP.gp import gp_Pnt
from OCP.Bnd import Bnd_Box
from OCP.BRepBndLib import BRepBndLib
from OCP.BRepGProp import BRepGProp
from OCP.GProp import GProp_GProps

path = sys.argv[1]
x0, x1, y0, y1, z0, z1 = (float(v) for v in sys.argv[2:8])
r = STEPControl_Reader()
if r.ReadFile(path) != IFSelect_RetDone:
    raise SystemExit("cannot read")
r.TransferRoots()
shape = r.OneShape()
box = BRepPrimAPI_MakeBox(gp_Pnt(x0, y0, z0), gp_Pnt(x1, y1, z1)).Shape()
common = BRepAlgoAPI_Common(shape, box).Shape()
p = GProp_GProps()
BRepGProp.VolumeProperties_s(common, p)
if p.Mass() < 1e-9:
    print("region", sys.argv[2:8], "EMPTY (volume 0)")
else:
    b = Bnd_Box()
    BRepBndLib.AddOptimal_s(common, b, False, False)
    lo, hi = b.CornerMin(), b.CornerMax()
    print("region", sys.argv[2:8], "material x %.3f..%.3f y %.3f..%.3f z %.3f..%.3f vol %.3f" % (lo.X(), hi.X(), lo.Y(), hi.Y(), lo.Z(), hi.Z(), p.Mass()))
