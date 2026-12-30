Task 2 report: operating conditions beside the circuit, and per-part bounds

Status: DONE_WITH_CONCERNS (the concerns are small judgement calls, listed at the end)
Commit: 16b5ed15 on feature/digital-pedal-platform, pushed.

WHAT WAS BUILT

1. tools/perfboard/declaration.ts
   - `DeclarationCommon.bomConditionsPath?: string`, read from the optional
     `"bomConditions"` field of perfboard.json and resolved from `dir`. Absent means
     undefined, so the circuit module holds the conditions as before. An empty or
     non-string value refuses with the same messages as the other optional fields.

2. tools/perfboard/load.ts
   - The import body moved into `importDeclaredModule(file, what, declaration)`.
     `importCircuitModule` now calls it, so the circuit and the bomConditions module
     are imported the same way. The refusal text is unchanged for the circuit
     ("could not import the circuit at ...").

3. tools/bom/run.ts
   - `boardConditions(declaration, circuitModule, deps)`: with no path, it calls
     `declaredBomConditions(circuitModule, circuitPath)` as before. With a path, it
     imports that module (new injectable dep `importConditionsModule`, which defaults
     to `importDeclaredModule`) and validates it with `where` set to that module's
     path, so every refusal names it.
   - Added (my call, not in the brief): if the declaration names a module AND the
     circuit module also exports `bomConditions`, it refuses. Two places for one fact
     is the same reasoning conditions.ts already uses to refuse environment plus
     railBound together.
   - The rail-bound `where` is the conditions module path when there is one.

4. tools/bom/conditions.ts
   - `validateRailBound` accepts optional `bounds`. Each entry needs exactly one of
     `volts` or `amps` (finite and above zero) plus a non-empty `basis`. It refuses
     both, neither, no basis, or a figure of zero or below, naming
     `railBound.bounds["<id>"]`.

5. tools/bom/rail-bound.ts
   - `PartBound` and `RailBoundPower.bounds?` exactly as the brief specifies.
   - `railBoundResistorWatts` keeps its signature. It now:
     - refuses a bound on an id the circuit lacks, or on a part that is neither a
       resistor nor a potentiometer;
     - unbounded resistor: whole rail, threshold check as before. The refusal now
       also names `bomConditions().railBound.bounds["<id>"]` as one way to settle it;
     - a 0 ohm resistor with no bound, or with a volts bound, refuses and asks for an
       `amps` bound;
     - bounded resistor: V^2/R or I^2 R. `requiredResistorWatts(figure)` must be at
       most ratedWatts, or it refuses naming the part, the figure, the doubled
       rating, the bound's basis and the rail claim's basis. The bounded figure is
       what goes in the map, so deriveNeeds' minWatts follows from it;
     - potentiometer: refuses with no bound. A volts bound gives V^2 / end-to-end
       ohms. A volts bound on a rheostat-wired pot refuses: in some unit the wiper's
       net equals another terminal's net, read from the pin nets with package pins
       merged in. An amps bound gives I^2 R end to end. The pot's figure is checked
       against ratedWatts and also added to the map. deriveNeeds ignores it, because
       pot lines carry no minWatts.
   - The module doc now says how bounds and pots are handled. The warning that this
     must not become an escape from simulation is kept.

TDD EVIDENCE

RED: `bun test ./tests/bom/rail-bound.test.ts ./tests/bom/conditions.test.ts ./tests/bom/run.test.ts ./tests/perfboard/declaration.test.ts`
  62 pass, 18 fail. The failures:
  - rail-bound (10):
    - a resistor whose V^2/R over the rail exceeds ratedWatts and has no bound refuses, naming it and the basis
    - a volts bound rates V^2/R
    - an amps bound rates I^2 R
    - a 0 ohm resistor without an amps bound refuses
    - a bound whose result exceeds ratedWatts refuses
    - a bound on an id the circuit lacks refuses
    - a bound on a part that is neither a resistor nor a potentiometer refuses
    - a potentiometer with no bound still refuses
    - a divider-wired pot with a volts bound is rated over its end-to-end resistance
    - a rheostat-wired pot with a volts bound refuses
  - conditions (3):
    - declaredBomConditions accepts per-part bounds on the rail-bound arm, volts or amps
    - a bound declaring both volts and amps, or neither, is refused, naming the part
    - a bound with no basis, or a non-positive figure, is refused
  - run (3):
    - a bomConditions path in perfboard.json is read instead of the circuit module
    - a bomConditions module with no export refuses, naming that module rather than the circuit
    - conditions in both the circuit module and a declared bomConditions module refuse: two sources for one fact
  - declaration (2):
    - a bomConditions path in perfboard.json resolves against the declaration's own directory
    - a bomConditions field that is empty or not a string refuses, naming the field
  Each failed for the expected reason: the old whole-rail refusal, the old blanket
  pot refusal, "no bomConditions export" from the circuit module, or the path being
  undefined. One test-fixture error (an LED net with no port) was fixed before the
  RED run recorded here.

