Task 3 report: clients and callers on the access layer; pacing deleted

Commit: 99708a07 (pushed to feature/digital-pedal-platform).

Implemented
- mouserClient(access) and digikeyClient(access) build AccessRequests (contentType set on every request with a body) and parse AccessResponses. No fetch, credentials, URLs, headers, token, pacing or retry remain in them. The copies of isPerMinuteRefusal, the Digi-Key token code and the constants are deleted from mouser.ts and digikey.ts (only access/sites.ts has them).
- SupplierOffer has no `fetched`; its status is OfferStatus (SourceStatus without `seen`). mapMouserStatus, mapDigikeyStatus, parseDetails, parseKeyword take no date. offerToSource(offer, use, today) and refresh.ts write `checked` and status `seen` from their own today. live-check strike text lost "(checked <today>)"; liveCheck's `today` parameter is now unused but left in place (ruling P2 allows only the text change).
- ClientDeps = { access, missing }; OpenAccess type; realClientDeps is async (OpenAccess). supplierClients/buildSupplierClient mark a missing supplier with that message.
- parts.ts: PartsDeps/PartsCliOptions drop fetch/now/wait/log and gain openAccess; lookup, search, source and refresh open the layer after argument validation and close it in a finally (withClientDeps); capture opens it inside captureLookup and closes it in a finally. perfboard-select-verb.ts opens the real layer only when no selectDeps is injected, inside the try, and closes it in finally.
- capture.ts builds its layer through openAccess(observe) and records { method, url: endpointPath, status, text: JSON.stringify(json) }; secrets are read via credentials.ts; final secret scan kept.
- sites.ts: no contentType default; authorise throws "<site> <endpoint>: the request has a body but no contentType, so it was not sent..." (Digi-Key checks before the token exchange). New test in sites.test.ts covers both sites with zero sends.
- Deleted: tools/suppliers/pacing.ts, tests/suppliers/pacing.test.ts, pacing-helpers.ts, mouser-pacing.test.ts; the Digi-Key 120-per-minute pacing test.
- Created: tests/suppliers/access/test-access.ts (testAccess(send, options), testClientDeps(send, readFile, home, observe), freshCacheFile; fresh temp cache each, real site definitions, fake credentials, timing 0/0, temp dirs removed on exit) and tests/suppliers/access/not-found-process.ts (spawned second process).
- Tests rewritten onto testAccess: mouser, digikey, digikey-lookup, status-parsers, capture, source, status-map, refresh*, parts-test-helpers (baseOpts keeps its `fetch` override and now builds openAccess; each verb gets its own fresh cache). Digi-Key token-expiry tests use distinct SKUs so the cache does not hide a token exchange. New: `not-found is a cached answer` (digikey.test.ts: first layer gets the 404 and returns undefined; a spawned process on the same cache file, with a throwing send, prints undefined) and a capture test that refuses and writes nothing when a response echoes a URL with apiKey=.

TDD evidence
- After rewriting tests, before implementation: `bun test tests/suppliers/mouser.test.ts tests/suppliers/digikey.test.ts` gave "1 pass, 39 fail" (e.g. `TypeError: now is not a function` at digikey.ts token(), the old signature).
- After implementation: `bun test tests/suppliers tests/cli tests/bom` gives 853 pass, 0 fail. `bun run typecheck`: only the 7 known errors in task-11b-height-pass/list.ts (none from this work).
- `git ls-files '*.ts' | xargs grep -l "pacing.ts\|createWindowPacer\|RequestPacing"`: no output.
- Direct-call grep (`(^|[^.\w$])fetch\s*\(|globalThis\.fetch|api\.mouser\.com|api\.digikey\.com`) hits:
  - tools/suppliers/access/real.ts:24, send.ts:68, sites.ts:26-27 (inside the layer)
  - tests/bom/run.test.ts:61 (spyOn globalThis fetch that refuses), tests/cli/parts-test-helpers.ts:53,54,72 (fake URL routing), tests/suppliers/access/sites.test.ts:75, tests/suppliers/digikey.test.ts:28,80,143, tests/suppliers/mouser.test.ts:160 (fake URL assertions)
  - No production hit outside tools/suppliers/access/.
