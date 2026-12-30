import sys; sys.path.insert(0,'.'); import _path
from kicad_parser import parse_kicad_pcb
import pose_score
B='/home/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-seed-stack/h7-seed-stack-io/'
for s in '1234':
    f=B+f'runs/{s}/final/h7-seed-stack-io.kicad_pcb'
    st=pose_score.make_state(parse_kicad_pcb(f),f,clearance=2.0,board_edge_clearance=0.5)
    occ=[(r,[round(v,1) for v in p.rect()]) for r,p in st.parts.items() if r!='C87' and p.rect()[3]>83.78 and p.rect()[2]>43.32 and p.rect()[1]<99.5]
    print(s,occ)
