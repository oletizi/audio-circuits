# Part Selection Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The parts-list tool chooses every bought part from every catalog part suitable for its position, on what the
order would actually cost, from parts the site regularly stocks, keeping the order at one site, and writes upload files
only after a live stock check.

**Architecture:** Each board's circuit module (or its `bomConditions` module) exports `bomRequirements()`: a role plus
cited constraints for every resistor and capacitor, an envelope for every other bought position, and couplings between
positions. A reviewed sha256 record binds them. Pure functions decide fit and qualification. One cost procedure
(`sumSetParts` then `planBuys`, unchanged) prices a whole assignment, and a disclosed local search over assignments
picks the parts. A networked `bom select` verb runs the search, checks live stock, recomputes, and records the picks in
`bom.json`. `make bom` and `make check` stay offline and re-derive everything from the recorded picks.

**One deviation from the spec, the planner's call:** §1 puts the operating conditions in `bomConditions`. Here they
sit in `bomRequirements`, so the same review hash covers them. What they say and how they are shown are unchanged.

**Tech Stack:** TypeScript on Bun (`bun test`, `bun run typecheck`), the existing `tools/bom/` and `tools/suppliers/`
modules, and the Mouser and Digi-Key clients.

**Spec:** `docs/superpowers/specs/2026-12-27-part-selection-design.md` (approved: `docs/known-gaps.md` G384). Read the
whole spec before any task; section numbers below (§2, §2b, §2c, §5 ...) are the spec's.

## Global Constraints

- TypeScript: no `any`, no `as` except `as const`, no `@ts-ignore`; relative imports with the `.ts` extension
  (CLAUDE.md "Imports" outranks the global `@/` rule here); files under 500 lines; no fallbacks and no defaults for
  missing data. Throw an error naming what is missing, where to add it, and why it is not defaulted.
- Nothing in `tools/` names a board, project or part (Goal 6). Board-specific data lives beside the circuit or in
  `boards/<board>/`.
- Roles (exact names): `audio-precision`, `audio-coupling`, `supply`, `control`, `precision-reference`, with the
  requirements in the spec's §2 table, copied verbatim.
- Dielectric vocabulary (exact): `C0G`, `X7R`, `X5R`, `Y5V`, `Z5U`, `film`, `electrolytic`, `bipolar-electrolytic`.
  `C0G` covers NP0. Class 2 means `X7R`, `X5R`, `Y5V`, `Z5U`.
- Qualifying status: lifecycle `active` and stocking `normally-stocked`. `nrnd` qualifies only when no `active` part
  fits the line, and BOM.md flags it. `non-stocked`, `factory-order`, `last-time-buy`, `obsolete` and `unknown` never
  qualify.
- The search guarantee as BOM.md states it, verbatim: "No single line change and no consolidation lowers this order's
  cost. This is not a claim that it is the cheapest possible order among the catalog's candidates."
- `make bom` and `make check` never touch the network and never write `bom.json`. Only `bom select` (`make select`)
  does both.
- Supplier credentials are read only by `tools/suppliers/credentials.ts`. Never print, log, commit or read the key
  files directly. A captured live response is committed only after it is redacted of every credential and token.
- The `.tools/krt` git remote URL holds a credential. Never run `git remote -v` there and never print it.
- Commits: explicit paths; no `#` inside Bash heredocs or multi-line quoted arguments (write the message with the Write
  tool and run `git commit -F`); no `sed` writes; no AI attribution lines of any kind; no git hooks; never
  `--no-verify`; push after every commit.
- Before every commit, both freeze guards must exit 0:
  `bash docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics-execution/freeze-check.sh` and
  `git diff --cached --quiet 2cb8598c2690bd60a4c49769d3d8ee1ab2921197 -- ':(glob)circuits/h7-seed-stack/*.ts' circuits/h7-seed-stack/drawing circuits/h7-seed-stack/footprints.pretty ':(glob)drafted/h7-seed-stack/h7-seed-stack-*/*.kicad_sch'`.
  `circuits/h7-seed-bench/` and the stack's top-level `.ts` files are frozen. `circuits/h7-seed-stack/bom/` is not.
