"""Assemble the h7 Seed prototype in its box as one STEP assembly of named parts, for viewing (not manufacture).

Usage (OpenCascade venv, Python -I):
  occ-venv/bin/python -I assemble.py <layout.json> <workdir> <seed.step> <nmj6.stp> <repo> <out.step>

<workdir> holds main.step, fsw1.step and fsw2.step from `kicad-cli pcb export step --user-origin 0x0mm` of the boards
build-pcb.py made. The output frame is occ_util's (X = box x, Y = -box y, Z = box z). Every placement is checked here
and the checks are printed; verify.py re-reads the written file.
"""
import json
import math
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from OCP.BRepAlgoAPI import BRepAlgoAPI_Cut, BRepAlgoAPI_Fuse, BRepAlgoAPI_Common  # noqa: E402
from OCP.TopoDS import TopoDS_Compound  # noqa: E402
from OCP.BRep import BRep_Builder  # noqa: E402
from OCP.TopExp import TopExp_Explorer  # noqa: E402
from OCP.TopAbs import TopAbs_SOLID  # noqa: E402
from OCP.gp import gp_Trsf, gp_Vec, gp_Pnt  # noqa: E402
from OCP.BRepPrimAPI import BRepPrimAPI_MakeBox  # noqa: E402

import occ_util as U  # noqa: E402

KICAD_3D = "/Applications/KiCad/KiCad.app/Contents/SharedSupport/3dmodels"
KICAD_FP = "/Applications/KiCad/KiCad.app/Contents/SharedSupport/footprints"
NMJ6_FRONT_U = 16.70
NMJ6_AXIS_V = 8.115

GREY = (0.75, 0.75, 0.78)
GREEN = (0.1, 0.45, 0.2)
BLUE = (0.2, 0.3, 0.8)
RED = (0.85, 0.15, 0.1)
ORANGE = (0.95, 0.55, 0.1)
YELLOW = (0.9, 0.85, 0.2)
PURPLE = (0.55, 0.25, 0.7)
DARK = (0.2, 0.2, 0.2)
SILVER = (0.8, 0.8, 0.8)


def compound(shapes):
    c = TopoDS_Compound()
    b = BRep_Builder()
    b.MakeCompound(c)
    for s in shapes:
        b.Add(c, s)
    return c


def translate_z(dz):
    t = gp_Trsf()
    t.SetTranslation(gp_Vec(0, 0, dz))
    return t


def fmt(b):
    return "x %.3f..%.3f y %.3f..%.3f z %.3f..%.3f" % b


def build_box(box, a):
    X, Y, W = box["insideX"]["value"], box["insideY"]["value"], box["walls"]["value"]
    P = box["topPanel"]["value"]
    z = box["z"]
    rim, panel_in = z["rim"]["value"], z["panelInnerFace"]["value"]
    outer = U.box_xyz(-W, X + W, -W, Y + W, rim, panel_in + P)
    cavity = U.box_xyz(0, X, 0, Y, rim - 1, panel_in)
    a.add("box", BRepAlgoAPI_Cut(outer, cavity).Shape(), GREY)

    lip_top, centre = z["lipTop"]["value"], z["backPlateCentreFace"]["value"]
    band = box["lipBandWidth"]["value"]
    thickness = P
    slab = U.box_xyz(-W, X + W, -W, Y + W, centre - thickness, rim)
    pocket = U.box_xyz(band, X - band, band, Y - band, centre, rim + 1)
    plate = BRepAlgoAPI_Cut(slab, pocket).Shape()
    ring = BRepAlgoAPI_Cut(U.box_xyz(0, X, 0, Y, rim, lip_top), U.box_xyz(band, X - band, band, Y - band, rim - 1, lip_top + 1)).Shape()
    a.add("back plate", BRepAlgoAPI_Fuse(plate, ring).Shape(), SILVER)
    return [f"back plate: outer face at z {centre - thickness:.2f} (thickness {thickness} ASSUMED = the top panel's; BOX gives none)"]


def anchor_by_ref(d, ref):
    for an in d["anchors"]:
        if an["ref"] == ref:
            return an
    raise KeyError(ref)


