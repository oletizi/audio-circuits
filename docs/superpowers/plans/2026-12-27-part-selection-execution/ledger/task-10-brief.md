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

