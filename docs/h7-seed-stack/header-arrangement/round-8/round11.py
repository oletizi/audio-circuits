"""Task 5 round 11: the owner's G362 (reading (b) binds at 20 columns) and G363 (the I/O board 65 wide; the Seed at
rotation 180) applied to the four intents they move: audio in and audio out take the reading-(b) zones of the search at
20 columns (results/sweep-19-20.jsonl, s 20, reading "b"); I/O takes the search's zones at 20 (s 20, io, reading "ab"),
which are round 8's with the expression / MIDI split moved from y 60.42 to 50.42; the Seed board's zones follow the Seed
at J1 (36, 51, 180) (results/seed-round11.txt, from seed11.ts). Power and bypass keep round 8's zones, which are the
search's at 20.

A RECORD, like gen12.py: it edits the committed intents in place, so re-running it on already-edited intents is refused
(it checks each board's size before editing). Run from the repository root:
    python3 docs/h7-seed-stack/header-arrangement/round-8/round11.py
"""
import json
import sys

ROOT = "drafted/h7-seed-stack"
G362 = "\"~11 mm, 20 cols (Recommended)\""
G363_IO = "\"Yes, 65 wide (Recommended)\""
G363_SEED = "\"Rotation 180, plug south (Recommended)\""
BIND = "placement-rules.json proximity.decoupling.binding"
SIDE_RULE = "placement-rules.json separation.audio_from_switching.audio_boards"
HOLES = "The standoff holes inside or beside it are obstacles the zone-fit packing keeps every courtyard 2.0 from."


def path(board):
    return f"{ROOT}/h7-seed-stack-{board}/floorplan-intent.json"


def load(board, size):
    j = json.load(open(path(board)))
    if j["envelope"]["size_mm"] != size:
        sys.exit(f"{board}: size {j['envelope']['size_mm']}, not round 10's {size}; already edited? refusing to re-run")
    return j


def save(board, j):
    with open(path(board), "w") as f:
        json.dump(j, f, indent=2)
        f.write("\n")


def W(mm):
    return {"from": "west", "mm": mm}


def N(mm):
    return {"from": "north", "mm": mm}


def resize(j, old, new, extra=""):
    why = j["envelope"]["why"]
    a, b = f"{old[0]} x {old[1]} (circuits", f"{new[0]} x {new[1]} (circuits"
    if a not in why:
        sys.exit(f"envelope.why has no {a!r}")
    j["envelope"]["why"] = why.replace(a, b) + extra
    j["envelope"]["size_mm"] = list(new)


STATUS_11 = (" ROUND 11 (the owner's G362 and G363, docs/known-gaps.md; decisions.md \"Task 5 round 11\"): the socket spacing is "
             "20 columns and reading (b) binds, G362: " + G362 + ".")

SIDES_OLD = ("THE ZONES BELOW ARE STILL ROUND 8'S, drawn to that rectangle, and are not redrawn in round 9: the coordinator holds the "
             "socket spacing and the reading of the side for the owner (placement-rules.json board_sizes.socket_spacing, readings a to c). "
             "Which zones reach past the true side, and by how much, is placement-rules.json separation.audio_from_switching.where_it_binds. "
             "On the audio boards, which carry no switching part or trace, every zone lies west of J39's courtyard at any depth (a drafter's "
             "choice with its measured exposure, where_it_binds).")


def sides_new(which):
    return ("THE SPACING AND THE READING ARE THE OWNER'S, G362 (round 11): " + G362 + ", which binds reading (b) of "
            "placement-rules.json board_sizes.socket_spacing: every zone of the audio boards (audio in, audio out) lies west of J39's "
            "binding line x 42.32, 11.75 from its pad centres, so with the 0.5 zone tolerance no audio-board courtyard comes nearer "
            "than 11.25 to a J39 pad centre (" + SIDE_RULE + ", checked by integration/circuits/h7-seed-stack-zone-fit.test.ts). "
            + which + " The switching boards' zones are not held to the true side: which reach past it, and by how much, is "
            "placement-rules.json separation.audio_from_switching.where_it_binds.")


