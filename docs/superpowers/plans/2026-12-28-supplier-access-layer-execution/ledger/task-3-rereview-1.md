### Finding Verdicts
- I1: ADDRESSED. send.ts:367-374 redacts every body (2xx and pass status) before JSON.parse; stored value, observe and client quotes carry the redacted text. redaction-and-refusal.test.ts:121-146 checks error text, returned value, observe output and cache bytes (file, -wal, -shm) for client id, secret and token, with positive controls (MARKER present, "<redacted>" present). Not run.
- I2: ADDRESSED. capture.test.ts:232 restores DK_TOKEN in the echoed body; the assertion can fail again.
- I3: ADDRESSED. types.ts:512-515 adds SiteDefinition.refusal; access.ts:334-341 runs it inside the pRetry callback before the cache stores, throws on refusal (not cached, shouldRetry sees it); sites.ts:444-452 mouserRefusal (non-empty Errors); Digi-Key undefined; isPerMinuteRefusal matches HTTP 200 and still excludes MaxCallPerDay (sites.ts:426). Tests redaction-and-refusal.test.ts:160-189 cover refused-then-good (2 sends), MaxCallPerMinute retried (3 sends), MaxCallPerDay not retried (1 send).
- G390: no violation; no hand-written caching/expiry/persistence/pacing logic.

### Flagged side effects
1. Mouser message "(HTTP 200)": acceptable; deliberate, needed for the retry match; test updated (parts-errors.test.ts:34).
2. Capture final-scan path untested: Minor. It is now defence in depth behind the layer's redaction; capture.test.ts:262-293 proves the real behaviour (key redacted in the written file). Recommend one test feeding the scan an unredacted capture, not blocking.

### New Breakage in the Fix Diff
None at Critical/Important.
- Minor, send.ts:370: redaction on raw JSON text would miss a secret containing " or \ (escaped in body); theoretical for keys/tokens.
- Minor, sites.ts:450: any non-empty Errors on a 200 is a refusal; matches the ruling.

### Out-of-Scope Observations
- sites.ts:396 imports isRecord from ../../perfboard/guards.ts, coupling suppliers tooling to perfboard.
- The 200 retry path matches on error-message text, consistent with the existing 403/429 handling.

### Verdict
**Fix round:** All findings addressed, no new Critical/Important breakage
