### Task 1: Needs rules for every model kind and the footprints PCB boards use

**Files:**
- Modify: `tools/bom/needs.ts`, `tools/bom/footprints.ts`, `tools/bom/types.ts`, `tools/bom/fit.ts`,
  `tools/bom/needs-text.ts`, `tools/bom/ordering.ts` (only where a new kind or physical needs a case)
- Test: `tests/bom/needs.test.ts`, `tests/bom/footprints.test.ts`, `tests/bom/fit.test.ts`

**Interfaces:**
- Produces: `deriveNeeds` accepts every `ComponentKind`; `UNSUPPORTED_KINDS` is deleted. New `Physical` arms:
  `axial-diode` (`body: "DO-35" | "DO-41"`, `leadSpacingMm`), `radial-capacitor` (non-polarised radial; `maxDiameterMm`,
  `leadSpacingMm`), `socket-strip` (`rows`, `pins`, `pitchMm`), `pin-header` gains `rows`, `to220`, `to92` for any
  packaged kind, `test-loop`, and `module` (a footprint whose part is named only by the model's `part.mpn`: relay,
  DC-DC converter; matched on `specs.type`). `disc-capacitor` matches a `C_Disc_D<d>mm_W<w>mm_P<p>mm` name with any
  suffix (e.g. `_LaidDown`) in any library.
- Produces: `NO_PART_FOOTPRINTS` - a bare pad (`TestPoint_THTPad_*`) yields no line and is listed in `BOM.md` under
  "nothing to buy" with its designators.

- [ ] **Step 1: Failing tests.** In `tests/bom/needs.test.ts`: `diode, opamp, ic (TO-220, TO-92, relay, DC-DC), switch,
  inductor and photoresistor each derive a line`; a diode line carries `partType` and an `axial-diode` physical;
  `an opamp's line is matched on specs.type`; `a bare-pad test point yields no line and is reported as nothing to buy`;
  `an unknown footprint refuses naming the footprint and the known list`. Inductor: `henries` in the key, no current
  rating derived (stated in the rule's comment, as pots carry no wattage). Switch: `poles`/`throws` from the model.
  In `tests/bom/footprints.test.ts`: each new pattern parses the names in the inventory below and a near-miss refuses.
- [ ] **Step 2:** `bun test ./tests/bom/needs.test.ts ./tests/bom/footprints.test.ts` - FAIL on the new cases.
- [ ] **Step 3: Implement.** Footprint names to cover (the six stack boards' full inventory, read from their circuit
  modules): `Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal`, `Diode_THT:D_DO-41_SOD81_P10.16mm_Horizontal`,
  `Capacitor_THT:C_Radial_D8.0mm_H11.5mm_P3.50mm`, `h7_seed_stack:C_Disc_D12.0mm_W4.5mm_P7.50mm_LaidDown`,
  `Connector_PinSocket_2.54mm:PinSocket_{1x20,2x14,2x32}_P2.54mm_Vertical`,
  `Connector_PinHeader_2.54mm:PinHeader_{1x03,1x07,2x02}_P2.54mm_Vertical`,
  `TestPoint:TestPoint_Loop_D2.50mm_Drill1.0mm`, `TestPoint:TestPoint_THTPad_D2.0mm_Drill1.0mm`,
  `Package_TO_SOT_THT:TO-220-3_Horizontal_TabDown`, `Package_TO_SOT_THT:TO-92_Inline` (kind `ic`),
  `h7_platform:Relay_DPDT_Omron_G6K-2P-Y`, `Converter_DCDC:Converter_DCDC_RECOM_R-78E-0.5_THT`. A diode's rating
  rule: reverse voltage at least the board's highest rail (`requiredCapacitorVolts`' rail figure, unrounded), compared
  with a catalog `specs.volts`; record the rule in the needs comment. Add `Specs` fields only where a rule compares one,
  with its evidence key.
- [ ] **Step 4:** the same command - PASS; `bun run typecheck` clean; `bun run test` at baseline.
- [ ] **Step 5:** guards, commit, push.

