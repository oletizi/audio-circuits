### Task 4: Test points

**Files:**
- Create: `circuits/h7-seed-bench/test-points.ts`.
- Modify: the owning blocks (`power`, `audio_in`, `audio_out`, `adc_drv` and `diff` through `blocks/codec-path.ts`, `seed` or `io` for VREF_A and 3V3_D, whichever already has the net as a port), `designators.ts` (TP1 upward), `parts.ts` (`TEST_PAD`, `GROUND_LOOP`).
- Extend: the copied designator-letter test with `TP`.
- Test: `tests/circuits/h7-seed-bench-test-points.test.ts`.

**Interfaces:**
- Produces:
  - `supplyNets(network: Network): ReadonlySet<string>`, derived from the model, never typed. A supply net is a non-GND net on any of:
    - an op-amp package's `v+` or `v-`;
    - a regulator's input or output pin, from `REGULATOR_PINS`, a table keyed by MPN with each pin read from its data sheet and cited;
    - a Seed socket pad the contract marks as power;
    - either end of a 0 Ω rail link.
  - `TEST_POINT_RAILS = supplyNets(benchRig(...))`; CR-BENCH-TEST-POINTS names the fourteen expected;
  - `TEST_POINT_STAGES: readonly { component: string; unit: "A" | "B" }[]`, twelve entries;
  - `GROUND_LOOPS = 4`;
  - the test pad ids `tp_<net lowercased>` and `tp_gnd1`..`tp_gnd4`, added to `benchOnly` in Task 3's exemptions.

- [ ] **Step 1:** Write the failing tests:
  - `every supply net the model has carries exactly one test pad`, over `supplyNets` of the rig in both configurations;
  - `supplyNets finds the fourteen rails CR-BENCH-TEST-POINTS expects, 3V3_CODEC among them`;
  - `every stage output carries exactly one test pad` (on the op-amp unit's `out` net in the fitted rig);
  - `four ground loops on GND`;
  - `every test pad is a one-pin connector, through-hole`;
  - `the rig still equals the fork point`, with the pads bench-only;
  - `the footprint names exist on disk`.

  Run them and expect FAIL.
- [ ] **Step 2:** Implement. Run the tests and expect PASS. Record CR-BENCH-TEST-POINTS.
- [ ] **Step 3:** Full checks. Commit "h7 Seed bench board: test pads on every rail and audio stage output, and ground loops" and push.

