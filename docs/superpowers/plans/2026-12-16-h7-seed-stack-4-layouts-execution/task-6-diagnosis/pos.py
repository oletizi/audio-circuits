import re,sys
def pos(f):
    t=open(f).read(); out={}
    for m in re.finditer(r'\(footprint "([^"]+)"(.*?)\n\t\)', t, re.S):
        body=m.group(2)
        at=re.search(r'\n\t\t\(at ([-\d.]+) ([-\d.]+)(?: ([-\d.]+))?\)',body)
        ref=re.search(r'\(property "Reference" "([^"]+)"',body)
        side=re.search(r'\(layer "([FB])\.Cu"\)',body)
        if ref and at: out[ref.group(1)]=(float(at.group(1)),float(at.group(2)),float(at.group(3) or 0),side.group(1) if side else '?')
    return out
a=pos(sys.argv[1]); b=pos(sys.argv[2])
moved=[(r,a[r],b.get(r)) for r in a if b.get(r)!=a[r]]
print(len(a),len(b),'moved',len(moved)); [print(' ',m) for m in moved[:20]]
