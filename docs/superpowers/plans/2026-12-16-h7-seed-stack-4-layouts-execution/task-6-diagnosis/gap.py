import sys,json,re
sys.path.insert(0,'.'); import _path
from kicad_parser import parse_kicad_pcb
import pose_score
from placement.legality import rect_gap
B='/home/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-seed-stack/'
for arg in sys.argv[1:]:
    b,s=arg.split(':')
    f=B+f'h7-seed-stack-{b}/runs/{s}/final/h7-seed-stack-{b}.kicad_pcb'
    st=pose_score.make_state(parse_kicad_pcb(f),f,clearance=2.0,board_edge_clearance=0.5)
    d=json.load(open(f'/tmp/claude-1000/s/287322337281/scratchpad/diag/drc-{b}-{s}.json'))
    for v in d['violations']:
        if v['type']!='courtyards_overlap': continue
        a,c=[re.search(r'Footprint (\S+)',i['description']).group(1) for i in v['items']]
        k=re.search(r'actual ([-\d.]+)',v['description']).group(1)
        pa,pc=st.parts.get(a),st.parts.get(c)
        g=rect_gap(pa.rect(),pc.rect()) if pa and pc else None
        print(b,s,a,c,'kicad',k,'placer_bbox_gap',None if g is None else round(g,4))
