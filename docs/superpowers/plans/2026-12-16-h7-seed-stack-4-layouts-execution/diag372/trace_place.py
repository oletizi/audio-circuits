import sys, os
K='/home/orion/work/audio-circuits-work/digital-pedal-platform/.tools/krt/py_placer'
sys.path.insert(0, K); os.chdir(os.path.dirname(K))
from placement import seeder
orig = seeder._try_place
USB = ['C87','C88','J20','R130','R131','R132','R133','R134']
order = []
def traced(state, ref, tx, ty, exclude, constraint=None, tol=0.5, max_disp=None, info=None):
    r = orig(state, ref, tx, ty, exclude, constraint=constraint, tol=tol, max_disp=max_disp, info=info)
    if ref in USB or ref in ('C86','U19'):
        p = state.parts[ref]
        order.append(ref)
        rect = p.rect(p.x, p.y, p.rot) if r is not None else None
        print(f"TRACE try {ref} target=({tx:.2f},{ty:.2f}) zone={constraint} result_clr={r} rect={tuple(round(v,2) for v in rect) if rect else None}", flush=True)
        if ref == 'C87':
            for o in USB:
                if o != 'C87' and o not in exclude:
                    q = state.parts[o]; print(f"   placed before C87: {o} rect={tuple(round(v,2) for v in q.rect(q.x,q.y,q.rot))}", flush=True)
    return r
seeder._try_place = traced
import place_seed
sys.argv = ['place_seed.py'] + sys.argv[1:]
place_seed.main()
