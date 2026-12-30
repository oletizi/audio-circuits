Task 5 report: make availability (G394)

Status: DONE. Commit 881bb5a2, pushed.

Implemented
- tools/bom/availability.ts: checkAvailability(bom, catalog, buys, clients) -> { unavailable, failures }; buysOf(order) gives the buy quantities from the same picked order `make bom` prices (tools/bom/picked.ts cost.plan.buy).
- tools/bom/live-check.ts: exports strikeReason (and Chosen, supplierNamed, errorText); the one copy of the strike rules, reused. liveCheck's unused `today` parameter was NOT removed (its signature was not touched; callers and tests pass it).
- tools/bom/picked.ts: pickCandidate exported. tools/bom/run-set.ts: evaluateMembers factored out of evaluateSet; new setPickedOrder gives members' picks and the combined order.
- tools/cli/perfboard-availability-verb.ts (own file) plus dispatch, verb list and `availabilityDeps` option in tools/cli/perfboard.ts (496 lines).
- make/board.mk and make/bom-set.mk: `availability` target, .PHONY, help lines; nobody's prerequisite.
- Exit codes 0 / 1 / 2. Exit 2 prints "DID NOT COMPLETE; nothing here says whether the BOM is available". A board whose picks were chosen for a set refuses (exit 2) and names the set. Unknown flag exits 2.

TDD
- RED: `bun test tests/bom/availability.test.ts` -> "Cannot find module '../../tools/bom/availability.ts'", 0 pass 1 fail. After the module existed the makefile test failed until the targets were added.
- GREEN: availability.test.ts 10 pass; tests/cli/perfboard-availability-verb.test.ts 6 pass (exit 0/1/2, set at combined quantities, writes nothing: memory-fs writes empty and the real board directory bytes identical, no flags); bom-set-mk test extended.
- Full: `bun test tests/bom tests/suppliers tests/cli tests/stripboard/temp-scratch.test.ts` 889 pass 0 fail (first run caught a leaked mkdtemp in my test, fixed with freshTempScratch + afterAll(cleanUpTempScratch)). `bun run typecheck` clean. no-direct-calls test 2 pass.

Freeze guards: freeze-check.sh exit 0; staged git diff guard exit 0. tests/fixtures/*.net unchanged. Untracked fab directory untouched.

Self-review
- No network, no ~/.cache, no key reads in tests. The real layer is opened only when no deps are injected, and closed in finally.
- Lookup stops at the first refused lookup; missing client, missing catalog source, no sku, or no buy quantity are failures before any lookup.
- Excluded lines are skipped (not bought).

Concerns
- liveCheck's `today` parameter is still present (unused); remove in a follow-up if wanted.
- Real-site behaviour (Task 6) not exercised.

Fix round 1 (reviewer Minor 2 and 3)
- Change: the verb now refuses before any lookup when make bom's own report says the list is not complete (isComplete/reportText from tools/bom/report.ts): an unpicked required line, a stale bom.json line, an unmet pick, an unknown catalog id. Exit 2, message says the BOM is not an approved complete order, includes make bom's report naming the lines, and points at make bom. For a set, setPickedOrder now also returns incomplete members and the message names the member. With a complete BOM, bom.lines keys equal the order's lines, so every line and extra is still checked.
- Files: tools/bom/run-set.ts, tools/cli/perfboard-availability-verb.ts, tests/cli/perfboard-availability-verb.test.ts.
- New tests: unpicked required line (exit 2, no lookups, line named); stale bom.json line (exit 2, no lookups, line named); set member with unpicked line (exit 2, no lookups, member named). Existing tests still cover a complete BOM checking every line and extra.
- Commands: bun test tests/bom tests/suppliers tests/cli tests/stripboard/temp-scratch.test.ts -> 892 pass 0 fail; no-direct-calls 2 pass; bun run typecheck clean; freeze-check.sh exit 0; staged diff guard exit 0.
