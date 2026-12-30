"""Task 5 round 8 (as run, paths made relative in round 9): writes the six stack boards' floorplan-intent.json on arrangement 3 (G360, G361) from chosen.json
(the zoned fit's least sizes and the zones that packed there). Drafter's tool; the intents are its output."""
import json, math, sys
import os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import zones as z

ROOT = os.path.abspath(os.path.join(HERE, "../../../.."))
C = json.load(open(os.path.join(HERE, "results/chosen.json")))
s = C["s"]
g = z.geom(s)
f2 = lambda v: f"{v:.2f}".rstrip("0").rstrip(".") if abs(v - round(v)) > 1e-9 else f"{round(v)}"

J39x = round(5.81 + 2.54 * s, 2)
J39e = round(J39x - 2.54, 2)
H = g["holes"]
HOLES = f"MH1 ({f2(H[0][0])}, 14), MH2 ({f2(H[1][0])}, 14), MH3 ({f2(H[2][0])}, 40), MH4 ({f2(H[3][0])}, 40)"
BIND = "placement-rules.json proximity.decoupling.binding"
SIDES = "placement-rules.json separation.audio_from_switching"

STATUS = ("DRAFT, NOT REVIEWED, NOT APPROVED. Drafted for plan 4 Task 5 step 1 (docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts.md) "
          "by the criteria drafter, who runs no layout. It binds nothing until a second agent has reviewed it and the owner has approved it; "
          "APPROVAL.md beside the board will then carry its sha256. REDRAFTED IN ROUND 8 for the owner's G360 (the bus split by function: "
          "J38 the 2 x 14 audio socket, J39 the 2 x 32 digital socket, circuits/h7-seed-stack/bus.ts) and G361 (arrangement 3: J38 along the "
          "west edge at the north, J39 parallel to it reaching the south), on docs/h7-seed-stack/decisions.md \"Anchors on arrangement 3\". "
          "No zone of the earlier rounds is kept: every one was drawn on the old header along the top edge. Kept from them: G315's 2 mm, "
          "G359's heights by courtyard, the decoupling binding's derivation, and the zone-fit refusals.")

FRAME = ("THE FRAME (circuits/h7-seed-stack/layout/frame.ts, anchors.ts, board-geometry.ts; decisions.md \"Anchors on arrangement 3\"; "
         "the owner's G358 and G361). Every module board shares its west edge and its top edge; its width and depth are its own "
         "(board-geometry.ts MODULE_SIZES; envelope.why). What every board shares is the interface: the bus header and the four standoff "
         "holes. Its KiCad front (F.Cu) faces AWAY from the panel, so its own frame is the stack frame mirrored in x (frame.ts toBoardFrame, "
         "anchors.ts MODULE_FACING). J38, the audio socket (2 x 14), lies along the west edge, pin 1 at (5.81, 3.27); J39, the digital "
         f"socket (2 x 32), lies parallel to it {s} columns ({f2(2.54 * s)}) east (anchors.ts PART_SPACING_COLUMNS), pin 1 at ({f2(J39x)}, 3.27); "
         "both at rotation 0, column 1 at the north, columns running south 2.54 apart (anchors.ts busHeaderPose). Each part's odd pins are on "
         f"the east row (x 5.81 on J38, {f2(J39x)} on J39) and its even pins 2.54 west of them (x 3.27, {f2(J39e)}); column c is at "
         "y = 3.27 + 2.54 (c - 1), so J38 runs y 3.27 to 36.29 and J39 y 3.27 to 82.01 (anchors.ts partPinBoardPoint). The courtyards "
         f"(KiCad's PinSocket_2x14 / 2x32, 4.31 west, 1.77 east, north and past the last column of pin 1): J38 x 1.5 to 7.58, y 1.5 to 38.06; "
         f"J39 x {f2(g['xD'])} to {f2(g['xE'])}, y 1.5 to 83.78 (anchors.ts partCourtyard). The standoff holes (anchors.ts standoffHoles, "
         f"between the sockets, G361): {HOLES}, each with a 3.45 courtyard and the 7.0 washer keep-out. Every part sits on F (the face toward "
         "the next board); B carries only trimmed leads and the ESQ tails. THE BOARDS STILL CARRY THE OLD 2 x 20 / 2 x 19 STAND-IN FOOTPRINTS "
         "at these poses until the page redraws land: the zone-fit test reads the sockets' courtyards from anchors.ts, not from the board.")

SIDES_TEXT = ("THE AUDIO SIDE AND THE DIGITAL SIDE (" + SIDES + "). J38 carries only audio nets, their grounds and the audio supplies "
              "(bus.ts, G360); J39 carries everything else, its switching columns (V_LED, V_MIDI, V_COIL at 13-15, the USB CC/VBUS/shield, I2C, "
              "MIDI, LEDs, RELAY_EN and the spares at 16-25, the two USB data pairs at 28-32) running y 33.75 to 82.01. THE AUDIO SIDE is the "
              f"rectangle x 0 to {f2(g['xM'])}, y 0 to {f2(g['Ya'])}: east to the midline between J38's east pin row (x 5.81) and J39's west pin row "
              f"(x {f2(J39e)}), and south to J38's last pin row (y 36.29) plus the same {f2(g['xM'] - 5.81)}, so every point of it is at least as near "
              "J38's pins as that midline is. THE DIGITAL SIDE is the rest of the board. On a board carrying a switching part (bypass, power, "
              "I/O) every audio zone lies on the audio side and every switching zone on the digital side. On the audio boards, which carry no "
              "switching part or trace, every zone lies west of J39's courtyard at any depth (where_it_binds, a drafter's choice with its "
              "measured exposure).")