def kicad_model_trsf(pose, top_face_z):
    """KiCad model frame: X = u, Y = -v, Z = w (off the mounting face)."""
    return U.affine_trsf(lambda Xm, Ym, Zm: U.footprint_point(pose, Xm, -Ym, Zm, top_face_z))


def board_body(outline, holes, top_face_z, board_name, a, notes):
    """The board body built from its outline (outline.ts) less its round holes, 1.6 thick. Not taken from KiCad's
    export: the SJ1-3523N footprints carry Edge.Cuts lines of their own that cross MAIN_OUTLINE's rear edge, and
    kicad-cli then warns 'Board outline is malformed' and exports the outline's bounding box instead."""
    pts = [(p["x"], -p["y"]) for p in outline]
    s = U.prism(pts, top_face_z - U.BOARD_THICKNESS, top_face_z)
    for x, y, dia in holes:
        s = BRepAlgoAPI_Cut(s, U.cylinder_z(x, y, dia / 2, top_face_z - 5, top_face_z + 5)).Shape()
    a.add(board_name, s, GREEN)
    notes.append(f"{board_name}: {fmt(U.bbox_box_frame(s))} (outline.ts, {len(holes)} holes)")


def model_file(fpid, repo):
    """The footprint's (model ...) path, refusing any offset, rotation or scale this script does not apply."""
    lib, name = fpid.split(":", 1)
    fp = os.path.join(repo, "circuits/h7-seed-prototype/footprints.pretty") if lib == "h7_seed_prototype" else os.path.join(KICAD_FP, lib + ".pretty")
    text = open(os.path.join(fp, name + ".kicad_mod")).read()
    m = re.findall(r'\(model\s+"([^"]+)"\s*\(offset\s*\(xyz ([^)]*)\)\s*\)\s*\(scale\s*\(xyz ([^)]*)\)\s*\)\s*\(rotate\s*\(xyz ([^)]*)\)', text)
    if not m:
        return None
    path, off, sc, rot = m[0]
    if [float(v) for v in off.split()] != [0, 0, 0] or [float(v) for v in sc.split()] != [1, 1, 1] or [float(v) for v in rot.split()] != [0, 0, 0]:
        raise RuntimeError(f"{fpid}: model entry has offset {off}, scale {sc}, rotate {rot}; this script applies none of them")
    path = path.replace("${KICAD10_3DMODEL_DIR}", KICAD_3D)
    return path if os.path.exists(path) else None


_MODEL_CACHE = {}


def kicad_model(path):
    if path not in _MODEL_CACHE:
        _MODEL_CACHE[path] = compound([s for _, s in U.flatten(path, 0)])
    return _MODEL_CACHE[path]


def check_against_kicad_export(placed, export_path, notes):
    """Compare each part placed here with KiCad's own export of the same footprint: x and y must agree; z is reported,
    since KiCad seats a top model 0.005 below the top face and a bottom model 0.085 below the underside (its
    board-body convention), where this script seats both on the face."""
    exported = []
    for names, s in U.flatten(export_path, 1):
        if not names[-1].endswith("_PCB"):
            exported.append((names[-1], U.bbox_box_frame(U.moved(s, translate_z(-U.BOARD_THICKNESS)))))
    worst_xy, dz = 0.0, set()
    for ref, model_name, mine in placed:
        cands = [b for n, b in exported if n == model_name]
        if not cands:
            raise RuntimeError(f"{ref}: KiCad's export has no {model_name}")
        theirs = min(cands, key=lambda b: sum(abs(p - q) for p, q in zip(b[:4], mine[:4])))
        dev = max(abs(p - q) for p, q in zip(mine[:4], theirs[:4]))
        worst_xy = max(worst_xy, dev)
        dz.add(round(theirs[4] - mine[4], 3))
    notes.append(f"check against KiCad's STEP export: {len(placed)} parts, x/y bounding boxes agree within {worst_xy:.4f}; KiCad's z offsets from this script's seating {sorted(dz)}")
    if worst_xy > 0.01:
        raise RuntimeError(f"a part placed here differs from KiCad's export by {worst_xy:.4f} mm in plan")


