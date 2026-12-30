"""Task 5 round 9 (S7): the text edits to placement-rules.json seed.pose and seed.access for the Seed-pose comparison
(results/seed-poses.jsonl, from seedposes.ts). As run; a record."""
import json, os
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../../drafted/h7-seed-stack/layout-criteria/placement-rules.json")
d = json.load(open(P))
p = d["seed"]["pose"]
w = p["why"]
a = w.index("The search scored all four rotations;")
b = w.index("A DRAFTER'S CHOICE; cost if wrong:")
p["why"] = w[:a] + (
    "THE FOUR ROTATIONS COMPARED (round 9, the reviewer's S7; docs/h7-seed-stack/header-arrangement/round-8/seedposes.ts, "
    "results/seed-poses.jsonl), each the least board the search finds at that rotation, with the longest straight run from "
    "J38's SEED_AUDIO pins (columns 5-8) to the Seed's audio pins 16-19, centre to centre: AT 20 COLUMNS, rotation 0 (plug "
    "north, J1 (21, 38)) 60 x 89, longest run 65.13; rotation 180 (plug south, J1 (36, 51)) 60 x 89, longest run 36.33; "
    "rotation 90 (plug west) and 270 (plug east) 89 x 106 each, at the rails' depth, longest runs 114.93 and 74.91. AT 19 "
    "COLUMNS the same four, the first two at 58 x 89. Round 8's statement that rotation 0 gave the least area alone was "
    "wrong: rotation 180 ties it, which the search's first-found tie-break hid. THE CONTRADICTION WITH ROUND 5, stated: "
    "round 5 held that past a stack board's north and south edges are the rails, so 'a plug past an edge has nowhere to go', "
    "and put the plug over the board; round 8's search and every pose above put the plug's far end within 1.0 of an edge, so "
    "the cable leaves past the north edge (rotation 0) or the south edge (rotation 180), toward a rail, or past a side edge "
    "toward the neighbouring module (90, 270). The plug's own volume stays inside the board in all four; what round 5 "
    "ruled out is where the cable goes, and that is OPEN (seed.access.cable_from_behind), not settled by either round. "
    "PROPOSED, NOT APPLIED (the coordinator's to rule): rotation 180, J1 (36, 51), which costs no area and shortens the "
    "longest Seed audio run from 65.13 to 36.33; its plug lies x 21.93 to 34.78, y 53.73 to 88.73, its cable leaving the "
    "south edge. Cost if wrong: the Seed's zone, the volumes, the test pads' zone and the drawing move. ")
p["why"] += (" (Round 8's 'about 60 mm' for the audio runs is 65.13 at the longest, measured in round 9.)")
d["differences_from_the_bench"][8] = ("The Seed: the bench's pose rule (USB end flush with an edge) is kept in form: the plug lies over the "
    "board, its overmold ending within 1.0 of an edge (seed.pose; 0.27 inside the north edge at the pose in force). Round 5 "
    "had ruled a plug at the north or south edge out, the rails being past them; that contradiction is stated in seed.pose "
    "and the cable's exit is OPEN (seed.access.cable_from_behind). The bench's three Seed volumes are carried over at the "
    "pose (seed.access).")
open(P, "w").write(json.dumps(d, indent=2, ensure_ascii=False) + "\n")
