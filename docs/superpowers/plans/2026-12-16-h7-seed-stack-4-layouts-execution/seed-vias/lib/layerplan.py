"""Topological layer plan at NET level (route.py's --layers applies per call, so a net is the unit it can be told).
Builds lowerbound.py's crossing graph (mode 'straight' = pad MST lines, 'routed' = a routed board's segments),
collapses it to nets, finds a minimum odd cycle transversal (exact branch-and-bound on odd cycles, iterative deepening),
2-colours the rest. Output: {"F": [...], "B": [...], "free": OCT nets, "uncrossed": nets in no crossing, ...}.
Larger colour class goes to F.Cu (B.Cu carries the GND pour)."""
import sys, json, time, itertools
sys.path.insert(0, __file__.rsplit('/',1)[0])
from lowerbound import build
from pads import pads
def odd_cycle(nodes, adj):
    col={}; par={}
    for s in sorted(nodes):
        if s in col: continue
        col[s]=0; par[s]=None; q=[s]
        while q:
            u=q.pop(0)
            for v in sorted(adj[u]):
                if v not in nodes: continue
                if v not in col: col[v]=1-col[u]; par[v]=u; q.append(v)
                elif col[v]==col[u]:
                    # cycle u..lca..v
                    pu=[u]; 
                    while par[pu[-1]] is not None: pu.append(par[pu[-1]])
                    pv=[v]
                    while par[pv[-1]] is not None: pv.append(par[pv[-1]])
                    su=set(pu); lca=next(x for x in pv if x in su)
                    return pu[:pu.index(lca)+1]+pv[:pv.index(lca)][::-1]
    return None
def oct_exact(nodes, adj, k):
    c=odd_cycle(nodes, adj)
    if c is None: return []
    if k==0: return None
    for v in c:
        r=oct_exact(nodes-{v}, adj, k-1)
        if r is not None: return [v]+r
    return None
def colour(nodes, adj):
    col={}
    for s in sorted(nodes):
        if s in col: continue
        col[s]=0; st=[s]
        while st:
            u=st.pop()
            for v in adj[u]:
                if v in nodes and v not in col: col[v]=1-col[u]; st.append(v)
    return col
if __name__=='__main__':
    board, mode = sys.argv[1], sys.argv[2]
    segs, adj0, edges0 = build(board, mode)
    net = lambda n: n.split('#')[0] if mode=='straight' else n
    adj={}
    for a,b in edges0:
        A,B=net(a),net(b)
        if A==B: continue
        adj.setdefault(A,set()).add(B); adj.setdefault(B,set()).add(A)
    nodes=set(adj); t=time.time()
    import oct as octsolver
    k,X,complete,_=octsolver.solve(set(nodes),adj,timeout=300)
    X=list(X)
    rest=nodes-set(X); col=colour(rest, adj)
    c0=sorted(n for n in rest if col[n]==0); c1=sorted(n for n in rest if col[n]==1)
    F,B=(c0,c1) if len(c0)>=len(c1) else (c1,c0)
    allnets=sorted({p['net'] for p in pads(board) if p['net'] and p['type']=='thru_hole' and p['net']!='/GND' and not p['net'].startswith('unconnected')})
    uncrossed=[n for n in allnets if n not in nodes]
    print(json.dumps({"board":board,"mode":mode,"netNodes":len(nodes),"netEdges":sum(len(v) for v in adj.values())//2,"oct":len(X),"exact":complete,"secs":round(time.time()-t,1),"F":F,"B":B,"free":sorted(X),"uncrossed":uncrossed}))