GREEN: same command. 80 pass, 0 fail, 152 expect() calls, 4 files.
`bun run typecheck` (tsc --noEmit): clean.

Committed users of the rail-bound arm: `checkBoardBom` on boards/pt2399-core and
boards/transistor-preamp-staged both return `{ applies: true, ok: true, report: "" }`.

UNIT TIER (`bun run test`)
  Run 1: 4596 pass, 6 skip, 4 fail. The fourth failure was `cuts resolves its binary
  against the top-level repoRoot option` (tests/cli/perfboard-binary-verbs.test.ts,
  3058 ms, no assertion output). It passes in isolation (24 pass).
  Run 2: 4597 pass, 6 skip, 3 fail. The three failures are the known ones: print-pdf,
  bench-isolation, and h7-seed-stack-controls round-trip (G356). 4597 is the baseline
  4578 plus the 19 new tests.

FREEZE GUARDS: both exited 0 before the commit.

FILES CHANGED
  tools/perfboard/declaration.ts, tools/perfboard/load.ts, tools/bom/run.ts,
  tools/bom/rail-bound.ts, tools/bom/conditions.ts,
  tests/bom/rail-bound.test.ts, tests/bom/conditions.test.ts, tests/bom/run.test.ts,
  tests/perfboard/declaration.test.ts. All are under 500 lines.

CONCERNS / JUDGEMENT CALLS
  1. I added a refusal the brief did not name: a module path declared while the
     circuit also exports bomConditions. If a later task wants the stack's frozen
     circuit modules to keep an export AND use the beside-the-circuit module, this
     will refuse. I believe none of the stack modules export one; I did not check
     each one.
  2. A pot's bounded figure is checked against ratedWatts, but its BOM line carries
     no minimum wattage, because potentiometerInput takes no dissipation. A pot that
     passes the check therefore puts no wattage requirement on the part chosen for it.
  3. A volts bound larger than the rail is accepted. It is looser than the rail and
     never wrongly passes a part the whole-rail rule would refuse, except for a pot,
     where the rail alone gives no bound at all. A dual-gang pot gets one bound and
     one rheostat test across all its units.
  4. The intermittent `cuts resolves its binary` timeout appeared in one of two
     unit-tier runs. It looks like load-sensitive timing and is unrelated to this
     change.

FIX ROUND 1 (review Important 1: a two-terminal rheostat with an end on NC)

Commit: 890a3de4, on top of 16b5ed15, pushed.

Change: in tools/bom/rail-bound.ts, `isRheostatWired` is replaced by
`rheostatWiring(component)`, which returns the reason or undefined. A pot counts as
rheostat-wired when, in any unit (package pins merged in), either:
- an end pin is not connected (the model's NC, or the pin missing from the unit).
  The end pins are the kind vocabulary minus the wiper, `unitPins("potentiometer")`,
  so for this kind they are ccw and cw; or
- the wiper is on the same net as another terminal (this case was already covered).

Either way, a volts bound refuses. The refusal says which pin is open or which
terminal the wiper is tied to, and asks for an `amps` bound. The module doc says the
same.

Tests added to tests/bom/rail-bound.test.ts:
- "a two-terminal rheostat, one end no-connect, with a volts bound refuses". It covers
  cw on NC, cw left off the unit, and an amps bound on the NC pot, which is accepted
  and rated I^2 R.
- "a pot with all three pins on distinct nets still takes a volts bound".

RED: `bun test ./tests/bom/rail-bound.test.ts` gave 22 pass, 1 fail. The failure was
the NC test: the volts bound was accepted.
GREEN: the same command gave 23 pass, 0 fail. `bun run typecheck` was clean.
Unit tier (`bun run test`): 4599 pass, 6 skip, 3 fail. The 3 failures are the known
ones: print-pdf, bench-isolation and the controls round-trip.
`checkBoardBom` on pt2399-core and on transistor-preamp-staged still returns ok.
Both freeze guards exited 0.

Note: a pot whose ends use names outside the kind vocabulary, such as the old test
fixture's a/b, now counts as rheostat-wired, because ccw and cw read as absent. Such
a pot only takes an amps bound. It cannot be wrongly accepted.
