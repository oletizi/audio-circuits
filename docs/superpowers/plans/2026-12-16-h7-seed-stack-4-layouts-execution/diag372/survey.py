import sys, pcbnew
from shapely.geometry import Polygon, LineString
for path in sys.argv[1:]:
    b = pcbnew.LoadBoard(path); fp=b.FindFootprintByReference('U2')
    cps=pcbnew.SHAPE_POLY_SET(fp.GetCourtyard(pcbnew.F_CrtYd)); o=cps.Outline(0)
    court=Polygon([(pcbnew.ToMM(o.CPoint(k).x), pcbnew.ToMM(o.CPoint(k).y)) for k in range(o.PointCount())])
    vias=0; tl={'F.Cu':0,'B.Cu':0}; hits=[]; padlayer={}
    pads={p.GetNetname():(pcbnew.ToMM(p.GetPosition().x),pcbnew.ToMM(p.GetPosition().y)) for p in fp.Pads() if p.GetNumber()}
    for t in b.GetTracks():
        if isinstance(t,pcbnew.PCB_VIA): vias+=1; continue
        s=(pcbnew.ToMM(t.GetStart().x),pcbnew.ToMM(t.GetStart().y)); e=(pcbnew.ToMM(t.GetEnd().x),pcbnew.ToMM(t.GetEnd().y))
        ln=t.GetLayerName(); tl[ln]=tl.get(ln,0)+LineString([s,e]).length if s!=e else tl.get(ln,0)
        sh=(LineString([s,e]) if s!=e else LineString([s,(s[0]+1e-6,s[1])])).buffer(pcbnew.ToMM(t.GetWidth())/2,quad_segs=64)
        if ln=='F.Cu' and sh.intersects(court): hits.append((t.GetNetname(),round(sh.intersection(court).area,4)))
        for n,(x,y) in pads.items():
            if t.GetNetname()==n and ((abs(s[0]-x)<1e-3 and abs(s[1]-y)<1e-3) or (abs(e[0]-x)<1e-3 and abs(e[1]-y)<1e-3)): padlayer.setdefault(n,set()).add(ln)
    print(path.split('/')[-3], 'vias',vias,'track mm',{k:round(v,1) for k,v in tl.items()}, 'F.Cu tracks touching U2 courtyard',hits, 'U2 pad entries by layer',{k:sorted(v) for k,v in padlayer.items()})
