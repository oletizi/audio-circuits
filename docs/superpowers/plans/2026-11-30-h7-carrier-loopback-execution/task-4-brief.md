### Task 4: Model the codec supply, the included codec blocks and the loopback

**Files:**
- Create: `circuits/h7-platform/carrier/codec-5v.ts` (`codec5vBlock(): Network`) and `circuits/h7-platform/carrier/loopback.ts` (`loopbackBlock(): Network`).
- Modify:
  - `circuits/h7-platform/carrier-board.ts`: include `codec_5v`, then the pedal's `codecSupBlock`, `codecBlock` and `saiIsoBlock` under prefixes `codec_sup`, `codec` and `sai_iso`, then `loopback`. Each port binds to the parent net of its own name, except PF_TRIP, which binds to `CARRIER_PF_TRIP_NET`.
  - Extend `DESIGNATORS` by CR-CARRIER-DESIGNATORS.
  - Update the carrier file's "NOT CARRIED" comment.
- Test: `tests/circuits/h7-carrier.test.ts`, `tests/circuits/h7-carrier-loopback.test.ts`

**Interfaces:**
- Consumes `ldo5v` (Task 2), Task 1's constants, and the pedal's block functions.
- `codec5vBlock` is `ldo5v(CARRIER_CODEC_SUPPLY.input, "5V_A_CODEC")` plus a test pad on 5V_A_CODEC (CR-CARRIER-CODEC-SUPPLY).
- `loopbackBlock` holds `LOOPBACK_ATTENUATOR` for L and R, its bias nodes, and `UNUSED_DAC_LEG`'s parts.
- The ports of `loopbackBlock` are VOUTL+, VOUTL−, VOUTR+, VOUTR−, VINL, VINR, 5V_A_CODEC and GND.
- Its private nets are named in the ruling.

- [ ] **Step 1: Write the failing tests.**
  - `"the included codec blocks are the pedal's"`: for each of codec_sup, codec and sai_iso, the carrier's components under that prefix, unprefixed, deep-equal the pedal block function's components.
  - **Control:** a test-only carrier with one codec resistor value changed fails it.
  - `"VCOM carries only its decoupling"`: the CODEC_VCOM net's members are exactly U_CODEC pin 21, C_VCOM_HF and C_VCOM_BULK.
  - `"each VINx is reached only through its attenuator"`: VINL's members are U_CODEC pin 25 and the parts of `LOOPBACK_ATTENUATOR` for L, and the same for R.
  - **Control:** a test-only copy with VOUTL+ wired straight to VINL fails it.
  - `"no DAC leg is shorted"`: VOUTL+, VOUTL−, VOUTR+ and VOUTR− are four distinct nets, none of them GND.
  - `"the default population holds on the carrier"`: `checkDefaultPopulation(h7Carrier())` returns `[]`, and the pedal's three controls (the MODE 0 Ω, the pin-2 pull-up, the pin-1 I²C link), applied to the carrier, each return a finding.
  - `"the interface holds"`: `checkInterface(h7Carrier(), "carrier", { J_MOD_A, J_MOD_B })` reports no mismatch.
  - **Control:** CODEC_DIN and CODEC_DOUT swapped at the sai_iso binding fails it.
  - `"PF_TRIP is held off"`: Q_PFR's gate is on GND.
  - `"every block is included once, and every component cites a source"`, with the pedal's empty-provenance control.
  - `"the attenuator's values are the ruling's"`: each part's value against `LOOPBACK_ATTENUATOR`.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement one block per commit:** codec_5v, then the three includes, then loopback.
- [ ] **Step 4: Verify.**
  - Run the tests, typecheck, `make -C boards/h7-carrier check` and the port verifier.
  - The pedal is unchanged: its tests and its `verify-root.sh` pass.
  - Commit and push.

