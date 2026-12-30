Task 4 report: fit against a position's full requirement

Implemented (per the controller ruling, new path beside the old one)
- tools/bom/types.ts: `RequiredLine = BomLine & { componentIds; requirement }`. `BomLine` unchanged.
- tools/bom/line-input.ts: `LineInput.partlessKey` for resistor and capacitor inputs.
- tools/bom/needs.ts: `deriveRequiredNeeds(circuit, highestRailVolts, dissipation, requirements, where)`.
  Grouping is shared with `deriveNeeds` (`addToGroup`, `lineFrom`). Key: partless key for resistor/capacitor, then
  `[requirementLabel]`. Refusals: no role (resistor/capacitor), no envelope (other bought component), kind mismatch,
  position id not in circuit, coupling regulator/capacitor not in circuit or lacking envelope/role, dielectric or esr
  constraint on a resistor. Each names the component, bomRequirements, the module (`where`) and the vocabulary.
  `deriveNeeds` unchanged in behaviour.
- tools/bom/fit.ts: `misfits` body split into `collectMisfits`; exported `misfitsExceptType`. `misfits` behaves as before
  (all existing tests pass unmodified).
- tools/bom/requirement-fit.ts: `requirementMisfits` (role: dielectric, tolerance, ESR, volts; envelope tier 1 and tier 2,
  audio-path check and simulation record via `exists`) and `requiredMisfits` (role lines: `misfits` plus requirement;
  envelope lines: kind check, `misfitsExceptType`, plus envelope check).
- Misfit fields: `dielectric`, `tolerancePercent`, `esrOhms`, `volts`, `param:<name>`, `checks.<type>`; unstated is "unstated".

TDD
- RED: `bun test tests/bom/requirement-fit.test.ts tests/bom/needs.test.ts` gave "Cannot find module
  '../../tools/bom/requirement-fit.ts'", 0 pass, 2 fail.
- GREEN: `bun test tests/bom` gave 391 pass, 0 fail, 28 files. `bun run typecheck` clean.
- Both freeze guards exit 0.

Files changed
- tools/bom/types.ts, line-input.ts, needs.ts, fit.ts; new tools/bom/requirement-fit.ts
- new tests/bom/requirement-fit.test.ts, tests/bom/required-needs.test.ts (the needs cases went into a new file because
  needs.test.ts would have exceeded 500 lines)

Self-review and concerns
- Spec test names are covered: 5 % C0G at the divider, X7R at audio-coupling, unstated dielectric, tier 2 op-amp,
  audio-path tier 2 needs a check, two 100 nF capacitors with supply and control give two lines.
- ESR `minOhms` is compared against `specs.esrOhms`, which Task 1 defines as a datasheet maximum. A datasheet maximum
  does not guarantee a minimum; the comparison is the literal reading and Task 11 or the spec may want to revisit it.
- A requirement on a component whose footprint is on NO_PART_FOOTPRINTS is not refused (only unknown ids are).
- Resistor lines ignore a `volts` constraint in `requirementMisfits` beyond the existing `minVolts` (resistors carry none).

Fix report (review rulings)
1. Merge: deriveRequiredNeeds refuses when a key's requirement differs (requirementIdentity: canonical JSON without why and source), naming both ids. Test: "two same-named envelopes with different bounds ..." (also checks a reworded why still merges).
2. New PositionRequirement kind "footprint" (parser, requirementLabel "footprint", requirementIdentity). Declarable only on non-passive pin-header/socket-strip positions, refused elsewhere and on panel pots; panel pot header lines take it automatically. requiredMisfits runs value, rating and physical checks only. Tests: requirements.test.ts "labels a footprint position ...", required-needs.test.ts panel pot and refusal tests, requirement-fit.test.ts footprint line test.
3. volts (with esr, dielectric) constraint on a resistor refused; test "a volts, esr or dielectric constraint on a resistor is refused".
4. Empty dielectric intersection refused with "no dielectric satisfies role <role> and constraint <list>"; test added.
5. Tests added: resistor role path (1 % vs 5 %), esr minOhms, equals parameter.
Verification: `bun test tests/bom` gave 401 pass, 0 fail; `bun run typecheck` clean; both freeze guards exit 0.
