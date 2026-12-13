### Task 5: The pedal's blocks and board skeleton

**Files:**
- Create: `circuits/h7-platform/pedal/build.ts`, `pedal/nets.ts` and `pedal/interface.ts` (J_MOD_A and J_MOD_B, as `module/interface.ts` builds them, with the pedal's rule: reserved pins NC).
- Create: `circuits/h7-platform/pedal-board.ts`, holding `h7Pedal()`, `BLOCKS`, `DESIGNATORS`, `PIN_NUMBERS`, `PAGE_GROUPS` and `drawingPages()`.
- Create: `boards/h7-pedal/perfboard.json` (`kind: "pcb"`).
- Test: `tests/circuits/h7-pedal.test.ts`, the board's `make check` test.

**Interfaces:**
- **Blocks (controller ruling CR-PEDAL-BLOCKS):** the inventory's §1.1 list, with `controls` split into `controls_a` (positions 1-3) and `controls_b` (positions 4-6). That gives 19 blocks:
  - entry, pf, modsw, prail, ldo_vmid;
  - codec_sup, codec, sai_iso;
  - in_fe, adc_drv, out, jacks_byp;
  - expr_ref, controls_a, controls_b, fsw_led, usb, midi_i2c, interface.
- Every OPA1688 dual stays whole in its block, because one package does one function, A = L and B = R (`chk:149`).
- The single-transistor placements are as the inventory's §1.1 proposes: Q_PFG in jacks_byp, Q_PFR in codec_sup, Q_PEN in prail, Q_VDIS in modsw.
- **Shared nets** take the names in the inventory's §1.2. Contract nets take the contract's names. A net §1.2 marks "name not given" is ruled a name in CR-PEDAL-NETS, which lists each one.
- `h7Pedal()` grows as each group lands, and each group's blocks are added in their task. This task delivers the interface block and the skeleton.

- [ ] **Step 1: Write the failing tests:**
  - the skeleton validates;
  - the interface block puts every contract signal on its net, and every reserved pin NC;
  - every component appears in exactly one block, and has exactly one designator;
  - every component's provenance cites a `file:line` or a ruling id. **Control:** a component with an empty provenance fails.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Verify,** then commit and push.

