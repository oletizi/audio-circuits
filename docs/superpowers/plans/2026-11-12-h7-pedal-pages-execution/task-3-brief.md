### Task 3: The pedal's open choices, ruled

**Files:**
- Modify: `docs/h7-platform/decisions.md` (new `CR-PEDAL-*` entries), `docs/h7-platform/open-items.md`
- Create: `circuits/h7-platform/pedal-rulings.ts`, holding the ruled values as constants with their ruling ids, so that the model imports them rather than retyping them.
- Test: `tests/circuits/h7-pedal-rulings.test.ts`

**Interfaces:** produces one constant per ruled value, each carrying its ruling id. Every ruling in this task is a controller ruling with a cost if wrong. Each one reads its sources in full, and an owner decision (an `OWN-`, `O-` or `D`-numbered entry) outranks a controller ruling (`R-`). The rulings to make are these, each from the inventory's §1.4 and §6, with the default stated where the sources give one:
- **The DC jack (#1).** A generic `Connector:Barrel_Jack` or `Barrel_Jack_Switch` symbol, with no MPN; DC-JACK-FIT closes in phase 4. Whether the switch contact is used comes from the sources, or it is not used.
- **The FB_IN position (#2, #3).** Ruled from `power.md:28` and the HOT-PLUG-PEAK analysis (`oi:56`). C_SCH and C_PROTHF follow it.
- **The chassis-bond pad (#4).** Not a model part. Rule that and record why: it is pad geometry, which is layout.
- **The U_ISO_M and U_ISO_C decoupling (#5, #6).** From SCES366L and SCES519O, once fetched. Otherwise ruled 100 nF on each VCC by the board's own convention, cited, and marked to recheck.
- **The test pads (#7) and TEST-PAD-SPLIT.** The pedal's pad list, each pad on a named net or dropped with a reason. This settles the conflict entry at `oi:138-143` for the pedal.
- **HW_REV (#8).** The revision-1 divider. It is the module's choice (CR-MODULE-ID-STRAP-VALUES), and the inventory's 6.11 records that any row is as faithful.
- **The control-position node topology (#9).** Stated once, as the model will draw it, from `power.md:417` and `architecture.md:230`.
- **The footswitch connection (#10).** A 2-pad connector per input.
- **The LED MOSFET (#11).** AO3400A, the split's N-MOSFET elsewhere (`parts.md:61`), unless a source names another part.
- **The USB-C receptacle (#12).** The stock generic symbol, with no MPN.
- **The TS3USB221 decoupling and S pin on the pedal (#13).** The carrier's rulings, re-read for the pedal's role.
- **C_VBUS_SENSE (#14) and VBUS-HOTPLUG.** Fitted, with the carrier's value (CR-CARRIER-VBUS-SENSE-CAP), unless the pedal's divider differs. If it differs, re-run `vbusSenseAnalysis` on the pedal's values. This also settles which board owes the fix (the inventory's 6.3).
- **MIDI (#15, #16, #17; the inventory's 6.4).**
  - OWN-04's unpopulated 4-pin header governs. OWN-04 is a controller ruling under an ambiguous heading (`decisions.md`, OWN-04 "Label"), not an owner decision; it binds here as the standing ruling, and the owner may override it.
  - R-26's MIDI OUT driver and switch are drawn up to the nets the sources name.
  - If no source names the connector that carries R-26's pin-4/pin-5 loop, that loop's connector is NOT invented. It is left undrawn, the page says so, and a new open row records the gap for the owner to see on that page.
  - The MIDI IN receiver is left undrawn until MIDI-IN-RECEIVER-STOCK closes (spec). Task 12 attempts that.
- **The PCM3060 values (the inventory's 6.6).** Taken from `chk:88-105`. The spec's line saying they are open is corrected by a plan-time note. The 10 µF parts' MPNs are not needed for a schematic (G245).
- **Two C_VBUS ids (6.5).** Adopt the carrier's ids, `c_vbus` and `c_vbus_sense`.
- **Not-fitted positions (CR-PEDAL-POPULATION, from issue 33 P1).** The model is the default fitted build. The repository's `Component` and `PartSpec`, the intent and the sheet-agreement path carry no population state, and this plan adds none. Every not-fitted position the sources name is listed in the ruling and put in one of two classes:
  - **A part whose fitting would join or load nets** (CODEC-06's MODE 0 Ω; CODEC-09's DEMP pull-up; CODEC-10's two I²C links; any other the inventory finds). It is **left out of the model and off the page**. The block's module comment names each one and its source. The codec page carries a text note listing them, with CODEC-10's sheet note verbatim: "I2C mode = fit both links, fit MODE 0 Ω (CODEC-06) and remove the 220 kΩ, remove the pin-2 4.7 kΩ pull-down and fit the DNF pull-up." Drawing one would make the round trip fail, because the page would carry a part the model does not: that is the drawing-side check.
  - **A connector whose fitting adds no on-board path** (OWN-04's unpopulated MIDI header). Fitting it attaches a cable and joins no two on-board nets, so the fitted and unfitted circuits are the same on the board. It is modelled and drawn, because it is where the MIDI nets leave the board, and the page's text note says it is not fitted. Whether it is placed is a BOM fact for the assembly consumer (G245).
  - Cost if wrong: the I²C-mode build has no drawing until a later plan adds a population property; and a connector misclassed as the second kind would hide an on-board join. The ruling's list states, for each connector, why it joins no on-board nets.

- [ ] **Step 1: Write the failing tests.** Each ruled constant exists, carries its ruling id, and that id exists as a heading in `decisions.md`.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Write the rulings and the constants.** Update the open-items rows they settle, citing the ruling. Leave every quantity row open.
- [ ] **Step 4: Verify,** then commit and push.

