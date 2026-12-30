"""For each via on a routed board: walk each layer's track away from it (no branching) until it ends at a THT pad of its
own net ('pad'), at another via ('via'), or elsewhere ('other'). A via whose F.Cu or B.Cu side runs straight to a pad is a
layer change that a single-layer finish could have avoided only if that tail fits on the other layer (NOT checked here):
it is an indicator, not a count of removable vias. Also counts 'pairs': two vias of one net joined by one unbranched
B.Cu (or F.Cu) run - an excursion to the other layer and back."""
import sys, math, json
sys.path.insert(0, __file__.rsplit('/',1)[0])
from measure import parse, get
from pads import pads
from vianets import vias
b=sys.argv[1]; r=parse(open(b).read()); names={}
for c in r:
    if isinstance(c,list) and c and c[0]=='net' and len(c)>2: names[c[1]]=c[2].strip('"')
q=lambda x,y:(round(x,2),round(y,2))
segs={}
for c in r:
    if isinstance(c,list) and c and c[0]=='segment':
        n=get(c,'net')[1]; n=names.get(n,n).strip('"'); s=get(c,'start'); e=get(c,'end'); L=get(c,'layer')[1].strip('"')
        segs.setdefault((n,L),[]).append((q(float(s[1]),float(s[2])),q(float(e[1]),float(e[2]))))
ps=[p for p in pads(b) if p['type']=='thru_hole']
V=vias(b); vset={(n,q(x,y)) for n,x,y in V}
def atpad(n,pt): return any(p['net']==n and math.dist(pt,(p['x'],p['y']))<0.8 for p in ps)
def walk(n,L,start):
    adj={}
    for a,e in segs.get((n,L),[]): adj.setdefault(a,[]).append(e); adj.setdefault(e,[]).append(a)
    outs=[]
    for nb in adj.get(start,[]):
        prev,cur=start,nb
        while True:
            if (n,cur) in vset: outs.append('via'); break
            if atpad(n,cur): outs.append('pad'); break
            nxt=[x for x in adj.get(cur,[]) if x!=prev]
            if len(nxt)!=1: outs.append('other'); break
            prev,cur=cur,nxt[0]
    return outs
res={"F_to_pad":0,"B_to_pad":0,"F_to_via":0,"B_to_via":0,"vias":len(V)}
for n,x,y in V:
    for L in ('F.Cu','B.Cu'):
        for o in walk(n,L,q(x,y)):
            if o in('pad','via'): res[f"{L[0]}_to_{o}"]+=1
res["B_excursion_pairs"]=res["B_to_via"]//2; res["F_excursion_pairs"]=res["F_to_via"]//2
print(json.dumps(res))
