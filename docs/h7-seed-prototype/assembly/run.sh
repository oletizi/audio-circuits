set -eu
REPO=/Users/orion/work/audio-circuits-work/digital-pedal-platform
HERE=$REPO/docs/h7-seed-prototype/assembly
S=${SCRATCH:?set SCRATCH to the session scratchpad directory}
W=$S/assembly
KICAD=/Applications/KiCad/KiCad.app/Contents
mkdir -p "$W"
cd "$REPO"
bun "$HERE/dump-layout.ts" "$W/layout.json"
"$KICAD/Frameworks/Python.framework/Versions/Current/bin/python3" -I "$HERE/build-pcb.py" "$W/layout.json" "$REPO" "$W" 2>&1 | grep -v "create wxApp"
for b in main fsw1 fsw2; do
  "$KICAD/MacOS/kicad-cli" pcb export step --force --user-origin 0x0mm -o "$W/$b.step" "$W/$b.kicad_pcb" > "$W/$b.export.log" 2>&1
done
cd "$W"
"$S/occ-venv/bin/python" -I "$HERE/assemble.py" "$W/layout.json" "$W" "$S/seed-step/ES_Daisy_Seed_Rev7-1.step" "$S/task4-docs/nmj6step/model.stp" "$REPO" "$W/h7-seed-prototype-assembly.step"
"$S/occ-venv/bin/python" -I "$HERE/verify.py" "$W/layout.json" "$W/h7-seed-prototype-assembly.step"
ls -l "$W/h7-seed-prototype-assembly.step"