- Never add or delete the owner's untracked folder `drafted/h7-seed-stack/h7-seed-stack-seed/fab/h7-seed-stack-seed-fab/`.
- `docs/known-gaps.md` is frozen except for an owner decision, recorded with the owner's words verbatim.
- No memory files. Write reports to disk with the Write tool. Never call a drawing better, best, good, clean, readable
  or legible.
- Every test fixture's prices are invented and say so in a comment; no test touches the network (inject `FetchLike`).

## Review Focus

1. **Requirements edited after review.** The tool must refuse, naming the board, the review file and the new sha256.
   It must not use them. Task 3 tests this.
2. **A supplier status the parser has never seen** (a new Mouser lifecycle string, say) must map to `unknown` and not
   qualify. It must never be read as active. Task 2 tests this.
3. **A pinned part that no longer fits or qualifies** must refuse, naming the pin and its why; the search must not
   silently replace it. Task 11 tests this.
4. **No network, or one supplier's client failing, during `bom select`** must write no upload files and no picks for
   that run, and say so. A partial live check must never look like a whole one. Task 11 tests this.
5. **Two positions with the same value and footprint but different constraints** must stay two lines in BOM.md and
   still be allowed to buy one shared part. Task 4 tests the first half and Task 7 the second.

---

### Task 1: Catalog fields: dielectric, ESR, device parameters, source status

**Files:**
- Modify: `tools/bom/catalog.ts`
- Create: `tools/bom/status.ts`
- Test: `tests/bom/catalog.test.ts`, `tests/bom/status.test.ts`

**Interfaces:**
- Produces, in `tools/bom/catalog.ts`:
  - `type Dielectric = "C0G" | "X7R" | "X5R" | "Y5V" | "Z5U" | "film" | "electrolytic" | "bipolar-electrolytic"`;
    `DIELECTRIC_LIST` (`as const`); `CLASS_2: ReadonlySet<Dielectric>`.
  - `Specs.dielectric?: Dielectric` and `Specs.esrOhms?: number`, the datasheet's stated maximum ESR. Both are added to
    `SPEC_KEY_LIST`.
  - `CatalogEntry.parameters: Readonly<Record<string, number | string>>` (absent in JSON means `{}`). Each parameter
    needs an `Evidence` whose `spec` is `` `param:${name}` ``, so `Evidence.spec` widens to
    `keyof Specs | "mpn" | \`param:${string}\``.
  - `Source.status?: SourceStatus`.
- Produces, in `tools/bom/status.ts`:
  - `type Lifecycle = "active" | "nrnd" | "last-time-buy" | "obsolete" | "unknown"`
  - `type Stocking = "normally-stocked" | "non-stocked" | "factory-order" | "unknown"`
  - `interface SourceStatus { readonly lifecycle: Lifecycle; readonly stocking: Stocking; readonly seen: string /* YYYY-MM-DD */; readonly text: string /* the site's own words */ }`
  - `parseSourceStatus(value: unknown, where: string): SourceStatus`

- [ ] **Step 1: Write the failing tests.**
  - `catalog.test.ts` "parses dielectric and esrOhms with evidence": an entry with
    `specs: { dielectric: "C0G", esrOhms: 0.3 }` and evidence for both parses.
  - "refuses an unknown dielectric": `"NP0"` is refused, and the message lists `DIELECTRIC_LIST` and says C0G covers
    NP0.
  - "refuses a parameter without evidence": `parameters: { "gbw-hz": 2.2e6 }` with no `param:gbw-hz` evidence throws a
    message naming `param:gbw-hz`.
  - "parses a source status": `status: { lifecycle: "active", stocking: "normally-stocked", seen: "2026-12-27", text: "Active" }`
    round-trips.
  - `status.test.ts` "refuses a status with a lifecycle outside the vocabulary" and "refuses a non-date seen".
- [ ] **Step 2: Run them.** `bun test tests/bom/catalog.test.ts tests/bom/status.test.ts`. Expect FAIL.
- [ ] **Step 3: Implement the fields and parsers as listed under Interfaces.** Absent `status` stays absent; the
  catalog does not default it (Task 5 treats absent as not qualifying).
- [ ] **Step 4: Run** `bun test tests/bom` **and** `bun run typecheck`. Expect PASS, and `loadCatalog` still loads all
  of `parts/`.
