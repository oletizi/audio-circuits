"""Exact minimum odd cycle transversal by branch and bound (bitsets). Also returns a witness colouring."""
import sys, time
def solve(nodes, adj, timeout=600):
    nodes=sorted(nodes, key=lambda v: -len(adj[v])); idx={v:i for i,v in enumerate(nodes)}; n=len(nodes)
    N=[0]*n
    for v in nodes:
        for u in adj[v]:
            if u in idx: N[idx[v]]|=1<<idx[u]
    # greedy upper bound: local search
    import random
    best=[n, None]
    def greedy(order):
        F=B=0; X=[]
        for i in order:
            if not N[i]&F: F|=1<<i
            elif not N[i]&B: B|=1<<i
            else: X.append(i)
        return X
    rnd=random.Random(1)
    for t in range(3000):
        o=list(range(n)); 
        if t: rnd.shuffle(o)
        X=greedy(o)
        if len(X)<best[0]: best=[len(X),X]
    start=time.time(); complete=[True]
    def rec(i,F,B,x,Xl):
        if time.time()-start>timeout: complete[0]=False; return
        if x>=best[0]: return
        if i==n: best[0]=x; best[1]=list(Xl); return
        b=1<<i; canF=not N[i]&F; canB=not N[i]&B
        if i==0: canB=False  # symmetry
        if canF: rec(i+1,F|b,B,x,Xl)
        if canB: rec(i+1,F,B|b,x,Xl)
        if x+1<best[0]:
            Xl.append(i); rec(i+1,F,B,x+1,Xl); Xl.pop()
    rec(0,0,0,0,[])
    return best[0], [nodes[i] for i in best[1]], complete[0], time.time()-start
