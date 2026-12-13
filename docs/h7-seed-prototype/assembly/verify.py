"""Read the assembly STEP back and check it: every part with its bounding box in the box frame, the Seed's pins and
USB-C socket, the USB-C plug space against J6, and what lies outside the box.

Usage: occ-venv/bin/python -I verify.py <layout.json> <assembly.step>
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from OCP.BRepAlgoAPI import BRepAlgoAPI_Common  # noqa: E402
from OCP.BRepGProp import BRepGProp  # noqa: E402
from OCP.GProp import GProp_GProps  # noqa: E402

import occ_util as U  # noqa: E402


def volume(shape):
    p = GProp_GProps()
    BRepGProp.VolumeProperties_s(shape, p)
    return p.Mass()


def fmt(b):
    return "x %8.3f..%8.3f  y %8.3f..%8.3f  z %8.3f..%8.3f" % b


def main():
    d = json.load(open(sys.argv[1]))
    parts = {names[-1]: s for names, s in U.flatten(sys.argv[2], 1)}
    box = d["box"]
    X, Y, W = box["insideX"]["value"], box["insideY"]["value"], box["walls"]["value"]
    rim, top = box["z"]["rim"]["value"], box["z"]["panelInnerFace"]["value"] + box["topPanel"]["value"]
    plate_bottom = box["z"]["backPlateCentreFace"]["value"] - box["topPanel"]["value"]

    print(f"{len(parts)} parts (box frame: x from the left wall's inner face, y from the rear wall's inner face, z from the main board's top face)")
    boxes = {}
    for name, s in parts.items():
        b = U.bbox_box_frame(s)
        boxes[name] = b
        print(f"  {name:45s} {fmt(b)}")

    print("\nOutside the box's outer envelope (x %.2f..%.2f, y %.2f..%.2f, z %.2f..%.2f):" % (-W, X + W, -W, Y + W, plate_bottom, top))
    outside = 0
    for name, b in boxes.items():
        over = [b[0] < -W - 1e-6, b[1] > X + W + 1e-6, b[2] < -W - 1e-6, b[3] > Y + W + 1e-6, b[4] < plate_bottom - 1e-6, b[5] > top + 1e-6]
        if any(over):
            outside += 1
            print(f"  {name}: {fmt(b)}")
    if outside == 0:
        print("  none")
    print("\nInside the envelope but past an inner wall face or the panel's inner face (into a wall or the panel):")
    for name, b in boxes.items():
        if name in ("box", "back plate"):
            continue
        past = []
        if b[0] < -1e-6:
            past.append(f"left wall by {-b[0]:.3f}")
        if b[1] > X + 1e-6:
            past.append(f"right wall by {b[1] - X:.3f}")
        if b[2] < -1e-6:
            past.append(f"rear wall by {-b[2]:.3f}")
        if b[3] > Y + 1e-6:
            past.append(f"front wall by {b[3] - Y:.3f}")
        if b[5] > box["z"]["panelInnerFace"]["value"] + 1e-6:
            past.append(f"panel by {b[5] - box['z']['panelInnerFace']['value']:.3f}")
        if past:
            print(f"  {name}: {', '.join(past)}")

    rear, front = U.seed_pins(parts["Seed"])
    print(f"\nSeed pins read back (sections at z -4..-3): {len(rear)} on the rear row, {len(front)} on the front row")
    for label, p, t in (("pin 1", rear[0], d["seed"]["pin1"]), ("pin 20", rear[-1], d["seed"]["pin20"]),
                        ("pin 40", front[0], d["seed"]["pin40"]), ("pin 21", front[-1], d["seed"]["pin21"])):
        print(f"  {label}: landed ({p[0]:.4f}, {p[1]:.4f}), target ({t['x']:.4f}, {t['y']:.4f}), error ({p[0] - t['x']:+.4f}, {p[1] - t['y']:+.4f})")
    j1 = next(a for a in d["anchors"] if a["ref"] == "J1")
    print(f"  J1 pad 1 (anchor origin) ({j1['x']}, {j1['y']})")

    usb = boxes["Seed USB-C socket"]
    sb = boxes["Seed"]
    print(f"\nSeed board x {sb[0]:.3f}..{sb[1]:.3f}; USB-C socket x {usb[0]:.3f}..{usb[1]:.3f}, y {usb[2]:.3f}..{usb[3]:.3f}, z {usb[4]:.3f}..{usb[5]:.3f}")
    side = "LEFT" if usb[0] < sb[0] + 1 and (usb[0] + usb[1]) / 2 < (sb[0] + sb[1]) / 2 else "RIGHT"
    print(f"  the socket sits at the Seed's {'low' if side == 'LEFT' else 'high'}-x end and its mouth (x {usb[0]:.3f}) faces the {side} wall (x 0); distance to the left wall's inner face {usb[0]:.3f}")

    plug = parts["USB-C plug space (volume)"]
    print("\nUSB-C plug space against each part:")
    for name, s in parts.items():
        if name == "USB-C plug space (volume)" or "(volume)" in name:
            continue
        common = BRepAlgoAPI_Common(plug, s).Shape()
        v = volume(common)
        if v > 1e-6:
            b = U.bbox_box_frame(common)
            print(f"  {name}: overlap {v:.2f} mm^3, {fmt(b)}")
    pb, j6 = boxes["USB-C plug space (volume)"], boxes["J6 NMJ6HCD2 (Neutrik model)"]
    gap = [max(pb[0] - j6[1], j6[0] - pb[1]), max(pb[2] - j6[3], j6[2] - pb[3]), max(pb[4] - j6[5], j6[4] - pb[5])]
    print(f"  bounding-box separation plug space to J6 (negative = overlap): x {gap[0]:.3f}, y {gap[1]:.3f}, z {gap[2]:.3f}")


main()
