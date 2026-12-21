"""The SoundSketch assembly: assemble.py seats <job.json> | build <job.json> | names <step>

names: the names of the top-level bodies of an assembly STEP, read back ({names:[...]}).

seats: job {board, parts:[{ref, step, offset, rotate, layer}]}. `board` is a STEP written by
  `kicad-cli pcb export step`, whose components are named by reference. For each part, the
  board-frame Z where KiCad put the model's z = 0: on F.Cu the exported minimum Z minus the
  model's own minimum under its transform; on B.Cu (KiCad turns the model over) the exported
  maximum Z plus that minimum. Prints {seats:[{ref, layer, z}]}.

build: job {board, pose:{rotation, offset}, stacked:[{name, step, rotation, offset}],
  enclosure:[{name, step}], out}. Every component of the board STEP (named by reference; the
  board body, which KiCad names "<board>_PCB", becomes "pcb") is moved by the pose (a proper
  rotation, rows, and an offset: board frame -> enclosure frame); each stacked module is placed
  in the board frame by its own rotation (columns are the model's axes) and offset, then by the
  pose; the enclosure parts are already in the enclosure frame. Writes one STEP whose bodies
  carry those names and prints {step, bodies:[{name, bbox}]}.
"""
import json
import sys

import cadquery as cq
from OCP.gp import gp_Trsf
from OCP.IFSelect import IFSelect_RetDone
from OCP.STEPCAFControl import STEPCAFControl_Reader
from OCP.TCollection import TCollection_ExtendedString
from OCP.TDataStd import TDataStd_Name
from OCP.TDF import TDF_Label, TDF_LabelSequence
from OCP.TDocStd import TDocStd_Document
from OCP.TopLoc import TopLoc_Location
from OCP.XCAFDoc import XCAFDoc_DocumentTool

from step_geometry import transformed


def label_name(label):
    a = TDataStd_Name()
    if label.FindAttribute(TDataStd_Name.GetID_s(), a):
        return a.Get().ToExtString()
    return ""


def board_components(step):
    """[(name, located shape)] for each component of a kicad-cli board STEP."""
    doc = TDocStd_Document(TCollection_ExtendedString("board"))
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


def trsf(rows, offset):
    t = gp_Trsf()
    t.SetValues(rows[0][0], rows[0][1], rows[0][2], offset[0],
                rows[1][0], rows[1][1], rows[1][2], offset[1],
                rows[2][0], rows[2][1], rows[2][2], offset[2])
    return TopLoc_Location(t)


def bbox(shape):
    b = cq.Shape.cast(shape).BoundingBox()
    return [b.xmin, b.ymin, b.zmin, b.xmax, b.ymax, b.zmax]


def seats(job):
    comps = dict(board_components(job["board"]))
    out = []
    for p in job["parts"]:
        if p["ref"] not in comps:
            raise SystemExit(f"{job['board']} has no component {p['ref']}: kicad-cli did not place its model")
        model = transformed(cq.importers.importStep(p["step"]).val(), p["offset"], p["rotate"], [1, 1, 1])
        local_min = model.BoundingBox().zmin
        b = bbox(comps[p["ref"]])
        z = b[2] - local_min if p["layer"] == "F" else b[5] + local_min
        out.append({"ref": p["ref"], "layer": p["layer"], "z": z})
    print(json.dumps({"seats": out}))


def build(job):
    pose = trsf(job["pose"]["rotation"], job["pose"]["offset"])
    bodies = [(name, shape.Moved(pose)) for name, shape in board_components(job["board"])]
    for s in job["stacked"]:
        shape = cq.importers.importStep(s["step"]).val().wrapped
        bodies.append((s["name"], shape.Moved(trsf(s["rotation"], s["offset"])).Moved(pose)))
    for e in job["enclosure"]:
        bodies.append((e["name"], cq.importers.importStep(e["step"]).val().wrapped))
    names = [n for n, _ in bodies]
    dup = sorted({n for n in names if names.count(n) > 1})
    if dup:
        raise SystemExit(f"duplicate body names: {dup}")
    assy = cq.Assembly(name="soundsketch-125B")
    for name, shape in bodies:
        assy.add(cq.Shape.cast(shape), name=name)
    assy.export(job["out"])
    print(json.dumps({"step": job["out"], "bodies": [{"name": n, "bbox": bbox(s)} for n, s in bodies]}))


mode, arg = sys.argv[1], sys.argv[2]
if mode == "names":
    print(json.dumps({"names": [n for n, _ in board_components(arg)]}))
    sys.exit(0)
with open(arg) as f:
    job = json.load(f)
if mode == "seats":
    seats(job)
elif mode == "build":
    build(job)
else:
    raise SystemExit("usage: assemble.py seats|build <job.json> | names <step>")
