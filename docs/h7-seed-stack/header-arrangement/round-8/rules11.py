"""Task 5 round 11: the text of drafted/h7-seed-stack/layout-criteria/placement-rules.json brought to the owner's G362
and G363 and the round-11 zones (round11.py), with figures from results/exposure-20-round11.txt and
results/seed-round11.txt. A RECORD: each edit asserts the text it replaces, so a second run is refused.
    python3 docs/h7-seed-stack/header-arrangement/round-8/rules11.py
"""
import json

P = "drafted/h7-seed-stack/layout-criteria/placement-rules.json"
j = json.load(open(P))
G362_Q = ("asked \"How far should the audio boards' audio parts be kept from J39's switching pins (USB, switched supplies, MIDI, "
          "relay)? This sets the gap between the two sockets. The areas are the six boards' total.\", chose, verbatim: \"~11 mm, "
          "20 cols (Recommended)\"")
G363_SEED_Q = ("asked \"Which way should the Seed face on its board? Both take the same area (about 60 × 89). Rotation 0: the USB "
               "plug points north, the longest Seed audio run is 65 mm, the USB runs 36–40 mm. Rotation 180: the plug points south, "
               "the longest audio run is 36 mm, the USB runs 49–53 mm. Either way the plug points at a rail, and how a USB cable "
               "reaches it is still your open question.\", chose, verbatim: \"Rotation 180, plug south (Recommended)\"")
G363_IO_Q = ("asked \"With the sockets 20 columns apart, the io board's parts don't fit in any searched shape if J39 sits on its east "
             "edge. Its least is 65 × 100, which puts about 6.6 mm of board (the spare header and part of the USB circuit) east of "
             "J39. Is the io board extending past J39 acceptable?\", chose, verbatim: \"Yes, 65 wide (Recommended)\"")


def sub(o, k, old, new):
    if old not in o[k]:
        raise SystemExit(f"{k}: {old[:70]!r} not found")
    o[k] = o[k].replace(old, new)


sub(j, "status", "The shared west and top edges, the holes between the sockets and their positions, the socket spacing and the boards' "
    "sizes are controller rulings (decisions.md \"Anchors on arrangement 3\") or the drafter's proposals, not the owner's:",
    "The shared west and top edges, the holes between the sockets and their positions and the boards' sizes are controller "
    "rulings (decisions.md \"Anchors on arrangement 3\") or the drafter's proposals, not the owner's; ROUND 11: the socket "
    "spacing (20 columns) and reading (b) are the owner's, G362, and the I/O board's 65 width and the Seed's rotation 180 are "
    "his, G363 (docs/known-gaps.md; decisions.md \"Task 5 round 11\"):")

a = j["separation"]["audio_from_switching"]
a["enforced_by"] = (
    "each board's floorplan-intent.json zones, graded by zone_containment at error severity. ON THE AUDIO BOARDS, audio_boards "
    "(the owner's G362, reading (b)), checked by integration/circuits/h7-seed-stack-zone-fit.test.ts. THE TRUE SIDE IS NOT MET BY "
    "EVERY ZONE (where_it_binds lists what reaches past it): G362 chose reading (b), not reading (c), which holds every zone to "
    "the side and fits at no spacing from 19 to 26 columns (board_sizes.socket_spacing.least_totals_mm2.c).")
