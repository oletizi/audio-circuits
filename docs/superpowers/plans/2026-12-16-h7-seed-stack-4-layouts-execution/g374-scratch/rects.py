import sys, os
K='/home/orion/work/audio-circuits-work/digital-pedal-platform/.tools/krt'
sys.path.insert(0, K+'/py_placer'); sys.path.insert(0, K+'/py_router'); sys.path.insert(0,K)
from kicad_parser import parse_kicad_pcb
from placement.quench import QuenchState
import routing_defaults as defaults
f=sys.argv[1]
pcb=parse_kicad_pcb(f)
st=QuenchState(pcb, f, clearance=0.25, board_edge_clearance=0.55, crossing_penalty=10.0, halo_base=0.5, halo_coef=0.25, halo_weight=2.0, edge_halo=2.0, edge_weight=2.0, grid_step=defaults.GRID_STEP, length_weight=1.0)
for ref in sys.argv[2:]:
    p=st.parts[ref]; print(ref, round(p.x,3), round(p.y,3), p.rot, [round(v,4) for v in p.rect(p.x,p.y,p.rot)])
eg=st.edge_gate; print('edge_gate', [a for a in dir(eg) if not a.startswith('__')][:30])
print("usable",eg.usable, "margin", eg.margin, "edge_clearance", eg.edge_clearance)
