import json,re,sys,collections
B='/home/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-seed-stack/'
for arg in sys.argv[1:]:
    b,s=arg.split(':')
    d=json.load(open(f'/tmp/claude-1000/s/287322337281/scratchpad/diag/drc-{b}-{s}.json'))
    log=open(B+f'h7-seed-stack-{b}/runs/{s}/logs/place-seed.log').read()
    red={m.group(1):m.group(2) for m in re.finditer(r'NOTE: (\S+): placed at reduced courtyard clearance (\S+)',log)}
    red.update({m.group(1):m.group(2) for m in re.finditer(r'NOTE: (\S+): decap.*at reduced clearance (\S+)',log)})
    rs=set(); [rs.update(x.strip() for x in m.group(1).split(',')) for m in re.finditer(r'polish walked ([^;]*?) out of',log)]
    c=collections.Counter(); pairs=[]
    for v in d['violations']:
        if v['severity']!='error': continue
        c[v['type']]+=1
        if v['type']=='courtyards_overlap':
            refs=[re.search(r'Footprint (\S+)',i['description']).group(1) for i in v['items']]
            gap=re.search(r'actual ([-\d.]+) mm',v['description']); 
            pairs.append((refs,re.search(r'actual [-\d.]+',v['description']).group(0)))
    print(f'== {b} {s}: errors',dict(c),'unconnected',len(d.get('unconnected_items',[])),'reduced:',red)
    expl=0
    for refs,desc in pairs:
        hit=[r for r in refs if r in red]
        hs=[r for r in refs if r in rs and r not in red]
        expl+=bool(hit or hs)
        print('   ',refs,desc,'REDUCED:'+','.join(f'{r}@{red[r]}' for r in hit) if hit else '', ('RESEAT:'+','.join(hs)) if hs else '')
    print('   courtyard pairs',len(pairs),'explained by reduced NOTE or silent post-polish reseat',expl)
