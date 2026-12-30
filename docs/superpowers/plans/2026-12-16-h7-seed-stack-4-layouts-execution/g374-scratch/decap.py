import sys
K='/home/orion/work/audio-circuits-work/digital-pedal-platform/.tools/krt'
sys.path.insert(0, K+'/py_placer'); sys.path.insert(0, K+'/py_router'); sys.path.insert(0,K)
from kicad_parser import parse_kicad_pcb
from placement.groups import decap_tethers
pcb=parse_kicad_pcb(sys.argv[1])
t=decap_tethers(pcb, radius=450.0)
out={cap:(ic,round(d,2)) for ic,l in t.items() for cap,d in l}
fp=pcb.footprints
print({k:out.get(k) for k in ('C86','C85','C82')}, 'C87', round(fp['C87'].x,2), round(fp['C87'].y,2), fp['C87'].rotation, 'U19', round(fp['U19'].x,2), round(fp['U19'].y,2), 'U18', round(fp['U18'].x,2), round(fp['U18'].y,2))
