"""List each anchored footprint's (model ...) entries and whether the model file exists on disk.

Usage: python3 list-models.py <layout.json> <repo root>
"""
import json
import os
import re
import sys

KICAD_FP = "/Applications/KiCad/KiCad.app/Contents/SharedSupport/footprints"
KICAD_3D = "/Applications/KiCad/KiCad.app/Contents/SharedSupport/3dmodels"


def footprint_file(fpid, repo):
    lib, name = fpid.split(":", 1)
    if lib == "h7_seed_prototype":
        return os.path.join(repo, "circuits/h7-seed-prototype/footprints.pretty", name + ".kicad_mod")
    return os.path.join(KICAD_FP, lib + ".pretty", name + ".kicad_mod")


def main():
    d = json.load(open(sys.argv[1]))
    repo = sys.argv[2]
    seen = set()
    for a in d["anchors"]:
        fp = a["footprint"]
        if fp is None or fp in seen:
            continue
        seen.add(fp)
        path = footprint_file(fp, repo)
        text = open(path).read()
        models = re.findall(r'\(model\s+"?([^"\s)]+)"?(.*?)\n\t\)', text, re.S)
        print(fp)
        if not models:
            print("   NO MODEL")
        for m, rest in models:
            resolved = m.replace("${KICAD10_3DMODEL_DIR}", KICAD_3D).replace("${KICAD9_3DMODEL_DIR}", KICAD_3D)
            print("  ", m, "exists" if os.path.exists(resolved) else "MISSING", " ".join(rest.split())[:200])


main()
