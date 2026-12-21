# Task 1 report: pinned CAD environment

Status: DONE. Commit a28a57f0 "CAD environment: CadQuery pinned in cad.lock, built by make cad" (pushed).

Implemented: cad.lock (exact freeze: cadquery 2.8.0, cadquery-ocp 7.9.3.1.1, pillow 12.3.0, installed --no-deps),
tools/cad/acquire.ts (venv from resolved Python 3.13, stamp written last, matching stamp is a no-op, changed lock rebuilds),
tools/cad/env.ts (cadEnvDir, requireCad, runCadJson, cleanPythonEnv strips PYTHONHOME/PYTHONPATH), tools/cad/py/probe.py,
make/cad.mk (included from Makefile). .tools/ already gitignored.
Interpreter candidates per platform; CAD_PYTHON overrides and refuses naming CAD_PYTHON if absent.

TDD: RED `bun test tests/cad/env.test.ts` -> "Cannot find module '../../tools/cad/env.ts'" (expected, module absent).
GREEN: `bun test tests/cad` -> 5 pass, 0 fail. `make cad` first run built (13 s), second printed "already built (afd4da16b1b9)".
Built with PYTHONHOME/PYTHONPATH set to a bogus path to prove they are unset. `bun run typecheck` clean.

Notes/concerns:
- First cadquery import after a build took ~45 s (bytecode compile); the probe test has a 120 s timeout. Warm run is ~1.3 s.
- node_modules is absent in this worktree; typecheck was run via a temporary symlink to a sibling checkout's node_modules (removed).
- Added two extra tests for resolvePython (refusal naming CAD_PYTHON; override).
- linux/win32 interpreter candidates are unverified.
