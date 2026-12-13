### Task 6: One network per board, and the bus extender

**Files:**
- Create: `circuits/h7-seed-stack/boards.ts`
- Test: `tests/circuits/h7-seed-stack-boards.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export function boardNetwork(fits: ControlFits, board: StackBoard): Network
  export function busExtender(): Network
  ```
  `boardNetwork` holds the board's own components plus one connector `bus_<board>` whose pin n is on `BUS_PINS[n].net`
  (a reserved pin is NC). `busExtender` holds two connectors, `bus_a` and `bus_b`, pin n of each on the same net.

- [ ] **Step 1: Write the failing tests**, for all 64 fits:
  - `"the boards joined by net name are the stack"`: the union of the seven board networks' non-header components, with
    nets as named, is canonically `h7SeedStack(fits)`.
  - `"every board's bus header is the bus file, pin for pin"`: each `bus_<board>` pin n is on `BUS_PINS[n].net`.
  - `"a board's own nets reach the bus only through its header"`: for each board, every net of its components that is a
    crossing net has a `bus_<board>` pin on it; every other net has none.
  - `"the extender joins pin n to pin n and nothing else"`.
  - `"each board network validates"`: the model's own validation passes on each (it throws on a malformed one).
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** `boards.ts`.
- [ ] **Step 4: Run** the stack test files together:
  `bun test tests/circuits/h7-seed-stack tests/stack`. Expected: PASS. Typecheck clean. Run the full suite
  (`bun test --timeout 60000`, detached with nohup) and confirm: 0 fail; skips only the 16 paused box checks.
- [ ] **Step 5: Commit.**

