"""Write each top-level part of an assembly STEP to its own file and print the sizes, to see what dominates.

Usage: occ-venv/bin/python -I size-probe.py <assembly.step> <tmpdir>
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import occ_util as U  # noqa: E402

rows = []
for i, (names, shape) in enumerate(U.flatten(sys.argv[1], 1)):
    a = U.Assembly("probe")
    a.add(names[-1], shape)
    p = os.path.join(sys.argv[2], f"part{i}.step")
    a.write(p)
    rows.append((os.path.getsize(p), names[-1]))
    os.remove(p)
for size, name in sorted(rows, reverse=True)[:12]:
    print(f"{size / 1e6:8.2f} MB  {name}")
