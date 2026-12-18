"""Task 5 round 9: the text edits to placement-rules.json for the reviewer's S4 (the audio side) and N5 (MIDI IN's
distance), as run. The figures are zones.py's at PART_SPACING_COLUMNS 20 on the committed zones (results/exposure-20.txt)."""
import json, os
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../../drafted/h7-seed-stack/layout-criteria/placement-rules.json")
d = json.load(open(P))
a = d["separation"]["audio_from_switching"]
a["what"] = ("Every audio part sits on the AUDIO SIDE of its board, the points at least as near J38's pin field (pad centres x 3.27 "
             "to 5.81, y 3.27 to 36.29) as J39's (x 54.07 to 56.61, y 3.27 to 82.01) in the board's own frame; every switching "
             "or switched-current part (relay driver, MIDI, USB support, spare header, supply and its links, the switched rails' "
             "pads) on the DIGITAL SIDE, the rest of the board, toward J39's south end. The side's east edge runs x 29.94 down "
             "to y 36.29 and then curves west: x 28.5 at y 48.04, 23.9 at 60.42, 18.16 at 70, 10.14 at 80, 2.7 at 88 (at "
             "PART_SPACING_COLUMNS 20). It shrinks west as it deepens, so a rectangle is on it when its south-east corner is, "
             "and off it when its north-west corner is off. THE COMMITTED ZONES DO NOT ALL MEET IT: where_it_binds.")
w = a["why"]
i = w.index("THE SIDE'S BOUNDS ARE A DRAFTER'S CHOICE")
a["why"] = w[:i] + ("THE SIDE IS THE LOCUS, round 9 (the reviewer's S4): round 8 stated it as the rectangle x <= 29.94, y <= 60.42 and "
                    "claimed every point of it at least as near J38's pins as the midline is. That was false: the rectangle's "
                    "south-east corner is 34.12 from J38's pins and 24.13 from J39's. The locus is what the property says. "
                    "Controller ruling R1 (round 1) put the boundary between two header columns on one row; on arrangement 3 the "
                    "split is by socket, so R1's column boundary has no counterpart and the locus replaces it.")
a["enforced_by"] = ("each board's floorplan-intent.json zones, graded by zone_containment at error severity. NOT MET BY THE ZONES AS "
                    "COMMITTED, which are round 8's, drawn to the rectangle (where_it_binds lists what reaches past the side). "
                    "Redrawing them to the locus is the coordinator's to order, with the socket spacing, which goes to the owner "
                    "as a trade (board_sizes.socket_spacing, reading c).")
w = a["where_it_binds"]
i = w.index("A DRAFTER'S CHOICE, round 8")
a["where_it_binds"] = ("MEASURED ON THE COMMITTED ZONES at 20 columns (round 9, zones.py exposure and to_sw_pads; area to 0.5 mm "
    "cells). AUDIO ZONES PAST THE TRUE SIDE: power vmid (x 17.56 to 29.94, y 5.5 to 60.42) and bypass relay_out (x 0 to 29.94, "
    "y 17.24 to 60.42), each about 50 mm2 past it, in the corner east of the curve below y 36.29 (x 23.9 to 29.94 at y 60.42); "
    "the worst point, the corner (29.94, 60.42), is 9.99 nearer J39's pins than J38's, and both zones stay 24.13 from J39's "
    "pads in columns 13-32. The I/O board's expression zone (slow nets, not audio) lies 806 of its 2,571 mm2 past it. On the "
    "audio boards, whose zones run to J39 at any depth (below), audio in's three zones east of x 17.56 lie 640 to 970 mm2 each "
    "past it, and its west strip none; audio out's likewise (682 to 1,063 mm2), and its west strip's corner (17.56, 72) 1.08 "
    "past it. SWITCHING ZONES REACHING INTO THE TRUE SIDE: power supply (x 0 to 60, y 70.42 to 99.5), about 191 of 1,740 mm2, "
    "its north-west corner 19.78 nearer J38's pins than J39's; I/O midi_in (x 0 to 10, y 60.42 to 106), about 251 of 455 mm2; "
    "I/O midi_out (x 20 to 42.32), about 14 of 1,024 mm2. bypass relay_driver, power rail_pads, I/O spare_header and usb lie "
    "wholly off it. THE DRAFTER'S CHOICE OF ROUND 8, kept as it stands until the coordinator rules: " + w[i + len("A DRAFTER'S CHOICE, round 8, with its measured cost. "):])
open(P, "w").write(json.dumps(d, indent=2, ensure_ascii=False) + "\n")

# N5: MIDI IN's distance from J39's MIDI columns, as a cost, and the swap as a proposal (results/exposure-20.txt)
d = json.load(open(P))
d["midi_opto"]["distance_to_the_bus"] = (
    "A COST OF THE COMMITTED ZONES (round 9, the reviewer's N5): midi_in (x 0 to 10, y 60.42 to the south edge) is 44.53 "
    "from J39's MIDI columns 19-21 (MIDI_UART, MIDI OUT and MIDI IN, y 49.03 to 54.11), its nearest point to their pads' "
    "centres, so the opto's input loop io_MIDI_IN_TIP / _RING (column 21) and its UART output run about 45 mm across the "
    "board, under midi_out's zone and its 10.0 gap; midi_out is 13.36 from them. PROPOSED, NOT APPLIED: swap the two, "
    "midi_out x 0 to 22.32 and midi_in x 32.32 to 42.32, the same widths and the same 10.0 between them: every io zone "
    "still packs at 65 x 106 (zones.py), midi_in comes to 13.36 from those columns and midi_out goes to 32.38. Cost if "
    "wrong: MIDI OUT's lines (column 20) run the 32 mm instead, and midi_out then reaches further into the true audio "
    "side's south-west part (separation.audio_from_switching.where_it_binds) than midi_in does now.")
open(P, "w").write(json.dumps(d, indent=2, ensure_ascii=False) + "\n")
