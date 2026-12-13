### Task 1: The stack network, read from the bench circuit

**Files:**
- Create: `circuits/h7-seed-stack/stack.ts`, `circuits/h7-seed-stack/FORK.md`, `docs/h7-seed-stack/decisions.md`
- Test: `tests/circuits/h7-seed-stack.test.ts`

**Interfaces:**
- Consumes: `benchRig(fits: ControlFits): Network` (`circuits/h7-seed-bench/rig.ts`), `JUNCTIONS`, `junctionBoardId`
  (`circuits/h7-seed-bench/junctions.ts`), `canonicalNetwork` (`circuits/h7-seed-bench/equivalence.ts`),
  `CONTROL_FIT_COMBINATIONS`, `ControlFits` (`circuits/h7-seed-bench/manifest.ts`).
- Produces: `h7SeedStack(fits: ControlFits): Network` and `withoutJunctions(rig: Network): Network` in `stack.ts`.
  Task 2 adds the substitutions inside `h7SeedStack`.

- [ ] **Step 1: Write the failing tests** in `tests/circuits/h7-seed-stack.test.ts`:
  - `"no bench junction is in the stack, for every fit"`: for each of `CONTROL_FIT_COMBINATIONS`, no component id of
    `h7SeedStack(fits)` is a `junctionBoardId(g)` of any `JUNCTIONS` entry.
  - `"the stack is the bench rig less its junctions, canonically, for every fit"`: `canonicalNetwork(h7SeedStack(fits))`
    equals `canonicalNetwork(withoutJunctions(benchRig(fits)))` for all 64.
  - `"removing the junctions loses no connection"`: every net of `benchRig(fits)` that reaches a non-junction pin is a
    net of `h7SeedStack(fits)`; a net whose only pins were junction pads is listed by name in the test with the reason
    (expected: none; if any exist, they are named in `decisions.md` before the test lists them).
  - `"the stack imports the bench circuit and copies none of it"`: no file under `circuits/h7-seed-stack/` defines a
    block (grep for `circuit()` and `include(` finds none), and `stack.ts` imports `../h7-seed-bench/rig.ts`.
- [ ] **Step 2: Run** `bun test tests/circuits/h7-seed-stack.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `withoutJunctions` and `h7SeedStack`** in `circuits/h7-seed-stack/stack.ts`. Drop each junction
  component; drop a net only if no pin remains on it. Write `FORK.md` (what is read from the bench, what is not, that
  nothing is copied, and why: spec decision 10) and start `docs/h7-seed-stack/decisions.md` with CR-STACK-SINGLE-SOURCE:
  the spec asked for a fork record and an equivalence check; reading the bench circuit meets the criterion (a fix reaches
  both) without a copy that can drift; the cost if wrong is that a stack-only circuit change would also change the
  bench's model, so the bench's approved partition check (`make pcb-model-check`) would catch it.
- [ ] **Step 4: Run** the test file. Expected: PASS. Run `bun run typecheck`. Expected: clean.
- [ ] **Step 5: Commit** the four files.

