### Task 4: Fit against a position's full requirement

**Files:**
- Create: `tools/bom/requirement-fit.ts`
- Modify: `tools/bom/types.ts` (`BomLine.componentIds`, `BomLine.requirement`), `tools/bom/line-input.ts`,
  `tools/bom/needs.ts`
- Test: `tests/bom/requirement-fit.test.ts`, `tests/bom/needs.test.ts`

**Interfaces:**
- Consumes: Tasks 1 and 3.
- Produces:
  - `BomLine.componentIds: readonly string[]` (sorted) and `BomLine.requirement: PositionRequirement`.
  - `deriveNeeds(circuit, highestRailVolts, dissipation, requirements: BoardRequirements)` gains the fourth parameter.
    It refuses:
    - a resistor or capacitor with no role;
    - any other bought component (not on `NO_PART_FOOTPRINTS`) with no envelope;
    - a position whose requirement kind does not match its component kind;
    - a requirement keyed by a component id the circuit does not have.
    
    Each refusal names the component, `bomRequirements` in the module it read, and the vocabulary.
  - The line key is the existing `lineKey` with two changes: for a resistor or capacitor the circuit's part number is
    dropped; then `[<requirementLabel>]` is appended. Positions with different labels are different lines.
  - `requirementMisfits(line: BomLine, entry: CatalogEntry, exists: (repoPath: string) => boolean): readonly Misfit[]`
    (`exists` checks a simulation record):
    - Role: dielectric against the role list intersected with any `dielectric` constraint; tolerance against the
      smallest of the role's figure and any `tolerance` constraint; ESR against any `esr` constraint; volts against any
      `volts` constraint.
    - An unstated `dielectric`, `tolerancePercent` or, where constrained, `esrOhms` is a misfit with found `"unstated"`.
    - Envelope, tier 1: `specs.type === envelope.named`.
    - Envelope, tier 2: every parameter is present in `entry.parameters` and meets its bound or `equals`. If
      `audioPath` is set and the type differs from `named`, `checks[type]` must exist, and when its kind is
      `simulation`, its `record` file must exist.
  - `misfits` (`tools/bom/fit.ts`) calls `requirementMisfits` in place of the type check for enveloped lines. Its
    `substitution` parameter is removed in Task 11, not here.

- [ ] **Step 1: Write the failing tests.**
  - "a 5 % C0G is refused at the compensated divider" (spec controls): line
    `audio-precision` + `{tolerance, maxPercent: 2, source: "analog.md:171 (section 6.4)"}`, 110 pF, and an entry with
    C0G at 5 % gives `[{ field: "tolerancePercent", needed: "<= 2", found: "5" }]`. The same entry fits a plain
    `audio-precision` line.
  - "an X7R is refused at audio-coupling".
  - "an unstated dielectric is a misfit".
  - "tier 2 op-amp": the envelope names TLC2272 with
    `{name: "supply-min-volts", unit: "V", max: 4.5, source: "..."}`; an entry of type `MCP6002` with
    `parameters["supply-min-volts"] = 1.8` fits, and one stating nothing is refused, naming the parameter.
  - "audio-path tier 2 needs a check": the same entry with `audioPath: true` and no `checks.MCP6002` is refused.
  - `needs.test.ts`: Review Focus 5, two 100 nF capacitors on one footprint with roles `supply` and `control` yield two
    lines. A capacitor with no role refuses with the message above.
- [ ] **Step 2: Run them.** Expect FAIL.
- [ ] **Step 3: Implement.** Existing `needs` and `fit` tests are updated to pass requirements; their fixtures gain a
  `bomRequirements`.
- [ ] **Step 4: Run** `bun test tests/bom` **and** `bun run typecheck`. Expect PASS. Real-board runs are not part of
  `tests/bom`. If one is, the controller rules on it.
- [ ] **Step 5: Commit.**

