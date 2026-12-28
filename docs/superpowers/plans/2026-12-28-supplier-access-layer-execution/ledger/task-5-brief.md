### Task 5: `make availability`, the occasional check of an approved BOM (G394)

**Files:**
- Create: `tools/bom/availability.ts`
- Modify: `make/board.mk`, `make/bom-set.mk` (an `availability` target and its `make help` line), the BOM CLI
  entry points that `select` uses (`tools/cli/perfboard-select-verb.ts` and the set's CLI) to dispatch it,
  `tools/bom/live-check.ts` (export the strike rules it already has, so both use one copy)
- Test: `tests/bom/availability.test.ts`

**Interfaces:**
- Consumes: `SupplierClients`, `realClientDeps`, live-check's strike rules.
- Produces: `checkAvailability(bom: BoardBom, catalog: ReadonlyMap<string, CatalogEntry>, buys: ReadonlyMap<string, number>, clients: SupplierClients): Promise<AvailabilityReport>`
  with `AvailabilityReport = { readonly unavailable: readonly { line: string; part: string; site: string; why: string }[]; readonly failures: readonly string[] }`.

Behaviour:
- For each pick in the approved `bom.json` (lines and extras; for a set, every member's picks under the set's
  combined buy quantities), look up its source's sku through the clients, and apply the same rules select's live
  check strikes by (not listed, stock unstated or below the buy quantity, status no longer qualifying).
- It writes nothing: no bom.json, BOM.md, upload file or catalog change. It prints one line per unavailable pick and
  exits 1 if there is any, 0 if none. A refused lookup (rate limit after retries, no network, missing key) stops it,
  exits 2, and says the check did not complete, never that the BOM is available.
- No other target depends on it; `make check` and `make bom` never run it.

- [ ] **Step 1: Write the failing tests** with fake clients: `all available` (exit code 0, empty report), `one short of
  stock` (named with its line, part, site and why), `not listed`, `status no longer qualifies`, `a refused lookup is
  not reported as available`, `writes nothing` (the board directory's files are byte-identical after), and
  `no target runs it` (`make/board.mk` and `make/bom-set.mk` list `availability` as nobody's prerequisite).
- [ ] **Step 2: Run** `bun test tests/bom/availability.test.ts` — expect failures.
- [ ] **Step 3: Implement**, sharing the strike rules with live-check rather than copying them.
- [ ] **Step 4: Run** `bun test tests/bom` and `bun run typecheck` — expect pass.
- [ ] **Step 5: Commit**, freeze guards first.

