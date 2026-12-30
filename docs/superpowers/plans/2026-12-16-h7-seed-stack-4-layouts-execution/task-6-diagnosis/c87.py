import sys; sys.path.insert(0,'.'); import _path
from kicad_parser import parse_kicad_pcb
import pose_score
B='/home/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-seed-stack/h7-seed-stack-io/'
for f in [B+'runs/1/seed-input/h7-seed-stack-io.kicad_pcb',B+'runs/1/final/h7-seed-stack-io.kicad_pcb',B+'runs/4/final/h7-seed-stack-io.kicad_pcb']:
    st=pose_score.make_state(parse_kicad_pcb(f),f,clearance=2.0,board_edge_clearance=0.5)
    print(f.split('io/')[1],'usable',st.usable)
    for r in ['C87','J20','C88','R130','R131','R132','R133','R134','MH3','MH4','J39','J21']:
        p=st.parts.get(r)
        if p: rc=p.rect(); print(' ',r,(p.x,p.y,p.rot),'rect',[round(v,2) for v in rc],'w',round(rc[2]-rc[0],2),'h',round(rc[3]-rc[1],2))