def nmj6_trsf(pose, top_face_z):
    """Neutrik frame: x across the jack, y off the board face, z along the axis, 0 at the front face, +z the bushing.
    u = 16.70 + z, v = 8.115 - x, w = y (the sign of x chosen so the map is a rotation, which affine_trsf checks)."""
    return U.affine_trsf(lambda xn, yn, zn: U.footprint_point(pose, NMJ6_FRONT_U + zn, NMJ6_AXIS_V - xn, yn, top_face_z))


def nmj6_terminals_vs_pads(nmj6, notes):
    """The model's terminals (sliced 1.5..2.5 below the board face) in footprint-local (u, v) against the pads."""
    text = open(os.path.join(KICAD_FP, "Connector_Audio.pretty", "Jack_6.35mm_Neutrik_NMJ6HCD2_Horizontal.kicad_mod")).read()
    pads = [(n, float(u), float(v)) for n, u, v in re.findall(r'\(pad "(\w+)" thru_hole \w+\s*\(at ([-\d.]+) ([-\d.]+)\)', text)]
    slab = BRepPrimAPI_MakeBox(gp_Pnt(-20, -2.5, -40), gp_Pnt(20, -1.5, 10)).Shape()
    cut = BRepAlgoAPI_Common(nmj6, slab).Shape()
    ex = TopExp_Explorer(cut, TopAbs_SOLID)
    worst = 0.0
    rows = []
    while ex.More():
        b = U.bbox(ex.Current())
        xn, zn = (b[0] + b[3]) / 2, (b[2] + b[5]) / 2
        u, v = NMJ6_FRONT_U + zn, NMJ6_AXIS_V - xn
        n, pu, pv = min(pads, key=lambda p: (p[1] - u) ** 2 + (p[2] - v) ** 2)
        err = ((pu - u) ** 2 + (pv - v) ** 2) ** 0.5
        worst = max(worst, err)
        rows.append(f"{n}:{err:.3f}")
        ex.Next()
    notes.append(f"NMJ6HCD2 model terminals against the footprint's pads (u, v distance): {', '.join(rows)}; worst {worst:.3f}")
    if len(rows) != len(pads) or worst > 0.3:
        raise RuntimeError(f"the NMJ6HCD2 model does not sit on its footprint's pads ({len(rows)} terminals, {len(pads)} pads, worst {worst:.3f})")


def plain_parts(d, a, notes):
    h = d["heights"]
    for ref in ("J1", "J2"):
        an = anchor_by_ref(d, ref)
        tall = h[an["footprint"]]["above"]
        body = U.moved(BRepPrimAPI_MakeBox(gp_Pnt(-1.27, -49.53, 0), gp_Pnt(1.27, 1.27, tall)).Shape(), kicad_model_trsf(an, 0.0))
        a.add(f"{ref} Seed socket (plain box)", body, DARK)
        notes.append(f"PLAIN {ref}: Mill-Max 801-43-020 socket as a box, F.Fab body 2.54 x 50.80, {tall} below the underside (heights.ts); KiCad's generic 8.5 socket model dropped. {fmt(U.bbox_box_frame(body))}")
    an = anchor_by_ref(d, "J3")
    tall = h[an["footprint"]]["above"]
    body = U.moved(BRepPrimAPI_MakeBox(gp_Pnt(-13.75, -4.5, 0), gp_Pnt(0.55, 4.5, tall)).Shape(), kicad_model_trsf(an, 0.0))
    a.add("J3 DC jack PJ-057AH (plain box)", body, DARK)
    notes.append(f"PLAIN J3: F.Fab body -13.75..0.55 x -4.5..4.5, {tall} below the underside (heights.ts); no model in the footprint. {fmt(U.bbox_box_frame(body))}")
    pots = [an for an in d["anchors"] if an["ref"] in ("RV5", "RV6", "RV7", "RV8", "RV9", "RV10")]
    unknown = [f"{an['ref']}: {an['footprint']}" for an in pots if an["footprint"] != "h7_seed_prototype:Potentiometer_Alpha_RV16AF-41_Vertical"]
    if unknown:
        raise SystemExit("assemble.py draws the control pots as the RV16AF-41's can only, and the layout carries "
                         + ", ".join(unknown) + " (the PTV09A-6 since the owner's G329-G331, CR-SEED-POT-PTV09). "
                         "Not drawn as nothing: add the PTV09A-6's body (10 x 12 on the board, 8.4 tall) here first.")
    for an in pots:
        face = h[an["footprint"]]["above"]
        x, y = U.place_local(an, 5, -16)
        body = U.cylinder_z(x, y, 16.5 / 2, face - 9.1, face)
        a.add(f"{an['ref']} pot body (plain cylinder)", body, BLUE)
        notes.append(f"PLAIN {an['ref']}: RV16AF-41 body Ø16.5, z {face - 9.1:.1f}..{face} on the shaft axis ({x:.2f}, {y:.2f}) (heights.ts); bushing and shaft not drawn. ")


