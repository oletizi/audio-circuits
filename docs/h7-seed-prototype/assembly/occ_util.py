"""OpenCascade helpers for the h7 Seed prototype STEP assembly (assemble.py, verify.py).

OUTPUT FRAME. The assembly is written in a right-handed frame: X = box x (from the left wall's inner face), Y = -box y
(so the rear wall's inner face is Y = 0 and the player is toward -Y), Z = box z (z = 0 at the main board's top face,
up positive). The box frame itself is left-handed with z up (box.ts), so y is negated to make every rigid motion a
proper rotation; `to_out` and `from_out` are the only places the sign appears.
"""
from OCP.STEPCAFControl import STEPCAFControl_Reader, STEPCAFControl_Writer
from OCP.STEPControl import STEPControl_AsIs
from OCP.TDocStd import TDocStd_Document
from OCP.TCollection import TCollection_ExtendedString
from OCP.XCAFDoc import XCAFDoc_DocumentTool, XCAFDoc_ColorGen
from OCP.XCAFApp import XCAFApp_Application
from OCP.TDF import TDF_Label
from OCP.OCP.collections import Sequence_TDF_Label
from OCP.TDataStd import TDataStd_Name
from OCP.Bnd import Bnd_Box
from OCP.BRepBndLib import BRepBndLib
from OCP.TopLoc import TopLoc_Location
from OCP.IFSelect import IFSelect_RetDone
from OCP.gp import gp_Trsf, gp_Pnt, gp_Vec, gp_Ax2, gp_Dir
from OCP.BRepBuilderAPI import BRepBuilderAPI_MakePolygon, BRepBuilderAPI_MakeFace
from OCP.BRepPrimAPI import BRepPrimAPI_MakePrism, BRepPrimAPI_MakeBox, BRepPrimAPI_MakeCylinder
from OCP.Quantity import Quantity_Color, Quantity_TypeOfColor

BOARD_THICKNESS = 1.6
COS = {0: 1, 90: 0, 180: -1, 270: 0}
SIN = {0: 0, 90: 1, 180: 0, 270: -1}


def to_out(x, y, z):
    return (x, -y, z)


def from_out(X, Y, Z):
    return (X, -Y, Z)


def place_local(pose, u, v):
    """layout/pose.ts placeLocal: KiCad's convention, a bottom-side footprint mirrored v -> -v first."""
    if pose["side"] == "bottom":
        v = -v
    c, s = COS[pose["rotation"]], SIN[pose["rotation"]]
    return pose["x"] + u * c + v * s, pose["y"] - u * s + v * c


def footprint_point(pose, u, v, w, top_face_z):
    """A footprint-local point (u, v in the footprint's plane, v down the screen; w off the mounting face, away
    from the board) in the output frame. A top part's mounting face is the top face; a bottom part's is the
    underside, top_face_z - 1.6, and w then runs downward."""
    x, y = place_local(pose, u, v)
    z = top_face_z + w if pose["side"] == "top" else top_face_z - BOARD_THICKNESS - w
    return to_out(x, y, z)


def affine_trsf(fn):
    """A gp_Trsf from an affine map fn(p) -> output point, read off its images of the origin and unit vectors.
    Throws unless the linear part is a proper rotation (determinant +1, orthonormal)."""
    o = fn(0.0, 0.0, 0.0)
    cols = [tuple(a - b for a, b in zip(fn(*e), o)) for e in ((1, 0, 0), (0, 1, 0), (0, 0, 1))]
    m = [[cols[j][i] for j in range(3)] for i in range(3)]
    det = (m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
           + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]))
    if abs(det - 1) > 1e-9:
        raise ValueError(f"the map is not a proper rotation (determinant {det:.6f}); it would mirror the part")
    t = gp_Trsf()
    t.SetValues(m[0][0], m[0][1], m[0][2], o[0], m[1][0], m[1][1], m[1][2], o[1], m[2][0], m[2][1], m[2][2], o[2])
    return t


def moved(shape, trsf):
    return shape.Moved(TopLoc_Location(trsf))


