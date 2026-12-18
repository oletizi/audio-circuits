import json,sys,glob,os
for f in sorted(glob.glob(sys.argv[1]+'/runs/*/run.json')):
  d=json.load(open(f))
  print('== seed',d['seed'],'verdict',d.get('verdict'),'stoppedAt',d.get('stoppedAt'))
  for c in d.get('checks',[]):
    print('  %-28s %-8s %s'%(c['name'],c['status'],str(c.get('detail',''))[:260]))
