"""Write a STEP file holding two separate boxes (two solids) for tests: fixture_two_solids.py <out.step>."""
import sys

import cadquery as cq

a = cq.Workplane("XY").box(5, 5, 5, centered=(True, True, False))
b = cq.Workplane("XY").box(5, 5, 5, centered=(True, True, False)).translate((20, 0, 0))
cq.exporters.export(cq.Workplane("XY").add(cq.Compound.makeCompound([a.val(), b.val()])), sys.argv[1])
