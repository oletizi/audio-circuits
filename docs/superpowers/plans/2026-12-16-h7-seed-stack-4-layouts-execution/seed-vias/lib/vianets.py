"""Per-net via counts on a routed board, and each via's distance to the nearest THT pad of its own net and of any net.
Classes: 'at-pad' = within 1.5 mm (centre to pad centre) of a same-net THT pad; 'near-pad' = 1.5-3 mm; 'mid-route' = beyond 3 mm."""
import sys, math, json
sys.path.insert(0, __file__.rsplit('/',1)[0])
from measure import parse, get
from pads import pads
def vias(path):
    r=parse(open(path).read()); names={}
    for c in r:
        if isinstance(c,list) and c and c[0]=='net' and len(c)>2: names[c[1]]=c[2].strip('"')
    out=[]
    for c in r:
        if isinstance(c,list) and c and c[0]=='via':
            at=get(c,'at'); n=get(c,'net'); nn=n[1] if n else None
            nn=names.get(nn,nn); nn=nn.strip('"') if nn else nn
            out.append((nn,float(at[1]),float(at[2])))
    return out
if __name__=='__main__':
    b=sys.argv[1]; ps=[p for p in pads(b) if p['type']=='thru_hole']
    per={}; cls={'at-pad':0,'near-pad':0,'mid-route':0}; rows=[]
    for n,x,y in vias(b):
        d=min((math.dist((x,y),(p['x'],p['y'])) for p in ps if p['net']==n), default=None)
        da=min(math.dist((x,y),(p['x'],p['y'])) for p in ps)
        c='at-pad' if d is not None and d<=1.5 else 'near-pad' if d is not None and d<=3 else 'mid-route'
        cls[c]+=1; per.setdefault(n,[0,0,0]); per[n][['at-pad','near-pad','mid-route'].index(c)]+=1
        rows.append(dict(net=n,x=x,y=y,d_same=round(d,2) if d else None,d_any=round(da,2),cls=c))
    print(json.dumps({"board":b,"vias":len(rows),"classes":cls,"perNet":{k:{"total":sum(v),"at":v[0],"near":v[1],"mid":v[2]} for k,v in sorted(per.items(),key=lambda kv:-sum(kv[1]))},"rows":rows}))