def standoffs(d, a, notes):
    std = d["hung"]["standoff"]
    af = std["acrossFlats"]
    r = af / 3 ** 0.5
    z_top = d["box"]["z"]["underside"]["value"]
    for key in ("fsw1", "fsw2"):
        for i, p in enumerate(d["hung"]["standoffPositions"][key]):
            pts = [(p["x"] + r * math.cos(math.pi / 3 * k), -(p["y"] + r * math.sin(math.pi / 3 * k))) for k in range(6)]
            pts.append(pts[0])
            body = U.prism(pts, d["hung"]["topZ"], z_top)
            a.add(f"standoff {key.upper()} {'AB'[i]} (plain hex)", body, YELLOW)
    notes.append(f"PLAIN standoffs: Keystone 24391 hex {af} A/F from the underside to the hung board's top face z {d['hung']['topZ']} (the 6.0 standoff plus the 0.5 washer as one prism); flats' angle not set by any source")


def seed(d, seed_path, a, notes):
    t = d["seed"]["placement"]["translation"]
    m = d["seed"]["placement"]["matrix"]

    def fn(mx, my, mz):
        return U.to_out(*(t[k] + m[i][0] * mx + m[i][1] * my + m[i][2] * mz for i, k in enumerate(("x", "y", "z"))))

    trsf = U.affine_trsf(fn)
    parts = U.flatten(seed_path, 2)
    usb, rest, pins = [], [], {}
    for names, shape in parts:
        s = U.moved(shape, trsf)
        if names[-1].startswith("47589"):
            usb.append(s)
        else:
            rest.append(s)
        if names[-1] in ("1X20_NO_SILK_SQR", "1X20_NO_SILK"):
            pins[names[-1]] = s
    if len(usb) != 1:
        raise RuntimeError(f"expected one USB-C (47589) component in the Seed STEP, found {len(usb)}")
    a.add("Seed", compound(rest), BLUE, as_assembly=True)
    a.add("Seed USB-C socket", usb[0], RED)
    return trsf, pins, usb[0]


def volumes(d, a, notes):
    colours = {"USB-C plug": ORANGE, "debug cable connector": YELLOW}
    shapes = {}
    for v in d["volumes"]:
        pts = [(p["x"], -p["y"]) for p in v["polygon"]]
        s = U.prism(pts, v["zMin"], v["zMax"])
        name = {"USB-C plug": "USB-C plug space"}.get(v["name"], v["name"]) + " (volume)"
        a.add(name, s, colours.get(v["name"], (0.6, 0.8, 0.9)))
        shapes[v["name"]] = s
    return shapes


