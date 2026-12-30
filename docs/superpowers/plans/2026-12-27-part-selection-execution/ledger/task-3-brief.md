### Task 3: Requirements: roles, constraints, envelopes, couplings, and their review record

**Files:**
- Create: `tools/bom/roles.ts`, `tools/bom/requirements.ts`, `tools/bom/requirements-review.ts`
- Test: `tests/bom/requirements.test.ts`, `tests/bom/requirements-review.test.ts`

**Interfaces:**
- Consumes: `Dielectric` (Task 1).
- Produces, in `tools/bom/roles.ts`:
  - `type Role = "audio-precision" | "audio-coupling" | "supply" | "control" | "precision-reference"`; `ROLE_LIST`.
  - `interface RoleRequirement { readonly capacitor: { readonly dielectrics: readonly Dielectric[]; readonly maxTolerancePercent: number }; readonly resistorMaxTolerancePercent?: number; readonly protects: string }`
  - `ROLES: Readonly<Record<Role, RoleRequirement>>`, with values from the spec's §2 table:
    - audio-precision: `["C0G", "film"]` at 5, resistors 1.
    - audio-coupling: every non-class-2 dielectric, with no capacitor tolerance bound (write it as 100 and say why in
      `protects`); resistors 5.
    - supply: every dielectric at 20; no resistor bound (the table's "n/a or <= 5 %" is written as 5).
    - control: every dielectric at 20; resistors 5.
    - precision-reference: capacitors as audio-precision; resistors 1.
- Produces, in `tools/bom/requirements.ts`:
  - `type Constraint`, one of:
    - `{ kind: "tolerance"; maxPercent: number; source: string }`
    - `{ kind: "dielectric"; allowed: readonly Dielectric[]; source: string }`
    - `{ kind: "esr"; minOhms?: number; maxOhms?: number; source: string }`
    - `{ kind: "volts"; min: number; source: string }`
    
    Any other kind is refused, naming the vocabulary. Effective capacitance under bias is left out until a position
    needs it, and the refusal says that adding it is a deliberate edit with a test.
  - `interface EnvelopeParameter { readonly name: string; readonly unit: string; readonly min?: number; readonly max?: number; readonly equals?: string; readonly source: string }`.
    It states exactly one of `equals` or at least one of `min`/`max`.
  - `type SimulationCheck = { readonly kind: "simulation"; readonly record: string } | { readonly kind: "no-model"; readonly why: string }`
  - `interface Envelope { readonly named: string; readonly parameters: readonly EnvelopeParameter[]; readonly audioPath: boolean; readonly checks: Readonly<Record<string, SimulationCheck>> }`.
    No parameters means tier 1 only: the named device from any maker.
  - `type PositionRequirement = { readonly kind: "role"; readonly role: Role; readonly constraints: readonly Constraint[]; readonly why: string } | { readonly kind: "envelope"; readonly envelope: Envelope; readonly why: string }`
  - `interface Coupling { readonly kind: "output-capacitor-stability"; readonly regulator: string; readonly capacitor: string; readonly source: string }`
    (component ids). The regulator's catalog entry supplies the parameters `cout-min-farads`, `cout-esr-min-ohms` and
    `cout-esr-max-ohms`.
  - `interface BoardRequirements { readonly positions: Readonly<Record<string, PositionRequirement>>; readonly couplings: readonly Coupling[]; readonly operating: { readonly ambientC: { readonly min: number; readonly max: number }; readonly statement: string } }`
    (spec §1).
  - `declaredRequirements(module: Readonly<Record<string, unknown>>, where: string): Promise<BoardRequirements>` reads
    the `bomRequirements` export, mirroring `declaredBomConditions`.
  - `canonicalRequirementsJson(requirements: BoardRequirements): string`: sorted keys, no whitespace.
  - `requirementLabel(requirement: PositionRequirement): string`, deterministic. For a role it is the role followed by
    each constraint in kind order, e.g. `audio-precision tol<=2% dielectric=C0G`. For an envelope it is
    `envelope:<named>`, followed by `+alt` when it has parameters.
- Produces, in `tools/bom/requirements-review.ts`:
  - The review record lives at `boards/<board>/requirements-review.json` and holds
    `{ "sha256": string, "reviewer": string, "commit": string, "verdict": string /* repo-relative path */ }`.
  - `checkRequirementsReview(requirements: BoardRequirements, reviewFile: string, fs: { exists(path: string): boolean; readText(path: string): string }): void`
    throws when the file is missing, malformed, its verdict file is missing, or its sha256 differs from
    sha256(`canonicalRequirementsJson`). The message names the board's review file and both hashes.

- [ ] **Step 1: Write the failing tests.**
  - "ROLES carries the spec table": assert each role's values exactly as listed above.
  - "refuses a constraint without a source".
  - "refuses an envelope parameter with neither bound nor equals".
  - "requirementLabel separates the same role with different constraints":
    `audio-precision` with no constraints is not equal to `audio-precision` plus `{tolerance 2}`.
  - "canonical JSON ignores key order".
  - Review Focus 1, "checkRequirementsReview refuses requirements edited after review": the review sha is computed for
    `{c1: supply}` and the requirements are `{c1: control}`; the call throws a message containing both hashes.
- [ ] **Step 2: Run them.** Expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `bun test tests/bom` **and** `bun run typecheck`. Expect PASS.
- [ ] **Step 5: Commit.**

