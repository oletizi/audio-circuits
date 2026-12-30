import sys, json; sys.path.insert(0,'/tmp/claude-1000/s/287322337281/scratchpad/seedvias/lib')
import lowerbound, oct
for board in sys.argv[1:]:
    for mode in ('straight','routed'):
        segs,adj,edges=lowerbound.build(board,mode)
        k,X,complete,t=oct.solve(set(adj),adj,timeout=300)
        print(json.dumps({"board":board.split('/runs/')[-1] if '/runs/' in board else board,"mode":mode,"connections":len({s[0] for s in segs}),"crossing_pairs":len(edges),"nodes_in_crossings":len(adj),"oct":k,"exact":complete,"secs":round(t,1),"X":X}))
