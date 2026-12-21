"""Print a STEP model's bounding box and volume as JSON: step_volume.py <model.step>.

bbox is [x0, y0, z0, x1, y1, z1] in the file's own frame (no transform); volume is mm^3.
Run with the repository CAD environment (make cad).
"""
import json
import sys

import cadquery as cq

shape = cq.importers.importStep(sys.argv[1]).val()
bb = shape.BoundingBox()
print(json.dumps({"bbox": [bb.xmin, bb.ymin, bb.zmin, bb.xmax, bb.ymax, bb.zmax], "volume": shape.Volume()}))
