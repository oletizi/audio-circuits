Task 3 report

Status: DONE. Commit f75d21e1, pushed.

Implemented
- tools/bom/roles.ts: Role, ROLE_LIST, RoleRequirement, ROLES (spec section 2 values; audio-coupling = non-class-2 dielectrics, tolerance written 100 with the reason in `protects`).
- tools/bom/requirements.ts: Constraint, EnvelopeParameter, SimulationCheck, Envelope, PositionRequirement, Coupling, BoardRequirements, declaredRequirements, canonicalRequirementsJson (recursive key sort, array order kept), requirementLabel.
- tools/bom/requirements-review.ts: checkRequirementsReview (missing file, bad JSON, missing field, missing verdict, hash mismatch naming review file and both hashes).
- Tests: tests/bom/requirements.test.ts, tests/bom/requirements-review.test.ts.

TDD
- RED: `bun test tests/bom/requirements.test.ts tests/bom/requirements-review.test.ts` -> "Cannot find module '../../tools/bom/requirements.ts'", 0 pass, 2 fail.
- First GREEN run: 19 pass, 1 fail (my own test asserted no space char in canonical JSON, but string values contain spaces); fixed the assertion to check the exact key-sorted prefix.
- GREEN: `bun test tests/bom` -> 376 pass, 0 fail. `bun run typecheck` clean. Both freeze guards exit 0.

Self-review
- No any/as/ts-ignore; relative imports with .ts; files under 500 lines.
- The precision-reference capacitor object is shared with audio-precision (same reference), as the spec says "as audio-precision".
- Label formats chosen: `tol<=2%`, `dielectric=C0G|film` (allowed joined by `|`), `esr>=0.1,<=1`, `volts>=25`; constraints ordered by kind (tolerance, dielectric, esr, volts), declared order within a kind.

Concerns
- Brief says supply "no resistor bound (... written as 5)": I read it as resistorMaxTolerancePercent: 5. If "no bound" was meant, remove that field from supply.
- Brief gave only the tolerance label example; the dielectric/esr/volts label formats above are my choice. Later tasks that parse labels should rely on equality only.
- `isDielectric` in catalog.ts is not exported, so requirements.ts has its own copy; a later cleanup could export the one.
- Validation does not reject unknown extra keys on records; they are dropped when the validated object is rebuilt (so they do not affect the hash).