BINDING_TEXT = ("THE BINDING LINES (" + BIND + " (b)). The engine counts J38 as an IC on VA_PROTO and J39 as one on VREF_A and V_MIDI, "
                "measured to each part's whole pad box, so a zone holding a cap bound on one of those rails keeps 11.75 from that part's "
                f"outermost pad centre on the side it lies: from J38, east of x {f2(g['bx38'])} or south of y {f2(g['by38'])}; from J39, west of "
                f"x {f2(g['bxw39'])}, east of x {f2(g['bxe39'])} or south of y {f2(g['by39'])}. 11.75 is round 5's 18.0 less the old pin row's 6.27, "
                "rounded up to 0.25: the cap's centroid then lies at least 11.75 - 0.5 + 1.545 = 12.795 from the pad centres, 12.295 from the "
                "engine's box, more than 10.0.")

QUAD = ("R16, one loop per quadrant: the zone lies inside its quadrant (the quadrants split at half the width and half the depth) at "
        "this board's size and one mm less in either direction.")

HOLES_NOTE = "The standoff holes inside it are obstacles the zone-fit packing keeps every courtyard 2.0 from."


def bound(v, axis, W, D):
    full = W if axis == "x" else D
    if abs(v) < 1e-9: return 0.0
    if abs(v - full) < 1e-9: return 1.0
    if abs(v - full / 2) < 1e-9: return 0.5
    if axis == "y" and abs(v - (D - 5.5)) < 1e-9: return {"from": "south", "mm": 5.5}
    return {"from": "west" if axis == "x" else "north", "mm": round(v, 2)}


def zone_of(rect, W, D):
    return {"x0": bound(rect[0], "x", W, D), "y0": bound(rect[1], "y", W, D), "x1": bound(rect[2], "x", W, D), "y1": bound(rect[3], "y", W, D)}


def rs(rect):
    return f"x {f2(rect[0])} to {f2(rect[2])}, y {f2(rect[1])} to {f2(rect[3])}"


def header_block():
    return {"name": "bus_header", "refs": ["J38", "J39"], "side": "F",
            "note": ("The bus header's two ESQ sockets, J38 (audio, 2 x 14) and J39 (digital, 2 x 32), locked anchors at busHeaderPose (anchors.ts; "
                     "decisions.md \"Anchors on arrangement 3\"): held by must_lock and the run's anchors-unmoved check. NO ZONE: an anchor is placed "
                     "by the geometry step, not the placer, and a zone would only restate its pose. In a block so that a header missing from the "
                     "board is block_unresolved.")}


def intent(board, W, D, blocks, zones, why, extra_ctx, decap_text, test_points, severity_extra=None):
    base = json.load(open(f"{ROOT}/drafted/h7-seed-stack/h7-seed-stack-{board}/floorplan-intent.json"))
    base["envelope"] = {"size_mm": [W, D], "why": (
        f"The owner's G358 and G361: each board sized to its own parts, sharing the west and top edges, the header and the four holes. "
        f"{W} x {D} (circuits/h7-seed-stack/layout/board-geometry.ts MODULE_SIZES): the least whole-mm area, at or above the header's "
        f"least size ({f2(g['Wmin'])} x {f2(g['Dmin'])}, anchors.ts MIN_WIDTH and MIN_DEPTH), at which every zone below packs its parts in "
        "integration/circuits/h7-seed-stack-zone-fit.test.ts (placement-rules.json board_sizes); one mm less in depth, or in width where the "
        "board is wider than the header needs, does not pack. Fixed here, so the resolver refuses any other size.")}
    base["blocks"] = [header_block()] + blocks
    c = base["context"]
    c["status"] = STATUS
    c["frame"] = FRAME
    od = {"what": c["outline_derivation"]["what"].replace("edge distances are used where the bound is a header column, fractions where it is the board's middle",
                                                            "distances from the north or west edge where the bound is fixed by the header or the holes, fractions or distances from the south or east edge where it follows the board's own size"),
          "sides": SIDES_TEXT, "binding_lines": BINDING_TEXT, "zones": zones, "why_each_zone": why}
    c["outline_derivation"] = od
    c.pop("columns", None)
    c["keepouts_and_must_lock_are_derived"] = (
        "keepouts is EMPTY here and filled by the resolver (tools/pcb/resolved-intent.ts, tools/pcb/mounting-hardware.ts) from the shared "
        "placement-rules.json anchors.mounting_holes: four 7.0 washer circles, one at each hole, the columns "
        f"{f2(H[0][0])} and {f2(H[1][0])} east of the west edge (centre_columns_from_west_mm) and the rows 14.0 and 40.0 below the north edge "
        "(centre_rows_from_north_mm), the figures circuits/h7-seed-stack/layout/anchors.ts puts MH1-MH4 at. The resolver refuses a hole that "
        "is not where that rule puts it. must_lock names J38 and J39, the header the stack plugs together through"
        + (", and the Seed's sockets J1 J2" if board == "seed" else "") + "; the resolver adds MH1-MH4.")
    c["legality_budget_reasoning"] = (
        "oob_count 0 and oob_amount 0.0: no part on a module board belongs past the usable area (the outline less the fab floor's 0.5 "
        "copper-to-edge clearance). The locked sockets' courtyards start 1.5 in from the edges they lie along, and each standoff hole lies "
        "between the sockets, all inside 0.5. Nothing on these boards meets an edge: every connection leaves through the bus header. "
        "overlap_area is not budgeted: part spacing is G315's 2 mm, held by the placer's --clearance and the board's .kicad_dru courtyard "
        "rule (placement-rules.json separation.part_to_part). ON THE ANCHORED, UNPLACED BOARD every parked part is 10 below the outline, so "
        "legality fails there by construction; that grade is a census of the parked board, not a verdict.")
    keep = c["decap_rule"].split("ON THIS BOARD")[0]
    c["decap_rule"] = keep + "ON THIS BOARD " + decap_text
    c["test_points"] = test_points
    for k in ("depth", "unzoned_area", "usb_pair", "midi_opto", "seed_pose", "height"):
        c.pop(k, None)
    c.update(extra_ctx)
    json.dump(base, open(f"{ROOT}/drafted/h7-seed-stack/h7-seed-stack-{board}/floorplan-intent.json", "w"), indent=2)
    open(f"{ROOT}/drafted/h7-seed-stack/h7-seed-stack-{board}/floorplan-intent.json", "a").write("\n")


