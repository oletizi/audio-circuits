### Task 5: Power entry and supplies

**Files:**
- Create: `circuits/h7-seed-prototype/blocks/power.ts`
- Test: `tests/circuits/h7-seed-prototype-power.test.ts`

**Interfaces:**
- Produces: `powerBlock(): Network`, with ports `VIN_9V`, `VIN_MOD`, `V_COIL`, `V_LED`, `V_MIDI`, `VA_PROTO`, `VMID_PROTO`, `GND`.
- `VA_PROTO` and `VMID_PROTO` are the through-hole analog stages' supply and mid-rail.

**Requirements:**
- J_DC, with a series reverse-polarity diode, feeds `VIN_MOD`, the Seed's VIN, at 9 V (contract S-1).
- `V_COIL`, `V_LED` and `V_MIDI` come from a through-hole regulator on `VIN_9V`, never from Seed pin 38 (spec, "Left to the builder"; S-2).
- A through-hole 3.3 V rail, `3V3_PU`, on `VIN_9V` feeds the button pull-ups (Task 9), so they do not load pin 38.
- `VA_PROTO` and `VMID_PROTO` supply the common audio stages.
- The rail values come from Task 4's part choices and are each recorded as a ruling, with the current budget computed in the test from the parts' data-sheet figures.

- [ ] **Step 1: Write the failing test.**
  - Every port is present.
  - The diode sits in series between J_DC and `VIN_MOD`.
  - The budget is under each regulator's rated current, with the 1.5× rule (`architecture.md`, allocation rule).
- [ ] **Step 2:** Run the test. Expected: FAIL.
- [ ] **Step 3:** Implement, with provenance on each part.
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5:** Commit: "h7 Seed prototype: power entry and supplies".