def common(j, which):
    c = j["context"]
    c["status"] += STATUS_11
    s = c["outline_derivation"]["sides"]
    if SIDES_OLD not in s:
        sys.exit("sides: the round-9 paragraph is not there")
    c["outline_derivation"]["sides"] = s.replace(SIDES_OLD, sides_new(which))


def block(j, name):
    return next(b for b in j["blocks"] if b["name"] == name)


AUDIO_EAST = (f"WEST OF x 42.32, J39's binding line, as every zone of an audio board: the owner's G362, {G362}, reading (b) "
              f"({SIDE_RULE}).")

# ---- audio in: reading (b) at 20, 60 x 95 -------------------------------------------------------------------------
j = load("audio-in", [60, 88])
resize(j, (60, 88), (60, 95))
common(j, "THE ZONES BELOW ARE ROUND 11'S: the search's at 20 columns under reading (b) (docs/h7-seed-stack/header-arrangement/"
          "round-8/results/sweep-19-20.jsonl, audio-in, b).")
lvl, out = block(j, "level_stage"), block(j, "level_output")
inp = block(j, "input_stage")
lvl["refs"] = sorted(lvl["refs"] + out["refs"])
lvl["note"] = ("Both channels' level stage and its outputs: U5 with its decoupling C21 C22, the gain selectors J8 J9 with R15 R16 / "
               "R24 R25, feedback R17 R26 and trimmers RV1 RV2, its output pads TP18 TP19 (U_LVL A/B), and the output resistors R18 "
               "R27, the Seed coupling caps C13 C18 and their bleeders R19 R28, toward SEED_AUDIO_IN_L/R (J38 columns 5-6). Zone: the "
               "south, from the west edge to J39's binding line. ROUND 11: round 8's level_output block is merged into it, as the "
               "search packed them (a drafter's choice).")
inp["note"] = ("Both channels' input stage: U4 (U4A left, U4B right) with its decoupling C19 C20, the input coupling and bias "
               "networks C11 R12 R13 R14 C12 / C16 R21 R22 R23 C17, and its output pads TP16 TP17 (U_IN A/B). Zone: between the "
               "sockets, north, between J38's binding line and J39's.")
block(j, "input_filter")["note"] = ("The RF filters, R11 R20 with C9 C10 (left) and C14 C15 (right), the first parts after "
                                    "FX_IN_L/R (J38 columns 3-4). Zone: the strip beside J38 and below it, west of J38's binding line.")