# ---------------------------------------------------------------- per board
S = C["sizes"]
Z = {b: {n: (r, f) for n, r, f in v} for b, v in C["zones"].items()}
xM, Ya, bx, by, xD, xE = g["xM"], g["Ya"], g["bx38"], g["by38"], g["xD"], g["xE"]
bxw, bxe, by39 = g["bxw39"], g["bxe39"], g["by39"]
SIDE_AUDIO = f"the audio side (x <= {f2(xM)}, y <= {f2(Ya)}; {SIDES})"
SIDE_DIGITAL = f"the digital side (x >= {f2(xM)} or y >= {f2(Ya)}; {SIDES})"
AUDIO_BOARD = (f"West of J39's courtyard (x <= {f2(xD)}), as every zone of an audio board: the board carries no switching part or "
               f"trace, so its zones run to J39 at any depth ({SIDES}.where_it_binds, a drafter's choice with its exposure).")


def gap_note(a, b, axis, v0, v1):
    return (f"{a} and {b} are {f2(v1 - v0)} apart in {axis} ({f2(v0)} to {f2(v1)}), at least the 10.0 that binds each decoupling cap "
            f"to its own IC ({BIND} (a)).")


def audio(board, names, notes, wnote, decap, tps):
    W, D = S[board]
    zz = Z[board]
    order = ["W1", "A", "W2", "B"]
    blocks, zones, why = [], {}, {}
    for k in order:
        if k not in zz: continue
        r, refs = zz[k]
        n = names[k]
        blocks.append({"name": n, "side": "F", "refs": sorted(refs, key=lambda x: (x.rstrip("0123456789"), int(x.lstrip("ABCDEFGHIJKLMNOPQRSTUVWXYZ")))), "note": notes[k]})
        zones[n] = zone_of(r, W, D)
        why[n] = rs(r) + ". " + wnote(k, r)
    intent(board, W, D, blocks, zones, why, {}, decap, tps)
    return zz


# audio in
ain = Z["audio-in"]
A_in = ain["A"][0]; W2_in = ain["W2"][0]; B_in = ain["B"][0]; W1_in = ain["W1"][0]
names_in = {"W1": "input_filter", "A": "level_stage", "W2": "level_output", "B": "input_stage"}
notes_in = {
    "W1": "The RF filters, R11 R20 with C9 C10 (left) and C14 C15 (right), the first parts after FX_IN_L/R (J38 columns 3-4). Zone: the strip beside J38 and below it, west of the binding line.",
    "A": "Both channels' level stage: U5 with its decoupling C21 C22, the gain selectors J8 J9 with R15 R16 / R24 R25, feedback R17 R26 and trimmers RV1 RV2, and its output pads TP18 TP19 (U_LVL A/B). Zone: between the sockets, north, beside the Seed-facing columns 5-6.",
    "W2": "The level stage's outputs: output resistors R18 R27, the Seed coupling caps C13 C18 and their bleeders R19 R28, toward SEED_AUDIO_IN_L/R (J38 columns 5-6). Zone: the band between the two stages, no IC and no bound cap in it.",
    "B": "Both channels' input stage: U4 (U4A left, U4B right) with its decoupling C19 C20, the input coupling and bias networks C11 R12 R13 R14 C12 / C16 R21 R22 R23 C17, and its output pads TP16 TP17 (U_IN A/B). Zone: the south, across the board west of J39.",
}
def wnote_in(k, r):
    if k == "W1":
        return (f"{AUDIO_BOARD} WEST OF x {f2(bx)}, the binding line east of J38 ({BIND} (b)): it holds no bound cap, so it may lie beside J38, "
                f"where nothing else of this board may; south to y {f2(r[3])}, where input_stage begins across the board. The RF filters meet "
                "FX_IN first, so they sit by J38. MH1 and MH4 (x 13.5) stand in it; " + HOLES_NOTE)
    if k == "A":
        return (f"{AUDIO_BOARD} EAST OF x {f2(bx)}: C21 C22 are bound to U5 on VA_PROTO, which J38 carries, so the zone keeps J38's binding line "
                f"({BIND} (b)); its south edge y {f2(r[3])} and input_stage's north edge y {f2(B_in[1])} keep U4 out of reach ("
                + gap_note("level_stage", "input_stage", "y", r[3], B_in[1]) + ") THE SPLIT y IS A DRAFTER'S CHOICE, the one at which this "
                "board packs at its least size (only this arrangement of the four zones packs at 60 x 88 among those searched, "
                "placement-rules.json board_sizes). " + HOLES_NOTE)
    if k == "W2":
        return (f"{AUDIO_BOARD} The 10.0 band and more between the two stages ({f2(r[1])} to {f2(r[3])}), which no IC or bound cap may use, "
                "given to the level stage's output parts (no IC, no cap on a rail): the band is not left empty. " + HOLES_NOTE)
    return (f"{AUDIO_BOARD} SOUTH OF y {f2(by)}, J38's binding line, so the zone may run from the west edge: C19 C20 are bound to U4 on "
            "VA_PROTO. " + gap_note("level_stage", "input_stage", "y", A_in[3], r[1]) + " ITS SOUTH BOUND IS THE BOARD'S SOUTH EDGE, and the "
            "board's depth is the least at which every zone packs (envelope.why).")
