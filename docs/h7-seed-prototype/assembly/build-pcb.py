"""Make scratch .kicad_pcb files for the h7 Seed prototype's STEP assembly: the main board and the two hung
footswitch boards, each footprint loaded from its library and placed at its anchor pose.

Run with KiCad's bundled Python (it carries pcbnew):
  .../KiCad.app/Contents/Frameworks/Python.framework/Versions/Current/bin/python3 -I build-pcb.py <layout.json> <repo> <outdir>

FRAME MAP. A box-frame point (x, y) is written as the KiCad board point (x, y) unchanged: the box frame is seen from
above with y growing toward the player, and KiCad's board view is seen from above with y growing down the screen, so
with the rear wall at the top of the screen the two agree (box.ts says the same). Every pad is checked against the
pose convention of layout/pose.ts (placeLocal) after placement; a mismatch throws.

The hung boards carry the B3F-1000 centred on each footswitch axis (CR-SEED-HUNG-STANDOFF: "the B3F body (6 x 6
centred on the axis)"); the footprint's F.Fab circle centre (3.25, 2.25) is the plunger axis.
"""
import json
import os
import sys

import pcbnew

KICAD_FP = "/Applications/KiCad/KiCad.app/Contents/SharedSupport/footprints"
B3F = "Button_Switch_THT:SW_TH_Tactile_Omron_B3F-100x"
B3F_AXIS_LOCAL = (3.25, 2.25)
AXIS_HOLE_D = 7.0
STANDOFF_HOLE_D = 3.2

COS = {0: 1, 90: 0, 180: -1, 270: 0}
SIN = {0: 0, 90: 1, 180: 0, 270: -1}


def place_local(pose, u, v):
    """layout/pose.ts placeLocal: KiCad's convention, the bottom side mirrored v -> -v first."""
    if pose["side"] == "bottom":
        v = -v
    c, s = COS[pose["rotation"]], SIN[pose["rotation"]]
    return pose["x"] + u * c + v * s, pose["y"] - u * s + v * c


def lib_path(lib, repo):
    if lib == "h7_seed_prototype":
        return os.path.join(repo, "circuits/h7-seed-prototype/footprints.pretty")
    return os.path.join(KICAD_FP, lib + ".pretty")


def mm(v):
    return pcbnew.FromMM(v)


def add_outline(board, pts):
    for a, b in zip(pts[:-1], pts[1:]):
        seg = pcbnew.PCB_SHAPE(board)
        seg.SetShape(pcbnew.SHAPE_T_SEGMENT)
        seg.SetStart(pcbnew.VECTOR2I(mm(a["x"]), mm(a["y"])))
        seg.SetEnd(pcbnew.VECTOR2I(mm(b["x"]), mm(b["y"])))
        seg.SetLayer(pcbnew.Edge_Cuts)
        seg.SetWidth(mm(0.05))
        board.Add(seg)


def add_hole(board, x, y, d):
    c = pcbnew.PCB_SHAPE(board)
    c.SetShape(pcbnew.SHAPE_T_CIRCLE)
    c.SetCenter(pcbnew.VECTOR2I(mm(x), mm(y)))
    c.SetEnd(pcbnew.VECTOR2I(mm(x + d / 2), mm(y)))
    c.SetLayer(pcbnew.Edge_Cuts)
    c.SetWidth(mm(0.05))
    board.Add(c)


def add_footprint(board, ref, fpid, pose, repo):
    lib, name = fpid.split(":", 1)
    fp = pcbnew.FootprintLoad(lib_path(lib, repo), name)
    if fp is None:
        raise RuntimeError(f"{ref}: footprint {fpid} did not load from {lib_path(lib, repo)}")
    local_pads = [(p.GetNumber(), pcbnew.ToMM(p.GetPosition().x), pcbnew.ToMM(p.GetPosition().y)) for p in fp.Pads()]
    board.Add(fp)
    fp.SetReference(ref)
    fp.SetPosition(pcbnew.VECTOR2I(mm(pose["x"]), mm(pose["y"])))
    if pose["side"] == "bottom":
        fp.Flip(fp.GetPosition(), pcbnew.FLIP_DIRECTION_TOP_BOTTOM)
    fp.SetOrientationDegrees(pose["rotation"])
    worst = 0.0
    for (num, u, v), pad in zip(local_pads, fp.Pads()):
        ex, ey = place_local(pose, u, v)
        gx, gy = pcbnew.ToMM(pad.GetPosition().x), pcbnew.ToMM(pad.GetPosition().y)
        worst = max(worst, abs(ex - gx), abs(ey - gy))
    if worst > 1e-4:
        raise RuntimeError(f"{ref}: pcbnew put a pad {worst:.4f} mm from layout/pose.ts placeLocal; the flip or rotation convention differs")
    return worst


def new_board(thickness):
    board = pcbnew.BOARD()
    board.GetDesignSettings().SetBoardThickness(mm(thickness))
    return board


def main():
    layout_path, repo, outdir = sys.argv[1], sys.argv[2], sys.argv[3]
    d = json.load(open(layout_path))
    thickness = d["box"]["boardThickness"]["value"]
    report = []

    board = new_board(thickness)
    add_outline(board, d["outlines"]["main"])
    for a in d["anchors"]:
        if a["footprint"] is None:
            add_hole(board, a["x"], a["y"], AXIS_HOLE_D)
            report.append(f"{a['ref']}: no footprint (panel feature); drew the Ø{AXIS_HOLE_D} axis hole")
            continue
        worst = add_footprint(board, a["ref"], a["footprint"], a, repo)
        report.append(f"{a['ref']}: {a['footprint']} at ({a['x']}, {a['y']}) rot {a['rotation']} {a['side']}; pads within {worst:.6f} of placeLocal")
    for key in ("fsw1", "fsw2"):
        for p in d["hung"]["standoffPositions"][key]:
            add_hole(board, p["x"], p["y"], STANDOFF_HOLE_D)
    board.Save(os.path.join(outdir, "main.kicad_pcb"))

    for key, axis_ref in (("fsw1", "FSW1_AXIS"), ("fsw2", "FSW2_AXIS")):
        axis = next(a for a in d["anchors"] if a["ref"] == axis_ref)
        hb = new_board(thickness)
        add_outline(hb, d["outlines"][key])
        for p in d["hung"]["standoffPositions"][key]:
            add_hole(hb, p["x"], p["y"], STANDOFF_HOLE_D)
        pose = {"x": round(axis["x"] - B3F_AXIS_LOCAL[0], 4), "y": round(axis["y"] - B3F_AXIS_LOCAL[1], 4), "rotation": 0, "side": "top"}
        ref = "SW_" + key.upper()
        worst = add_footprint(hb, ref, B3F, pose, repo)
        report.append(f"{ref}: {B3F} at ({pose['x']}, {pose['y']}) rot 0 top of the {key} hung board; pads within {worst:.6f}")
        hb.Save(os.path.join(outdir, key + ".kicad_pcb"))

    print("\n".join(report))


main()
