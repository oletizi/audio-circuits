"""Write a STEP box for tests: fixture_box.py <out.step> [--bump].

The box is 10 x 6 x 4 mm, centred in X and Y with its bottom on z = 0. With --bump a
3 x 2 x 2 mm block sits on one top corner, so the part has no symmetry a wrong rotation
order could hide behind.
"""
import argparse

import cadquery as cq

ap = argparse.ArgumentParser()
ap.add_argument("out")
ap.add_argument("--bump", action="store_true")
a = ap.parse_args()

body = cq.Workplane("XY").box(10, 6, 4, centered=(True, True, False))
if a.bump:
    body = body.union(cq.Workplane("XY").box(3, 2, 2, centered=(True, True, False)).translate((3.5, 2, 4)))
cq.exporters.export(body, a.out)
