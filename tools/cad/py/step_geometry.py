"""Measure a STEP model the way a KiCad footprint places it, and print JSON.

Usage: step_geometry.py <model.step> [--offset x y z] [--rotate rx ry rz] [--scale sx sy sz]

Output, in footprint coordinates (mm; X right, Y down as in the footprint, Z up from the board):
  bbox         [x0, y0, z0, x1, y1, z1]
  levels       horizontal faces grouped by height: [{z, x0, y0, x1, y1, faces, broadFaces}],
               lowest first; broadFaces counts faces at least 3 mm wide in X and in Y
               (body, not pin ends)
  narrowFaces  every face narrower than 2.5 mm in X and Y that reaches the board surface
               (lowest point at or below z 0.1): {x, y, z} with z the face's lowest point.
               Pin ends, pin sides, cone tips and standoff feet; tools/cad/check-model.ts
               clusters them into pins.

KiCad's model transform, as applied here: scale, then rotate about X, then Y, then Z by
the NEGATED file angles, then add the offset; footprint Y is the negation of model Y.
tests/cad/kicad-reference.test.ts checks this convention against kicad-cli's own export.

Run with the repository CAD environment (make cad); see tools/cad/env.ts.
"""
import argparse
import json
from collections import defaultdict

import cadquery as cq

PIN_MAX_MM = 2.5
BROAD_MM = 3.0
FLAT_MM = 0.01
SURFACE_MM = 0.1


def transformed(shape, offset, rotate, scale):
    if len(set(scale)) != 1:
        raise SystemExit("non-uniform model scale is not supported: KiCad scales per axis, this reader scales uniformly")
    if scale[0] != 1.0:
        shape = shape.scale(scale[0])
    origin = cq.Vector(0, 0, 0)
    axes = (cq.Vector(1, 0, 0), cq.Vector(0, 1, 0), cq.Vector(0, 0, 1))
    for axis, angle in zip(axes, rotate):
        if angle:
            shape = shape.rotate(origin, axis, -angle)
    return shape.translate(cq.Vector(*offset))


def to_footprint(x0, y0, x1, y1):
    """Model Y is up, footprint Y is down."""
    return x0, -y1, x1, -y0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("step")
    ap.add_argument("--offset", nargs=3, type=float, default=[0.0, 0.0, 0.0])
    ap.add_argument("--rotate", nargs=3, type=float, default=[0.0, 0.0, 0.0])
    ap.add_argument("--scale", nargs=3, type=float, default=[1.0, 1.0, 1.0])
    a = ap.parse_args()

    shape = transformed(cq.importers.importStep(a.step).val(), a.offset, a.rotate, a.scale)
    bb = shape.BoundingBox()
    bx0, by0, bx1, by1 = to_footprint(bb.xmin, bb.ymin, bb.xmax, bb.ymax)

    groups = defaultdict(list)
    narrow = []
    for face in shape.Faces():
        fb = face.BoundingBox()
        if fb.zmax - fb.zmin < FLAT_MM:
            groups[round(fb.zmin, 2)].append(fb)
        if fb.xmax - fb.xmin < PIN_MAX_MM and fb.ymax - fb.ymin < PIN_MAX_MM and fb.zmin <= SURFACE_MM:
            narrow.append({"x": (fb.xmin + fb.xmax) / 2, "y": -(fb.ymin + fb.ymax) / 2, "z": fb.zmin})

    levels = []
    for z in sorted(groups):
        boxes = groups[z]
        x0, y0, x1, y1 = to_footprint(
            min(b.xmin for b in boxes), min(b.ymin for b in boxes),
            max(b.xmax for b in boxes), max(b.ymax for b in boxes),
        )
        broad = sum(1 for b in boxes if b.xmax - b.xmin >= BROAD_MM and b.ymax - b.ymin >= BROAD_MM)
        levels.append({"z": z, "x0": x0, "y0": y0, "x1": x1, "y1": y1, "faces": len(boxes), "broadFaces": broad})

    print(json.dumps({"bbox": [bx0, by0, bb.zmin, bx1, by1, bb.zmax], "levels": levels, "narrowFaces": narrow}))


if __name__ == "__main__":
    main()
