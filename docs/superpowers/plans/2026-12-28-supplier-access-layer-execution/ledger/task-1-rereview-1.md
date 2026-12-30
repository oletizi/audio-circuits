### Finding Verdicts
- **I1: a mid-session store error sends one uncached request** — ADDRESSED. `tools/suppliers/access/access.ts` (diff lines 164-168) now calls `refuseIfStoreFailed()` as the first statement of the `cache.wrap` factory, before `sendOnce`. Keyv emits its "error" event during `get`, before cache-manager calls the factory, so the flag is set by then and the factory throws before anything is queued or sent. The error names the cache file (the creation-time refusal text is reused) and nothing is sent. The new test "refuses, sending nothing, when the store fails after creation" (diff lines 28-46) warms the cache, corrupts the db, -wal and -shm files, and then asserts that the message contains the file path and that `starts.length` has not grown. The implementer reports that it fails when the check is removed. I did not re-run it. The check uses only the existing error flag, with no hand-written caching, so G390 is respected.
- **I2: the retry must sit inside the queue slot, and authorise must come first** — ADDRESSED. In `sendOnce` (diff lines 113-138), `site.authorise(request, auth => sendQueued(...))` runs first, outside any slot, so the token exchange gets its own slot and cannot deadlock. After that, `queueFor(site).add(() => pRetry(() => sendRaw(full), ...))` holds the slot across backoffs, and the old outer `pRetry` is gone. The test "a rate backoff holds the site's queue" (diff lines 48-69) does discriminate. A request added at 50 ms during a 300 ms backoff must be sent last, with paths exactly `[first, first, second]`. Without the hold, the order would be first, second, first. It also asserts a gap of at least 290 ms. G390 is respected: p-queue and p-retry are the only pacing and retry engines.

### New Breakage in the Fix Diff
None Critical or Important.
- **Retry does not re-authorise (Minor).** A retry reuses the already-authorised request, so a token expiring during a long backoff would not be refreshed. Only rate refusals retry, so this is unlikely to matter.
- **The "sent" log (Minor).** It now fires once per attempt, which is reasonable.

### Out-of-Scope Observations
- The `package.json` override `"keyv": "6.2.0"` from the first round (the implementer's concern 2) still needs the controller's acceptance.

### Verdict
**Fix round:** All findings addressed, no new Critical/Important breakage
