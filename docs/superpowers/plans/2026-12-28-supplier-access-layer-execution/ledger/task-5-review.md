Task 5 review: make availability (G394), 83b5e216..881bb5a2

### Spec Compliance: ✅ (with ⚠️)

- ✅ `checkAvailability(bom, catalog, buys, clients): Promise<AvailabilityReport>` matches the brief's signature and report shape (tools/bom/availability.ts:481-485, 508-513).
- ✅ It covers lines and extras (availability.ts:494-502) and skips excluded lines, which `pickedOrder` also never buys (picked.ts:55).
- ✅ The strike rules have one copy. `strikeReason` is exported from live-check.ts:614 and called at availability.ts:551. There is no second copy of the not-listed, stock-unstated, below-buy and status rules.
- ✅ Buy quantities reuse the offline order `make bom` prices. `buysOf` reads `order.cost.plan.buy(...)` (availability.ts:558-560), the same expression liveCheck uses (live-check.ts `chosenSources`). Its key, `part.entry.id`, is a `sourceKey`, as `pickedPart` confirms (picked.ts:69-70). Sets use `setPickedOrder`, which is factored out of `evaluateSet` rather than copied (run-set.ts:691-716). Every member is judged against the set's combined buys (perfboard-availability-verb.ts:786-799).
- ✅ Exit codes are 0, 1 and 2. Exit 2 prints "DID NOT COMPLETE; nothing here says whether the BOM is available" (verb.ts:834-838 and 845-848). A refused lookup stops the check (availability.ts:549). Missing credentials are a failure before any lookup (availability.ts:521-522).
- ✅ It writes nothing. The verb has no write path, and the CLI test asserts `files.writes` is empty (perfboard-availability-verb.test.ts:353, 372, 428).
- ✅ No target depends on it. The targets are at make/board.mk:88-89 and make/bom-set.mk:142-143, with .PHONY and help lines. A test asserts this (availability.test.ts:262-272).
- ✅ All seven tests the brief lists are present, plus extras, a missing client, an unresolvable catalog pick, set combined quantity, and a flag refusal.
- ✅ Credential safety on output: failures pass through `safeErrorMessage` before printing (verb.ts:836, 847).
- Deviation (acceptable): dispatch is a new file, tools/cli/perfboard-availability-verb.ts, rather than an edit to perfboard-select-verb.ts. That keeps perfboard.ts under 500 lines (it is at 496).
- ⚠️ The real `realClientDeps` path, meaning the cache, queue and real sites, is not exercised. That belongs to Task 6. The `finally { await real?.access.close() }` at verb.ts:849-851 looks right but is not tested.
- ⚠️ An incomplete bom.json is not addressed (see Minor 3). The brief says "approved", and the diff never checks that the BOM is complete.

### Strengths

- The strike rules are shared rather than copied. The no-sku throw inside `strikeReason` is pre-empted by availability's own sku check (availability.ts:532-533), so that invariant still holds.
- Quantities come from the existing `PickedOrder` plan. The set path refactors `evaluateMembers` instead of re-deriving the set's member walk, so the set quantity logic has one copy.
- Failure handling is fail-loud throughout:
  - A pick with no catalog source, no sku, or no buy quantity is a named failure. None of them passes silently (availability.ts:530-535).
  - A catalog-less pick is tested as a failure, not a pass (availability.test.ts:246-250).
- On a board a set lists (`chosenFor`), it refuses and names the set, consistent with `select` (verb.ts:776-782).
- The tests use fakes only. The one temporary directory is registered with `freshTempScratch` and `afterAll(cleanUpTempScratch)` (availability.test.ts:171, 253).
- Files are small: availability.ts is 113 lines and the verb is 112.

### Issues

Critical: none.

Important: none.

Minor:

1. **A second copy of the lookup procedure, beside the shared strike rules.**
   - availability.ts:516-524 repeats live-check.ts:98-106 word for word: client resolution and both failure messages.
   - availability.ts:545-550 repeats live-check.ts:122-127: the try, `lookupSku`, the refusal message and the return.
   - The no-sku failure at availability.ts:533 parallels live-check.ts:108-110.
   - The rules themselves have one copy; the procedure that applies them now has two. A change to how a refused lookup or a missing client is reported must be made twice.
   - `PickedOrder` carries the same `assignment` and `cost` that `chosenSources(plan)` reads. A shared helper that takes `Chosen[]` and clients and returns per-key reasons would leave one copy, with availability mapping keys back to line names.

2. **The set of picks is derived a second time, and can diverge from the order.**
   - `picksOf` (availability.ts:494-502) walks `bom.lines` keys and repeats the exclusion rule.
   - `pickedOrder` (picked.ts:52-62) walks the circuit's required lines.
   - A stale bom.json line, whose key is no longer in the circuit, is not bought by `make bom` but is looked up here.
   - If it shares a part with a bought line, it is judged at that line's quantity.
   - Otherwise it exits 2 with "the approved order buys no ...". That message misnames the cause, which is a stale line.
   - Deriving the picks from `order.assignment` would have one source.

3. **An incomplete BOM reports "every pick is still available".**
   - Unpicked lines are silently absent from `picksOf` (availability.ts:498).
   - On a board whose `make bom` exits 1 for unpicked lines, availability still exits 0 (verb.ts:843).
   - The message is literally true, but the brief's subject is the *approved* BOM.
   - Refusing an incomplete evaluation, or saying how many lines have no pick, would close this.

4. **The unit "writes nothing" test cannot fail** (availability.test.ts:252-260). `checkAvailability` is never given the directory or any filesystem. The CLI test's `files.writes` assertion is the one that counts. The unit test could be dropped or repointed.

5. **In a set, a source shared by members is looked up and reported once per member** (verb.ts:790-797). The test confirms two lookups (perfboard-availability-verb.test.ts:419). The extra lookups are cheap, since they are cached and paced, but the output says "N pick(s) no longer available" counting duplicates of one source.

6. **Test gaps against code that exists:**
   - No test for "stock unstated" (live-check.ts:84).
   - No test for a catalog source with no sku (availability.ts:533).
   - No test for an unsupported site such as a non-Mouser/Digi-Key supplier (availability.ts:520). Such a site makes the BOM permanently exit 2, and that is worth stating in a test.

7. **The "no target runs it" test only parses rule-header lines** (availability.test.ts:265). It would miss a backslash-continued prerequisite list, and a recipe that calls `$(MAKE) availability` or `bun ... availability` from `check` or `bom`. Asserting that no recipe line other than the target's own names the verb would make it stronger.

8. **Small items:**
   - `availabilityDeps` has no doc comment, while its siblings all have one (perfboard.ts:906).
   - The verb opens the real access layer before learning whether the directory is a board or a set (verb.ts:816-822). That is harmless, because it is closed in `finally`.
   - perfboard.ts is at 496 lines, so the next verb will need a split.
   - liveCheck's unused `today` parameter is kept. The implementer disclosed it, and it is outside this task.

### Assessment

**Task quality:** Approved

**Reasoning:** It meets every behaviour in the brief and every controller decision. The strike rules and buy quantities each have one copy, exit 2 never reports "available", and nothing writes or depends on it. The remaining issues are a duplicated lookup procedure, a second derivation of the picks, and silence on incomplete BOMs. They are worth a follow-up but do not make the result untrustworthy.
