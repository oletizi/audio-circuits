import sys, pcbnew
from shapely.geometry import Polygon, LineString, box
b = pcbnew.LoadBoard(sys.argv[1])
fp = b.FindFootprintByReference('U2')
def poly(ps,i=0):
    o=ps.Outline(i); return Polygon([(pcbnew.ToMM(o.CPoint(k).x), pcbnew.ToMM(o.CPoint(k).y)) for k in range(o.PointCount())])
court=poly(pcbnew.SHAPE_POLY_SET(fp.GetCourtyard(pcbnew.F_CrtYd)))
area=[poly(z.Outline()) for z in b.Zones() if z.GetIsRuleArea() and 'G370' in z.GetZoneName()][0]
open_=court.difference(area)
print("open part of courtyard", round(open_.area,4), "bounds", open_.bounds)
body_side=open_.intersection(box(0,0,100,87.9)); out_side=open_.intersection(box(0,87.9,100,200))
print("open, body side of row (y<87.9):", round(body_side.area,4), " pad-row centre and beyond (y>=87.9):", round(out_side.area,4))
for p in fp.Pads():
    if p.GetNumber():
        print("pad",p.GetNumber(),"shape",p.GetShape(),"(0=circle,1=rect,2=oval,4=roundrect)", "rr ratio", p.GetRoundRectRadiusRatio(pcbnew.F_Cu) if hasattr(p,'GetRoundRectRadiusRatio') else '')
ids=sys.argv[2:]
for t in b.GetTracks():
    if isinstance(t,pcbnew.PCB_VIA) or t.GetLayer()!=pcbnew.F_Cu: continue
    if not any(t.m_Uuid.AsString().startswith(i) for i in ids): continue
    s=(pcbnew.ToMM(t.GetStart().x),pcbnew.ToMM(t.GetStart().y)); e=(pcbnew.ToMM(t.GetEnd().x),pcbnew.ToMM(t.GetEnd().y)); w=pcbnew.ToMM(t.GetWidth())
    L=LineString([s,e]); sh=L.buffer(w/2, quad_segs=64)
    inter=sh.intersection(court)
    # penetration depth: max distance from courtyard boundary of overlap points ~ w/2 - dist(centreline, courtyard exterior)
    d=L.distance(court)
    print(f"{t.m_Uuid.AsString()[:8]} {t.GetNetname()} {s}->{e} w={w}: centreline-to-courtyard {d:.4f} (overlap depth {max(0,w/2-d):.4f} if outside) centreline inside length {L.intersection(court).length:.4f}; overlap area {inter.area:.5f}; overlap bounds {tuple(round(v,3) for v in inter.bounds) if not inter.is_empty else None}; in area {sh.intersection(area).area:.5f}; distance to area {sh.distance(area):.4f}")
    # nearest pad copper
    for p in fp.Pads():
        if not p.GetNumber(): continue
        ps=p.GetEffectivePolygon(pcbnew.F_Cu) if hasattr(p,'GetEffectivePolygon') else None
        if ps is None: continue
        try: pp=poly(ps)
        except Exception: continue
        print("    to pad",p.GetNumber(),"copper gap",round(sh.distance(pp),4))