- [ ] **Step 5: Commit.**

### Task 2: Supplier status from live responses

**Files:**
- Modify: `tools/suppliers/types.ts`, `tools/suppliers/digikey-parse.ts`, `tools/suppliers/mouser.ts`,
  `tools/suppliers/source.ts`, `tools/suppliers/refresh.ts`
- Create: `tools/suppliers/status-map.ts`, `tools/suppliers/capture.ts` (a `bun run parts capture <mpn>` verb, wired in
  `tools/cli/parts.ts`, that writes the redacted raw response of one lookup to a path given), and fixtures under
  `tests/suppliers/fixtures/status/`
- Test: `tests/suppliers/status-map.test.ts`, `tests/suppliers/digikey.test.ts`, `tests/suppliers/mouser.test.ts`,
  `tests/suppliers/refresh.test.ts`

**Interfaces:**
- Consumes: `SourceStatus`, `Lifecycle`, `Stocking` (Task 1).
- Produces:
  - `SupplierOffer.status: SourceStatus`, always present; a status the site does not state is `unknown`/`unknown`, with
    `text: ""`.
  - `mapDigikeyStatus(productStatus: string | undefined, normallyStocking: boolean | undefined, seen: string): SourceStatus`
  - `mapMouserStatus(lifecycle: string | undefined, availability: string | undefined, seen: string): SourceStatus`
  - `offerToSource` copies `status` into the `Source`.
  - `refreshCatalog` rewrites each source's `status` as well as its breaks.

- [ ] **Step 1: Capture the live shapes.**
  - Build `capture.ts` first. It goes through the existing clients and `redactSecrets` (`tools/suppliers/http.ts`), so
    no credential can reach the file.
  - Run it for one active part and one Mouser "Non-Stocked" part on each site. The live check on 2026-12-27 found
    MFR-25FBF52-1M5 at 0 on Mouser.
  - Confirm the real field names against these responses. The spec's guesses are only guesses: Digi-Key
    `ProductStatus` and its normally-stocking flag; Mouser `LifecycleStatus` and `Availability`/`AvailabilityInStock`
    and lead time.
  - Write the confirmed names and the exact strings seen into the header comment of `status-map.ts`.
  - Before committing, grep each fixture for every value in the credential files' key positions. Do that through a
    test that loads the credentials with `credentials.ts` and asserts that no fixture contains them; the test never
    prints them.
- [ ] **Step 2: Write the failing tests.**
  - `status-map.test.ts`, using the exact strings captured:
    - Digi-Key "Active" plus normally stocking maps to `active`/`normally-stocked`.
    - "Not For New Designs" maps to `nrnd`.
    - "Last Time Buy" maps to `last-time-buy`.
    - "Obsolete" and "Discontinued at Digi-Key" map to `obsolete`.
    - Not normally stocking maps to `non-stocked`.
    - Mouser "Non-Stocked" maps to `non-stocked`.
    - Mouser null lifecycle with stock maps to `active`. Confirm against the capture that null is what Mouser sends
      for an active part; if it is not, the test follows the capture.
    - "Not Recommended for New Designs" maps to `nrnd`.
    - "End of Life" maps to `last-time-buy`.
    - "Obsolete" maps to `obsolete`.
    - Review Focus 2: any other string maps to `unknown`, and `text` keeps it.
  - Parser tests: each captured fixture parses to an offer carrying the mapped status.
  - `refresh.test.ts`: a refresh writes the new `status` and `seen` date into the catalog source.
- [ ] **Step 3: Run them.** Expect FAIL.
- [ ] **Step 4: Implement** the mapping functions and their use in both parsers, `offerToSource` and `refreshCatalog`.
- [ ] **Step 5: Run** `bun test tests/suppliers tests/bom` **and** `bun run typecheck`. Expect PASS.
- [ ] **Step 6: Commit** the code, the redacted fixtures and the credential-absence test.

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

### Task 5: Qualification and candidates

**Files:**
- Create: `tools/bom/candidates.ts`
- Test: `tests/bom/candidates.test.ts`