def bbox(shape):
    b = Bnd_Box()
    BRepBndLib.AddOptimal_s(shape, b, False, False)
    if b.IsVoid():
        return None
    lo, hi = b.CornerMin(), b.CornerMax()
    return (lo.X(), lo.Y(), lo.Z(), hi.X(), hi.Y(), hi.Z())


def bbox_box_frame(shape):
    """The bounding box in the box frame: x, y, z ranges."""
    b = bbox(shape)
    if b is None:
        return None
    return (b[0], b[3], -b[4], -b[1], b[2], b[5])


def name_of(label):
    attr = TDataStd_Name()
    if label.FindAttribute(TDataStd_Name.GetID_s(), attr):
        return attr.Get().ToExtString()
    return "?"


def read_xcaf(path):
    doc = TDocStd_Document(TCollection_ExtendedString("MDTV-XCAF"))
    XCAFApp_Application.GetApplication_s().InitDocument(doc)
    r = STEPCAFControl_Reader()
    r.SetNameMode(True)
    r.SetColorMode(True)
    if r.ReadFile(path) != IFSelect_RetDone:
        raise RuntimeError(f"cannot read STEP {path}")
    if not r.Transfer(doc):
        raise RuntimeError(f"cannot transfer STEP {path}")
    return doc, XCAFDoc_DocumentTool.ShapeTool_s(doc.Main())


def flatten(path, depth):
    """Each label `depth` levels below the file's single free shape (or a leaf above it), as (names, located shape)."""
    doc, st = read_xcaf(path)
    free = Sequence_TDF_Label()
    st.GetFreeShapes(free)
    out = []

    def walk(label, loc, names, d):
        comps = Sequence_TDF_Label()
        if d >= depth or not st.GetComponents_s(label, comps, False) or comps.Length() == 0:
            out.append((names + [name_of(label)], st.GetShape_s(label).Moved(loc)))
            return
        for i in range(1, comps.Length() + 1):
            c = comps.Value(i)
            ref = TDF_Label()
            st.GetReferredShape_s(c, ref)
            walk(ref, loc.Multiplied(st.GetLocation_s(c)), names + [name_of(label)], d + 1)

    for i in range(1, free.Length() + 1):
        walk(free.Value(i), TopLoc_Location(), [], 0)
    return out


def prism(polygon_out, z0, z1):
    """A vertical prism over a closed polygon of output-frame (X, Y) points, from z0 to z1."""
    poly = BRepBuilderAPI_MakePolygon()
    pts = polygon_out[:-1] if polygon_out[0] == polygon_out[-1] else polygon_out
    for X, Y in pts:
        poly.Add(gp_Pnt(X, Y, z0))
    poly.Close()
    face = BRepBuilderAPI_MakeFace(poly.Wire(), True).Face()
    return BRepPrimAPI_MakePrism(face, gp_Vec(0, 0, z1 - z0)).Shape()


def box_xyz(x0, x1, y0, y1, z0, z1):
    """An axis-aligned box given in the BOX frame ranges, built in the output frame."""
    return BRepPrimAPI_MakeBox(gp_Pnt(x0, -y1, z0), gp_Pnt(x1, -y0, z1)).Shape()


def cylinder_z(x, y, r, z0, z1):
    ax = gp_Ax2(gp_Pnt(x, -y, z0), gp_Dir(0, 0, 1))
    return BRepPrimAPI_MakeCylinder(ax, r, z1 - z0).Shape()


def slice_solids(shape, z0, z1):
    """The solids of `shape` inside the slab z0..z1 (output frame, over the whole plan), each as a box-frame bbox."""
    from OCP.BRepAlgoAPI import BRepAlgoAPI_Common
    from OCP.TopExp import TopExp_Explorer
    from OCP.TopAbs import TopAbs_SOLID
    slab = BRepPrimAPI_MakeBox(gp_Pnt(-1000, -1000, z0), gp_Pnt(1000, 1000, z1)).Shape()
    cut = BRepAlgoAPI_Common(shape, slab).Shape()
    out = []
    ex = TopExp_Explorer(cut, TopAbs_SOLID)
    while ex.More():
        out.append(bbox_box_frame(ex.Current()))
        ex.Next()
    return out


