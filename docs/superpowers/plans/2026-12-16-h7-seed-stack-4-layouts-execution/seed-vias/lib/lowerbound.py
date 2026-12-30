"""Crossing-graph layer-assignment estimate for the seed board. ESTIMATE, not a proof.
Mode 'straight': each net's connections are its pads' Euclidean MST edges as straight segments.
Mode 'routed': each net's routed copper (both layers, projected to 2D) as its segments.
GND is excluded (the B.Cu pour connects its THT pads). Crossings between different nets' segments
(proper intersections, endpoints at shared pads excluded) form a graph; we report the minimum number of
nodes whose removal leaves it bipartite (odd cycle transversal): each such node must change layer at least once
somewhere other than at a pad, i.e. needs >= 1 via, if B.Cu is free for signal routing."""
import sys, math, itertools, json
sys.path.insert(0,'/tmp/claude-1000/s/287322337281/scratchpad/seedvias/lib')
from measure import parse, get
from pads import pads
EXCL={'/GND'}
def mst(pts):
    if len(pts)<2: return []
    inn=[0]; out=list(range(1,len(pts))); E=[]
    while out:
        b=min(((i,j) for i in inn for j in out), key=lambda e: math.dist(pts[e[0]],pts[e[1]]))
        E.append((pts[b[0]],pts[b[1]])); inn.append(b[1]); out.remove(b[1])
    return E
def orient(a,b,c): return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
def cross(s,t,eps=1e-6):
    a,b=s; c,d=t
    if min(math.dist(p,q) for p in (a,b) for q in (c,d))<1e-3: return False
    o1,o2,o3,o4=orient(a,b,c),orient(a,b,d),orient(c,d,a),orient(c,d,b)
    return (o1*o2<-eps) and (o3*o4<-eps)
def bipartite(nodes,adj):
    col={}
    for s in nodes:
        if s in col: continue
        col[s]=0; st=[s]
        while st:
            u=st.pop()
            for v in adj[u]:
                if v not in nodes: continue
                if v not in col: col[v]=1-col[u]; st.append(v)
                elif col[v]==col[u]: return False
    return True
def oct_min(nodes,adj,kmax=8):
    nodes=set(nodes)
    for k in range(kmax+1):
        for rem in itertools.combinations(sorted(nodes),k):
            if bipartite(nodes-set(rem),adj): return k,rem
    return None,None
def build(board, mode):
    segs=[]  # (node, (p,q))
    if mode=='straight':
        ps=pads(board); nets={}
        for p in ps:
            if p['net'] and p['net'] not in EXCL and not p['net'].startswith('unconnected') and p['type']=='thru_hole':
                nets.setdefault(p['net'],[]).append((p['x'],p['y']))
        for n,pts in nets.items():
            for i,e in enumerate(mst(pts)): segs.append((f"{n}#{i}",e))
    else:
        r=parse(open(board).read()); names={}
        for c in r:
            if isinstance(c,list) and c and c[0]=='net': names[c[1]]=c[2].strip('"') if len(c)>2 else c[1]
        for c in r:
            if isinstance(c,list) and c and c[0]=='segment':
                n=get(c,'net')[1]; n=names.get(n,n).strip('"')
                if n in EXCL: continue
                s=get(c,'start'); e=get(c,'end')
                segs.append((n,((float(s[1]),float(s[2])),(float(e[1]),float(e[2])))))
    adj={}; edges=set()
    for (n1,s1),(n2,s2) in itertools.combinations(segs,2):
        if n1==n2 or (mode=='straight' and n1.split('#')[0]==n2.split('#')[0]): continue
        if cross(s1,s2):
            edges.add(tuple(sorted((n1,n2))))
    for a,b in edges: adj.setdefault(a,set()).add(b); adj.setdefault(b,set()).add(a)
    return segs,adj,edges
if __name__=='__main__':
    board,mode=sys.argv[1],sys.argv[2]
    segs,adj,edges=build(board,mode)
    nodes=set(adj)
    # components
    comps=[];seen=set()
    for s in nodes:
        if s in seen: continue
        c={s};st=[s]
        while st:
            u=st.pop()
            for v in adj[u]:
                if v not in c: c.add(v);st.append(v)
        seen|=c;comps.append(c)
    total=0;rems=[]
    for c in comps:
        k,rem=oct_min(c,adj)
        if k is None: print("component too large for exhaustive k<=8:",len(c)); total=None;break
        total+=k;rems+=list(rem)
    print(json.dumps({"mode":mode,"connections":len({s[0] for s in segs}),"crossing_pairs":len(edges),"nodes_in_crossings":len(nodes),"components":[len(c) for c in comps],"min_layer_changing_connections":total,"which":rems}))
