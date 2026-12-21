"""Named components of a STEP assembly, read through XCAF (shared by assemble.py and fit_check.py).

`components(step)` returns [(name, located shape)] for each component of the file's free
shapes. A `kicad-cli pcb export step` file names each component by reference and leaves the
board body unnamed ("<board>_PCB"), which becomes "pcb"; the assembly STEP that assemble.py
writes names every body.
"""
from OCP.IFSelect import IFSelect_RetDone
from OCP.STEPCAFControl import STEPCAFControl_Reader
from OCP.TCollection import TCollection_ExtendedString
from OCP.TDataStd import TDataStd_Name
from OCP.TDF import TDF_Label, TDF_LabelSequence
from OCP.TDocStd import TDocStd_Document
from OCP.XCAFDoc import XCAFDoc_DocumentTool


def label_name(label):
    a = TDataStd_Name()
    if label.FindAttribute(TDataStd_Name.GetID_s(), a):
        return a.Get().ToExtString()
    return ""


def components(step):
    """[(name, located shape)] for each component of a STEP assembly."""
    doc = TDocStd_Document(TCollection_ExtendedString("doc"))
    reader = STEPCAFControl_Reader()
    reader.SetNameMode(True)
    if reader.ReadFile(step) != IFSelect_RetDone:
        raise SystemExit(f"cannot read {step}")
    reader.Transfer(doc)
    tool = XCAFDoc_DocumentTool.ShapeTool_s(doc.Main())
    free = TDF_LabelSequence()
    tool.GetFreeShapes(free)
    out = []
    for i in range(1, free.Length() + 1):
        top = free.Value(i)
        top_loc = tool.GetShape_s(top).Location()
        kids = TDF_LabelSequence()
        tool.GetComponents_s(top, kids)
        for k in range(1, kids.Length() + 1):
            comp = kids.Value(k)
            target = TDF_Label()
            tool.GetReferredShape_s(comp, target)
            name, part = label_name(comp), label_name(target)
            if name.startswith("=>") or name == "":
                if not part.endswith("_PCB"):
                    raise SystemExit(f"{step}: an unnamed component ({part}) that is not the board body")
                name = "pcb"
            out.append((name, tool.GetShape_s(comp).Moved(top_loc)))
    return out
