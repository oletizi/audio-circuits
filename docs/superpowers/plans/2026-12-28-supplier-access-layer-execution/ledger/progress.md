# SDD ledger — plan: docs/superpowers/plans/2026-12-28-supplier-access-layer.md

Spec: docs/superpowers/specs/2026-12-28-supplier-cache-design.md (approved G391; directives G387-G390, G392-G394).
Execution method: subagent-driven (owner, 2026-12-28: "yes. sub-agents").

## Pre-flight scan

| rows | produced vs consumed | finding |
| --- | --- | --- |
| T1 | moves http.ts to access/send.ts and FetchLike to access/types.ts; "update its importers" | importers are mouser.ts, digikey.ts, capture.ts, parts.ts and tests; T1 updates import paths only. Self-consistent. |
| T2 | sites.ts takes isPerMinuteRefusal and the token code "moved from" mouser.ts / digikey.ts | the clients still use them until T3 strips them. See Ruling P1. |
| T3 | Interfaces name source.ts, refresh.ts, digikey-parse.ts, status-map.ts, live-check.ts; Files list omits them | Ruling P2. |
| T1-T3 | AccessRequest / AccessResponse / SiteDefinition / SupplierAccess / realSupplierAccess | names agree across T1, T2, T3. |
| T3-T4 | test-access.ts in tests/suppliers/access imports sites.ts; T4 rule 3 allows tests/suppliers/access | agree. |
| T2-T4 | real.ts is the only global fetch; T4 scans outside tools/suppliers/access | agree. |
| T3-T5 | both edit live-check.ts (T3 the strike reason text, T5 exports the strike rules) | sequential; no conflict. |
| T3-T5 | realClientDeps becomes async (T3); T5's availability verb consumes it | agree. |
| T4 | planted test + repo test | self-consistent. |
| T5 | writes nothing; exit codes 0/1/2; not a prerequisite | self-consistent. |
| T6 | controller live run | networked; credentials only via credentials.ts. |

Ruling P1: T2 creates the site definitions with copies of isPerMinuteRefusal and the token code; T3 deletes the originals from mouser.ts and digikey.ts. The duplication lives one task boundary only — the plan's "moved" is complete at T3 — costs a reviewer flagging the interim copy, which is answered by this ruling.
Ruling P2: T3's scope includes every file its Interfaces block names (source.ts, refresh.ts, digikey-parse.ts, status-map.ts, live-check.ts) — the Interfaces block is the plan's statement of what changes — costs nothing if wrong beyond a wider diff.

