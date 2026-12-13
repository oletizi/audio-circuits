### Task 10: Model the analog group

Blocks: in_fe, adc_drv, out and jacks_byp. Three whole OPA1688 duals (U_IN, U_ADC, U_OUT), the jacks, and the relays.

**Files:** one file per block, `pedal-board.ts`, the tests.

**Sources:**
- `analog.md` :124-200;
- `bypass-relay.md` :90-125 and :185, with the G6K-2 pin map at `bypass:97`;
- `chk` AIO-xx (:149-167);
- the inventory's §1.3 B9–B12.

- [ ] **Step 1: Write the failing tests:**
  - per block: parts, values, ports, and each dual's A = L and B = R;
  - the relay pin map against `bypass:97`;
  - the whole board: `checkInterface(h7Pedal(), "pedal", { J_MOD_A, J_MOD_B })` reports no mismatch, and any connection to a reserved pin fails it (G4);
  - every component cites a source;
  - every block is included once.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement one block per commit.**
- [ ] **Step 4: Verify.**
  - Narrow PEDAL-ANALOG-PARTS-TO-MODEL and BYPASS-PARTS-TO-MODEL. Their re-derivations and the relay footprint check stay open where they need a data sheet or an analysis.
  - Record the pedal half of CONTRACT-MODEL-CHECK as the pin and net comparison only. The row's protection and failsafe portion stays open: a passing pin/net comparison is not described as closing it.
  - Commit and push.

