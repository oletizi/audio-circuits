"""An assembly STEP with some of its named bodies translated: move_assembly.py <in.step> <moves.json> <out.step>

moves.json: {name: [dx, dy, dz]}, the same moves fit_check.py measures with (the build state:
the board at the face-part fit, the pots and toggles raised to the face). Every body of the
input is written, under its own name, moved where `moves` names it and unchanged otherwise, so
the STEP shows the state the checks measured. Prints {step, moved:[names]}.
"""
import json
import sys

import cadquery as cq
from OCP.gp import gp_Trsf, gp_Vec
from OCP.TopLoc import TopLoc_Location

from xcaf import components

src, moves_file, out = sys.argv[1], sys.argv[2], sys.argv[3]
with open(moves_file) as f:
    moves = json.load(f)
bodies = components(src)
names = {n for n, _ in bodies}
for n in moves:
    if n not in names:
        raise SystemExit(f"{src} has no body {n} to move")
assy = cq.Assembly(name="soundsketch-125B-build-state")
for name, shape in bodies:
    if name in moves:
        t = gp_Trsf()
        t.SetTranslation(gp_Vec(*moves[name]))
        shape = shape.Moved(TopLoc_Location(t))
    assy.add(cq.Shape.cast(shape), name=name)
assy.export(out)
print(json.dumps({"step": out, "moved": sorted(moves)}))