a["where_it_binds"] = (
    "MEASURED ON THE COMMITTED ZONES at 20 columns (round 11, docs/h7-seed-stack/header-arrangement/round-8/exposure11.py, "
    "results/exposure-20-round11.txt; area to 0.5 mm cells). AUDIO ZONES PAST THE TRUE SIDE: power vmid (x 17.56 to 29.94, y "
    "5.5 to 60.42) and bypass relay_out (x 0 to 29.94, y 17.24 to 60.42), about 52 and 48 mm2 past it, in the corner east of "
    "the curve below y 36.29 (x 23.9 to 29.94 at y 60.42); the worst point, the corner (29.94, 60.42), is 9.99 nearer J39's "
    "pins than J38's, and both zones stay 24.13 from J39's pads in columns 13-32. On the audio boards the zones east of x 17.56 "
    "lie past it in part: audio in input_stage 579 of 1,150 mm2 and level_stage 1,146 of 1,658; audio out level_stage 729 of "
    "1,400 and output_stage 1,211 of 1,488; the strips west of x 17.56 lie wholly on it. The I/O board's expression zone (slow "
    "nets, not audio) lies 642 of its 2,146 mm2 past it. SWITCHING ZONES REACHING INTO THE TRUE SIDE: power supply (x 0 to 60, y "
    "70.42 to 99.5), about 191 of 1,740 mm2, its north-west corner 19.78 nearer J38's pins than J39's; I/O midi_in (x 0 to 10, y "
    "50.42 to 100), about 351 of 495 mm2, its north-west corner 39.57 nearer J38's; I/O midi_out (x 20 to 42.32, y 50.42 to 100), "
    "about 75 of 1,114 mm2. bypass relay_driver, power rail_pads, I/O spare_header and usb lie wholly off it. THE READING IN "
    "FORCE, reading (b) of board_sizes.socket_spacing, the owner's G362: ON A BOARD CARRYING A SWITCHING PART OR TRACE (bypass, "
    "power, I/O): every audio zone in round 8's rectangle (x <= 29.94, y <= 60.42) and every switching zone outside it, the true "
    "side not applied. The I/O board's expression zone lies on both (its nets are slow, not switching, bus.ts NET_CLASSES: EXPR, "
    "HW_REV, VREF_A), west of J39's binding line. ON THE AUDIO BOARDS, which carry no switching part or trace of their own: every "
    "zone at least 11.75 from J39's pad centres, west of its binding line x 42.32 at any depth (audio_boards), the true side's "
    "south bound not applied. THOSE BOARDS DO CARRY SWITCHING NETS, but only on J39's stack-through pads: V_LED, V_MIDI, V_COIL "
    "(columns 13-15), the USB CC, VBUS and shield (16-17), I2C, MIDI, LEDs, RELAY_EN and the spares (18-25), and the two USB data "
    "pairs (28-32), at x 54.07 and 56.61, y 33.75 to 82.01. THE EXPOSURE THIS ACCEPTS: no audio-board zone nearer than 11.75 to "
    "those pads' centres, so with the 0.5 zone tolerance no courtyard nearer than 11.25 (G362's 'about 11 mm'); and the stage "
    "outputs run inside x 0 to 42.32 (audio in, U4's outputs south to U5 and U5's back north to the Seed coupling caps toward J38 "
    "columns 5-6; audio out, U7's FX_OUT_L / _R north to J38 columns 9-10 at y 23.59 and 26.13). How near those runs may come to "
    "J39's pads is output_runs, NOT ENFORCED.")
a["output_runs"]["why"] = ("The exposure the audio boards' zones accept (where_it_binds): their zones reach J39's binding line, "
                           "11.75 from its pads, which holds parts and not runs, and the spec keeps audio lines apart from "
                           "switching lines.")

b = j["proximity"]["decoupling"]["binding"]
sub(b, "mechanism", "audio in, level_stage (y <= 44) to input_stage (y >= 68), 24.0; audio out, level_stage (y <= 48) to output_stage "
    "(y >= 72), 24.0;", "audio in, input_stage (y <= 46) to level_stage (y >= 56), 10.0; audio out, level_stage (y <= 56) to "
    "output_stage (y >= 66), 10.0;")
sub(b, "mechanism", "audio in level_stage east of 17.56 and input_stage south of 48.04; audio out the same;",
    "audio in input_stage east of 17.56 and level_stage south of 48.04; audio out level_stage east of 17.56 and output_stage "
    "south of 48.04; every audio-board zone also west of 42.32 (separation.audio_from_switching.audio_boards, the owner's G362);")
sub(b, "cost_if_wrong", "on the audio boards it holds the parts with no IC and no bound cap (level_output, output_bias), and on I/O x "
    "10 to 20 south of y 60.42 holds nothing.", "on the audio boards (x 17.56 to 42.32, y 46 to 56 on audio in, 56 to 66 on audio "
    "out) and on I/O (x 10 to 20 south of y 50.42) it holds nothing (round 11: round 8's level_output and output_bias blocks, "
    "which used the audio boards' bands, are merged into the south stage zones, as the search packed them).")
