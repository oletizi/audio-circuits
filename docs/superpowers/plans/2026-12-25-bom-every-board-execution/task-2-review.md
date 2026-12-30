Task 2 review: operating conditions beside the circuit, and per-part bounds
Range: fc6b434b..16b5ed15 (one commit). Reviewed from the diff, with focused reads named below.

SPEC COMPLIANCE: ✅

- All nine tests the brief names exist, with matching names, and each asserts the behaviour named:
  bomConditions path read instead of the circuit module (run.test.ts, asserts the import path AND that the
  description from the beside-module reaches the output); unbounded resistor under a rail it cannot survive
  refuses naming part, threshold, basis and the bounds path; volts bound V^2/R (0.09 W on 100 ohms, plus the
  unbounded part still rated over the rail); amps bound I^2 R; 0 ohm without amps refuses (both no-bound and
  volts-bound cases, and the amps case passes at 0 W); bound above ratedWatts refuses (0.25 W doubled to 0.5 W,
  both bases quoted); ghost id refuses; pot with no bound refuses; rheostat pot with volts bound refuses (and
  the amps case passes at I^2 R). Extra tests: non-resistor bound, divider pot, conditions validation (both /
  neither / no basis / zero), declaration path resolution and field validation.
- Interfaces match: `DeclarationCommon.bomConditionsPath?: string` resolved from `dir`;
  `PartBound` union exactly as specified; `RailBoundPower.bounds?: Readonly<Record<string, PartBound>>`;
  `railBoundResistorWatts(network, railBound, where)` signature kept.
- Controller notes: rheostat detected from pin nets (package pins merged) - yes, but see Important 1 for a
  wiring it misses; bounded resistor figure compared against ratedWatts via `requiredResistorWatts` and returned
  in the map - yes; conditions module loaded through the same `importDeclaredModule` as the circuit, refusals
  name its path, absent means the circuit module - yes.
- The added refusal (declared module AND circuit export) is consistent with conditions.ts's existing "two bases
  for one fact" reasoning and is tested; acceptable. Whether any frozen stack circuit module exports
  bomConditions is unchecked by the implementer (their concern 1) - it only matters once a stack board declares
  the field, and would refuse loudly rather than pass silently.

POWER ARITHMETIC (checked)

- Doubling rule: bounded figures go through `requiredResistorWatts` (doubles, floors at 1/4 W) and must be
  <= ratedWatts; unbounded go through `railBoundMinimumOhms` as before. The two are consistent with the Decisions
  table. The returned map carries the undoubled dissipation, which deriveNeeds doubles - no double-doubling.
- Units: V^2/R and I^2 R correct in both resistor and pot paths.
- 0 ohm: refused without an amps bound; amps gives 0 W, which the 1/4 W floor turns into a 1/4 W need. Correct.
  An unbounded 0 ohm resistor is caught by the 0-ohm guard before the threshold check, so no division by zero.
- Ghost id and non-resistor/non-pot bound: both refuse before any figure is computed.
- Resistor with no checked figure: none found. Every resistor either takes the rail threshold, refuses, or takes a
  bound whose result is checked. A bound can only lower a figure with a stated basis, which is the design.
- Vacuity: no test passes vacuously; each refusal test pins distinctive text, and the positive tests pin numbers.

FINDINGS

Critical: none.

Important

1. tools/bom/rail-bound.ts:221 (`isRheostatWired`) - a two-terminal rheostat is not detected. The test is "the
   wiper's net equals another terminal's net". The other common rheostat wiring leaves the unused end
   no-connect (`NC` is a first-class `Connection` in lib/model/types.ts:37-41; `netOf` returns undefined for it,
   so it never matches). A pot wired ccw=X, wiper=Y, cw=NC therefore takes a `volts` bound and is rated
   V^2 / end-to-end ohms, while the resistance actually between its two connected terminals reaches 0 ohms - the
   exact unbounded case the rule exists to refuse. Checked by reading `netOf` and the `Connection` union. This is
   Review Focus 2's failure in pot form: a part passing because the bound looks tighter than it is. Fix: treat a
   unit as rheostat-wired when the wiper is on a net and either end is NC (or, equivalently, require both ends on
   distinct nets, neither equal to the wiper, for a volts bound), with a test using `NC` on one end.

Minor

2. tools/bom/rail-bound.ts:230 (`boundedPotWatts`) - a pot's bounded figure is checked against the RESISTOR
   claim (`ratedWatts`, "the power rating claimed for every resistor on the board"), and per the implementer's
   concern 2 the pot line carries no minimum wattage (tools/bom/needs.ts:101 builds `potentiometerInput(component)`
   without the dissipation map). So a pot passing at, say, 0.1 W doubled to 0.2 W against a 1/4 W claim imposes no
   requirement on the chosen part, and many trimmers are rated below 0.25 W. The check is real but compares to a
   claim that is not about pots, and nothing downstream carries the figure. Not a regression (pots previously
   refused outright, and the simulated arm never carried pot wattage either), but it should be recorded beside
   the code as what is not delivered, rather than left only in a gitignored report.
3. Spec-level, not an implementation defect: the brief's "volts bound rates a divider-wired pot over its
   end-to-end resistance" assumes the wiper carries negligible current. A wiper into a low-impedance node
   (driven output, small resistor to a rail) makes a wiper-to-end section carry far more than V^2/R_total, and no
   net-identity test can see that. Worth one sentence in the module doc (the `basis` must claim a lightly loaded
   wiper), since the doc currently states the end-to-end figure holds "whatever the wiper does".
4. No test covers a pot bound whose figure exceeds ratedWatts (the resistor path has one). One assertion would pin
   that `assertBoundedFigureFits` is wired into the pot path.
5. tools/bom/conditions.ts:173 - a bound record's unknown keys are accepted silently (`{ volts: 3, amp: 1,
   basis }` validates as a volts bound). A typo alongside a valid figure is harmless in arithmetic but is the
   quiet acceptance the project prefers to refuse. Low priority.
6. tools/bom/run.ts:161 - rail-bound refusals now name the conditions module even when the fault is in the
   circuit (a supply on a port the circuit lacks, a resistor too small). The circuit is named inside most messages
   by component id, so this is tolerable, but naming both paths would be clearer.

Constraints: no `any`, no `as` (beyond `as const` in tests), relative .ts imports, nothing in tools/ names a
circuit, board or library; all files under 500 lines (rail-bound.ts 297, run.ts 230, conditions.ts 290).

⚠️ Cannot verify from diff
- The implementer's unit-tier counts and the claim that the two committed rail-bound boards still pass; not
  re-run, per instructions.
- Whether any frozen h7-seed-stack circuit module exports `bomConditions` (would trip the added refusal once
  that board declares the field).

VERDICT: Changes requested - for Important 1 (two-terminal rheostat passes a volts bound). Minor 2 should at
least be recorded beside the code in the same fix round.
