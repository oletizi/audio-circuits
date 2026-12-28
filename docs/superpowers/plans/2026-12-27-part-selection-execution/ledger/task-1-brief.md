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

