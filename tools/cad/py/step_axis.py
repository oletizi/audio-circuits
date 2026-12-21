"""Find the plug bore of a jack model and its height above the seating plane; print JSON.

Usage: step_axis.py <model.step> [--offset x y z] [--rotate rx ry rz] [--scale sx sy sz]

The model is placed as step_geometry.py places it (KiCad's transform), so Z is up from the
board. The plug axis is taken to run along Y. Output:
  bores        every cylindrical face whose axis is parallel to Y and at least MIN_LEN_MM long:
               [{radius, x, z, y0, y1}], widest first; x and z locate the axis
  underside    the lowest broad horizontal face of the body: {z, x0, x1, y0, y1}
  seat         Z of the lowest horizontal face at least FOOT_MM across in X and Y that is not
               a pin end (zmin above PIN_END_MM): the feet the part stands on, hence the
               seating plane the PCB meets
  top          the model's highest Z

Run with the repository CAD environment (make cad); see tools/cad/env.ts.
"""
import argparse
import json

import cadquery as cq

from step_geometry import transformed

MIN_LEN_MM = 8.0
BROAD_MM = 10.0
FLAT_MM = 0.01
FOOT_MM = 0.4
FOOT_LEN_MM = 1.0
PIN_END_MM = -1.0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("step")
    ap.add_argument("--offset", nargs=3, type=float, default=[0.0, 0.0, 0.0])
    ap.add_argument("--rotate", nargs=3, type=float, default=[0.0, 0.0, 0.0])
    ap.add_argument("--scale", nargs=3, type=float, default=[1.0, 1.0, 1.0])
    a = ap.parse_args()
    shape = transformed(cq.importers.importStep(a.step).val(), a.offset, a.rotate, a.scale)

    bores = []
    flats = []
    feet = []
    for face in shape.Faces():
        fb = face.BoundingBox()
        if face.geomType() == "CYLINDER":
            ln = fb.ymax - fb.ymin
            dx = fb.xmax - fb.xmin
            dz = fb.zmax - fb.zmin
            # A cylinder along Y has equal X and Z extents (a full circle) and a long Y extent.
            if ln >= MIN_LEN_MM and abs(dx - dz) < 0.05 and dx > 1.0:
                bores.append({
                    "radius": dx / 2, "x": (fb.xmin + fb.xmax) / 2, "z": (fb.zmin + fb.zmax) / 2,
                    "y0": fb.ymin, "y1": fb.ymax,
                })
        if fb.zmax - fb.zmin < FLAT_MM and fb.xmax - fb.xmin >= BROAD_MM and fb.ymax - fb.ymin >= BROAD_MM:
            flats.append({"z": fb.zmin, "x0": fb.xmin, "x1": fb.xmax, "y0": fb.ymin, "y1": fb.ymax})

        if (fb.zmax - fb.zmin < FLAT_MM and fb.xmax - fb.xmin >= FOOT_MM and fb.ymax - fb.ymin >= FOOT_LEN_MM
                and fb.zmin > PIN_END_MM):
            feet.append(fb.zmin)

    if not flats or not feet:
        raise SystemExit("no broad horizontal face found; the model's body underside cannot be located")
    bores.sort(key=lambda b: -b["radius"])
    print(json.dumps({"bores": bores, "underside": min(flats, key=lambda f: f["z"]),
                      "seat": min(feet), "top": shape.BoundingBox().zmax}))


if __name__ == "__main__":
    main()
