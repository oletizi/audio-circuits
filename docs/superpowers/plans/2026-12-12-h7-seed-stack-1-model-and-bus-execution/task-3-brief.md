### Task 3: Board ownership

**Files:**
- Create: `circuits/h7-seed-stack/ownership.ts`
- Test: `tests/circuits/h7-seed-stack-ownership.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export const STACK_BOARDS = ["controls", "power", "bypass", "audio_in", "audio_out", "io", "seed"] as const
  export type StackBoard = (typeof STACK_BOARDS)[number]
  export function boardOf(component: Component): StackBoard
  ```
  The rule: a component of the `panel` block, or one that is a fitted part of a bench off-board item (the panel
  connectors and controls), is on `controls`; every other component is on the board named by its block prefix. The
  block-to-board map is an explicit table in the file. An id with no known prefix refuses by id.

- [ ] **Step 1: Write the failing tests:**
  - `"every component of every fit is on exactly one board"`: for all 64 fits, `boardOf` returns a member of
    `STACK_BOARDS` for every component.
  - `"every board holds at least one component"`, for the default fits.
  - `"the panel connectors are on controls"`: the components carrying the MPNs of Task 2's table (after substitution)
    are on `controls`; the MIDI, USB and expression circuits' other parts are on `io`; the DC jack is on `controls` and
    the reverse protection on `power`.
  - `"an unknown prefix refuses by id"`: a synthetic component `nowhere_r1` makes `boardOf` throw naming `nowhere_r1`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** `ownership.ts`.
- [ ] **Step 4: Run** and typecheck. Expected: PASS, clean.
- [ ] **Step 5: Commit.**

