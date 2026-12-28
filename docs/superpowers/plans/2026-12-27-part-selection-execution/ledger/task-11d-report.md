Task 11d report: pace Mouser requests

Limit and source
- Mouser Search API: up to 30 calls per minute, 1,000 per day, from Mouser's own page https://www.mouser.com/en/api-search/. That page refused automated fetches (bot wall; WebFetch timed out), so I read the figures as that page's text via web search results, not the raw page. The live 403 MaxCallPerMinute from 11c confirms a per-minute cap exists. Cited in a comment in tools/suppliers/mouser.ts with this caveat.

Design
- tools/suppliers/pacing.ts: RequestPacing { now, wait, log } and a sliding-window pacer (limit 30 per 60 s, plus 1 s margin).
- mouserClient(credentials, fetch, today, pacing): every request (lookup, lookupSku, search) goes through one send() that paces, and retries a 403/429 naming MaxCallPerMinute (not MaxCallPerDay) after waiting 60 s, up to MOUSER_MAX_RETRIES = 2 retries (three attempts; reason in code comment). Each retry prints to stderr: endpoint, sku or keywords, wait, retry n of 2. The original error is rethrown when the bound is hit. MaxCallPerDay and every other refusal unchanged.
- Wiring: ClientDeps gains wait and log (real: setTimeout, stderr write) in clients.ts; buildSupplierClient passes them. No defaults inside the client.

Deviations (files outside the brief's list)
- tools/cli/parts.ts: PartsDeps is passed structurally as ClientDeps and CaptureDeps, so it had to gain wait and log (log defaults to the verb's error stream, i.e. stderr). Minimal edit; needed to typecheck.
- tools/suppliers/capture.ts: CaptureDeps gained wait and log; passes them to mouserClient.
- Existing tests updated for the new fourth argument (mouser.test.ts, status-parsers.test.ts, capture.test.ts) via tests/suppliers/pacing-helpers.ts (fake clock whose wait advances time).

Red / green
- New tests tests/suppliers/mouser-pacing.test.ts (6 tests): 31st lookup waits (first 30 do not); 403 retried then succeeds with stderr line containing sku; 429 retried; MaxCallPerDay not retried, no wait; persistent refusal stops at bound (3 fetches, 2 logs); search and lookup share the window.
- Red: before the code existed the file failed to load (tools/suppliers/pacing.ts and MOUSER_MAX_RETRIES absent): 0 pass, 1 fail, 1 error. I did not separately demonstrate per-test assertion failures.
- Green: bun test tests/bom tests/suppliers tests/cli: 792 pass, 0 fail. bun run typecheck clean.

Digi-Key finding
- Published Product Information limit: 120 per minute and 1,000 per day (the developer portal's rate-limit documentation requires login; I saw the figures only through web-search summaries, not the page). A 150-lookup live check could in principle exceed 120 per minute if every call were Digi-Key and each returned in under about 0.4 s, but sets are ordered at the Mouser primary site and the daily 1,000 cap, which pacing cannot wait out, is the more binding limit. Not paced, no tests, no change to digikey.ts. If a Digi-Key-heavy check ever hits 429, createWindowPacer can be reused there with limit 120.

Commits: see git log (single commit "Mouser client: pace to 30 calls per minute and retry MaxCallPerMinute").
No live network calls were made to the supplier APIs (only two documentation page fetches).

Fix round 1

Done: window tests (tests/suppliers/pacing.test.ts: staggered calls, expiry edge at +60000 vs +59999 ms, calls freed after a wait; mouser-pacing.test.ts: retry counts against the window); Digi-Key paced at 120 per minute through the same pacer (token exchange counted), with a test; Mouser comment now says the figures are from search-result text, not the page; log assertion tightened to "waiting 60 s"; bound test asserts literal 3 fetches and 2 logs.
Digi-Key comment: 120 per minute and 1,000 per day were read 2026-12-27 from web-search summaries of the login-walled developer portal.

Mutation red evidence (each break applied to the source, tests/suppliers run, source restored; script and raw output in the scratchpad task-11d/mutate.py and mutation.out; nothing broken was committed). Failing tests per mutation:
MUTATION: pacer waits a whole minute every 30th call -> failing: 3
    a call exactly one window after the first is allowed; one millisecond earlier waits
    after the wait, the calls whose slots expired go through without waiting again
    calls staggered across the minute: the 31st waits only for the oldest to expire
MUTATION: window check dropped (never waits) -> failing: 7
    Digi-Key requests are paced at 120 per minute: the 121st request in a minute waits
    a call exactly one window after the first is allowed; one millisecond earlier waits
    a retry counts against the window: after refusal + retry, only 29 more calls fit
    after the wait, the calls whose slots expired go through without waiting again
    calls staggered across the minute: the 31st waits only for the oldest to expire
    keyword search and lookup obey the same pacing
    the 31st request inside one minute waits for the window; the first 30 do not
MUTATION: eviction edge >= changed to > -> failing: 2
    a retry counts against the window: after refusal + retry, only 29 more calls fit
    after the wait, the calls whose slots expired go through without waiting again
MUTATION: MaxCallPerDay retried (any TooManyRequests retried) -> failing: 1
    MaxCallPerDay is never retried: it refuses naming Mouser, with no wait
MUTATION: retry bound 2 -> 3 -> failing: 1
    a persistent MaxCallPerMinute refusal is retried the bound and no more, then refuses
MUTATION: no retry at all -> failing: 2
    a MaxCallPerMinute 403 is waited out, reported on stderr with the sku, and retried to success
    a persistent MaxCallPerMinute refusal is retried the bound and no more, then refuses
MUTATION: retry bypasses pacer (acquire once, outside loop) -> failing: 1
    a retry counts against the window: after refusal + retry, only 29 more calls fit
MUTATION: Mouser requests unpaced (acquire no-op) -> failing: 3
    a retry counts against the window: after refusal + retry, only 29 more calls fit
    keyword search and lookup obey the same pacing
    the 31st request inside one minute waits for the window; the first 30 do not
MUTATION: Digi-Key requests unpaced -> failing: 1
    Digi-Key requests are paced at 120 per minute: the 121st request in a minute waits
