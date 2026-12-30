#!/bin/bash
# usage: drcbreak.sh <board-dir> <seed> : kicad-cli DRC of the run's final board, violations by type and severity
b=$(basename $1); out=/tmp/claude-1000/s/287322337281/scratchpad/drc-$b-$2.json
kicad-cli pcb drc --format json --severity-all --schematic-parity -o $out $1/runs/$2/final/$b.kicad_pcb >/dev/null 2>&1
python3 - $out <<'P'
import json,sys,collections
d=json.load(open(sys.argv[1]));c=collections.Counter()
refs=collections.Counter()
for v in d.get('violations',[]):
  c[(v['type'],v['severity'])]+=1
  if v['severity']=='error': refs[(v['type'],' / '.join(i['description'][:60] for i in v['items']))]+=1
print('unconnected',len(d.get('unconnected_items',[])),'parity',len(d.get('schematic_parity',[])))
for k,n in sorted(c.items()): print(' ',k,n)
for k,n in refs.most_common(30): print('   E',n,k)
P
