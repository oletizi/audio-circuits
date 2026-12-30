### Task 2: Operating conditions beside the circuit, and per-part bounds

**Files:**
- Modify: `tools/perfboard/declaration.ts` (optional `bomConditions` path), `tools/bom/run.ts`,
  `tools/bom/rail-bound.ts`, `tools/bom/conditions.ts`
- Test: `tests/bom/rail-bound.test.ts`, `tests/bom/conditions.test.ts`, `tests/bom/run.test.ts`,
  `tests/perfboard/declaration.test.ts`

**Interfaces:**
- Produces: `DeclarationCommon.bomConditionsPath?: string` (from `"bomConditions"` in `perfboard.json`, resolved from
  `dir`). When present, `bomConditions` is read from that module instead of the circuit module; absent, behaviour is
  unchanged.
- Produces: `RailBoundPower.bounds?: Readonly<Record<string, PartBound>>`, keyed by component id, with
  `type PartBound = { readonly volts: number; readonly basis: string } | { readonly amps: number; readonly basis: string }`.
  A resistor with a bound is rated `V^2/R` (volts) or `I^2 R` (amps) instead of the whole rail; a 0 ohm resistor needs
  an `amps` bound. A potentiometer is accepted only with a bound, rated over its end-to-end resistance (`volts`) or
  `I^2 R` (`amps`, required when its wiper is tied to an end).
- Consumes: `railBoundResistorWatts(network, railBound, where)` keeps its signature.

- [ ] **Step 1: Failing tests:** `a bomConditions path in perfboard.json is read instead of the circuit module`;
  `a resistor whose V^2/R over the rail exceeds ratedWatts and has no bound refuses, naming it and the basis`;
  `a volts bound rates V^2/R`; `an amps bound rates I^2 R`; `a 0 ohm resistor without an amps bound refuses`;
  `a bound whose result exceeds ratedWatts refuses`, `a bound on an id the circuit lacks refuses`,
  `a potentiometer with no bound still refuses`, `a rheostat-wired pot with a volts bound refuses`.
- [ ] **Step 2:** `bun test ./tests/bom/rail-bound.test.ts ./tests/bom/conditions.test.ts ./tests/bom/run.test.ts ./tests/perfboard/declaration.test.ts` - FAIL.
- [ ] **Step 3:** implement; every refusal names the part, the figure and the basis it contradicts.
- [ ] **Step 4:** the same command - PASS; typecheck; unit tier at baseline.
- [ ] **Step 5:** guards, commit, push.

