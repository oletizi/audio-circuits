### Task 3: The interface check learns the prototype

**Files:**
- Modify: `circuits/h7-platform/interface-check.ts`, adding `"prototype"` to `BoardKind` and handling it in `checkPin`
- Modify: `circuits/h7-platform/socket-pads.ts`, accepting `"prototype"`
- Test: `tests/circuits/h7-interface-check.test.ts`, adding cases

**Rule** (spec, "The contract"): on `"prototype"`, every non-reserved pin is checked as on `"pedal"`. Reserved pins 16, 17, 18 and 19 must sit on the nets `SEED_AUDIO_IN_L`, `SEED_AUDIO_IN_R`, `SEED_AUDIO_OUT_L` and `SEED_AUDIO_OUT_R`. Export them as `PROTOTYPE_RESERVED_NETS: Readonly<Record<number, string>>` from `interface-check.ts`. `"pedal"` and `"module"` are unchanged: a reserved pin connected there is still reported.

- [ ] **Step 1: Write the failing tests.**
  - A prototype fixture with pins 16-19 on those nets passes.
  - Pin 16 on another net is reported, naming the expected net.
  - The existing "reserved pin connected on the pedal is reported" test still passes unchanged.
- [ ] **Step 2:** Run `bun test tests/circuits/h7-interface-check.test.ts`. Expected: the new cases FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the same test, then `bun test tests/circuits/h7-`, then `verify.sh`. Expected: PASS, and 17 `PASS`.
- [ ] **Step 5:** Commit: "h7 interface check: a prototype board kind, with pins 16-19 on named Seed-audio nets".

