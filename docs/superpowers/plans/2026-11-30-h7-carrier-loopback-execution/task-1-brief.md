### Task 1: The loopback rulings, from the data sheet

**Files:**
- Modify: `docs/h7-platform/decisions.md` (new `CR-CARRIER-*` entries), `docs/h7-platform/open-items.md` (CARRIER-LOOPBACK-FORM)
- Create: `circuits/h7-platform/carrier-rulings.ts`: the ruled values as constants, each carrying its ruling id, as `pedal-rulings.ts` does
- Test: `tests/circuits/h7-carrier-rulings.test.ts`

**Sources:**
- PCM3060 data sheet SLAS533B, fetched from ti.com, for:
  - the DAC output's DC level and minimum load;
  - the ADC input's resistance, full scale and bias requirement (Figure 34);
  - the absolute maximum on VINx.
- Also: `analog.md` :71-73 (full scales at 5.024 V), :144 (why VINx is DC-coupled from a mid-VCC bias), §6.1 (VCOM carries no load); `schematic-checklist.md` CODEC-03, AIO-10, AIO-11; `power.md` :474 (the LDO); `architecture.md` :356-359 (the carrier's contents and acceptance); the contract's VIN_MOD rail limits.

**Interfaces:** produces these constants, imported by Tasks 2–4:
- `LOOPBACK_ATTENUATOR`: its topology and values per channel, and the ADC peak it gives at DAC full scale;
- `CARRIER_CODEC_SUPPLY`: the 5 V supply's input net and output net;
- `CARRIER_PF_TRIP_NET`: the parent net PF_TRIP binds to;
- `UNUSED_DAC_LEG`: what the unused DAC legs get;
- `CARRIER_BLOCKS`: the carrier's blocks, in page order.

Each ruling below is a controller ruling with a cost if wrong. An owner decision outranks it.
- **CR-CARRIER-LOOPBACK-FORM.** Analog: each channel's DAC output goes back into the same channel's ADC input through a fixed attenuator. The pedal's codec_sup, codec and sai_iso come in through `include()`. The pedal's input front ends, ADC drivers and output stages are not carried.
  - Why: firmware can play a tone and read it back, which exercises the SAI in both directions, and the slave lock that the carrier's acceptance names (`architecture.md`:359), with no analog stage beyond the codec's own pins.
  - Cost if wrong: a digital-only loopback would test less and need its own clock source, because O-2 puts the clock at the codec.
- **CR-CARRIER-LOOPBACK-ATTENUATOR.** One DAC leg per channel (VOUTx+) drives VINx through a divider. The divider's lower leg returns to a mid-VCC bias node built as AIO-10 builds VBIAS_x, not to VCOM (CODEC-03). That holds VINx's DC at mid-VCC while attenuating the AC.
  - The values come from SLAS533B, so that the DAC full scale lands below the ADC full scale (3.014 Vp-p at 5.024 V, `analog.md`:73), with the ADC input's resistance included in the divider.
  - The DAC's minimum load is met.
  - VINx stays inside its absolute maximum for any DAC code.
  - If SLAS533B shows the DAC leg's DC level is not mid-VCC, the ruling says how the divider handles it, with its arithmetic.
  - If SLAS533B cannot be fetched, the values stay unruled, the loopback block is not modelled, and Task 4 models everything else.
  - The ruling records the arithmetic. The gain is a quantity: the row records it as conditional until bring-up measures it.
- **CR-CARRIER-UNUSED-DAC-LEG.** What VOUTx− gets: open with a test pad, or a matching load, read from SLAS533B's output requirements. The block port must reach a real part, because a one-pin net is refused.
- **CR-CARRIER-CODEC-SUPPLY.** The codec's 5 V (5V_A_CODEC) comes from the pedal's LDO circuit (`power.md`:474, TPS7A4901 at 5.024 V), through the helper Task 2 factors out.
  - The output feeds 5V_A_CODEC directly, so there is no R_5VA on the carrier (PWR-15's link has no other consumer there).
  - The input is VIN_MOD, after the fuse, so the bench supply's current limit and F1 cover the codec too.
  - The ruling records the LDO's dropout from SBVS121E as the minimum bench VIN for 5.024 V regulation. That is a bring-up note, not a contract change.
  - D22's order still holds: U_CVDD makes 3V3_CODEC from 5V_A_CODEC.
  - Cost if wrong: the LDO's draw adds to F1's current. The ruling states that figure.
- **CR-CARRIER-PF-TRIP.** codec_sup's PF_TRIP port binds to GND on the carrier, so Q_PFR is held off. The carrier has no power-fail supervisor, and the codec reset comes from U_CRST alone.
  - Cost if wrong: the carrier cannot exercise the pedal's power-fail reset path. That path belongs to the pedal's bring-up, not the carrier's acceptance.
- **CR-CARRIER-BLOCKS.** Six blocks, in page order: `carrier` (cut one, unchanged), `codec_5v` (the 5 V LDO and a test pad on 5V_A_CODEC), `codec_sup`, `codec`, `sai_iso` and `loopback`.
- **CR-CARRIER-DESIGNATORS.** Two numbering rules:
  - The included pedal blocks keep the pedal's designators, so their pages can start from the pedal's sheets. Read the pedal's `DESIGNATORS` entries for these three blocks and confirm that none collides with cut one's.
  - New parts take the next numbers free on the carrier across all its blocks.
  - The cost if wrong is gaps in the numbering, which the ruling states.

- [ ] **Step 1: Write the failing tests.** Each constant exists, carries its ruling id, and that id is a heading in `decisions.md`.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Write the rulings and constants.** Record the SLAS533B and SBVS121E fetches: URL, document number, revision, and the pages and tables read. Move CARRIER-LOOPBACK-FORM to "form chosen (CR-CARRIER-LOOPBACK-FORM); the gain conditional until bring-up". Run the line-citing tests.
- [ ] **Step 4: Verify,** then commit and push.

