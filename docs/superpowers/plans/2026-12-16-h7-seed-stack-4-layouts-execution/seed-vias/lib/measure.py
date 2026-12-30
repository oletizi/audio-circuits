import sys, re, math, json
def parse(text):
    toks = re.findall(r'\(|\)|"(?:[^"\\]|\\.)*"|[^\s()]+', text)
    stack=[[]]
    for t in toks:
        if t=='(':
            stack.append([])
        elif t==')':
            n=stack.pop(); stack[-1].append(n)
        else: stack[-1].append(t)
    return stack[0][0]
def get(node,key):
    for c in node:
        if isinstance(c,list) and c and c[0]==key: return c
def measure(path):
    root=parse(open(path).read())
    vias=0; length={}; segs=0; arcs=0
    for c in root:
        if not isinstance(c,list): continue
        if c[0]=='via': vias+=1
        elif c[0]=='segment':
            s=get(c,'start'); e=get(c,'end'); l=get(c,'layer')[1].strip('"')
            d=math.hypot(float(s[1])-float(e[1]),float(s[2])-float(e[2]))
            length[l]=length.get(l,0)+d; segs+=1
        elif c[0]=='arc':
            s=get(c,'start'); m=get(c,'mid'); e=get(c,'end'); l=get(c,'layer')[1].strip('"')
            # approximate arc by chords through mid
            d=math.hypot(float(s[1])-float(m[1]),float(s[2])-float(m[2]))+math.hypot(float(m[1])-float(e[1]),float(m[2])-float(e[2]))
            length[l]=length.get(l,0)+d; arcs+=1
    return {"vias":vias,"segments":segs,"arcs":arcs,"length_mm":{k:round(v,1) for k,v in sorted(length.items())},"length_total_mm":round(sum(length.values()),1)}
if __name__=='__main__':
    print(json.dumps({p:measure(p) for p in sys.argv[1:]}))