decap_in = ("the rail test passes C19 C20 C21 C22 (/VA_PROTO). BOUND by zones (placement-rules.json proximity.decoupling.binding, controller "
            "ruling R3): (a) C19 C20 with U4 in input_stage and C21 C22 with U5 in level_stage, the zones "
            f"{f2(B_in[1] - A_in[3])} apart in y, so each meets the 10.0 only beside its own op-amp; (b) level_stage lies east of x {f2(bx)} and "
            f"input_stage south of y {f2(by)}, so none can meet it beside J38, which carries VA_PROTO and which the engine counts as an IC. "
            "It fails C9-C18, the RF, coupling, divider and Seed coupling caps, which are exempt (the bench exempts the same caps, C9-C18).")
tps_in = ("CR-BENCH-TEST-POINTS: the stage-output pads TP16 TP17 (U_IN A/B) in input_stage and TP18 TP19 (U_LVL A/B) in level_stage, each "
          "with its stage, held to the zone, not to a distance from the output pin. Reachable with the stack assembled only on the extender: "
          "placement-rules.json adjustment_access, OPEN.")
audio("audio-in", names_in, notes_in, wnote_in, decap_in, tps_in)

# audio out
aout = Z["audio-out"]
A_o = aout["A"][0]; W2_o = aout["W2"][0]; B_o = aout["B"][0]
names_out = {"W1": "seed_coupling", "A": "level_stage", "W2": "output_bias", "B": "output_stage"}
notes_out = {
    "W1": "Both channels' Seed coupling caps C23 C27 and their bleeders R29 R37, the first parts after SEED_AUDIO_OUT_L/R (J38 columns 7-8). Zone: the strip beside J38 and below it, west of the binding line.",
    "A": "Both channels' output level stage: U6 with its decoupling C31 C32, input resistors R30 R38, feedback R31 R39 and trimmers RV3 RV4, the selectors J10 J11 with their bias resistors R32 R33 / R40 R41, and its output pads TP20 TP21 (U_OLVL). Zone: between the sockets, north.",
    "W2": "The output stage's input side: its coupling caps C24 C28, bias R34 R42 and the VBO divider R45 R46 C35. Zone: the band between the two stages, no IC and no bound cap in it.",
    "B": "Both channels' output stage: U7 with its decoupling C33 C34, output resistors R35 R43, filters C25 C29, output caps C26 C30 and loads R36 R44, and its pads TP22 TP23 (U_OCOM), toward FX_OUT_L/R (J38 columns 9-10). Zone: the south, across the board west of J39.",
}
def wnote_out(k, r):
    if k == "W1":
        return (f"{AUDIO_BOARD} WEST OF x {f2(bx)}, the binding line east of J38 ({BIND} (b)): it holds no bound cap, so it may lie beside J38. "
                f"South to y {f2(r[3])}, where output_stage begins across the board. Beside J38 the strip's usable width (x 9.58 to "
                f"{f2(bx - 1)}) is less than the 8.5 caps C23 C27, which therefore sit below J38 (x 0.5 to {f2(bx - 1)}, y 40.06 on): the "
                "zone-fit test's negative control. MH1 and MH4 (x 13.5) stand in it; " + HOLES_NOTE)
    if k == "A":
        return (f"{AUDIO_BOARD} EAST OF x {f2(bx)}: C31 C32 are bound to U6 on VA_PROTO, which J38 carries ({BIND} (b)); "
                + gap_note("level_stage", "output_stage", "y", r[3], B_o[1]) + " THE SPLIT y IS A DRAFTER'S CHOICE, the one at which this board "
                "packs at its least size (placement-rules.json board_sizes). " + HOLES_NOTE)
    if k == "W2":
        return (f"{AUDIO_BOARD} The band between the two stages ({f2(r[1])} to {f2(r[3])}), which no IC or bound cap may use, given to the "
                "output stage's input side (no IC; C24 C28 C35 fail the rail test and are exempt). " + HOLES_NOTE)
    return (f"{AUDIO_BOARD} SOUTH OF y {f2(by)}, J38's binding line, so the zone may run from the west edge: C33 C34 are bound to U7 on "
            "VA_PROTO. " + gap_note("level_stage", "output_stage", "y", A_o[3], r[1]) + " ITS SOUTH BOUND IS THE BOARD'S SOUTH EDGE (envelope.why).")
