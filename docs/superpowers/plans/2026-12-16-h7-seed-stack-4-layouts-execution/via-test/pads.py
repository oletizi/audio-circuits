import sys, math, json
sys.path.insert(0,'/tmp/claude-1000/s/287322337281/scratchpad/seedvias/lib')
from measure import parse, get
def pads(path):
    r=parse(open(path).read()); out=[]
    for c in r:
        if not(isinstance(c,list) and c and c[0]=='footprint'): continue
        at=get(c,'at'); x0,y0=float(at[1]),float(at[2]); rot=float(at[3]) if len(at)>3 else 0.0
        ref=None
        for p in c:
            if isinstance(p,list) and p and p[0]=='property' and p[1]=='"Reference"': ref=p[2].strip('"')
        layer=get(c,'layer')[1].strip('"')
        for p in c:
            if isinstance(p,list) and p and p[0]=='pad':
                pa=get(p,'at'); px,py=float(pa[1]),float(pa[2])
                th=math.radians(rot)
                # KiCad: rotation is clockwise-visual in y-down coords: x' = x cos + y sin ; y' = -x sin + y cos
                gx=x0+px*math.cos(th)+py*math.sin(th); gy=y0-px*math.sin(th)+py*math.cos(th)
                n=get(p,'net'); net=n[-1].strip('"') if n else None
                out.append(dict(ref=ref,pad=p[1].strip('"'),type=p[2],x=round(gx,3),y=round(gy,3),net=net,fp_layer=layer))
    return out
if __name__=='__main__':
    ps=pads(sys.argv[1])
    from collections import Counter
    print(Counter((p['ref'],p['type'],p['fp_layer']) for p in ps))
    nets={}
    for p in ps:
        if p['net']: nets.setdefault(p['net'],[]).append(f"{p['ref']}.{p['pad']}")
    for n,l in sorted(nets.items()): print(n, l)