sub(b, "cost_if_wrong", "One stage's link to the header runs a board-depth: audio in, U4's outputs north to U5;",
    "One stage's link to the header runs a board-depth: audio in, U5's outputs north to J38 columns 5-6 (level_stage 40.03 from "
    "them at its nearest);")

m = j["midi_opto"]
sub(m, "what", "x 0 to 10, south of y 60.42 on the digital side;", "x 0 to 10, south of y 50.42, outside round 8's rectangle (its "
    "reach into the true audio side is separation.audio_from_switching.where_it_binds);")
m["distance_to_the_bus"] = (
    "A COST OF THE COMMITTED ZONES (round 9, the reviewer's N5; round 11's figures, results/exposure-20-round11.txt): midi_in (x "
    "0 to 10, y 50.42 to the south edge) is 44.07 from J39's MIDI columns 19-21 (MIDI_UART, MIDI OUT and MIDI IN, y 49.03 to "
    "54.11), its nearest point to their pads' centres (44.53 on round 8's zones, from y 60.42), so the opto's input loop "
    "io_MIDI_IN_TIP / _RING (column 21) and its UART output run about 44 mm across the board, under midi_out's zone and its 10.0 "
    "gap; midi_out is 11.75 from them. NOT SWAPPED, THE COORDINATOR'S RULING (round 11): the swap proposed in round 9 (midi_out "
    "west, midi_in east, the same widths and gap) would bring midi_in to about 13 from those columns but put more MIDI area on "
    "the true audio side (measured on round 8's zones: from 265 mm2 to 400, all midi_out's). The cost above stands.")

s = j["seed"]
s["pose"]["what"] = (
    "THE OWNER'S ROTATION, G363 (\"Rotation 180, plug south (Recommended)\"), at the drafter's searched J1 "
    "(circuits/h7-seed-stack/layout/board-geometry.ts SEED_J1): J1 at (36.0, 51.0), rotation 180, top, and J2 where the Seed "
    "puts it, (20.76, 2.74), rotation 0 (circuits/h7-seed-bench/layout/seed.ts benchSocketPoses; checkBenchSocketPair passes, "
    "and moduleGeometry runs it on every pcb-geometry). The Seed's long axis runs north-south between the sockets, its USB end "
    "south: the body over x 19.35 to 37.35, y 1.28 to 53.73; the plug's plan x 21.93 to 34.78, y 53.73 to 88.73, its overmold "
    "ending 0.27 inside the south edge. Its audio pins 16-19 (SEED_AUDIO_IN_L/R, SEED_AUDIO_OUT_L/R) are at x 36.0, y 12.9 to "
    "5.28 (benchSeedPinPosition), on J1's row; J38's SEED_AUDIO columns 5-8 are at y 13.43 to 21.05. Its USB pins 36-37 are at "
    "x 20.76, y 40.84 and 43.38; J39's USB data columns are at y 71.85 to 82.01 (docs/h7-seed-stack/header-arrangement/round-8/"
    "seed11.ts, results/seed-round11.txt). Rounds 8 to 10 had rotation 0, J1 (21.0, 38.0), the plug north.")
w = s["pose"]["why"]
old_search = w[w.index("At PART_SPACING_COLUMNS 20 the least is 60 x 89 at rotation 0"):w.index("THE FOUR ROTATIONS COMPARED")]
w = w.replace(old_search, (
    "THE ROTATION IS THE OWNER'S, G363, who " + G363_SEED_Q + ". AT ROTATION 180 AND 20 COLUMNS the search's least is 60 x 89 at "
    "J1 (36, 51), the first it finds of that area: the body clears MH1's and MH4's washers by 2.35 and MH2's by 5.65, the "
    "sockets' courtyards clear MH1's and MH4's courtyards by 2.04, and the plug's far end (y 88.73) sets the depth 89. Rounds 8 "
    "to 10 held rotation 0, J1 (21, 38), the same area. "))
old_prop = w[w.index("PROPOSED, NOT APPLIED (the coordinator's to rule): rotation 180"):w.index("(Round 8's 'about 60 mm'")]
w = w.replace(old_prop, "APPLIED IN ROUND 11 (G363): the Seed's zone, the volumes and the test pads' zone are moved to it; the "
              "drawing is not the drafter's. ")