decap_out = ("the rail test passes C31 C32 C33 C34 (/VA_PROTO). BOUND by zones (placement-rules.json proximity.decoupling.binding, "
             f"controller ruling R3): (a) C31 C32 with U6 in level_stage and C33 C34 with U7 in output_stage, {f2(B_o[1] - A_o[3])} apart in y; "
             f"(b) level_stage lies east of x {f2(bx)} and output_stage south of y {f2(by)}, so none can meet the 10.0 beside J38. It fails "
             "C23-C30 and C35, the coupling, filter, output and divider caps, which are exempt (as on the bench).")
tps_out = ("CR-BENCH-TEST-POINTS: TP20 TP21 (U_OLVL) in level_stage and TP22 TP23 (U_OCOM) in output_stage, each with its stage, held to the "
           "zone. Reachable with the stack assembled only on the extender: placement-rules.json adjustment_access, OPEN.")
audio("audio-out", names_out, notes_out, wnote_out, decap_out, tps_out)


def sort_refs(refs):
    return sorted(refs, key=lambda x: (x.rstrip("0123456789"), int(x.lstrip("ABCDEFGHIJKLMNOPQRSTUVWXYZ"))))


def board(board_, order, notes, whys, decap, tps, extra=None):
    W, D = S[board_]
    zz = Z[board_]
    blocks, zones, why = [], {}, {}
    for n in order:
        r, refs = zz[n]
        blocks.append({"name": n, "side": "F", "refs": sort_refs(refs), "note": notes[n]})
        zones[n] = zone_of(r, W, D)
        why[n] = rs(r) + ". " + whys[n](r)
    intent(board_, W, D, blocks, zones, why, extra or {}, decap, tps)


# power
pw = Z["power"]
vm = pw["vmid"][0]; sup = pw["supply"][0]; rp = pw["rail_pads"][0]
Wp, Dp = S["power"]
board("power", ["ground_loop_nw", "ground_loop_ne", "vmid", "rail_pads", "supply", "ground_loop_sw", "ground_loop_se"], {
    "ground_loop_nw": "Ground loop TP10, the north-west quadrant's (R16). Zone: north of MH1, beside J38.",
    "ground_loop_ne": "Ground loop TP11, the north-east quadrant's (R16). Zone: the north strip's east half.",
    "vmid": "The VMID buffer U3 with its divider R6 R7, filter C6, input resistor R8 and its supply decoupling C7 C8, and the VMID rail pad TP9 beside it. Zone: the audio side, between J38's binding line and the midline, beside J38's VMID_PROTO and VA_PROTO columns 13-14.",
    "rail_pads": "The rail test pads TP1-TP8 (3V3_PU, VA_PROTO, VIN_9V, VIN_MOD, V_COIL, V_LED, V_MIDI, 3V3_PROTO), CR-BENCH-TEST-POINTS. Zone: the digital side east of the midline, beside J39's supply columns 10-15, north of the supply zone.",
    "supply": "Power entry and supplies: the two input Schottkys D1 D2, the 3.3 V converter U1 with C3 C4, the LM2940 U2 (laid down, G357) with its input caps C1 C2, output cap C5 and minimum-load resistor R5, and the four 0 ohm links R1-R4 that make V_COIL, V_LED, V_MIDI and 3V3_PU. Zone: the digital side, across the board south of the audio side.",
    "ground_loop_sw": "Ground loop TP12, the south-west quadrant's (R16). Zone: the south strip's west half.",
    "ground_loop_se": "Ground loop TP13, the south-east quadrant's (R16). Zone: the south strip's east half.",
}, {
    "ground_loop_nw": lambda r: (QUAD + f" North of MH1's courtyard (13.5, 14) and east of J38's, west of J38's binding line x {f2(bx)}: it holds no "
                                 "bound cap. THE NORTH STRIP'S 5.5 IS DERIVED, the loop pad's 3.6 courtyard plus half the 2.0 gap and the 0.5 edge "
                                 "clearance (5.1), rounded up to 0.5."),
    "ground_loop_ne": lambda r: QUAD + " The north strip's 5.5 as ground_loop_nw's.",
    "vmid": lambda r: (f"On {SIDE_AUDIO}: the VMID buffer is an audio-class rail (bus.ts NET_CLASSES, VMID_PROTO), its output toward J38 column 13 "
                       f"(y 33.75). EAST OF x {f2(bx)}, J38's binding line, because C7 C8 are bound to U3 on VA_PROTO, which J38 carries ({BIND} (b)). "
                       + gap_note("vmid", "supply", "y", r[3], sup[1]) + " MH1 and MH4's courtyards reach into its west edge; " + HOLES_NOTE),
    "rail_pads": lambda r: (f"On {SIDE_DIGITAL}: three of the eight rails (V_COIL, V_LED, V_MIDI) carry switched current. East of the midline, "
                            "beside J39's supply columns 10-15 (VIN_MOD, power_VIN_JACK, 3V3_PU, V_LED, V_MIDI, V_COIL, y 26.13 to 38.83), "
                            "and north of the supply zone whose parts make their rails. No cap in it. A DRAFTER'S CHOICE: the zone is the "
                            "room the supply's split leaves, larger than eight pads need. J39 and MH2 MH3 stand in it."),
    "supply": lambda r: (f"On {SIDE_DIGITAL}: the 3.3 V converter switches and the links carry the switched-current branches. SOUTH OF y {f2(Ya)} "
                         f"(the audio side's south edge), across the whole width, which also keeps C5 (bound to U2 on VA_PROTO) south of J38's "
                         f"binding line y {f2(by)} ({BIND} (b)) and C1 C2 with U2. " + gap_note("vmid", "supply", "y", vm[3], r[1]) +
                         " THE SPLIT IS A DRAFTER'S CHOICE: with the supply east of the midline instead, the board packs no smaller than "
                         "it does here (placement-rules.json board_sizes). HEAT: placement-rules.json regulators_and_heat."),
    "ground_loop_sw": lambda r: QUAD + " THE SOUTH STRIP'S 5.5 as the north strip's.",
    "ground_loop_se": lambda r: QUAD + " THE SOUTH STRIP'S 5.5 as the north strip's.",
}, ("the rail test passes seven caps: C1 C2 (/VIN_9V), C3 C4 (Net-(U1-OUT), the 3.3 V rail power_3V3_PROTO), C5 C7 C8 (/VA_PROTO). It fails one, "
    "C6 (Net-(C6-Pad1), the VMID divider's filter node), which is exempt. MEASURED by the round-1 grade on the parked board: the engine counts "
    "U2 as an IC (it tethered C1 and C2 to U2) and does not count U1 (three in-line pins), so C3 and C4 have no IC on their rail and no tether: "
    "only the supply zone keeps them by U1, NOT BOUND, which the engine cannot do. BOUND BY ZONES (placement-rules.json "
    f"proximity.decoupling.binding, controller ruling R3): (a) U2 and C1 C2 C5 in supply, U3 and C7 C8 in vmid, {f2(sup[1] - vm[3])} apart in "
    f"y, so C5 can meet the 10.0 only beside U2 and C7 C8 only beside U3; (b) vmid lies east of x {f2(bx)} and supply south of y {f2(by)}, so "
    "neither C5 nor C7 C8 can meet it beside J38, which carries VA_PROTO. C1 C2 are on /VIN_9V, which neither socket carries."),
 ("CR-BENCH-TEST-POINTS as R16 amended it, where the model has them: the rail pads TP1-TP8 (3V3_PU, VA_PROTO, VIN_9V, VIN_MOD, V_COIL, V_LED, "
  "V_MIDI, 3V3_PROTO) in rail_pads, north of the supply zone (a drafter's choice, why_each_zone); TP9 (VMID) in the vmid block with U3; and "
  "the four ground loops TP10-TP13, one per quadrant, each in a zone of its own: TP10 and TP11 in the north strip, TP12 and TP13 in the "
  "south strip. A zone bounds a pad to its region, not to a distance from its rail's source. The other five boards carry no ground loop in "
  "the model (frozen; not changed here)."))

