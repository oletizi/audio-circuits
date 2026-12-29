# Task 4 report: DONE_WITH_CONCERNS (commit b2fcb2c5)

## History

First pass stopped: `| RV5, RV6 | 100K linear, wired as dividers |` is 2 designators against 2 comma-items, so the count rule paired RV6 with "wired as dividers". The model comparison caught it. The coordinator ruled the tie-break belongs to the model: `parsePartsTable(source, path, isConsistent)` with an injected predicate. That is a deviation from the brief's two-argument signature, recorded by the coordinator.

## Parser (tools/bench-packet/parts-tables.ts)

Column 1 designators, column 2 values, later columns ignored. A `| Designator |` header scopes it to that table; no header means bare rows (fixture form). Grouped rows:
- single designator, or one comma-item: the cell verbatim (no predicate call).
- else candidates are positional (only when counts tie) and shared (cell verbatim); a candidate stands when every pairing is consistent. None stands: refuse naming `path:line`. Both stand: refuse naming the line.
The parser holds no kind knowledge and no longer imports `parseValue`.

## Comparison rules and the predicate

The predicate IS the comparison: `consistentWith` runs the same `RULES` that assert the table, so there is one definition of consistent. One rule per kind; per-rule counts asserted; totals equal the model component counts; uncovered kind refuses by name.

| Rule | Kinds | LFO | Drive |
| --- | --- | --- | --- |
| passive-value | resistor, capacitor | 14 | 11 |
| pot-ohms-and-taper | potentiometer | 4 | 3 |
| switch-poles-and-throws | switch | 2 | 0 |
| part-identity | ic, opamp, bjt, diode | 1 | 5 |

Changes forced by the predicate: passive-value no longer throws on an unparseable head (it reports), and it rejects a cell whose tail after the first comma is itself a component value ("10K, 22K" is two values, not a qualifier; "2.2u, non-polarized" still passes). Pot rule uses a non-throwing parse.

Not compared (named in `NOT_COMPARED`): pot wiring phrase (rheostat/divider), C11 "non-polarized". The model has no counterpart for either.

## Fixtures

All brief fixtures, plus the RV5/RV6 row against the drive model (shared). Refusals: `R1, R2, R3 | 10K, 22K` (no reading stands) and the both-stand case. I could NOT build the both-stand case from the real model: its rules accept a shared cell only when it is one value, so no real row is accepted both ways. That test uses a synthetic predicate (`() => true`) with `R1, R2 | 10K, 22K`, and says so in a comment; it exercises the parser branch only.

## part-identity: prefix tightened

The table says `TLC2272`; the model MPN is `TLC2272ACP`. The relation is now equal, or the table text ends in a digit and the MPN's remainder is 1-4 capital letters (grade/package suffix). Rejected and tested: `TLC2`, `T`, `TLC227`, `TLC2272ACPX5`. Still accepted by design: a different grade/package of the same family (`TLC2272AIP`), since the table names the family and the printed list does not pin the suffix. Reviewer: that is the residual looseness.

## Verification (verbatim captures from the final run)

`bun run typecheck`: clean (`$ tsc --noEmit`, no errors).
`bun test tests/circuits/bench-parts-tables.test.ts`: `26 pass`, `0 fail`, `41 expect() calls`.

TDD RED (first pass, parser moved aside): `error: Cannot find module '../../tools/bench-packet/parts-tables.ts'`, 0 pass 1 fail 1 error.

On-disk controls (docs/cmos-chaos-lfo/BENCH.md mutated, run, reverted with `git checkout --`; working tree clean afterwards):
1. `| R5 | 10K |` to `12K`: `cmos-chaos-lfo: every table value equals the model's` fails with `"R5 [passive-value]: table says 12K (12000), model holds 10000"`.
2. Delete the `R1, R2, R3` row: `cmos-chaos-lfo: every DESIGNATORS entry appears in the table` fails with `onModelAndNotInTable: [ "R1", "R2", "R3" ]`.
In-memory controls (pot taper, part name, doctored switch row) also pass; a doctored switch row `SPDT, SPDT` is now refused at parse, naming BENCH.md:27.

