"""Write an assembly STEP of two named 5 mm cubes, "a" and "b", overlapping by 1 mm along X (25 mm^3): fixture_overlap.py <out.step>."""
import sys

import cadquery as cq

assy = cq.Assembly(name="fixture")
assy.add(cq.Workplane("XY").box(5, 5, 5).val(), name="a")
assy.add(cq.Workplane("XY").box(5, 5, 5).translate((4, 0, 0)).val(), name="b")
assy.export(sys.argv[1])
