"""Print a STEP file's top-level XCAF labels (name, located bounding box), one level of components deep.

Usage: occ-venv/bin/python -I probe-step.py <file.step> [depth]
"""
import sys

from OCP.STEPCAFControl import STEPCAFControl_Reader
from OCP.TDocStd import TDocStd_Document
from OCP.TCollection import TCollection_ExtendedString
from OCP.XCAFDoc import XCAFDoc_DocumentTool
from OCP.TDF import TDF_Label
from OCP.OCP.collections import Sequence_TDF_Label as TDF_LabelSequence
from OCP.TDataStd import TDataStd_Name
from OCP.Bnd import Bnd_Box
from OCP.BRepBndLib import BRepBndLib
from OCP.TopLoc import TopLoc_Location
from OCP.IFSelect import IFSelect_RetDone


def name_of(label):
    attr = TDataStd_Name()
    if label.FindAttribute(TDataStd_Name.GetID_s(), attr):
        return attr.Get().ToExtString()
    return "?"


def bbox(shape):
    b = Bnd_Box()
    BRepBndLib.AddOptimal_s(shape, b, False, False)
    if b.IsVoid():
        return None
    lo, hi = b.CornerMin(), b.CornerMax()
    return [round(v, 3) for v in (lo.X(), lo.Y(), lo.Z(), hi.X(), hi.Y(), hi.Z())]


def walk(st, label, loc, depth, maxdepth):
    shape = st.GetShape_s(label)
    print("  " * depth + f"{name_of(label)} {bbox(shape.Moved(loc))}")
    if depth >= maxdepth:
        return
    comps = TDF_LabelSequence()
    st.GetComponents_s(label, comps, False)
    for i in range(1, comps.Length() + 1):
        c = comps.Value(i)
        ref = TDF_Label()
        st.GetReferredShape_s(c, ref)
        walk(st, ref, loc.Multiplied(st.GetLocation_s(c)), depth + 1, maxdepth)


def main():
    doc = TDocStd_Document(TCollection_ExtendedString("doc"))
    r = STEPCAFControl_Reader()
    r.SetNameMode(True)
    if r.ReadFile(sys.argv[1]) != IFSelect_RetDone:
        raise RuntimeError("read failed")
    r.Transfer(doc)
    st = XCAFDoc_DocumentTool.ShapeTool_s(doc.Main())
    free = TDF_LabelSequence()
    st.GetFreeShapes(free)
    maxdepth = int(sys.argv[2]) if len(sys.argv) > 2 else 1
    for i in range(1, free.Length() + 1):
        walk(st, free.Value(i), TopLoc_Location(), 0, maxdepth)


main()