**Interfaces:**
- Consumes: Tasks 1 and 4.
- Produces:
  - `type SiteName = string`. This is a `Source.supplier`; no supplier name is hard-coded here.
  - `interface Candidate { readonly entry: CatalogEntry; readonly site: SiteName; readonly sourceIndex: number; readonly nrnd: boolean }`
  - `candidatesFor(line: BomLine, catalog: ReadonlyMap<string, CatalogEntry>, allowance: Allowance | undefined, struck: ReadonlySet<string>): readonly Candidate[]`.
    These are the entries with no `misfits`, and for each, every source whose status qualifies under the Global
    Constraints rule. `nrnd` sources are included only when no `active` normally-stocked candidate exists for the line
    at any site. `struck` holds `` `${entryId}@${site}` `` keys removed by the live check (Task 11). The result is
    sorted by entry id, then site.

- [ ] **Step 1: Write the failing tests.**
  - "a source with no status does not qualify".
  - "non-stocked never qualifies".
  - "nrnd is a candidate only when no active part fits": two fitting entries, one active and one nrnd, give one
    candidate. With the active one removed, the result is one candidate with `nrnd: true`.
  - "struck sources are excluded".
- [ ] **Step 2: Run them.** Expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them.** Expect PASS.
- [ ] **Step 5: Commit.**

### Task 6: The cost procedure

**Files:**
- Create: `tools/bom/plan-cost.ts`
- Test: `tests/bom/plan-cost.test.ts`

**Interfaces:**
- Consumes: `Candidate` (Task 5); `sumSetParts`, `SetMember` (`tools/bom/set.ts`); `planBuys`, `BuyPlan`
  (`tools/bom/bulk.ts`); `toMicros` (`tools/bom/quantity.ts`).
- Produces:
  - `interface SelectionLine { readonly id: string /* "<board>|<line key>" or "<board>|extra:<n>" */; readonly board: string; readonly need: number; readonly spares: boolean; readonly candidates: readonly Candidate[] }`
  - `type Assignment = ReadonlyMap<string, Candidate>`, keyed by `SelectionLine.id`.
  - `interface PlanCost { readonly totalMicros: number; readonly perSite: ReadonlyMap<SiteName, number>; readonly plan: BuyPlan; readonly parts: readonly SetPart[] }`
  - `assignmentCost(lines: readonly SelectionLine[], assignment: Assignment, purchasing: Purchasing, sets: number): PlanCost`.
    Each chosen entry is narrowed to its one chosen source, with id `` `${entryId}@${site}` `` so the same part at two
    sites is summed separately. One `SetMember` is built per board, with `bom.lines` taken from the assignment. Then
    `sumSetParts` runs, then `planBuys`, and the total is the sum of `quantity x unitPrice` over every buy. A board is
    a set of one with `sets` 1. Nothing here re-implements shrinkage, breaks, MOQ or the caps; all of it comes from the
    existing functions.

- [ ] **Step 1: Write the failing tests.** Every fixture price carries a comment saying it is invented.
  - "the PR 43 counterexample costs as the purchasing rule buys":
    - Purchasing: `{mode: "prototype", shrinkage: 0, stockQuantity: 100, maxStockUnitPrice: 1, maxStockOverage: 0.2}`.
    - One line: need 10, spares false.
    - A: `stock: true`, breaks `[{10, 0.10}, {100, 0.09}]`. B: `stock: true`, breaks `[{10, 0.11}, {100, 0.005}]`.
    - Expect A at 1_000_000 micros and B at 500_000.
  - "one part chosen by two lines is bought once": two lines of need 10, both assigned S with breaks
    `[{1, 0.06}, {20, 0.02}]` and `stock: false`, cost 400_000.
  - "the same across two boards": as above, with the lines on boards `p` and `q`.
- [ ] **Step 2: Run them.** Expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them.** Expect PASS.
- [ ] **Step 5: Commit.**

### Task 7: The local search and couplings

**Files:**
- Create: `tools/bom/search.ts`, `tools/bom/coupling.ts`
- Test: `tests/bom/search.test.ts`, `tests/bom/coupling.test.ts`