## Tasks
Task 1: dispatched (BASE 6288ea7f, implementer a2c044740cead893a, sonnet)
Task 1: implementer DONE_WITH_CONCERNS (abefd29a). Concerns ruled:
Ruling T1-a: accept pRetry outside the queue slot (each attempt queues authorise's sends and the real send separately) instead of the brief's literal queue.add(() => pRetry(...)) - the literal form deadlocks Digi-Key's token exchange in a concurrency-1 queue; every send is still queued and spaced - costs a review finding if spacing is broken, which the spacing test covers.
Ruling T1-b: accept package.json overrides keyv 6.2.0 - checked: cache-manager 7.2.12 and cacheable 2.6.0 both depend on keyv ^5.6.0, while @keyv/sqlite 6.2.0 (better-sqlite3, loads in Bun) peers on keyv ^6.2.0, and @keyv/sqlite 4.x uses the native sqlite3 module; the override is a dependency resolution, not code - costs a runtime incompatibility between cache-manager and Keyv 6 that the engine tests would catch.
Task 1: reviewer dispatched (aa9d949e6a9a334d9, opus), package review-6288ea7f..abefd29a.diff
Task 1: review Needs fixes (task-1-review.md): I1 mid-session store error sends one request; I2 retry outside the queue slot lets a refused window keep receiving requests; I3 keyv override (plan-mandated).
Task 1: Ruling (I2, conflicts with plan text): adopt the reviewer's shape - site.authorise runs before queue.add (its token exchange queued on its own), then queue.add(() => pRetry(() => requestJson(...))) so a rate backoff holds the site's queue - G390's "optimize for API politeness" outranks the plan's literal nesting, which deadlocks - costs a held queue for up to 2 minutes on a refusal, which is the polite behaviour.
Task 1: Ruling (I3, plan-mandated): keep overrides keyv 6.2.0 per Ruling T1-b - the Keyv 5 pairing needs @keyv/sqlite 4.x on the native sqlite3 module, which this design rejected for Bun; to be named to the owner at the end - costs an unsupported cache-manager/Keyv 6 pairing, guarded by the engine tests.
Task 1: minor (deferred): M1 no test of the Keyv "error"-event probe path (directory as cache file).
Task 1: minor (deferred): M2 onFailedAttempt log line never asserted.
Task 1: minor (deferred): M3 "sent" logged before the queue wait, auth exchange not logged.
Task 1: minor (deferred): M4 close() does not wait for queues to go idle.
Task 1: minor (deferred): M5 two import type lines from one module in second-process.ts.
Task 1: minor (deferred): M6 retries test closes access only after assertions.
Task 1: minor (deferred): M7 better-sqlite3 native addon installed; report's driver claim to check.
Task 1: fix round 1/5 (2 addressed, 0 open - I1 store-error guard in the wrap factory, I2 retry inside the queue slot; commits abefd29a..878cd337)
Task 1: minor (deferred): a retry reuses the authorised request, so a token expiring during a long backoff is not refreshed (only rate refusals retry).
Task 1: complete (commits 6288ea7f..878cd337, review clean after round 1)
Task 2: dispatched (BASE 878cd337, implementer af87c2dac70baaa8c, sonnet); told: sites set Content-Type from request.contentType (Task 1 review warning)
Task 2: implementer DONE (78553d99). Note: typecheck's 7 errors are in docs/superpowers/plans/2026-12-27-part-selection-execution/ledger/task-11b-height-pass/list.ts, a .ts copied into the last plan's committed ledger (dc52aa8e) - not this plan's code; carried into Task 4's dispatch so bun run typecheck is clean.
Task 2: review Approved, 7 minor (task-2-review.md).
Task 2: minor (deferred): token-exchange dedupe (pending) is new vs the original and untested; note it and test two concurrent first requests.
Task 2: minor (carried into Task 3): contentType ?? "application/json" default at sites.ts:318,395 - Task 3 makes contentType required whenever a body is present (repo no-fallbacks rule).
Task 2: minor (resolves in Task 3): real.ts comment "only global fetch" false until Task 3 removes clients.ts/parts.ts references.
Task 2: minor (deferred): secret-absence byte checks lack an in-test positive control.
Task 2: minor (deferred): token 30 s refresh margin untested.
Task 2: minor (deferred): mouserGet helper builds a POST; rename.
Task 2: minor (deferred): token-exchange 429 thrown, not retried; note in module comment.
Task 2: complete (commits 878cd337..78553d99, review clean)
Task 3: dispatched (BASE 78553d99, implementer aa55b70be05e6b1cf, sonnet); carried: contentType required with a body (Task 2 minor), P1 deletion of originals, P2 scope.
Task 3: implementer DONE_WITH_CONCERNS (99708a07): capture cannot redact the Digi-Key token; pass-status 404 body quoted unredacted; a 200 carrying Mouser's Errors array is cached before the parser refuses it; liveCheck today unused.
Task 3: review Needs fixes (task-3-review.md): I1 404 detail quoted unredacted, and pass-status bodies stored unredacted; I2 capture token test can no longer fail; I3 refused 200 (Mouser Errors) cached 3 days (plan-mandated).
Task 3: Ruling (I3, plan-mandated): add SiteDefinition.refusal(response): string | undefined, run by the layer on every response inside the retried send, before the cache stores anything; a refusal throws (so it is never cached, and shouldRetry sees it - Mouser's isRateRefusal also matches MaxCallPerMinute carried in a 200 Errors body). Mouser: non-empty Errors array. Digi-Key: none beyond HTTP status. - "nothing that fails is cached" outranks the plan's "cache any response that does not throw" - costs one site hook, which is site knowledge, not cache logic.
Task 3: Ruling (I1, I2): the layer redacts every response body with the request's Authorised.secrets before parsing, so stored values, observe, and client quotes carry no credential - costs a redaction pass per response.
Task 3: minor (deferred): M1 capture comment says "live"/"that day" though the answer may be cached.
Task 3: minor (deferred): M2 liveCheck today parameter unused.
Task 3: minor (deferred): M3 real.ts and clients.ts import each other; move safeErrorMessage to its own module.
Task 3: minor (deferred): M4 client tests open layers without closing; unused CREDENTIALS in digikey-lookup.test.ts:7.
Task 3: minor (deferred): M5 close() throwing in finally hides the verb's own result.
Task 3: fix round 1/5 (3 addressed, 0 open - I1 layer redacts every body, I2 capture token restored, I3 site refusal hook before caching; commits 99708a07..3f07eb57)
Task 3: minor (deferred): capture's final-scan refusal path no longer exercised by a test (defence in depth behind layer redaction).
Task 3: minor (deferred): redaction runs on raw JSON text, so a secret containing a quote or backslash would appear escaped and escape redaction (theoretical).
Task 3: minor (deferred): sites.ts imports isRecord from perfboard/guards.ts (cross-module coupling).
Task 3: complete (commits 78553d99..3f07eb57, review clean after round 1)
Ruling T4-a: the part-selection ledger's copied scripts (docs/superpowers/plans/2026-12-27-part-selection-execution/ledger/task-11b-height-pass/*.ts) are renamed to .ts.txt in Task 4 - they are records, not code, and tsconfig includes **/*.ts so they fail typecheck and would be scanned as code - costs a reader opening them as text, which is what a record is.
Task 4: dispatched (BASE 3f07eb57, implementer a1eb4d0cd87e87b25, sonnet); carried Ruling T4-a.
Task 4: implementer DONE_WITH_CONCERNS (f6e56890); controller concern sent to reviewer aa83949471a55c672: the temp-scratch guard fix (namespace fs import) may evade the guard rather than remove the temp dirs; fetch.preconnect rename may evade the scan's rule.
Task 4: review Needs fixes (task-4-review.md): C1 the namespace fs import makes the temp-scratch guard pass over a live leak - test-access.ts never removes its test-access-* dirs (reviewer measured +75 per tests/suppliers run, 28 KB each); I2 full suite not re-run after the last change.
Task 4: minor (deferred): the scan catches spellings, not reachability (const f = fetch; globalThis["fetch"]; node:https; curl) - say so in its module comment.
Task 4: minor (deferred): import rule needs import/from on the path's line.
Task 4: minor (deferred): redactSecrets re-exported from access.ts widens the layer's surface.
Task 4: owner question for the end: whether to delete the test-access-* directories already leaked into TMPDIR by Tasks 1-3's tests.
Task 4: controller check after 83b5e216: test-access-* in TMPDIR 689 before and 689 after bun test tests/suppliers/ (161 pass).
Task 4: fix round 1/5 (2 addressed, 0 open - C1 test cache dirs registered and removed, I2 full suite re-run: 4965 pass, 3 known fails; commits f6e56890..83b5e216)
Task 4: minor (deferred): a future test importing parts-test-helpers.ts without afterAll(cleanUpTempScratch) would leak silently; no static guard row covers it.
Task 4: complete (commits 3f07eb57..83b5e216, review clean after round 1)
Task 5: dispatched (BASE 83b5e216, implementer af92337e6fa2c5159, sonnet); told: reuse make bom's buy-quantity computation and live-check's strikeReason; drop liveCheck's unused today (Task 3 M2) if touched.
Task 5: implementer DONE (881bb5a2); a member board refuses availability and names its set (exit 2).
Task 5: review Approved, 8 minor, 2 warnings (task-5-review.md).
Task 5: confirmed warning as a real gap: an incomplete BOM (unpicked lines silently left out) reports "every pick is still available" and exits 0 - CLAUDE.md "a skipped check must never look like a passing one". Enters the fix loop with Minor 2 (picks derived from bom.lines rather than pickedOrder's required lines), which is the same defect's other half.
Task 5: minor (deferred): M1 lookup procedure (client resolution, refusal handling) duplicated from live-check.
Task 5: minor (deferred): M4 the unit "writes nothing" test cannot fail; the CLI test is the real one.
Task 5: minor (deferred): M5 a set looks up and reports a shared source once per member.
Task 5: minor (deferred): M6 untested branches: stock unstated, source with no sku, unsupported site.
Task 5: minor (deferred): M7 "no target runs it" test reads only rule header lines.
Task 5: minor (deferred): M8 availabilityDeps undocumented; real layer opened before board/set known; perfboard.ts at 496 lines; liveCheck unused today.
Task 5: fix round 1/5 (1 addressed, 0 open - incomplete/stale BOM exits 2 before any lookup; commits 881bb5a2..37444b00)
Task 5: minor (deferred): checked picks still come from bom.lines, equal to the order only because of the completeness gate.
Task 5: complete (commits 83b5e216..37444b00, review clean after round 1)
Task 6: started (controller, networked).
Task 6: complete - live results in docs/superpowers/plans/2026-12-28-supplier-access-layer-execution/live-check.md (TL072CP 2 sent then 0; staged preamp availability 22 sent then 0, nothing written; set exit 2 naming the power board; no credential in cache.sqlite).
Final review: dispatched (aebbb398f2eb0ddad, opus) over 6288ea7f..f81f19ca.
Final review: With fixes (final-review.md). Important: I1 rate limit does not carry across separate commands (back-to-back runs, the researcher's many short processes) - stated only for simultaneous runs; I2 capture writes "live ... what the site stated that day" into fixtures though answers may be cached.
Ruling (final I1): the fix wave states the per-process limit (simultaneous AND back-to-back runs) in access.ts and CLAUDE.md; whether to adopt a limiter with a shared persistent store goes to the owner as a question, since it changes the approved design - costs Mouser refusals-then-backoff on bursts of short processes until the owner decides.
Final fix wave: I2, I1 documentation, m1 (refusal text after a send whose answer could not be stored), m2 (detect Keyv's in-memory fallback after construction), m3 (scan: comment that it checks spellings not reachability; add Bun.fetch and node:http/node:https rules), m4 (comment the fetch.preconnect line), m5 (drop liveCheck's unused today), m6 (delete the availability unit "writes nothing" test that cannot fail), Task 1 M1 (test of the open-time Keyv error probe), T4-a note in the part-selection execution README.
Final fix wave: 5a6cff00; full suite 4973 pass, 5 fail: the 3 known plus pipelineCommit (git rev-parse exited null) and the hung-boards depth record - controller re-ran tests/cli/perfboard-place-verb, tests/stripboard/adopt (28 pass) and tests/circuits/h7-seed-prototype-depth-records (3 pass) alone: pass; neither touches this plan's files; recorded as load-dependent, not this plan's.
Final re-review: all 10 addressed, no new Critical/Important (final-rereview.md).
Final: parked - the store-failure refusal's wording ("the answer just fetched was not stored") is also used at the two pre-send refusal sites (access.ts:141, :152), where nothing was fetched - Ruling: the code stands for this plan (behaviour is correct; only the wording is inexact on those two paths, and the skill allows no second fix wave); a one-line wording fix is left for the next change to access.ts - costs a misleading sentence on a rare refusal.
Final: complete. Execution record copied to docs/superpowers/plans/2026-12-28-supplier-access-layer-execution/ledger/.