j["blocks"] = [block(j, n) for n in ("bus_header", "input_filter", "input_stage", "level_stage")]
od = j["context"]["outline_derivation"]
od["zones"] = {
    "input_filter": {"x0": 0.0, "y0": 0.0, "x1": W(17.56), "y1": N(56.0)},
    "input_stage": {"x0": W(17.56), "y0": 0.0, "x1": W(42.32), "y1": N(46.0)},
    "level_stage": {"x0": 0.0, "y0": N(56.0), "x1": W(42.32), "y1": 1.0},
}
od["why_each_zone"] = {
    "input_filter": ("x 0 to 17.56, y 0 to 56. WEST OF x 17.56, the binding line east of J38 (" + BIND + " (b)): it holds no bound "
                     "cap, so it may lie beside J38, where nothing else of this board may; south to y 56, where level_stage begins "
                     "across the board. The RF filters meet FX_IN first, so they sit by J38. MH1 and MH4 (x 13.5) stand in it. " + HOLES),
    "input_stage": ("x 17.56 to 42.32, y 0 to 46. EAST OF x 17.56: C19 C20 are bound to U4 on VA_PROTO, which J38 carries, so the "
                    "zone keeps J38's binding line (" + BIND + " (b)). " + AUDIO_EAST + " Its south edge y 46 and level_stage's north "
                    "edge y 56 keep U5 out of reach: input_stage and level_stage are 10 apart in y (46 to 56), the 10.0 that binds each "
                    "decoupling cap to its own IC (" + BIND + " (a)). THE SPLIT y, AND THAT THE INPUT STAGE IS THE NORTH ONE, ARE A "
                    "DRAFTER'S CHOICE: the search's (results/sweep-19-20.jsonl), at which this board packs at its least size "
                    "(placement-rules.json board_sizes). " + HOLES),
    "level_stage": ("x 0 to 42.32, y 56 to 95. SOUTH OF y 48.04, J38's binding line, so the zone may run from the west edge: C21 "
                    "C22 are bound to U5 on VA_PROTO. " + AUDIO_EAST + " input_stage and level_stage are 10 apart in y (46 to 56) ("
                    + BIND + " (a)). A COST OF THE SEARCH'S ORDER, stated: the level stage's outputs return to J38's SEED_AUDIO_IN "
                    "columns 5-6 (pad centres x 5.81, y 13.43 and 15.97), and this zone is 40.03 from them at its nearest, against "
                    "30.39 for round 8's level_output zone. ITS SOUTH BOUND IS THE BOARD'S SOUTH EDGE, and the board's depth is the "
                    "least at which every zone packs (envelope.why)."),
}
dr = j["context"]["decap_rule"]
k = dr.index("ON THIS BOARD")
j["context"]["decap_rule"] = dr[:k] + (
    "ON THIS BOARD the rail test passes C19 C20 C21 C22 (/VA_PROTO). BOUND by zones (" + BIND + ", controller ruling R3): (a) C19 "
    "C20 with U4 in input_stage and C21 C22 with U5 in level_stage, the zones 10 apart in y, so each meets the 10.0 only beside "
    "its own op-amp; (b) input_stage lies east of x 17.56 and level_stage south of y 48.04, so none can meet it beside J38, which "
    "carries VA_PROTO and which the engine counts as an IC. It fails C9-C18, the RF, coupling, divider and Seed coupling caps, "
    "which are exempt (the bench exempts the same caps, C9-C18).")
j["context"]["unzoned_area"] = ("x 42.32 to 60 at every depth (east of J39's binding line, G362) and x 17.56 to 42.32, y 46 to 56 "
                                "(the 10.0 between the stages) carry no zone; every part of this board is in a zoned block, so "
                                "zone_containment keeps every part out of them.")
save("audio-in", j)

# ---- audio out: reading (b) at 20, 60 x 101 -----------------------------------------------------------------------
j = load("audio-out", [60, 90])
resize(j, (60, 90), (60, 101))
common(j, "THE ZONES BELOW ARE ROUND 11'S: the search's at 20 columns under reading (b) (docs/h7-seed-stack/header-arrangement/"
          "round-8/results/sweep-19-20.jsonl, audio-out, b).")
ost, bias = block(j, "output_stage"), block(j, "output_bias")
ost["refs"] = sorted(ost["refs"] + bias["refs"])
ost["note"] = ("Both channels' output stage and its input side: U7 with its decoupling C33 C34, output resistors R35 R43, filters "
               "C25 C29, output caps C26 C30 and loads R36 R44, its pads TP22 TP23 (U_OCOM), toward FX_OUT_L/R (J38 columns 9-10), "
               "and its coupling caps C24 C28, bias R34 R42 and the VBO divider R45 R46 C35. Zone: the south, from the west edge to "
               "J39's binding line. ROUND 11: round 8's output_bias block is merged into it, as the search packed them (a drafter's "
               "choice).")
block(j, "level_stage")["note"] = block(j, "level_stage")["note"].replace("Zone: between the sockets, north.",
                                                                            "Zone: between the sockets, north, between J38's binding line and J39's.")
