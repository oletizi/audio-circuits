"""The `pcbnew` half of `tools/pcb/place-anchors.ts`: footprints to poses, and footprint Edge.Cuts graphics removed.

Three operations on one load and one save, each optional, in this order:

1. `stripEdgeCuts`: every graphic a FOOTPRINT carries on Edge.Cuts is removed from that footprint instance on this
   board. The library is not touched. KiCad merges footprint Edge.Cuts into the board outline, so a footprint that
   draws its own edge (the SJ1-3523N's nose notch) makes a board with a declared outline read as malformed.
2. `anchors`: each anchored footprint to its pose, on its side, LOCKED.
2b. `sides`: each named footprint put on its side by KiCad's flip about its own position, and nothing else: its lock
   is left as it is, and a LOCKED footprint on the wrong side is refused here as well as by the caller, because a
   locked footprint is an anchor and an anchor never moves. The layout runner (`./run-stage.ts`) uses it to put an
   underside block's parts on B.Cu before seeding, since the pinned seeder does not change a part's side (controller
   ruling R33).
3. `park`: groups of footprints laid out off the board, UNLOCKED, in the order given. Each group's members are set to
   their poses relative to the group, the group's extent is measured from KiCad's own bounding boxes (text
   excluded), and the group is moved, whole, to the next place in rows `width` wide from `origin`, `gap` apart.
   Rows and places are on a 0.1 mm grid, so the block is the same on every run.

WHY PCBNEW. Putting a footprint on the underside is KiCad's flip: every pad, graphic and text mirrored and every layer
swapped to its pair. Re-implementing that over the s-expression text would be a second, untested copy of KiCad's own
geometry, so KiCad does it and writes the file. The boards this edits were written by `pcbnew`
(`./update-from-schematic.py` populates them), so the file stays in KiCad's own spelling.

A footprint is flipped only when it is on the other side from its pose, and the position and angle are then SET,
never added to - so a second run on a board that already holds the poses changes nothing, and a run after one pose
changed moves that footprint alone (`tests/pcb/place-anchors.test.ts` holds both).

It VALIDATES NOTHING: `place-anchors.ts` refuses a missing or repeated designator before this runs, and re-reads the
written file rather than believing the summary printed here.

Usage: python3 footprint-poses.py <instructions.json>
"""
import json
import sys

import pcbnew

GRID_NM = 100000  # 0.1 mm


def set_pose(fp, pose, x_nm, y_nm):
    want_bottom = pose["side"] == "bottom"
    if fp.IsFlipped() != want_bottom:
        fp.Flip(fp.GetPosition(), pcbnew.FLIP_DIRECTION_TOP_BOTTOM)
    fp.SetPosition(pcbnew.VECTOR2I(x_nm, y_nm))
    fp.SetOrientationDegrees(pose["rotation"])


def snap_up(v):
    return -((-v) // GRID_NM) * GRID_NM


def main():
    if len(sys.argv) != 2:
        raise SystemExit("usage: footprint-poses.py <instructions.json>")
    with open(sys.argv[1]) as handle:
        spec = json.load(handle)

    board = pcbnew.LoadBoard(spec["boardIn"])
    by_ref = {fp.GetReference(): fp for fp in board.GetFootprints()}

    stripped = []
    if spec.get("stripEdgeCuts"):
        # DRAWINGS is a SWIG deque without a Python iterator in KiCad 10, so it is indexed. Every footprint is read
        # BEFORE any item is removed: removing inside the walk left the next footprint's GraphicalItems() as a bare
        # SwigPyObject (measured, 2026-12-02), so the walk and the removal are two passes.
        plan = []
        for fp in board.GetFootprints():
            items = fp.GraphicalItems()
            doomed = [items[i] for i in range(items.size()) if items[i].GetLayer() == pcbnew.Edge_Cuts]
            if doomed:
                plan.append((fp, doomed))
        for fp, doomed in plan:
            for item in doomed:
                fp.Remove(item)
            stripped.append({"ref": fp.GetReference(), "count": len(doomed)})

    for anchor in spec.get("anchors", []):
        fp = by_ref[anchor["ref"]]
        set_pose(fp, anchor, pcbnew.FromMM(anchor["x"]), pcbnew.FromMM(anchor["y"]))
        fp.SetLocked(True)

    sided = 0
    for want in spec.get("sides", []):
        fp = by_ref[want["ref"]]
        if fp.IsLocked():
            raise SystemExit("%s is locked; a locked footprint is an anchor and is never flipped" % want["ref"])
        if fp.IsFlipped() != (want["side"] == "bottom"):
            fp.Flip(fp.GetPosition(), pcbnew.FLIP_DIRECTION_TOP_BOTTOM)
            sided += 1

    parked = 0
    park = spec.get("park")
    if park is not None:
        x0 = pcbnew.FromMM(park["origin"][0])
        y0 = pcbnew.FromMM(park["origin"][1])
        width = pcbnew.FromMM(park["width"])
        gap = pcbnew.FromMM(park["gap"])
        cursor_x, cursor_y, row_height = x0, y0, 0
        for group in park["groups"]:
            members = [(by_ref[m["ref"]], m) for m in group]
            for fp, m in members:
                set_pose(fp, m, pcbnew.FromMM(m["x"]), pcbnew.FromMM(m["y"]))
                fp.SetLocked(False)
            box = None
            for fp, _ in members:
                b = fp.GetBoundingBox(False, False)
                if box is None:
                    box = b
                else:
                    box.Merge(b)
            w = box.GetWidth()
            h = box.GetHeight()
            if cursor_x > x0 and cursor_x + w > x0 + width:
                cursor_x = x0
                cursor_y = snap_up(cursor_y + row_height + gap)
                row_height = 0
            dx = cursor_x - box.GetX()
            dy = cursor_y - box.GetY()
            for fp, m in members:
                fp.SetPosition(pcbnew.VECTOR2I(pcbnew.FromMM(m["x"]) + dx, pcbnew.FromMM(m["y"]) + dy))
                parked += 1
            cursor_x = snap_up(cursor_x + w + gap)
            row_height = max(row_height, h)

    board.Save(spec["boardOut"])
    print(json.dumps({"stripped": stripped, "anchored": len(spec.get("anchors", [])), "sided": sided, "parked": parked}))


main()