- ~/.cache/audio-circuits/suppliers does not exist after the runs: no test opened the real store.
- Freeze guards before commit: freeze-check.sh exit 0; the git diff --cached guard exit 0. The untracked fab directory was not touched.

Self-review
- Credentials only through credentials.ts; no key printed. Files under 500 lines (parts.ts 457, mouser.test.ts 442).
- real.ts and clients.ts import each other (safeErrorMessage / realSupplierAccess); function-only use at call time, so it works, but it is a cycle. Moving safeErrorMessage to its own module would remove it.

Concerns
1. Capture can no longer redact the Digi-Key bearer token, because the layer never shows it the token exchange. It redacts client id, secret and the Mouser key; the final scan covers those. A product response that echoed the token would not be caught. I removed the token from the capture test's echo; recorded responses never echoed it.
2. Pass-status responses (Digi-Key 404) are not redacted by the layer, and the client now quotes the 404 detail unredacted in the "not Digi-Key's Not Found answer" refusal (it no longer holds the secrets). Low risk, but it is a gap the layer could close.
3. A 200 response whose body carries Mouser's `Errors` array is refused by the client's parser AFTER the layer has cached it, so that refusal is cached for the TTL. The layer cannot know; fixing it needs a validity hook in the layer. Same for any other 200 with a body the parser refuses.
4. A cached lookup makes capture record cached responses (not live); capture's "live" comment text still says live.
5. liveCheck's `today` parameter is now unused (left per ruling P2).

Fix round 1 (I1, I2, I3)

Changes
- send.ts: every response body (2xx and pass statuses) is redacted with the request's Authorised.secrets before JSON.parse, so the parsed value the layer stores, what observe sees, and anything a client quotes carry no credential. digikey.ts still quotes the 404 detail; it is now already clean.
- types.ts / sites.ts / access.ts: SiteDefinition gains refusal(response). access.ts calls it inside the retried send; a refusal throws "<site> <endpoint> refused the request (HTTP <status>): <redacted text>", so it is never cached and p-retry's shouldRetry sees it. Mouser: non-empty Errors array is a refusal; isPerMinuteRefusal also matches HTTP 200 with MaxCallPerMinute (not MaxCallPerDay). Digi-Key: undefined. The parsers' own Errors refusal is unchanged.
- Test sites in engines.test.ts and second-process.ts gained refusal.

Covering tests (tests/suppliers/access/redaction-and-refusal.test.ts)
- a 404 and a 200 echoing client id, secret and token: neither the client's error text, the returned json, observe's responses nor the cache bytes (file, -wal, -shm) contain them; positive control: a non-secret marker IS in the file and in the refusal; "<redacted>" appears in observe.
- refused 200 then good 200: second request sent and answered; error text names site, endpoint, HTTP 200, and omits the key.
- 200 with MaxCallPerMinute retried (3 sends); 200 with MaxCallPerDay not retried (1 send).
- capture.test.ts: the token is back in the Digi-Key echo and the assertion over [DK_ID, DK_SECRET, DK_TOKEN] can fail again. The old "capture refuses on an echoed apiKey URL" test is replaced: the layer now rewrites the URL, so capture writes the response with no apiKey= (the final-scan refusal path is no longer exercised by a test).
- parts-errors.test.ts: the Mouser Errors message now reads "... refused the request (HTTP 200): The API key is invalid."

Commands and output
- bun test tests/suppliers tests/cli tests/bom: 857 pass, 0 fail.
- bun run typecheck: only the 7 known task-11b errors.
- freeze-check.sh exit 0; git diff --cached guard exit 0.
