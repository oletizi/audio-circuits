"""Task 5 round 9 (S4): the text edits that correct the audio side's stated property in the six intents and in
placement-rules.json. As run; a record, not a tool to re-run."""
import json, glob, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../.."))
SIDE = ("THE AUDIO SIDE is the set of points at least as near J38's pin field (pad centres x 3.27 to 5.81, y 3.27 to 36.29) "
        "as J39's (x 54.07 to 56.61, y 3.27 to 82.01) (round 9, correcting round 8). Its east edge runs x 29.94 down to "
        "y 36.29, then curves west: x 28.5 at y 48.04, 23.9 at 60.42, 18.16 at 70, 10.14 at 80, 2.7 at 88. The side shrinks "
        "west as it deepens, so a rectangle lies on it when its south-east corner does and off it when its north-west corner "
        "is off (zones.py, docs/h7-seed-stack/header-arrangement/round-8/). THE DIGITAL SIDE is the rest. ROUND 8 STATED THE "
        "SIDE AS THE RECTANGLE x 0 to 29.94, y 0 to 60.42 and claimed every point of it at least as near J38's pins as the "
        "midline is: false, since its south-east corner is 34.12 from J38's pins and 24.13 from J39's. THE ZONES BELOW ARE "
        "STILL ROUND 8'S, drawn to that rectangle, and are not redrawn in round 9: the coordinator holds the socket spacing and "
        "the reading of the side for the owner (placement-rules.json board_sizes.socket_spacing, readings a to c). Which zones "
        "reach past the true side, and by how much, is placement-rules.json separation.audio_from_switching.where_it_binds. "
        "On the audio boards, which carry no switching part or trace, every zone lies west of J39's courtyard at any depth (a "
        "drafter's choice with its measured exposure, where_it_binds).")
REPL = [
    ("On the audio side (x <= 29.94, y <= 60.42; placement-rules.json separation.audio_from_switching)",
     "In round 8's rectangle (x <= 29.94, y <= 60.42), which is not wholly on the audio side (placement-rules.json separation.audio_from_switching.where_it_binds gives this zone's exposure)"),
    ("On the digital side (x >= 29.94 or y >= 60.42; placement-rules.json separation.audio_from_switching)",
     "Outside round 8's rectangle (x >= 29.94 or y >= 60.42); whether it is wholly off the audio side is placement-rules.json separation.audio_from_switching.where_it_binds"),
    ("south to the audio side's edge y 60.42", "south to round 8's rectangle's edge y 60.42"),
    ("south of y 60.42, the audio side's south edge", "south of y 60.42, round 8's rectangle's south edge"),
    ("SOUTH OF y 60.42 (the audio side's south edge)", "SOUTH OF y 60.42 (round 8's rectangle's south edge)"),
    ("to the audio side's south edge: K2's pins", "to round 8's rectangle's south edge: K2's pins"),
    ("Every switching zone lies on the digital side; only expression, whose nets are slow, lies on the audio side.",
     "Every switching zone lies outside round 8's rectangle; on the true audio side (round 9) midi_in and midi_out reach into it (placement-rules.json separation.audio_from_switching.where_it_binds); expression, whose nets are slow, lies on both."),
]
for f in glob.glob(f"{ROOT}/drafted/h7-seed-stack/h7-seed-stack-*/floorplan-intent.json"):
    d = json.load(open(f))
    od = d["context"]["outline_derivation"]
    s = od["sides"]
    a, b = s.index("THE AUDIO SIDE is the rectangle"), s.index("(where_it_binds, a drafter's choice with its measured exposure).") + len("(where_it_binds, a drafter's choice with its measured exposure).")
    od["sides"] = s[:a] + SIDE + s[b:]
    t = json.dumps(d, indent=2, ensure_ascii=False)
    for x, y in REPL: t = t.replace(x, y)
    open(f, "w").write(t + "\n")
# and three block notes, edited by hand in the same commit: power vmid and bypass relay_out "Zone: the audio side" became
# "Zone: round 8's audio rectangle"; power supply "the digital side, across the board south of the audio side" became
# "across the board south of round 8's audio rectangle".