# bypass
bp = Z["bypass"]
ri, ro, rd = bp["relay_in"][0], bp["relay_out"][0], bp["relay_driver"][0]
board("bypass", ["relay_in", "relay_out", "relay_driver"], {
    "relay_in": "The input relay K1: its contacts switch bypass_IN_TIP_L/R (J38 columns 1-2) to FX_IN_L/R (columns 3-4). Zone: the audio side, beside J38's north end.",
    "relay_out": "The output relay K2: its contacts switch FX_OUT_L/R (J38 columns 9-10) to bypass_OUT_JACK_L/R (columns 11-12). Zone: the audio side, south of relay_in.",
    "relay_driver": "The relay driver: the MOSFET Q1 with its gate resistor R9 (from RELAY_EN) and pull-down R10, and the coil clamps, D3 with zener D4 and D5 with zener D6, between the switched coil node Net-(D3-A) and V_COIL. Every net here but the clamp nodes is switching or switched-current. Zone: the digital side, east of the midline, beside J39's V_COIL (column 15) and RELAY_EN (column 23).",
}, {
    "relay_in": lambda r: (f"On {SIDE_AUDIO}. Its south edge y {f2(r[3])} is the middle of J38 columns 6 and 7 (y 15.97, 18.51), which carry the "
                           "Seed's audio and touch neither relay: K1's pins are columns 1-4 (separation.input_to_output)."),
    "relay_out": lambda r: (f"On {SIDE_AUDIO}, from the middle of columns 6-7 to the audio side's south edge: K2's pins are columns 9-12 "
                            "(y 23.59 to 31.21). The two relay zones adjoin, since the relays' link nets and the coil node run between them."),
    "relay_driver": lambda r: (f"On {SIDE_DIGITAL}: east of the midline x {f2(xM)} at every depth, beside J39's V_COIL (y 38.83) and RELAY_EN "
                               "(y 59.15). It adjoins both relay zones at the midline so the coil leads can be short. J39, MH2 and MH3 stand "
                               "in it. No cap on this board."),
}, "there is no capacitor, so no tether; the rule is declared so that it runs and reports zero, and a cap added later is held at once.",
   "The model has no test pad on this board (CR-BENCH-TEST-POINTS puts pads on supply nets, audio stage outputs and ground loops; the bypass page has none). Not changed here: the model is frozen.",
   {"size": f"{S['bypass'][0]} x {S['bypass'][1]} is the header's least size (anchors.ts MIN_WIDTH {f2(g['Wmin'])}, MIN_DEPTH {f2(g['Dmin'])}, rounded up): the bypass board's parts pack at it, so the interface, not the parts, sets this board's size."})