**Interfaces:**
- Consumes: Task 6; `Coupling` (Task 3).
- Produces:
  - `interface CouplingFailure { readonly coupling: Coupling; readonly board: string; readonly reason: string }`
  - `checkCouplings(couplings: readonly { readonly board: string; readonly coupling: Coupling; readonly regulatorLine: string; readonly capacitorLine: string }[], assignment: Assignment): readonly CouplingFailure[]`.
    It checks capacitor `farads >= cout-min-farads` and `cout-esr-min-ohms <= esrOhms <= cout-esr-max-ohms`. A missing
    parameter or `esrOhms` is a failure that names it.
  - `searchAssignment(lines: readonly SelectionLine[], couplings: /* as above */, purchasing: Purchasing, sets: number): { readonly assignment: Assignment; readonly cost: PlanCost }`.
    The algorithm:
    1. Start: each line takes its cheapest candidate at its own need, with ties as in step 4. Then, for each coupling,
       if the pair fails, replace the pair with the cheapest passing pair of their candidates. If no pair passes,
       throw a message naming both component ids, the board and every pair's reason.
    2. Moves:
       - Change one line's candidate.
       - Consolidate: for a candidate entry and site, every line that has that entry and site among its candidates
         takes it.
       
       A move whose assignment fails `checkCouplings` is not taken.
    3. Repeat: apply the move that lowers `totalMicros` most. Stop when no move lowers it.
    4. Ties between equal-cost moves go to the move whose resulting parts include more `stock: true` entries, then to
       the lexically smallest list of chosen ids.
  - A line with no candidates is refused before the search starts, naming the line.

- [ ] **Step 1: Write the failing tests.**
  - "need-first would pick A; the search picks B": the Task 6 counterexample. Expect B, 500_000.
  - "consolidation reaches a shared break":
    - Line X has candidates P (`[{1, 0.05}]`) and S. Line Y has candidates Q (`[{1, 0.05}]`) and S, where S is
      `[{1, 0.06}, {20, 0.02}]`, every part has `stock: false`, and each line needs 10.
    - Expect X and Y both on S at 400_000. A single-line move alone cannot reach this: assert the cost after only
      single-line moves is 1_000_000. Expose `searchAssignment`'s single-move phase behind an options argument
      `{ consolidate: boolean }` for this assertion only.
  - "consolidation across boards": the same with X on board `p` and Y on board `q`.
  - `coupling.test.ts`, "a capacitor outside the regulator's ESR window is refused although supply passes it":
    - Regulator parameters: `cout-min-farads: 22e-6`, `cout-esr-min-ohms: 0.1`, `cout-esr-max-ohms: 1`.
    - Capacitor A: 100 uF, `esrOhms: 0.05`, cheaper. Capacitor B: 100 uF, `esrOhms: 0.3`.
    - The search picks B, and `checkCouplings` on an assignment with A returns one failure naming the capacitor and
      the regulator lines.
  - "changing only the capacitor reruns the coupling": from an assignment with B, a single move to A is rejected.
- [ ] **Step 2: Run them.** Expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `bun test tests/bom`. Expect PASS.
- [ ] **Step 5: Commit.**

### Task 8: The one-site rule and the split comparison

**Files:**
- Create: `tools/bom/site-plan.ts`
- Test: `tests/bom/site-plan.test.ts`

**Interfaces:**
- Consumes: Task 7.
- Produces:
  - `interface SitePlan { readonly primary: SiteName; readonly away: readonly { readonly lineId: string; readonly why: string }[]; readonly assignment: Assignment; readonly cost: PlanCost; readonly splitCost: PlanCost }`
  - `chooseSitePlan(lines, couplings, purchasing, sets): SitePlan`. It works as follows:
    1. For each site appearing among the candidates, restrict every line to that site's candidates where it has any.
       A line with none keeps only its other-site candidates and is listed in `away` with why "no qualifying part at
       <site>".
    2. Run `searchAssignment` on each restricted plan.
    3. Compare the plans by `away.length`, then `totalMicros`, then site name.
    4. `splitCost` is `searchAssignment` with every line unrestricted.

- [ ] **Step 1: Write the failing tests.**
  - "a site covering every line wins over a cheaper one that does not": L1 is at both sites, cheaper at `S2`; L2 is
    only at `S1`. Expect primary `S1` and `away` empty.
  - "neither site covers every line": L1 is only at S1, L2 only at S2, L3 at both. Both plans have one line away;
    expect the cheaper total to win and its away line recorded.
  - "the split saving is reported": `splitCost.totalMicros <= cost.totalMicros`, and it is strictly less in a fixture
    built so.
