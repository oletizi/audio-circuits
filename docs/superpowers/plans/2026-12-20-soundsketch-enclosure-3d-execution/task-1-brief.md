### Task 1: The pinned CAD environment

**Files:**
- Create: `cad.lock`, `make/cad.mk`, `tools/cad/acquire.ts`, `tools/cad/env.ts`
- Modify: `Makefile` (include `make/cad.mk`), `.gitignore` (already ignores `.tools/`; confirm)
- Test: `tests/cad/env.test.ts`

**Interfaces:**
- Produces: `cadEnvDir(): string` (`CAD_ENV` or `<repo>/.tools/cad`); `requireCad(dir?: string): { dir: string; python: string; lockSha: string }`; `runCadJson(script: string, args: readonly string[]): unknown` (runs `tools/cad/py/<script>`, strips `PYTHONHOME`/`PYTHONPATH`, parses the last stdout line as JSON, throws with the stderr tail on non-zero exit).

`cad.lock` pins `cadquery==2.8.0` and `cadquery-ocp==7.9.3.1.1` with their full dependency freeze, plus `pillow` for contact sheets. Interpreter: Python 3.13 (`CAD_PYTHON`, default `/opt/homebrew/bin/python3.13` on darwin via a per-platform candidate list like `lib/kicad/install.ts`; refuse naming `CAD_PYTHON` if absent).

- [ ] **Step 1: Write the failing tests** in `tests/cad/env.test.ts`:
  - `requireCad refuses a missing environment and names make cad`: `expect(() => requireCad(tmpdir)).toThrow(/make cad/)`.
  - `requireCad refuses an environment stamped from another lock`: a tmp dir with `.venv/bin/python` and a `.cad-built` stamp of `"0".repeat(64)` → `toThrow(/different cad.lock/)`.
  - `the built environment imports cadquery`: `runCadJson("probe.py", [])` returns `{ cadquery: "2.8.0" }` (create `tools/cad/py/probe.py` printing that JSON).
- [ ] **Step 2: Run** `bun test tests/cad/env.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** `tools/cad/acquire.ts` (venv from `CAD_PYTHON`, `pip install --no-deps -r cad.lock`, stamp written only after success, unchanged stamp is a no-op, changed lock rebuilds from scratch), `tools/cad/env.ts`, `make/cad.mk` with `cad:` running `bun tools/cad/acquire.ts`.
- [ ] **Step 4: Run** `make cad && bun test tests/cad/env.test.ts`. Expected: PASS; a second `make cad` prints "already built".
- [ ] **Step 5: Commit** "CAD environment: CadQuery pinned in cad.lock, built by make cad".