def main():
    layout, work, seed_path, nmj6_path, repo, out = sys.argv[1:7]
    d = json.load(open(layout))
    a = U.Assembly("h7 Seed prototype in 1590BB box")
    notes = []
    notes += build_box(d["box"], a)

    standoff_holes = {k: [(p["x"], p["y"], 3.2) for p in d["hung"]["standoffPositions"][k]] for k in ("fsw1", "fsw2")}
    axis_holes = [(an["x"], an["y"], 7.0) for an in d["anchors"] if an["ref"] in ("FSW1_AXIS", "FSW2_AXIS")]
    board_body(d["outlines"]["main"], axis_holes + standoff_holes["fsw1"] + standoff_holes["fsw2"], 0.0, "main board", a, notes)
    hung_top = d["hung"]["topZ"]
    replaced = {"Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical"}
    placed_main = []
    for an in d["anchors"]:
        if an["footprint"] is None or an["footprint"] in replaced:
            continue
        path = model_file(an["footprint"], repo)
        if path is None:
            notes.append(f"{an['ref']}: {an['footprint']} has no usable KiCad model; placed below from another source")
            continue
        trsf = kicad_model_trsf(an, 0.0)
        s = U.moved(kicad_model(path), trsf)
        name = an["footprint"].split(":")[1]
        a.add_instance(f"{an['ref']} {name}", name, kicad_model(path), trsf, DARK)
        placed_main.append((an["ref"], name, U.bbox_box_frame(s)))
    check_against_kicad_export(placed_main, os.path.join(work, "main.step"), notes)
    for key in ("fsw1", "fsw2"):
        board_body(d["outlines"][key], standoff_holes[key], hung_top, f"{key.upper()} hung board", a, notes)
        axis = anchor_by_ref(d, key.upper() + "_AXIS")
        pose = {"x": axis["x"] - 3.25, "y": axis["y"] - 2.25, "rotation": 0, "side": "top"}
        fpid = "Button_Switch_THT:SW_TH_Tactile_Omron_B3F-100x"
        trsf = kicad_model_trsf(pose, hung_top)
        s = U.moved(kicad_model(model_file(fpid, repo)), trsf)
        a.add_instance(f"{key.upper()} B3F-1000 footswitch tact", "SW_TH_Tactile_Omron_B3F-100x", kicad_model(model_file(fpid, repo)), trsf, DARK)
        notes.append(f"{key.upper()} B3F: {fmt(U.bbox_box_frame(s))} (plunger axis on {axis['ref']} ({axis['x']}, {axis['y']}); hung board top face z {hung_top})")

    nmj6 = compound([s for _, s in U.flatten(nmj6_path, 0)])
    nmj6_terminals_vs_pads(nmj6, notes)
    for an in d["anchors"]:
        if an["footprint"] == "Connector_Audio:Jack_6.35mm_Neutrik_NMJ6HCD2_Horizontal":
            trsf = nmj6_trsf(an, 0.0)
            s = U.moved(nmj6, trsf)
            a.add_instance(f"{an['ref']} NMJ6HCD2 (Neutrik model)", "Neutrik NMJ6HCD2", nmj6, trsf, DARK)
            notes.append(f"{an['ref']} NMJ6HCD2: {fmt(U.bbox_box_frame(s))}")

    plain_parts(d, a, notes)
    standoffs(d, a, notes)
    _, pins, usb = seed(d, seed_path, a, notes)
    rear, front = U.seed_pins(compound([pins["1X20_NO_SILK_SQR"], pins["1X20_NO_SILK"]]))
    sq = U.slice_solids(pins["1X20_NO_SILK_SQR"], -4.0, -3.0)
    sq_y = sum((b[2] + b[3]) / 2 for b in sq) / len(sq)
    notes.append(f"Seed: the square-pad strip 1X20_NO_SILK_SQR (pin 1's, SM) is on the {'rear' if sq_y < (rear[0][1] + front[0][1]) / 2 else 'FRONT'} row, y {sq_y:.3f}")
    for label, p, target in (("pin 1", rear[0], d["seed"]["pin1"]), ("pin 40", front[0], d["seed"]["pin40"])):
        notes.append(f"Seed {label} (STEP pin section at z -4..-3): ({p[0]:.4f}, {p[1]:.4f}) against seedPinPosition ({target['x']:.4f}, {target['y']:.4f}); error ({p[0] - target['x']:+.4f}, {p[1] - target['y']:+.4f})")
    notes.append(f"Seed USB-C socket: {fmt(U.bbox_box_frame(usb))}")
    volumes(d, a, notes)
    a.write(out)
    print("\n".join(notes))
    print(f"wrote {out}: {len(a.names)} parts")


main()