# io
io = Z["io"]
ex, mi, mo, spr, usb = io["expression"][0], io["midi_in"][0], io["midi_out"][0], io["spare_header"][0], io["usb"][0]
board("io", ["expression", "spare_header", "usb", "midi_in", "midi_out"], {
    "expression": "The expression input: the buffer U17 and its resistors, caps and clamp diodes D10 D11 (expression jack nets, EXPR_TIP, EXPR_DETECT), U17's supply decoupling C82 on VREF_A, and the HW_REV divider R118 R119 C84. Zone: the north-west, beside J39's slow columns 1-9.",
    "spare_header": "The spare-pin header J21 (SPARE1-5 and the expansion I2C). Zone: east of J39's binding line, north.",
    "usb": "The USB link header J20 (the Seed's USB_DP/USB_DM to the receptacle's io_USB_C_DP/io_USB_C_DM), the CC resistors R130 R131, the shield's R132 and laid-down C87 (G357), and the VBUS sense divider R133 R134 C88. Zone: east of J39's binding line, beside the CC, VBUS and shield columns 16-17 and the USB data columns 28-32.",
    "midi_in": "MIDI IN: the opto U19, its input loop R128 D12, its pull-up R129 and its decoupling C86. Zone: the south-west.",
    "midi_out": "MIDI OUT: the buffer U18 with its decoupling C85, the driver Q5 with R122, the series and current resistors R120 R121 R123-R127. Zone: the south, between midi_in and J39's binding line.",
}, {
    "expression": lambda r: (f"The expression nets are slow, not switching (bus.ts NET_CLASSES), so the zone may lie on the audio side as well as the "
                             f"digital. WEST OF x {f2(bxw)}, J39's binding line, because C82 is bound to U17 on VREF_A, which J39 carries "
                             f"({BIND} (b)); south to the audio side's edge y {f2(Ya)}, where the MIDI zones begin. U17 is the only IC on VREF_A "
                             "but the header. J38, MH1 and MH4 stand in it; " + HOLES_NOTE),
    "spare_header": lambda r: (f"On {SIDE_DIGITAL}. East of J39's binding line x {f2(bxw)}: J21 is no cap, so it may stand by J39, beside its spare "
                               f"and I2C columns (18, 23-25, y 46.45 to 64.23) to the south. Its south edge y {f2(r[3])} is A DRAFTER'S CHOICE, "
                               "room for J21's 18.8 courtyard, which leaves the rest of the strip to usb."),
    "usb": lambda r: (f"On {SIDE_DIGITAL}. East of J39's binding line x {f2(bxw)}, across J39 to the east edge: no bound cap (C87 C88 are "
                      "exempt), so it may stand by J39, beside the CC, VBUS and shield columns 16-17 (y 41.37 to 43.91) and the USB data "
                      "columns 28-32 (y 71.85 to 82.01), J39's south end, the farthest from J38. ITS SOUTH BOUND IS THE BOARD'S SOUTH EDGE "
                      "(envelope.why)."),
    "midi_in": lambda r: (f"On {SIDE_DIGITAL}: south of y {f2(Ya)}, the audio side's south edge. West of J39's binding line x {f2(bxw)}: C86 is "
                          f"bound to U19 on V_MIDI, which J39 carries ({BIND} (b)). " + gap_note("midi_in", "midi_out", "x", r[2], mo[0]) +
                          " THE SPLIT IS A DRAFTER'S CHOICE, the one at which this board packs at its least size (placement-rules.json board_sizes)."),
    "midi_out": lambda r: (f"On {SIDE_DIGITAL}: south of y {f2(Ya)}. West of J39's binding line x {f2(bxw)}: C85 is bound to U18 on V_MIDI ("
                           + BIND + " (b)). " + gap_note("midi_in", "midi_out", "x", mi[2], r[0]) + " ITS SOUTH BOUND IS THE BOARD'S SOUTH EDGE "
                           "(envelope.why)."),
}, ("the rail test passes C85 C86 (/V_MIDI). BOUND by zones (placement-rules.json proximity.decoupling.binding, controller ruling R3): "
    f"C85 with U18 in midi_out and C86 with U19 in midi_in, (a) {f2(mo[0] - mi[2])} apart in x, so neither meets the 10.0 beside the other's "
    f"IC, and (b) both zones west of x {f2(bxw)}, so neither meets it beside J39, which carries V_MIDI and which the engine counts as an IC. "
    "DIFFERENCE FROM THE BENCH, a drafter's choice: C82 (io_c_exp, VREF_A to GND) is NOT exempt here. It fails the rail test only because "
    "VREF_A is outside the Power net class, yet VREF_A is U17's supply (pin 8) and C82 is U17's decoupling; U17 is the only IC on VREF_A but "
    f"the header, and the expression zone lies west of x {f2(bxw)}, so (b) binds it to U17. Exempt as on the bench: C80 C81 C83 C84 C87 C88, "
    "none on an IC's rail."),
 "The model has no test pad on this board (the io page has none). Not changed here: the model is frozen.",
 {"usb_pair": "THE USB DATA PAIRS (Task 5: 'its USB data pair routed as a pair'). Placement: J20 in the usb zone, beside J39's data columns 28-32. Routing: placement-rules.json usb_pair, which states the requirement and that the current runner does NOT route a pair as a pair (NOT ENFORCED; the controller's, before Task 6).",
  "midi_opto": "THE MIDI OPTO (Task 5). U19 with its input loop (R128, D12, the io_MIDI_IN_TIP / _RING nets) and its receiver side (R129, C86) in one block; its decoupling C86 bound to it. The isolation is the part's and the model's: the loop's nets touch nothing on the receiver side. No creepage or clearance figure across the opto is set: OPEN, for the owner, NOT ENFORCED (placement-rules.json midi_opto).",
  "unzoned_area": (f"x {f2(mi[2])} to {f2(mo[0])} south of y {f2(Ya)} carries no zone (the 10.0 that binds the MIDI decoupling), and every part "
                   "of this board is in a zoned block, so zone_containment keeps every io part out of it. Every switching zone lies on the "
                   "digital side; only expression, whose nets are slow, lies on the audio side.")})