- [ ] **Step 2: Run them.** Expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them.** Expect PASS.
- [ ] **Step 5: Commit.**

### Task 9: Requirements for the eight boards, proposed and reviewed

**Files:**
- Create or modify the `bomRequirements` export in each board's conditions module, or in its circuit module when it
  has no conditions module:
  - the six `circuits/h7-seed-stack/bom/*.ts` files (not `conditions.ts`);
  - `circuits/pt2399-core/pt2399-core.ts`;
  - `circuits/transistor-preamp/staged-board.ts`.
- Create `boards/<board>/requirements-review.json` and the reviewer's verdict files under
  `docs/superpowers/plans/2026-12-27-part-selection-execution/reviews/`.
- Test: `tests/bom/board-requirements.test.ts`. For each of the eight boards, it loads the module, calls
  `declaredRequirements` and `checkRequirementsReview`, and runs `deriveNeeds`. This proves every bought position is
  covered.

**Interfaces:**
- Consumes: Tasks 3 and 4.

This task is judgement work under the CLAUDE.md invariant: the producer of a criterion never reviews it.

- [ ] **Step 1: Propose (implementer).**
  - For every bought position, write a role or envelope with a one-line `why` citing the circuit or its design notes.
  - Carry every requirement the model's own comments cite as a constraint. These include `c_div_top_*` and `c_t_*`
    (C0G at +/-2 %, analog.md section 6.4) and `c_va_out` (COUT >= 22 uF, ESR 100 mOhm to 1 ohm, SNVS769J p. 15).
  - Declare the coupling `u_va`/`c_va_out` on the power board.
  - Give every active, socket, relay and connector an envelope. U2 (`u_va`) is the regulator envelope named LM2940
    with tier-2 parameters, carrying the G382 LM2940CT-12 case: output volts, dropout, current and the cout window.
  - Operating conditions are 0 to 40 C, "low-voltage, low-power, indoor".
- [ ] **Step 2: Review (a separate reviewer the controller dispatches; never the proposer).**
  - Check each position against the circuit.
  - Fail any role that is looser than a requirement the circuit cites with no constraint to tighten it.
  - Write the verdict file.
- [ ] **Step 3: Handle unsettled positions.** A position the two cannot settle from the circuit takes the strictest
  requirement that is plausible: audio-precision, or the envelope's named device only. The controller writes the
  plain-words owner question into `docs/superpowers/plans/2026-12-27-part-selection-execution/owner-questions.md`. Work
  continues.
- [ ] **Step 4: Write each `requirements-review.json`** with the sha256 of `canonicalRequirementsJson`, then run the
  test and expect PASS.
- [ ] **Step 5: Run both freeze guards, then commit.**

### Task 10: The part researcher finds every qualifying part

**Files:**
- Modify: `.claude/agents/part-researcher.md`
- Create: entries in `parts/`, each with `dielectric`, tolerance, ESR where constrained, `parameters` for tier-2
  envelopes, and every source's `status`
- Create: simulation records under `docs/<circuit>/part-sims/` for each different audio-path device admitted (§2b),
  referenced from the envelope's `checks`; or a `no-model` check whose why names the missing model in `lib/sim/models/`
- Modify: the envelope `checks` from Task 9 where needed, then re-review (Task 9 Step 2) and update the review record

**Interfaces:**
- Consumes: Tasks 1, 2, 4 and 9.

- [ ] **Step 1: Rewrite the agent's task.**
  - Old wording: "research the model's part". New: "for each line's requirement, find every qualifying part at both
    sites, cheapest first, until the cheapest few are in the catalog".
  - Reuse of an existing entry is still first.
  - Status comes from `bun run parts lookup` (Task 2), never from reading a page by eye.
  - Carry the Global Constraints into the agent file: credentials, no `#` in heredocs, no sed writes, write reports to
    disk.
