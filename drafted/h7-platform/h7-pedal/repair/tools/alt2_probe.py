"""Re-run the measurement behind CR-PEDAL-ROOT-MIDI-PIN4-ERC's alternative (2), "no stub label for an
undrawn-connector port" (h7 pedal pages plan, Task 11b review M2, re-run at its fix round 1).

The Task 11b review ran a probe of this name from a scratch directory and it was never committed (h7
pedal final review I3). This is its reconstruction, written from the review's record of what it did
(task-11b-review.md, finding 2) and the ruling's record of what it found, in the pattern of
`exclusion_key_probe.py`. It is not the review's file.

It copies the committed project into a fresh temporary directory (nothing under drafted/ is written)
and writes a `.kicad_pro` holding the committed ST exclusion only, so nothing excuses MIDI_PIN4. Then,
for two versions of the root sheet, it runs `kicad-cli sch erc` and `kicad-cli sch export netlist`:
  (a) the root's MIDI_PIN4 stub label deleted, its stub wire kept;
  (b) the label and the stub wire both deleted.
The stub is the root's `(label "MIDI_PIN4" ...)` and the one wire with an end at the label's point.

Recorded with kicad-cli 10.0.5 (decisions.md CR-PEDAL-ROOT-MIDI-PIN4-ERC, Alternatives (2)):
  (a) 0 errors; an `unconnected_wire_endpoint` warning on the root; the net carrying R88 pin 2 is
      exported as `/midi_i2c/MIDI_PIN4`;
  (b) a `pin_not_connected` error on "Hierarchical Sheet Pin 'MIDI_PIN4'".
Each measured result is compared with that record and the run exits non-zero naming every
disagreement.

usage: python3 alt2_probe.py       (from anywhere; well under a minute)
"""
import json
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile

KC = "/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli"
HERE = pathlib.Path(__file__).resolve().parent
PROJ = HERE.parents[1]
BOARD = "h7-pedal"
ROOT = f"{BOARD}.kicad_sch"
ST, MIDI = "CR-PEDAL-LM66100-ST-ERC", "CR-PEDAL-ROOT-MIDI-PIN4-ERC"


def st_only_pro(work):
    pro = json.load(open(PROJ / f"{BOARD}.kicad_pro"))
    keys = {comment.split(":")[0]: key for key, comment in pro["erc"]["erc_exclusions"]}
    if set(keys) != {ST, MIDI}:
        sys.exit(f"alt2_probe.py: the committed .kicad_pro keys {sorted(keys)}, expected {ST} and {MIDI}")
    probe = {"erc": {"erc_exclusions": [[keys[ST], f"{ST}: probe"]]}, "meta": {"filename": f"{BOARD}.kicad_pro", "version": 3}}
    (work / f"{BOARD}.kicad_pro").write_text(json.dumps(probe, indent=2) + "\n")


def stub_lines(lines):
    """The indices of the root's MIDI_PIN4 label line and of the one wire line with an end at its point."""
    labels = [i for i, line in enumerate(lines) if line.lstrip().startswith('(label "MIDI_PIN4" (at ')]
    if len(labels) != 1:
        sys.exit(f"alt2_probe.py: the root has {len(labels)} MIDI_PIN4 labels; expected one")
    at = re.search(r'\(label "MIDI_PIN4" \(at ([-\d.]+) ([-\d.]+) ', lines[labels[0]])
    if at is None:
        sys.exit("alt2_probe.py: could not read the MIDI_PIN4 label's point")
    end = f"(xy {at.group(1)} {at.group(2)})"
    wires = [i for i, line in enumerate(lines) if line.lstrip().startswith("(wire ") and end in line]
    if len(wires) != 1:
        sys.exit(f"alt2_probe.py: {len(wires)} root wires end at the MIDI_PIN4 label's point {end}; expected one")
    return labels[0], wires[0]


def erc(work):
    out = work / "probe-erc.json"
    subprocess.run([KC, "sch", "erc", "--format", "json", "--severity-all", "-o", str(out), str(work / ROOT)],
                   capture_output=True, check=True)
    return json.load(open(out))["sheets"]


def unexcluded(sheets, severity):
    return [(s["path"], v["type"], [i.get("description") for i in v.get("items", [])])
            for s in sheets for v in s["violations"] if v.get("severity") == severity and not v.get("excluded")]


def r88_net_name(work):
    net = work / "probe.net"
    subprocess.run([KC, "sch", "export", "netlist", "--format", "kicadsexpr", "-o", str(net), str(work / ROOT)],
                   capture_output=True, check=True)
    for block in re.split(r"\(net\s+\(code", net.read_text())[1:]:
        if re.search(r'\(node\s+\(ref "R88"\)\s+\(pin "2"\)', block):
            name = re.search(r'\(name "([^"]*)"\)', block)
            if name is None:
                sys.exit("alt2_probe.py: the net carrying R88 pin 2 has no name in the export")
            return name.group(1)
    sys.exit("alt2_probe.py: no net in the export carries R88 pin 2")


def main():
    disagreements = []
    committed = (PROJ / ROOT).read_text().split("\n")
    label, wire = stub_lines(committed)
    with tempfile.TemporaryDirectory(prefix="alt2-probe-") as tmp:
        work = pathlib.Path(tmp)
        for f in PROJ.glob("*.kicad_sch"):
            shutil.copy(f, work)
        st_only_pro(work)

        (work / ROOT).write_text("\n".join(line for i, line in enumerate(committed) if i != label))
        sheets = erc(work)
        errors = unexcluded(sheets, "error")
        dangling = [w for w in unexcluded(sheets, "warning") if w[0] == "/" and w[1] == "unconnected_wire_endpoint"]
        name = r88_net_name(work)
        print(f"(a) label removed, wire kept: {len(errors)} errors {errors}; root unconnected_wire_endpoint warnings {len(dangling)}; net {name}")
        if errors:
            disagreements.append(f"(a): recorded 0 errors, measured {len(errors)}: {errors}")
        if len(dangling) != 1:
            disagreements.append(f"(a): recorded one unconnected_wire_endpoint warning on the root, measured {len(dangling)}")
        if name != "/midi_i2c/MIDI_PIN4":
            disagreements.append(f"(a): recorded the net exported as /midi_i2c/MIDI_PIN4, measured {name}")

        (work / ROOT).write_text("\n".join(line for i, line in enumerate(committed) if i not in (label, wire)))
        errors = unexcluded(erc(work), "error")
        pin = [e for e in errors if e[1] == "pin_not_connected" and "Hierarchical Sheet Pin 'MIDI_PIN4'" in e[2]]
        print(f"(b) label and wire removed: {len(errors)} errors {errors}")
        if len(pin) != 1:
            disagreements.append(f"(b): recorded a pin_not_connected error on Hierarchical Sheet Pin 'MIDI_PIN4', measured {errors}")
    for d in disagreements:
        print(f"alt2_probe.py: DISAGREES - {d}", file=sys.stderr)
    if disagreements:
        sys.exit(1)
    print("alt2_probe.py: both versions came out as recorded")


main()
