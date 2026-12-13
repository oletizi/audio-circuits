"""The `pcbnew` half of `tools/pcb/orientation.ts`: read or set footprints' rotations and their silkscreen text angles.

  read  <board.kicad_pcb> <ref> ...           prints JSON {ref: {"rotation", "locked", "texts": [{"text", "layer", "draw"}]}}
  write <board-in> <board-out> <spec.json>    spec: [{"ref", "rotation", "textUpright": true|false|null, "textAngle": 0|90|180|270|null}]

READ reports each named footprint's orientation and, for every silkscreen text it carries (its fields on a silkscreen
layer and its own text items), the angle KiCad DRAWS it at - which is not the text's own angle when KiCad keeps text
upright (measured on the bench board: a junction at rotation 270 draws its pin names at 90).

WRITE sets each named footprint's orientation and, when `textUpright` is false, clears KiCad's keep-upright on its
silkscreen texts so they turn with it. When `textAngle` is a number (G345), every silkscreen text READ reports - the same
`texts(fp)` - whose drawn angle, after the turn, is not `textAngle` has its own angle set to it, about its own anchor
(its position is not touched); a text already drawn there is left alone, so a part whose turn alone draws its text at the
required angle (every junction at 270 with text 270) is written exactly as before. A `textAngle` without `textUpright`
false is refused before anything is written (keep-upright would draw the set angle 180 degrees away). It refuses a LOCKED footprint whose
rotation differs (a locked footprint is an anchor and is never turned) and leaves an equal one alone. Position, side and lock are not touched.

It validates nothing else: `orientation.ts` re-reads the written board.
"""
import json
import sys

import pcbnew

SILK = (pcbnew.F_SilkS, pcbnew.B_SilkS)


def texts(fp):
    items = [fp.Reference(), fp.Value()] + [i for i in fp.GraphicalItems() if i.GetClass() == "PCB_TEXT"]
    return [i for i in items if i.GetLayer() in SILK and i.IsVisible()]


def norm(deg):
    return round(deg % 360.0, 3) % 360.0


def read(board_path, refs):
    board = pcbnew.LoadBoard(board_path)
    by_ref = {fp.GetReference(): fp for fp in board.GetFootprints()}
    out = {}
    for ref in refs:
        fp = by_ref.get(ref)
        if fp is None:
            out[ref] = None
            continue
        out[ref] = {
            "rotation": norm(fp.GetOrientationDegrees()),
            "locked": fp.IsLocked(),
            "texts": [{"text": t.GetShownText(False), "layer": board.GetLayerName(t.GetLayer()), "draw": norm(t.GetDrawRotation().AsDegrees())} for t in texts(fp)],
        }
    json.dump(out, sys.stdout)


def write(board_in, board_out, spec_path):
    with open(spec_path) as handle:
        spec = json.load(handle)
    board = pcbnew.LoadBoard(board_in)
    by_ref = {fp.GetReference(): fp for fp in board.GetFootprints()}
    for want in spec:
        if want.get("textAngle") is not None and want.get("textUpright") is not False:
            raise SystemExit(
                "%s: textAngle %s asked with textUpright %s; a text angle is set only with keep-upright cleared "
                "(textUpright false), because KiCad draws a keep-upright text turned 180 degrees from its own angle "
                "whenever that angle reads upside down, so the angle set would not be the angle drawn"
                % (want["ref"], want["textAngle"], json.dumps(want.get("textUpright")))
            )
        fp = by_ref.get(want["ref"])
        if fp is None:
            raise SystemExit("%s is not on the board" % want["ref"])
        if fp.IsLocked():
            if norm(fp.GetOrientationDegrees()) != norm(want["rotation"]):
                raise SystemExit("%s is locked at %s and %s was asked; a locked footprint is an anchor and is never turned" % (want["ref"], norm(fp.GetOrientationDegrees()), want["rotation"]))
            continue
        if want.get("textUpright") is False:
            for t in texts(fp):
                t.SetKeepUpright(False)
        fp.SetOrientationDegrees(want["rotation"])
        if want.get("textAngle") is not None:
            for t in texts(fp):
                if norm(t.GetDrawRotation().AsDegrees()) != norm(want["textAngle"]):
                    t.SetTextAngleDegrees(want["textAngle"])
    board.Save(board_out)


if len(sys.argv) >= 3 and sys.argv[1] == "read":
    read(sys.argv[2], sys.argv[3:])
elif len(sys.argv) == 5 and sys.argv[1] == "write":
    write(sys.argv[2], sys.argv[3], sys.argv[4])
else:
    raise SystemExit("usage: footprint-orientations.py read <board> <ref>... | write <board-in> <board-out> <spec.json>")