- [ ] **Step 2: Back-fill existing entries.** Back-fill `dielectric`, tolerance and status on the existing entries the
  eight boards use, with `bun run parts refresh` for status. This is the builder's call left open by the spec:
  back-fill in one pass, because every line is re-selected.
- [ ] **Step 3: Dispatch the researcher, one board at a time.** The controller dispatches it per board; the implementer
  never dispatches it.
- [ ] **Step 4: Check the catalog.** Run `bun test tests/bom tests/suppliers`; `loadCatalog` must load all of `parts/`.
- [ ] **Step 5: Run both freeze guards, then commit the entries and the simulation records.**

### Task 11: Recorded picks, `bom select`, the live check, and the substitutions record removed

**Files:**
- Modify: `tools/bom/board-bom.ts`, `tools/bom/run.ts`, `tools/bom/run-set.ts`, `tools/bom/set.ts`,
  `tools/bom/report.ts`, `tools/bom/bulk.ts`, `tools/bom/fit.ts`, `tools/bom/upload.ts`,
  `tools/cli/perfboard-bom-verb.ts`, `make/board.mk`, `make/bom-set.mk`, `make/aggregate.mk`
- Create: `tools/bom/select.ts`, `tools/bom/live-check.ts`, `tools/cli/perfboard-select-verb.ts`
- Delete: `tools/bom/substitution.ts`, `tests/bom/substitution.test.ts`, every `substitutions` key in `bom.json`
  files, and the `Substitution` type and parameter (supersede means delete)
- Test: `tests/bom/select.test.ts`, `tests/bom/live-check.test.ts`, `tests/bom/board-bom.test.ts`, `tests/bom/run.test.ts`

