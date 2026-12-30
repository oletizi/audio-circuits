"""Task 5 round 10: the reviewer's should-fix text corrections to placement-rules.json, as run; a record."""
import json, os
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../../drafted/h7-seed-stack/layout-criteria/placement-rules.json")
d = json.load(open(P))
ss = d["board_sizes"]["socket_spacing"]
ss["least_distance_audio_to_J39_switching_pads"] = (
    "MEASURED ZONE EDGE TO PAD CENTRE: from any audio zone's edge to the nearest J39 pad centre in columns 13-32. Reading a: "
    "1.77 at every spacing (the audio boards' zones reach J39's courtyard); AT PART LEVEL G315's 2.0 courtyard gap holds every "
    "part's courtyard at least 3.77 from a pad centre, about 2.9 from the pad copper. Reading b: 11.75 (the binding line); AT "
    "PART LEVEL the engine's 0.5 zone tolerance lets a courtyard reach 11.25 from a pad centre. Reading c, on the boards that "
    "fit: 28.2 at 19 columns, 29.24 at 20, 30.29 at 21, 29.28 at 22 (power's vmid), 32.45 at 23, 33.55 at 24, 34.66 at 25, "
    "35.79 at 26: not monotone. Per row in table.md.")
ss["least_totals_mm2"]["c"] = (
    "no fit at 19 to 26 columns. PROVEN for the audio boards by an area bound (results/side-area.txt, round 10, the side "
    "dilated 1.0 past its curved edge and 0.5 past the board's edges, as the reviewer's bound.py): their parts, courtyards "
    "grown 1.0 a side, need 2,997 (audio in) and 3,161 mm2 (audio out); the dilated side holds 1,736 at 19 columns, 1,892 at "
    "20, 2,537 at 24, 2,881 at 26, 3,057 at 27, 3,213 at 28, so audio in first passes the bound at 27 and audio out at 28 "
    "(passing it is necessary, not sufficient: the search first fits both at 36 columns, results/audio-c-wide.txt). Power "
    "under c at 19-21 and io at MIN_WIDTH at 19-23: no searched shape fits, which is no proof.")
ss["io_at_min_width"] = ss["io_at_min_width"].replace("packs in none of the searched shapes", "packs in none of the searched shapes (no proof)")
open(P, "w").write(json.dumps(d, indent=2, ensure_ascii=False) + "\n")

d = json.load(open(P))
w = d["seed"]["pose"]["why"]
a = "PROPOSED, NOT APPLIED (the coordinator's to rule): rotation 180"
assert a in w
d["seed"]["pose"]["why"] = w.replace(a, (
    "THE USB RUNS beside them (round 10, results/seed-usb-runs.txt): the Seed's USB pins 36 and 37 to J39's USB_DP / USB_DM "
    "(column 31, y 79.47), straight, centre to centre: 36.03 to 39.51 at rotation 0, 49.11 to 52.70 at rotation 180. So "
    "rotation 180 shortens the longest audio run by 28.8 and lengthens the USB runs by about 13. ") + a)
open(P, "w").write(json.dumps(d, indent=2, ensure_ascii=False) + "\n")