s["pose"]["why"] = w
acc = s["access"]
for old, new in (("x 19.65 to 37.65, y 35.27 to 87.72", "x 19.35 to 37.35, y 1.28 to 53.73"),
                 ("x 22.22 to 35.07, y 0.27 to 35.27", "x 21.93 to 34.78, y 53.73 to 88.73"),
                 ("x 26.07 to 31.16, y 42.98 to 53.52", "x 25.84 to 30.93, y 35.48 to 46.02"),
                 ("(the nearest, MH1's, 5.22 from the plug)", "(the nearest, MH1's and MH4's, 2.35 from the body)")):
    sub(acc, "what", old, new)
e = acc["enforced_by"]
acc["enforced_by"] = ("(1) By construction of the Seed board's zones (round 11): its only movable parts, TP14 and TP15, are held by "
                      "zone_containment (error) to seed_side, x 38.0 to 52.3, y 44.0 to 79.0, which meets none of the three "
                      "volumes; the seed zone, exclusive, holds the Seed's plan and the plug's, so no part is placed under either; "
                      "the header and holes are anchors clear of all three. " + e[e.index("(2) NOT ENFORCED"):])
acc["cable_from_behind"] = (
    "OPEN, for the owner (criteria review finding 7; G363 records that it stays open), NOT ENFORCED: the plug's volume is kept "
    "clear, but whether a USB cable plugged in from behind can bend from the plug's axis (along the board, toward the south, its "
    "overmold ending 0.27 inside the south edge at y 89, the stack's rails at the envelope's depth 106) to leave the open-backed "
    "case rearward - its bend radius and the reach behind the stack - is not on record and is not checked.")
sub(j["differences_from_the_bench"], 8, "0.27 inside the north edge at the pose in force", "0.27 inside the south edge at the pose "
    "in force, G363")

bs = j["board_sizes"]
sub(bs, "how_found", "The committed sizes and zones are round 8's, unchanged until the spacing is ruled.",
    "ROUND 11 (the owner's G362 and G363): the committed zones and sizes are the search's at 20 columns, under reading (b) for the "
    "audio boards (60 x 95, 60 x 101) and for I/O (65 x 100); power, bypass and the Seed as round 8 (the search's at 20 too).")
bs["binds_each"] = (
    "power 60 x 105: the supply zone (C1 C4 unplaced one mm shallower), the vmid buffer sized by the audio side; bypass 60 x 86: "
    "MIN_WIDTH x MIN_DEPTH (the parts pack at the header's least size); audio in 60 x 95: level_stage (C21 TP19 one mm "
    "shallower); audio out 60 x 101: output_stage (TP22 TP23); I/O 65 x 100: usb in depth (C87), spare_header and usb in width "
    "(J21 R132 R133 R134); Seed 60 x 89: the seed zone, which holds the USB plug's plan to y 88.73 (seed.pose) and is refused by "
    "the resolver one mm shallower.")
sp = bs["socket_spacing"]
sp["what"] = ("PART_SPACING_COLUMNS (anchors.ts), 20: THE OWNER'S, G362 (round 11), who " + G362_Q + ", reading (b) below. "
              "Proposed by the drafter in round 8 and held by the coordinator in round 9 until he ruled. The table the trade rested "
              "on is docs/h7-seed-stack/header-arrangement/round-8/results/table.md, regenerated by table.py from the committed "
              "sweep.")
sub(sp["readings"], "b", "(11.75 from its pad centres).", "(11.75 from its pad centres). IN FORCE: the owner's G362 "
    "(separation.audio_from_switching.audio_boards).")
sub(sp, "io_at_min_width", "Not changed: the choice is the owner's (the coordinator's ruling S6).",
    "RULED BY THE OWNER, G363, who " + G363_IO_Q + ": the I/O board is 65 x 100, J39's courtyard 6.62 in from its east edge "
    "(x 58.38), and G361's 'J39 along the east edge' does not bind it.")

open(P, "w").write(json.dumps(j, indent=2) + "\n")
print("written")
