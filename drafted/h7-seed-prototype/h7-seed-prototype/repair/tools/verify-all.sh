#!/bin/sh
# Run draughting/pages/verify.sh on every committed block page of the h7-seed-prototype, writing each
# full log to <out-dir>/<block>.txt and printing one summary line per page (exit status, the netlist
# lists, ERC under the one-block root, crossings, T-meetings without a dot, orphan junctions, labels).
# A page whose verify.sh fails is named; the script exits non-zero if any did.
#
# usage: sh verify-all.sh <out-dir>      (from the repository root)
set -u
here="$(cd "$(dirname "$0")" && pwd)"
board="$(cd "$here/../.." && pwd)"
root="$(cd "$board/../../.." && pwd)"
[ "$#" -eq 1 ] || { echo "usage: sh verify-all.sh <out-dir>" >&2; exit 2; }
mkdir -p "$1"
status=0
for b in power seed bypass audio_in audio_out codec codec_sup sai_iso adc_drv supply diff panel io; do
  log="$1/$b.txt"
  if sh "$root/draughting/pages/verify.sh" "$board" "$b" "$board/$b.kicad_sch" > "$log" 2>&1; then r=PASS; else r=FAIL; status=1; fi
  echo "$b $r | $(grep -E '^(componentIdentity|netMembership|pinIdentity|values|port labels):' "$log" | tr '\n' ' ')"
  echo "   $(grep -E 'TRUE CROSSINGS|WIRE-TO-WIRE TEES|ORPHAN JUNCTIONS|label\(s\) on|^fits:|^errors' "$log" | tr '\n' ' ')"
done
exit $status