block(j, "seed_coupling")["note"] = block(j, "seed_coupling")["note"].replace("west of the binding line.", "west of J38's binding line.")
j["blocks"] = [block(j, n) for n in ("bus_header", "seed_coupling", "level_stage", "output_stage")]
od = j["context"]["outline_derivation"]
od["zones"] = {
    "seed_coupling": {"x0": 0.0, "y0": 0.0, "x1": W(17.56), "y1": N(66.0)},
    "level_stage": {"x0": W(17.56), "y0": 0.0, "x1": W(42.32), "y1": N(56.0)},
    "output_stage": {"x0": 0.0, "y0": N(66.0), "x1": W(42.32), "y1": 1.0},
}
od["why_each_zone"] = {
    "seed_coupling": ("x 0 to 17.56, y 0 to 66. WEST OF x 17.56, the binding line east of J38 (" + BIND + " (b)): it holds no bound "
                      "cap, so it may lie beside J38. South to y 66, where output_stage begins across the board. Beside J38 the "
                      "strip's usable width (x 9.58 to 16.56) is less than the 8.5 caps C23 C27, which therefore sit below J38 (x 0.5 "
                      "to 16.56, y 40.06 on): the zone-fit test's negative control. MH1 and MH4 (x 13.5) stand in it. " + HOLES),
    "level_stage": ("x 17.56 to 42.32, y 0 to 56. EAST OF x 17.56: C31 C32 are bound to U6 on VA_PROTO, which J38 carries (" + BIND
                    + " (b)). " + AUDIO_EAST + " level_stage and output_stage are 10 apart in y (56 to 66), the 10.0 that binds each "
                    "decoupling cap to its own IC (" + BIND + " (a)). THE SPLIT y IS A DRAFTER'S CHOICE: the search's "
                    "(results/sweep-19-20.jsonl), at which this board packs at its least size (placement-rules.json board_sizes). "
                    + HOLES),
    "output_stage": ("x 0 to 42.32, y 66 to 101. SOUTH OF y 48.04, J38's binding line, so the zone may run from the west edge: C33 "
                     "C34 are bound to U7 on VA_PROTO. " + AUDIO_EAST + " level_stage and output_stage are 10 apart in y (56 to 66) ("
                     + BIND + " (a)). It returns to J38's FX_OUT columns 9-10 (pad centres x 5.81, y 23.59 and 26.13), 39.87 from "
                     "this zone at its nearest. ITS SOUTH BOUND IS THE BOARD'S SOUTH EDGE (envelope.why)."),
}
dr = j["context"]["decap_rule"]
k = dr.index("ON THIS BOARD")
j["context"]["decap_rule"] = dr[:k] + (
    "ON THIS BOARD the rail test passes C31 C32 C33 C34 (/VA_PROTO). BOUND by zones (" + BIND + ", controller ruling R3): (a) C31 "
    "C32 with U6 in level_stage and C33 C34 with U7 in output_stage, 10 apart in y; (b) level_stage lies east of x 17.56 and "
    "output_stage south of y 48.04, so none can meet the 10.0 beside J38. It fails C23-C30 and C35, the coupling, filter, output "
    "and divider caps, which are exempt (as on the bench).")
j["context"]["unzoned_area"] = ("x 42.32 to 60 at every depth (east of J39's binding line, G362) and x 17.56 to 42.32, y 56 to 66 "
                                "(the 10.0 between the stages) carry no zone; every part of this board is in a zoned block, so "
                                "zone_containment keeps every part out of them.")
save("audio-out", j)

# ---- io: the search's zones at 20, 65 x 100 (G363) ----------------------------------------------------------------
j = load("io", [65, 106])
resize(j, (65, 106), (65, 100), (
    " 65 WIDE BY THE OWNER'S G363, " + G363_IO + ": J39 stands 6.6 in from this board's east edge (its courtyard's east side "
    "x 58.38), so G361's 'J39 along the east edge' does not bind this board. At MIN_WIDTH no searched shape packs "
    "(placement-rules.json board_sizes.socket_spacing.io_at_min_width)."))
