### Task 2: One 5 V LDO for both boards

**Files:**
- Modify: `circuits/h7-platform/pedal/ldo-vmid.ts`
- Test: `tests/circuits/h7-pedal-ldo-shared.test.ts`

**Interfaces:** produces `ldo5v(input: string, output: string): Component[]`, exported from `pedal/ldo-vmid.ts`.
- It returns U_LDO, R_LDOT, R_LDOB, C_LIN, C_LOUT, C_NR and C_FF.
- Their ids, values, MPNs and provenance are unchanged from today's `ldoVmidBlock`.
- The input net replaces VIN_A, and the output net replaces 5V_A. The private nets LDO_FB and LDO_NR are unchanged.
- `ldoVmidBlock` calls `ldo5v("VIN_A", "5V_A")`.

- [ ] **Step 1: Write the failing tests.**
  - `"ldoVmidBlock is unchanged by the factoring"`: deep-equal against a JSON snapshot of `ldoVmidBlock()` taken before the change and committed as a test fixture.
  - `"ldo5v puts the LDO on the nets it is given"`: `ldo5v("VIN_MOD", "5V_A_CODEC")`, where U_LDO pin 8 and pin 5 are on VIN_MOD and pin 1 is on 5V_A_CODEC.
- [ ] **Step 2: Run them and confirm the second fails.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Verify.**
  - `make -C boards/h7-pedal check` passes.
  - The pedal's `replay.sh`, run into a new directory, reaches every sha256.
  - The pedal's `verify-root.sh` exits 0.
  - Commit and push.

