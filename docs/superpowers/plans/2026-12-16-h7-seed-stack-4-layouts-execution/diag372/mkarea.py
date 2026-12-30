# usage: mkarea.py in.kicad_pcb out.kicad_pcb mode   (mode: full | padx)
import sys, re, pcbnew
from shapely.geometry import Polygon, box
src, dst, mode = sys.argv[1:4]
b = pcbnew.LoadBoard(sys.argv[4]); fp = b.FindFootprintByReference('U2')
cps = pcbnew.SHAPE_POLY_SET(fp.GetCourtyard(pcbnew.F_CrtYd)); o = cps.Outline(0)
court = Polygon([(pcbnew.ToMM(o.CPoint(k).x), pcbnew.ToMM(o.CPoint(k).y)) for k in range(o.PointCount())])
if mode == 'full':
    poly = court
elif mode == 'padx':
    # G370's band (y >= 86.65, the half-plane), but only across the pads' own x-extent
    xs=[]; 
    for p in fp.Pads():
        if p.GetNumber():
            bb=p.GetBoundingBox(); xs += [pcbnew.ToMM(bb.GetLeft()), pcbnew.ToMM(bb.GetRight())]
    poly = court.difference(box(min(xs), 86.65, max(xs), 1000))
print(mode, "area", round(poly.area,4), poly.geom_type, file=sys.stderr)
polys = [poly] if poly.geom_type=='Polygon' else list(poly.geoms)
import uuid
txt = open(src).read()
i = txt.index('(name "route keepout: U2 F.Cu (G370)")')
zs = txt.rindex('\t(zone', 0, i)
depth=0
for k in range(zs+1, len(txt)):
    if txt[k]=='(': depth+=1
    elif txt[k]==')':
        depth-=1
        if depth==0: ze=k+1; break
zone = txt[zs:ze]
blocks=[]
for n,pg in enumerate(polys):
    pts = list(pg.exterior.coords)[:-1]
    a = zone.index('(pts'); e = zone.index(')\n\t\t)', a)
    z = zone[:a] + '(pts\n' + ''.join(f'\t\t\t\t(xy {x:.4f} {y:.4f})\n' for x,y in pts) + '\t\t\t' + zone[e:]
    if n:
        z = re.sub(r'\(uuid "[^"]+"\)', f'(uuid "{uuid.uuid4()}")', z, count=1)
        z = z.replace('(name "route keepout: U2 F.Cu (G370)")', f'(name "route keepout: U2 F.Cu (G370) part {n}")')
    blocks.append(z)
txt = txt[:zs] + '\n'.join(blocks) + txt[ze:]
open(dst,'w').write(txt)