def seed_pins(seed_shape):
    """The Seed's 40 pins, read from the geometry: sliced at box z -4..-3, between the main board's underside (-1.6)
    and the Seed header's insulator (from -7.58), where only the pins pass. Returns (rear row, front row), each sorted
    by x, as (x, y) centres."""
    cuts = slice_solids(seed_shape, -4.0, -3.0)
    centres = [((b[0] + b[1]) / 2, (b[2] + b[3]) / 2) for b in cuts]
    if len(centres) != 40:
        raise RuntimeError(f"expected 40 Seed pin sections at z -4..-3, found {len(centres)}")
    mid = sum(c[1] for c in centres) / 40
    return sorted(c for c in centres if c[1] < mid), sorted(c for c in centres if c[1] >= mid)


class Assembly:
    """An XCAF document holding one top assembly whose components are named parts."""

    def __init__(self, name):
        self.doc = TDocStd_Document(TCollection_ExtendedString("MDTV-XCAF"))
        XCAFApp_Application.GetApplication_s().InitDocument(self.doc)
        self.st = XCAFDoc_DocumentTool.ShapeTool_s(self.doc.Main())
        self.ct = XCAFDoc_DocumentTool.ColorTool_s(self.doc.Main())
        self.top = self.st.NewShape()
        TDataStd_Name.Set_s(self.top, TCollection_ExtendedString(name))
        self.names = []
        self.protos = {}

    def _colour(self, lab, rgb):
        if rgb is not None:
            self.ct.SetColor(lab, Quantity_Color(rgb[0], rgb[1], rgb[2], Quantity_TypeOfColor.Quantity_TOC_RGB), XCAFDoc_ColorGen)

    def _claim(self, name):
        if name in self.names:
            raise ValueError(f"duplicate part name {name}")
        self.names.append(name)

    def add(self, name, shape, rgb=None, as_assembly=False):
        """A part of its own. as_assembly keeps a compound's shared sub-shapes as shared prototypes (the Seed)."""
        self._claim(name)
        lab = self.st.AddShape(shape, as_assembly)
        TDataStd_Name.Set_s(lab, TCollection_ExtendedString(name))
        comp = self.st.AddComponent(self.top, lab, TopLoc_Location())
        TDataStd_Name.Set_s(comp, TCollection_ExtendedString(name))
        self._colour(lab, rgb)

    def add_instance(self, name, prototype_name, base, trsf, rgb=None):
        """A named one-component sub-assembly holding `base` at `trsf`: the geometry of a model used several times is
        written once, and each use still carries its own name (designator) in the tree."""
        self._claim(name)
        if prototype_name not in self.protos:
            lab = self.st.AddShape(base, False)
            TDataStd_Name.Set_s(lab, TCollection_ExtendedString(prototype_name))
            self._colour(lab, rgb)
            self.protos[prototype_name] = lab
        inst = self.st.NewShape()
        TDataStd_Name.Set_s(inst, TCollection_ExtendedString(name))
        c = self.st.AddComponent(inst, self.protos[prototype_name], TopLoc_Location(trsf))
        TDataStd_Name.Set_s(c, TCollection_ExtendedString(prototype_name))
        comp = self.st.AddComponent(self.top, inst, TopLoc_Location())
        TDataStd_Name.Set_s(comp, TCollection_ExtendedString(name))

    def write(self, path):
        """Writes AP214 without p-curves (2D curves on surfaces), which a viewer rebuilds and which roughly double the
        file; the 3D geometry is unchanged."""
        from OCP.Interface import Interface_Static
        Interface_Static.SetIVal_s("write.surfacecurve.mode", 0)
        self.st.UpdateAssemblies()
        w = STEPCAFControl_Writer()
        w.SetNameMode(True)
        w.SetColorMode(True)
        if not w.Transfer(self.doc, STEPControl_AsIs):
            raise RuntimeError("STEP transfer failed")
        if w.Write(path) != IFSelect_RetDone:
            raise RuntimeError(f"cannot write {path}")