## Fix round 1

- Finding 1: `NOT_COMPARED` is now a list of entries (pot wiring phrase on RV1; capacitor qualifier on C11) that drives `not compared: $what`. Per entry: the committed cell and a different-tail cell both pass, and a different-head cell fails. Mutations, each reverted from a saved copy: (a) the capacitor rule made to compare the tail against "non-polarized" fails `not compared: capacitor qualifier after the value`; (b) the pot rule made to compare the wiring phrase fails `not compared: pot wiring phrase`. Each showed 29 pass, 1 fail; restored run is 30 pass, 0 fail. Both entries have a mechanism; none skipped.
- Finding 3 (superseded by round 2): the round-1 mechanism, a predicate throw, was reached only if `every()` got to the unknown designator, so an inconsistent earlier designator shadowed it.

## Fix round 2

The third parameter of `parsePartsTable` is now a `PartsModel { hasDesignator, isConsistent }`. Every designator of a grouped row is resolved with `hasDesignator` before any value is judged, and an unknown one refuses on its own terms with the line. The throw inside `consistentWith` remains as a backstop. New test: `| R1, R99 | 22K, 33K |` (R1 inconsistent, R99 unknown) must refuse as "R99 is on no model component".
RED, before the parser change, verbatim: `error: expect(received).toThrow(expected)` / `(fail) an unknown designator behind an inconsistent one is still refused as unknown` / ` 30 pass` / ` 1 fail`.
GREEN, after: typecheck clean; `31 pass`, `0 fail`, `55 expect() calls`.
- Finding 4: tested in both directions: `C11 2.2u, non-polarized` accepted; `R5 10K, 22K` rejected; `10K, 5` pinned as rejected (a bare-number tail parses as a value), considered and not handled.
- Finding 2: no `as` casts left, no `!`, circuits selected by name; the connector control is a typed spread. CORRECTION (round 2): the type predicates `isResistor`, `isCapacitor`, `isPotentiometer` and `isSwitch` are defined LOCALLY in the test file, not taken from `lib/model/types.ts`, which exports only the `*Component` interfaces and no guards. Their return types are trusted by the compiler, not checked; each body tests `c.kind` and each rule throws via `wrongKind` if handed the wrong kind. My read: real guards in `lib/model/types.ts` (one per kind view, next to the interfaces, as `control-state.ts` already keeps private ones) would be better than local copies, but that is production surface, so I did not move them.
- Confirmed by an assertion in the test, not inferred: `control_opamp` has mpn exactly `TLC2272ACP` and footprint exactly `Package_DIP:DIP-8_W7.62mm`.
- Counts left as they were. Final run: typecheck clean; `30 pass`, `0 fail`, `54 expect() calls`.

## Fix round 3

`componentsByDesignator(c)` is the one lookup; `hasDesignator`, `isConsistent` and `compareTableToModel` all resolve through it. A test builds a circuit whose DESIGNATORS holds `ghost_part: "R99"` with no such component: `hasDesignator` is false, `isConsistent` throws "R99 is on no model component of cmos-chaos-lfo", and the parser refuses the row naming the line. Mutation, restored from a saved copy: putting the old `Object.values(c.designators).includes` lookup back into `hasDesignator` fails that test (`32 pass`, `1 fail`, `(fail) a DESIGNATORS entry with no component is unknown to both halves of the model`). The plural/singular refusal wording is pinned by a new test. Final: typecheck clean; `33 pass`, `0 fail`, `60 expect() calls`.

## Files

tools/bench-packet/parts-tables.ts, tests/circuits/bench-parts-tables.test.ts. No BENCH.md changed.

## Concerns

- Prefix looseness above.
- Both-stand branch is covered only with a synthetic predicate.
- Pot wiring phrase and C11 qualifier are unverified against the model.
