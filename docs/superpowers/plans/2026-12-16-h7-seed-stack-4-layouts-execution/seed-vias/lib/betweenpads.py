"""Counts header pad pairs (same footprint, centres 2.54 mm apart) whose joining line is crossed by a track of another net,
by layer: a track threaded between two adjacent 1.7 mm pads on 2.54 mm pitch (gap 0.84 mm against 0.3 mm track + 2 x 0.25
mm clearance = 0.80 mm)."""
import sys, math, json, itertools
sys.path.insert(0, __file__.rsplit('/',1)[0])
from measure import parse, get
from pads import pads
from lowerbound import cross
b=sys.argv[1]; ps=[p for p in pads(b) if p['type']=='thru_hole']
r=parse(open(b).read()); names={}
for c in r:
    if isinstance(c,list) and c and c[0]=='net' and len(c)>2: names[c[1]]=c[2].strip('"')
segs=[]
for c in r:
    if isinstance(c,list) and c and c[0]=='segment':
        n=get(c,'net')[1]; n=names.get(n,n).strip('"'); s=get(c,'start'); e=get(c,'end'); L=get(c,'layer')[1].strip('"')
        segs.append((n,L,((float(s[1]),float(s[2])),(float(e[1]),float(e[2])))))
byref={}
for p in ps: byref.setdefault(p['ref'],[]).append(p)
out={"F.Cu":0,"B.Cu":0}
for ref,pl in byref.items():
    for a,c in itertools.combinations(pl,2):
        if abs(math.dist((a['x'],a['y']),(c['x'],c['y']))-2.54)>0.01: continue
        line=((a['x'],a['y']),(c['x'],c['y']))
        for L in out:
            if any(n not in (a['net'],c['net']) and l==L and cross(line,sg) for n,l,sg in segs): out[L]+=1
print(json.dumps(out))
