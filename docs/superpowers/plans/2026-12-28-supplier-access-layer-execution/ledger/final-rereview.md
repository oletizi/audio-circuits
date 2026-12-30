### Finding Verdicts
1. Important 2 (capture.ts comment): ADDRESSED. tools/suppliers/capture.ts:539-543 now says the answer "may be a cached answer, so it is not proof of what the site stated that day". Capture still learns nothing about age.
2. Important 1 (docs only): ADDRESSED. access.ts:448-450 and CLAUDE.md (new lines after the access-layer paragraph) state the limit is per process, that back-to-back commands each start their own spacing, and that p-retry waits a refusal out. Limiter unchanged.
3. m1 (store-failure text): ADDRESSED for the named case. access.ts:44-48 `storeFailure` is used at :79, and line 155 is the after-send path where "the answer just fetched was not stored" is true. See New Breakage for the other two call sites.
4. m2 (Keyv in-memory fallback): ADDRESSED, and the approach is honest. access.ts:~61-67 does an identity check (`keyv.store !== sqliteStore`), disconnects, and refuses naming the file. The comment says Keyv 6.2 itself throws and that the check cannot be triggered from a test. It is deliberate, labelled dead-by-construction defence. It is not a claimed-tested guard. The existing engines tests still pass, so the identity holds in the normal case.
5. m3 (scan): ADDRESSED. no-direct-calls.test.ts adds BUN_FETCH and HTTP_IMPORT, with planted cases for Bun.fetch, node:http, node:https, bare http and dynamic import("https"). The plant also confirms a layer-internal file is exempt. The header comment says "SPELLINGS, not reachability". I ran the file: it passes.
6. m4 (preconnect comment): ADDRESSED. tests/bom/run.test.ts:231-232.
7. m5 (unused `today`): ADDRESSED. tools/bom/live-check.ts:398, the call in tools/bom/select.ts:425, and every live-check.test.ts call are updated. `today` is still used elsewhere in select.ts (the `date: today` at :433), so nothing is left dangling.
8. m6 (unfailable "writes nothing" test): ADDRESSED. Deleted from tests/bom/availability.test.ts, with the now-unused imports (afterAll, temp-scratch) removed. `fs` and `path` are still used by the makefile test.
9. Task 1 M1 (cacheFile is a directory): ADDRESSED. tests/suppliers/access/engines.test.ts:258-274 asserts the message contains the file and "could not be opened", with zero sends. I ran it: pass (18 pass, 0 fail across engines and no-direct-calls).
10. part-selection README note: ADDRESSED. docs/superpowers/plans/2026-12-27-part-selection-execution/README.md, last line.

### New Breakage in the Fix Diff
- Minor, tools/suppliers/access/access.ts:141 and :152. `refuseIfStoreFailed()` is also called before any send (:141 at entry, :152 inside the wrap factory after a failed store read). There the new `storeFailure` text says "could not store an answer ... the answer just fetched was not stored", which is false, because nothing was fetched. A failed read also reads as a failed store. Behaviour is unchanged. Only the wording is inexact for those two paths. Fix: give the pre-send call sites their own wording, or drop "just fetched".
- No Critical or Important breakage.

### Out-of-Scope Observations
- The m2 identity check is untested code. It is acceptable as stated, but a future Keyv that stops throwing would be the first real exercise of it.

### Verdict
**Fix round:** All findings addressed, no new Critical/Important breakage (one Minor wording inexactness at the pre-send refusal sites).
