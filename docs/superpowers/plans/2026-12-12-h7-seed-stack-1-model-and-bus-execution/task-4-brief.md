### Task 4: Crossing nets, a generic tool

**Files:**
- Create: `tools/stack/crossing-nets.ts`
- Test: `tests/stack/crossing-nets.test.ts`, `tests/circuits/h7-seed-stack-crossing.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface CrossingNet { readonly net: string; readonly boards: readonly string[] } // boards sorted
  export function crossingNets(network: Network, boardOf: (c: Component) => string): readonly CrossingNet[] // by net
  ```
  A net crosses when its connected pins (package pins and unit pins; NC excluded) belong to components on two or more
  boards.

- [ ] **Step 1: Write the failing tests.** In `tests/stack/crossing-nets.test.ts`, on a small hand-built network of three
  components on two boards: a net shared across boards is returned with both boards; a net with all pins on one board is
  not; an NC pin does not make a net cross; a unit pin counts like a package pin. In
  `tests/circuits/h7-seed-stack-crossing.test.ts`: for all 64 fits, `GND` crosses all seven boards;
  `power_VIN_JACK`, `bypass_IN_TIP_L`, `io_USB_C_DP` cross (review issue 41's examples; read the real names from the
  network and fix the test's literals to them if pruning renamed them, recording each in decisions.md); the crossing set
  is the same for every fit or the differences are listed by fit.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** `crossingNets`.
- [ ] **Step 4: Run** and typecheck. Expected: PASS, clean. Record the crossing-net count (with GND) in the test's name
  only as an assertion, not in prose.
- [ ] **Step 5: Commit.**

