"""Re-run the measurement behind CR-PEDAL-ROOT-MIDI-PIN4-ERC's "What was measured": why the pedal
root's MIDI_PIN4 stub label is a `label_dangling` ERROR while MIDI_PIN5's is an `isolated_pin_label`
WARNING (h7 pedal pages plan, Task 11b review, its diagnosis and M2).

The Task 11b review ran a probe of this name from a scratch directory and it was never committed (h7
pedal final review I3). This is its reconstruction, written from the review's record of what it did
(task-11b-review.md, "Diagnosis") and the ruling's record of what it found, in the pattern of
`exclusion_key_probe.py`. It is not the review's file.

It copies the committed project into a fresh temporary directory (nothing under drafted/ is written)
and writes a `.kicad_pro` holding the committed ST exclusion only, so the MIDI_PIN4 error is not
excluded. Then, for three versions of the midi_i2c page, it runs `kicad-cli sch erc` and
`kicad-cli sch export netlist` on the root and reads:
  - how many symbol pins the net carrying R88 pin 2 (MIDI_PIN4) has, from the netlist;
  - the type of the root's violation on "Label 'MIDI_PIN4'" (sheet "/");
  - the type of the violation on midi_i2c's hierarchical label MIDI_PIN4, if any (on any sheet path).
The versions: the page as committed (RA, R88 to R91, pin 2 on MIDI_PIN4); R90 and R91 removed; R89,
R90 and R91 removed. A part is removed by deleting its placed symbol block; its wires stay.

Recorded with kicad-cli 10.0.5 (decisions.md CR-PEDAL-ROOT-MIDI-PIN4-ERC): 4 pins, root label
`label_dangling`; 2 pins, `label_dangling`; 1 pin, `isolated_pin_label` on the root label and on the
hierarchical label. In the committed project MIDI_PIN5 (R92 alone) is `isolated_pin_label` on the
root. Each measured result is compared with that record and the run exits non-zero naming every
disagreement.

usage: python3 midi_probe2.py       (from anywhere; well under a minute)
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
PAGE = "midi_i2c.kicad_sch"
ST, MIDI = "CR-PEDAL-LM66100-ST-ERC", "CR-PEDAL-ROOT-MIDI-PIN4-ERC"

# (name, references removed, MIDI_PIN4 pins, root label type, hierarchical label type or None for "not recorded")
CASES = [
    ("committed", [], 4, "label_dangling", None),
    ("R90 and R91 removed", ["R90", "R91"], 2, "label_dangling", None),
    ("R89 to R91 removed", ["R89", "R90", "R91"], 1, "isolated_pin_label", "isolated_pin_label"),
]


def st_only_pro(work):
    pro = json.load(open(PROJ / f"{BOARD}.kicad_pro"))
    keys = {comment.split(":")[0]: key for key, comment in pro["erc"]["erc_exclusions"]}
    if set(keys) != {ST, MIDI}:
        sys.exit(f"midi_probe2.py: the committed .kicad_pro keys {sorted(keys)}, expected {ST} and {MIDI}")
    probe = {"erc": {"erc_exclusions": [[keys[ST], f"{ST}: probe"]]}, "meta": {"filename": f"{BOARD}.kicad_pro", "version": 3}}
    (work / f"{BOARD}.kicad_pro").write_text(json.dumps(probe, indent=2) + "\n")


def without_symbols(text, refs):
    """The page with each named reference's placed symbol block (a tab-indented `(symbol` ... `)`) deleted."""
    lines = text.split("\n")
    for ref in refs:
        at = [i for i, line in enumerate(lines) if f'(property "Reference" "{ref}"' in line]
        if len(at) != 1:
            sys.exit(f"midi_probe2.py: {PAGE} has {len(at)} Reference properties {ref}; expected one")
        start = at[0]
        while start >= 0 and lines[start] != "\t(symbol":
            start -= 1
        end = at[0]
        while end < len(lines) and lines[end] != "\t)":
            end += 1
        if start < 0 or end >= len(lines):
            sys.exit(f"midi_probe2.py: could not find the symbol block around {ref} in {PAGE}")
        del lines[start:end + 1]
    return "\n".join(lines)


def erc(work):
    out = work / "probe-erc.json"
    subprocess.run([KC, "sch", "erc", "--format", "json", "--severity-all", "-o", str(out), str(work / f"{BOARD}.kicad_sch")],
                   capture_output=True, check=True)
    return json.load(open(out))["sheets"]


def violation_type(sheets, sheet_path, description):
    """The type of the one violation naming `description` on `sheet_path` (any sheet when None), or None."""
    found = [v["type"] for s in sheets if sheet_path is None or s["path"] == sheet_path for v in s["violations"]
             if any(i.get("description") == description for i in v.get("items", []))]
    if len(found) > 1:
        sys.exit(f"midi_probe2.py: {len(found)} violations on {description!r} on {sheet_path}: {found}")
    return found[0] if found else None


def midi_pin4_pins(work):
    net = work / "probe.net"
    subprocess.run([KC, "sch", "export", "netlist", "--format", "kicadsexpr", "-o", str(net), str(work / f"{BOARD}.kicad_sch")],
                   capture_output=True, check=True)
    for block in re.split(r"\(net\s+\(code", net.read_text())[1:]:
        nodes = re.findall(r'\(node\s+\(ref "([^"]+)"\)\s+\(pin "([^"]+)"\)', block)
        if ("R88", "2") in nodes:
            return len(nodes)
    sys.exit("midi_probe2.py: no net in the export carries R88 pin 2")


def main():
    disagreements = []
    with tempfile.TemporaryDirectory(prefix="midi-probe2-") as tmp:
        work = pathlib.Path(tmp)
        for f in PROJ.glob("*.kicad_sch"):
            shutil.copy(f, work)
        st_only_pro(work)
        committed_page = (PROJ / PAGE).read_text()
        for name, refs, want_pins, want_root, want_hier in CASES:
            (work / PAGE).write_text(without_symbols(committed_page, refs))
            pins = midi_pin4_pins(work)
            sheets = erc(work)
            root = violation_type(sheets, "/", "Label 'MIDI_PIN4'")
            # kicad-cli 10.0.5 files the hierarchical label's violation under the root's path, "/", as it
            # does MIDI_PIN5's in the committed project; it is looked for on any sheet.
            hier = violation_type(sheets, None, "Hierarchical Label 'MIDI_PIN4'")
            print(f"{name}: MIDI_PIN4 pins {pins}; root label {root}; hierarchical label {hier}")
            if pins != want_pins:
                disagreements.append(f"{name}: recorded {want_pins} pins on MIDI_PIN4, measured {pins}")
            if root != want_root:
                disagreements.append(f"{name}: recorded root label {want_root}, measured {root}")
            if want_hier is not None and hier != want_hier:
                disagreements.append(f"{name}: recorded hierarchical label {want_hier}, measured {hier}")
            if name == "committed":
                pin5 = violation_type(sheets, "/", "Label 'MIDI_PIN5'")
                print(f"{name}: root label MIDI_PIN5 {pin5}")
                if pin5 != "isolated_pin_label":
                    disagreements.append(f"{name}: recorded root label MIDI_PIN5 isolated_pin_label, measured {pin5}")
    for d in disagreements:
        print(f"midi_probe2.py: DISAGREES - {d}", file=sys.stderr)
    if disagreements:
        sys.exit(1)
    print(f"midi_probe2.py: all {len(CASES)} versions came out as recorded")


main()