# seed
sd = C["seed"]
Wsd, Dsd = S["seed"]
box = [min(sd["sockets"][0][0], sd["sockets"][1][0], sd["body"][0]), min(sd["sockets"][0][1], sd["sockets"][1][1], sd["body"][1]),
       max(sd["sockets"][0][2], sd["sockets"][1][2], sd["body"][2]), max(sd["sockets"][0][3], sd["sockets"][1][3], sd["body"][3])]
sz = [math.floor(box[0] * 2) / 2, math.floor(box[1] * 2) / 2, math.ceil(box[2] * 2) / 2, math.ceil(box[3] * 2) / 2]
side = [sz[2], 44.0, xD, Dsd]
j1 = (sd["x"], sd["y"], sd["rot"])
base = json.load(open(f"{ROOT}/drafted/h7-seed-stack/h7-seed-stack-seed/floorplan-intent.json"))
seed_block = next(b for b in base["blocks"] if b["name"] == "seed")
seed_block["note"] = (f"The Daisy Seed's two socket rows, a rigid pair LOCKED at the pose in placement-rules.json seed.pose (J1 at ({f2(j1[0])}, "
                      f"{f2(j1[1])}), rotation {j1[2]}; J2 where benchSocketPoses puts it; circuits/h7-seed-stack/layout/board-geometry.ts "
                      "SEED_J1). EXCLUSIVE ON F: nothing else in the seated Seed's plan. Zone: the Seed's plan and its sockets' courtyards at that pose.")
side_block = {"name": "seed_side", "side": "F", "refs": ["TP14", "TP15"],
              "note": "The Seed's own rail test pads, TP14 (3V3_D, Seed pin 38) and TP15 (VREF_A, Seed pin 21), beside the Seed (CR-BENCH-TEST-POINTS). Zone: between the Seed and J39, south of the low holes."}
intent("seed", Wsd, Dsd, [seed_block, side_block],
       {"seed": zone_of(sz, Wsd, Dsd), "seed_side": zone_of(side, Wsd, Dsd)},
       {"seed": rs(sz) + (f". DERIVED FROM THE POSE, NOT CHOSEN SEPARATELY: at J1 ({f2(j1[0])}, {f2(j1[1])}, {j1[2]}) the bench's own functions "
                          "(circuits/h7-seed-bench/layout/volumes.ts benchSeedVolumes, seed.ts benchSocketPoses and socketPad) put the Seed's body "
                          f"at x {sd['body'][0]:.2f} to {sd['body'][2]:.2f}, y {sd['body'][1]:.2f} to {sd['body'][3]:.2f}, and the sockets' courtyards "
                          f"(1.77 round the pins) at x {sd['sockets'][0][0]:.2f} to {sd['sockets'][1][2]:.2f}, y {sd['sockets'][0][1]:.2f} to "
                          f"{sd['sockets'][0][3]:.2f}. Rounded outward to 0.5."),
        "seed_side": rs(side) + (f". East of the Seed, between it and J39's courtyard (x {f2(xD)}), south of y 44.0, past MH3's courtyard "
                                 f"({f2(H[2][0])}, 40; 3.45 and G315's 2.0 reach y 45.45 there): within the bench's 30 mm of the Seed. Beside the "
                                 "Seed rather than north of it, A DRAFTER'S CHOICE: the north is the USB plug's volume (placement-rules.json "
                                 "seed.access), so zone_containment alone keeps the board's only movable parts out of it. The debug connector's "
                                 "volume lies inside the Seed's plan.")},
       {"seed_pose": ("THE SEED'S POSE is the drafter's round-8 proposal on arrangement 3, written into circuits/h7-seed-stack/layout/board-geometry.ts "
                      "SEED_J1. Its reasons are placement-rules.json seed.pose; the cable leaving rearward is OPEN (seed.access.cable_from_behind)."),
        "height": ("The Seed board is the rearmost (spec, the owner's decision 3; circuits/h7-seed-stack/layout/heights.ts REARMOST), so nothing stands "
                   "behind its F face and the seated Seed (15.454) meets no limit (decisions.md \"The six module boards, populated\"; "
                   "placement-rules.json heights.where_it_binds)."),
        "size": (f"{Wsd} x {Dsd}: the least the Seed's pose allows. At rotation {j1[2]} the Seed's sockets reach y {sd['sockets'][0][3]:.2f}, so "
                 f"the board is {Dsd} deep (the courtyard and the 0.5 edge clearance, rounded up); its width is the header's least "
                 f"(anchors.ts MIN_WIDTH {f2(g['Wmin'])}, rounded up). The pose search (placement-rules.json seed.pose) found no smaller area.")},
       "there is no capacitor; the rule is declared so that it runs and reports zero.",
       "CR-BENCH-TEST-POINTS: the Seed's rail pads TP14 and TP15 in seed_side, beside the Seed, within 30 mm of it, as on the bench.")
print("written")
