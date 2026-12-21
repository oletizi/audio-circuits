"""Report that the CAD environment imports CadQuery, and which version.

Prints one JSON line. It is the smallest script runCadJson can run, and the one
the environment test uses to show the venv is the pinned one.
"""
import json
import cadquery

print(json.dumps({"cadquery": cadquery.__version__}))
