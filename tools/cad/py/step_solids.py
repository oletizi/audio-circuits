"""Count the solids in a STEP file and say whether each is a valid closed solid.

Usage: step_solids.py <model.step>   Prints {"solids": n, "invalid": k, "open_shells": m}.
Run with the repository CAD environment (make cad).
"""
import json
import sys

import cadquery as cq

shape = cq.importers.importStep(sys.argv[1]).val()
solids = shape.Solids()
invalid = sum(1 for s in solids if not s.isValid())
open_shells = sum(1 for s in solids for sh in s.Shells() if not sh.Closed())
print(json.dumps({"solids": len(solids), "invalid": invalid, "open_shells": open_shells}))