common(j, "THE ZONES BELOW ARE ROUND 11'S: the search's at 20 columns (docs/h7-seed-stack/header-arrangement/round-8/results/"
          "sweep-19-20.jsonl, io, readings a and b, which agree on this board), round 8's with the expression / MIDI split moved "
          "10 north, from y 60.42 to 50.42.")
z = j["context"]["outline_derivation"]["zones"]
z["expression"]["y1"] = N(50.42)
z["midi_in"]["y0"] = N(50.42)
z["midi_out"]["y0"] = N(50.42)
w = j["context"]["outline_derivation"]["why_each_zone"]
SPLIT = ("THE SPLIT y 50.42 IS A DRAFTER'S CHOICE, the search's: round 8's 60.42 moved 10 north, at which this board packs at "
         "65 x 100 (placement-rules.json board_sizes).")
w["expression"] = ("x 0 to 42.32, y 0 to 50.42. The expression nets are slow, not switching (bus.ts NET_CLASSES), so the zone may "
                   "lie on the audio side as well as the digital. WEST OF x 42.32, J39's binding line, because C82 is bound to U17 on "
                   "VREF_A, which J39 carries (" + BIND + " (b)); south to y 50.42, where the MIDI zones begin. " + SPLIT + " U17 is "
                   "the only IC on VREF_A but the header. J38, MH1, MH4 and MH3's washer stand in it; " + HOLES)
w["usb"] = w["usb"].replace("x 42.32 to 65, y 22 to 106.", "x 42.32 to 65, y 22 to 100.").replace(
    "Outside round 8's rectangle (x >= 29.94 or y >= 60.42); whether", "East of the midline x 29.94; whether")
w["spare_header"] = w["spare_header"].replace("Outside round 8's rectangle (x >= 29.94 or y >= 60.42); whether", "East of the midline x 29.94; whether")
w["midi_in"] = ("x 0 to 10, y 50.42 to 100. South of y 50.42 (" + SPLIT + ") Whether it is off the audio side is placement-rules.json "
                "separation.audio_from_switching.where_it_binds. West of J39's binding line x 42.32: C86 is bound to U19 on V_MIDI, "
                "which J39 carries (" + BIND + " (b)). midi_in and midi_out are 10 apart in x (10 to 20), the 10.0 that binds each "
                "decoupling cap to its own IC (" + BIND + " (a)). WEST OF midi_out, NOT SWAPPED (the coordinator's ruling, round "
                "11): A COST, stated: the zone is 44.07 from J39's MIDI columns 19-21 (placement-rules.json midi_opto."
                "distance_to_the_bus). ITS SOUTH BOUND IS THE BOARD'S SOUTH EDGE (envelope.why).")
w["midi_out"] = ("x 20 to 42.32, y 50.42 to 100. South of y 50.42 (" + SPLIT + ") Whether it is off the audio side is "
                 "placement-rules.json separation.audio_from_switching.where_it_binds. West of J39's binding line x 42.32: C85 is "
                 "bound to U18 on V_MIDI (" + BIND + " (b)). midi_in and midi_out are 10 apart in x (10 to 20) (" + BIND + " (a)). "
                 "ITS SOUTH BOUND IS THE BOARD'S SOUTH EDGE (envelope.why).")
j["context"]["unzoned_area"] = ("x 10 to 20 south of y 50.42 carries no zone (the 10.0 that binds the MIDI decoupling), and every "
                                "part of this board is in a zoned block, so zone_containment keeps every io part out of it. On the "
                                "true audio side (round 9) midi_in and midi_out reach into it (placement-rules.json "
                                "separation.audio_from_switching.where_it_binds); expression, whose nets are slow, lies on both.")
save("io", j)