**Interfaces:**
- Consumes: Tasks 2 and 5 through 8.
- Produces:
  - In bom.json, `lines` is keyed by line key and each value is either
    `{ "part": string, "site": string, "by": "rule", "selected": "YYYY-MM-DD" }` or
    `{ "part": string, "site": string, "by": "pin", "why": string }`. Extras gain an optional
    `"requirement": { "specs": { ... }, "why": string }`: equality on the listed `Specs` fields, such as a socket's
    `pins`, `rows`, `pitchMm`, `rowSpacingMm` and `package`. With it, the extra's `part` and `site` are a pick like a
    line's. A top-level `"liveCheck": { "date": "YYYY-MM-DD", "sites": [string] }` is written only by select. The old
    string form is refused, with a message saying to run `make select`.
  - `liveCheck(plan: SitePlan, clients: SupplierClients, today: string): Promise<{ readonly struck: ReadonlySet<string>; readonly failures: readonly string[] }>`
    looks up each chosen source by sku with `lookupSku`. A chosen source is struck when its stock is below its buy
    quantity or its status no longer qualifies.
  - `interface SelectResult { readonly plan: SitePlan; readonly struck: ReadonlySet<string>; readonly written: readonly string[] /* repo-relative paths */ }`
  - `selectBoard(declaration, deps & { clients: SupplierClients }): Promise<SelectResult>` and
    `selectSet(dir, deps & { clients }): Promise<SelectResult>`:
    1. Build the `SelectionLine`s and couplings from the requirements.
    2. Run `chooseSitePlan`, honouring pins as single-candidate lines.
    3. Run `liveCheck`, add the struck sources and recompute the whole plan. Repeat until nothing new is struck.
    4. Write `bom.json` (picks with `by: "rule"` and today's date, plus `liveCheck`) and regenerate BOM.md and the
       upload files.
    
    A set writes picks into every member's `bom.json` and the set's own `liveCheck` into `bom-set.json`.
  - The verb is `bun tools/cli/perfboard.ts select -C <dir>`; `make select` exists in `board.mk` and `bom-set.mk`.
  - `make bom` and `make check` (offline):
    - They re-derive everything from the recorded picks.
    - A pick that no longer fits or qualifies refuses, naming the line and, for a pin, its why.
    - No upload files are written without `liveCheck`.
    - They print `last live check: <date>`.
    - They print `cheaper qualifying parts now in the catalog: <n> lines (run make select)` when an offline
      `chooseSitePlan` with no struck set costs less than the recorded picks. They never change a file because of it.

- [ ] **Step 1: Write the failing tests.**
  - "a stock shortfall recomputes the whole plan" (spec controls): a fake client reports stock 0 for the chosen source.
    Select strikes it and recomputes. The upload CSV carries the new pick's sku and quantity, and the BOM.md total
    equals the sum of the written buys.
  - Review Focus 4: one client's `lookupSku` throws, or the clients are `{ ok: false }`. Select writes neither picks
    nor upload files, and the error names the supplier and says nothing was written.
  - Review Focus 3: a pin whose entry no longer fits refuses under `make bom` with the pin's why. The search never
    replaces it.
  - "make bom is offline and never writes bom.json": run `runBom` with an fs spy and assert no write to `bom.json` and
    no fetch.
  - "the old string form of a line is refused, naming make select".
  - "an extra with a requirement is selected like a line" (a DIP-8 socket).
- [ ] **Step 2: Run them.** Expect FAIL.
- [ ] **Step 3: Implement**, and delete the substitutions code and tests.
- [ ] **Step 4: Run `make select` on the six-board set and the two other boards.**
  - Run it in `boards/h7-seed-stack-set` (which writes the six member boards), `boards/pt2399-core` and
    `boards/transistor-preamp-staged`. Credentials come through `credentials.ts`.
  - If the network is unavailable, stop and report BLOCKED. Never write picks by hand.
- [ ] **Step 5: Verify.** Run `bun test tests/bom tests/suppliers`, `bun run typecheck`, and root `make check`. All
  must pass.
- [ ] **Step 6: Run both freeze guards, then commit**, including the regenerated `bom.json`, BOM.md and upload files.

### Task 12: BOM.md says what was chosen and why

**Files:**
- Modify: `tools/bom/render.ts`, `tools/bom/render-set.ts`; create `tools/bom/render-selection.ts` if `render.ts`
  would pass 500 lines
- Test: `tests/bom/render.test.ts`

**Interfaces:**
- Consumes: Tasks 8 and 11.
- Produces new sections in the rendered BOM.md:
  - **Requirement column:** each line shows its `requirementLabel`.
  - **Order site:** the primary site; each line sent to the other site and why; the split-order saving in each
    currency.
  - **Search note:** the search guarantee sentence, verbatim from the Global Constraints.
  - **Live check:** the date of the last live check and the sites checked.
  - **Flags:** any `nrnd` pick, and every pin with its why.
  - **Operating conditions:** the ambient range and statement (spec §1).

- [ ] **Step 1: Write the failing tests.** Assert each section's exact heading and one row of each, from a fixture plan.
- [ ] **Step 2: Run them.** Expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Regenerate and verify.** Run `make bom` for the set and the two boards, then root `make check`. Expect
  PASS.
- [ ] **Step 5: Run both freeze guards, then commit** the code and the regenerated BOM.md files.

### Task 13: First use compared, and the execution record

**Files:**
- Create: `docs/superpowers/plans/2026-12-27-part-selection-execution/README.md` (not findings; the register binds),
  `comparison.md`, `owner-questions.md` (when Task 9 raised any), and the ledger
- Create: `tools/bom/compare-orders.ts` (a script, `bun tools/bom/compare-orders.ts <old-commit> <set-dir>`) so the
  comparison is a tool that re-runs, not a figure in prose

**Interfaces:**
- Consumes: everything above.

- [ ] **Step 1: Write and run the comparison script.**
  - It reads the set's `BOM.md` at `8aa13eb6` and now, and prints, line by line, the old part, the new part, the old
    and new line cost, and the saving.
  - It prints each order's total in each currency.
  - It names the parts the spec expected the new selection to catch: C81's 1 nF C0G (control role); R13/R22 1.5 MOhm
    and C87 4.7 nF (no Mouser stock on 2026-12-27); and the part the owner found not regularly stocked, if
    identifiable.
- [ ] **Step 2: Write `comparison.md` from the script's output.** Include the command, so the figures can be
  re-derived.
- [ ] **Step 3: Full verification.**
  - Run `bun test`. Compare against the unit-tier baseline: about 4680 pass, plus the known failures in print-pdf,
    bench-isolation and controls round-trip. Report any new failure with its output.
  - Run root `make check` and both freeze guards.
- [ ] **Step 4: Commit and push.**
