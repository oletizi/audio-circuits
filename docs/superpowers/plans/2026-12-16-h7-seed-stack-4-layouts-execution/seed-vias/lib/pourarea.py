"""Filled area (mm^2) and island count of every zone's filled polygons, by layer and net, on a refilled board."""
import sys, json
sys.path.insert(0, __file__.rsplit('/',1)[0])
from measure import parse, get
def area(pts): return abs(sum(pts[i][0]*pts[(i+1)%len(pts)][1]-pts[(i+1)%len(pts)][0]*pts[i][1] for i in range(len(pts))))/2
r=parse(open(sys.argv[1]).read()); out={}
for c in r:
    if isinstance(c,list) and c and c[0]=='zone':
        n=get(c,'net_name') or get(c,'net'); net=n[-1].strip('"') if n else '?'
        for fp in c:
            if isinstance(fp,list) and fp and fp[0]=='filled_polygon':
                L=get(fp,'layer')[1].strip('"'); pts=[(float(x[1]),float(x[2])) for x in get(fp,'pts') if isinstance(x,list) and x[0]=='xy']
                k=f"{net}@{L}"; o=out.setdefault(k,{"area_mm2":0.0,"islands":0}); o["area_mm2"]+=area(pts); o["islands"]+=1
print(json.dumps({k:{"area_mm2":round(v["area_mm2"],1),"islands":v["islands"]} for k,v in out.items()}))