# ---- seed: J1 (36, 51, 180), G363 ---------------------------------------------------------------------------------
j = load("seed", [60, 89])
j["envelope"]["size_mm"] = [60, 89]
common(j, "THE SEED'S POSE IS THE OWNER'S, G363: " + G363_SEED + "; its zones below follow it (round 11).")
block(j, "seed")["note"] = ("The Daisy Seed's two socket rows, a rigid pair LOCKED at the pose in placement-rules.json seed.pose (J1 "
                            "at (36, 51), rotation 180, the owner's G363; J2 where benchSocketPoses puts it, (20.76, 2.74), rotation "
                            "0; circuits/h7-seed-stack/layout/board-geometry.ts SEED_J1). EXCLUSIVE ON F: nothing else in the "
                            "seated Seed's plan or under its USB plug. Zone: the Seed's plan, its sockets' courtyards and the "
                            "plug's plan at that pose.")
block(j, "seed_side")["note"] = ("The Seed's own rail test pads, TP14 (3V3_D, Seed pin 38) and TP15 (VREF_A, Seed pin 21), beside "
                                 "the Seed (CR-BENCH-TEST-POINTS). Zone: between the Seed and J39, south of the low holes.")
od = j["context"]["outline_derivation"]
od["zones"] = {
    "seed": {"x0": W(18.5), "y0": N(0.5), "x1": W(38.0), "y1": N(89.0)},
    "seed_side": {"x0": W(38.0), "y0": N(44.0), "x1": W(52.3), "y1": N(79.0)},
}
od["why_each_zone"] = {
    "seed": ("x 18.5 to 38, y 0.5 to 89. DERIVED FROM THE POSE, NOT CHOSEN SEPARATELY: at J1 (36, 51, 180), the owner's G363, the "
             "bench's own functions (circuits/h7-seed-bench/layout/volumes.ts benchSeedVolumes, seed.ts benchSocketPoses and "
             "socketPad; docs/h7-seed-stack/header-arrangement/round-8/seed11.ts, results/seed-round11.txt) put the Seed's body at "
             "x 19.35 to 37.35, y 1.28 to 53.73, the sockets' courtyards (1.77 round the pins) at x 18.99 to 37.77, y 0.97 to "
             "52.77, and the USB plug's plan at x 21.93 to 34.78, y 53.73 to 88.73. Rounded outward to 0.5. THE PLUG'S PLAN IS IN "
             "THE ZONE, A DRAFTER'S CHOICE (round 11): the block is exclusive, so no part stands under the plug, and the zone's "
             "south bound, 89.0 from the north edge, is what refuses the board one mm shallower (the plug's far end within 1.0 of "
             "the south edge, placement-rules.json seed.pose)."),
    "seed_side": ("x 38 to 52.3, y 44 to 79. East of the Seed, between it and J39's courtyard (x 52.3), south of y 44.0, past MH3's "
                  "courtyard (46.5, 40; 3.45 and G315's 2.0 reach y 45.45 there). Its south edge y 79 is A DRAFTER'S CHOICE: every "
                  "point of the zone within the bench's 30 mm of the Seed's body (29.36 at its south-east corner). East of the "
                  "Seed rather than west of it, A DRAFTER'S CHOICE: TP14 is on 3V3_D, a digital rail, and the west is J38's side. "
                  "The plug's plan and the debug connector's lie inside the seed zone."),
}
c = j["context"]
c["seed_pose"] = ("THE SEED'S POSE is the owner's G363, " + G363_SEED + ", at the drafter's searched J1 (36, 51), written into "
                  "circuits/h7-seed-stack/layout/board-geometry.ts SEED_J1. Its reasons are placement-rules.json seed.pose; how a USB "
                  "cable reaches the plug is OPEN (seed.access.cable_from_behind).")
c["size"] = ("60 x 89: the least the Seed's pose allows. At rotation 180 the USB plug's plan reaches y 88.73, its far end within "
             "1.0 of the south edge (the pose search's rule), so the board is 89 deep; its width is the header's least (anchors.ts "
             "MIN_WIDTH 59.88, rounded up). The pose search (placement-rules.json seed.pose) found no smaller area at 20 columns.")
save("seed", j)
print("written")
