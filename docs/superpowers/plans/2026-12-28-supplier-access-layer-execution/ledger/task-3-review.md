Task 3 review: clients and callers on the access layer (78553d99..99708a07)

I read the diff in two passes: production code first (lines 2313 to 4010), then tests (lines 1 to 2312). I made four focused checks outside the diff:
- tools/suppliers/access/access.ts:114-133, to see what is cached and what is observed.
- tools/suppliers/access/send.ts:87-102, to see whether pass-status bodies are redacted.
- tests/suppliers/access/sites.test.ts:122-141, to confirm the deleted Mouser retry tests still have coverage.
- tools/cli/parts.ts:447, to confirm a top-level catch exists for a layer-open failure.

Spec Compliance: ✅, with two ⚠️ items

Everything in the brief is in the diff:
- Clients. mouserClient(access) and digikeyClient(access) only build AccessRequests and parse AccessResponses (mouser.ts:3654-3698, digikey.ts:3400-3454). No fetch, URL, credential, header, token or pacing code is left in either. isPerMinuteRefusal and the token code exist only in sites.ts (P1).
- No dates on offers. SupplierOffer has no `fetched` field. Its status is OfferStatus = Omit<SourceStatus,"seen"> (types.ts:3966-4000). The parsers take no date (digikey-parse.ts, status-map.ts:3910-3950).
- Dates come from the writer. source.ts:3829-3856 and refresh.ts:3761-3777 write `checked` and `seen` from their own today.
- live-check. The strike text dropped "(checked <today>)" (live-check.ts:2336).
- ClientDeps is { access, missing }. realClientDeps is async (clients.ts:3006-3044). buildSupplierClient throws the `missing` reason, and supplierClients records it as missing-credentials (P2).
- Every caller closes the layer: withClientDeps in parts.ts:2461-2468, capture.ts:2940-2944, and perfboard-select-verb.ts:2715-2717. perfboard select opens the real layer only when no deps are injected.
- Capture records { method, url: endpointPath, status, text: JSON.stringify(json) } through observe and keeps the final scan.
- contentType. Both clients set it. sites.ts:2756-2765 refuses a body with no contentType. Digi-Key checks this before the token exchange, and a new test shows zero sends (sites.test.ts:224-240). This is item (c).
- The pacing files are deleted.
- The `not-found is a cached answer` test uses a spawned process and a send that throws (digikey.test.ts:1012-1024). Not-found-process.ts is in the diff.

The deleted mouser-pacing retry behaviour is still covered by tests:
- MaxCallPerMinute through 403 and 429 is retried.
- MaxCallPerDay is not retried.

Both are in sites.test.ts:122-141. The stderr assertion that the retry log carries no apiKey went with the old tests and was not carried over.

⚠️ 1. The diff cannot show whether Mouser ever answers HTTP 200 with a non-empty `Errors` array: for example InvalidApiKey, or a rate refusal. The existing test fixture does this (mouser.test.ts:1264-1272), and Issue I3 turns on it.

⚠️ 2. The diff cannot show the test and typecheck results. The report says 853 pass, plus 7 known typecheck errors elsewhere. I did not re-run them.

Strengths

- The clients are now thin: they build requests and parse responses. That matches G388/G390, and nothing is left that could bypass the layer.
- G392 holds in the client code. Offers carry no date or provenance. `seen` and `checked` are applied only where an entry is written. observe is shown cached and live answers alike, so it cannot tell them apart.
- The contentType default is replaced with a refusal that says what is missing and why. It runs before the Digi-Key token exchange, so nothing is sent.
- The parsing, exact-match, paging and refusal-text assertions in mouser.test.ts, digikey.test.ts and digikey-lookup.test.ts are kept one-for-one. Only `fetched` and `seen` were removed, which is correct.
- The token-expiry tests use distinct SKUs so the cache cannot hide a token exchange. This keeps the tests meaningful rather than weakening them.
- A new capture test refuses a response that echoes an apiKey URL (capture.test.ts:502-520).
- The not-found test really crosses a process boundary, with a send that throws.

Issues

Critical: none found. I found no credential that actually leaks and no client-side knowledge of whether an answer came from the cache or how old it is.

Important

I1. The Digi-Key 404 detail is quoted unredacted, and pass-status bodies are cached unredacted. This is a regression in this task (implementer concern 2).
- Where: digikey.ts:3436. The old line ran `redactSecrets(detail, secrets(), ...)`. The new one quotes `${detail}` raw.
- Why the layer doesn't catch it: send.ts:87-102 parses a pass-status body without redacting it, and access.ts:125 stores that parsed value.
- Effect: a Digi-Key 404 problem body that echoes the client id would be printed in the refusal. safeErrorMessage scrubs only `apiKey=` and `Bearer`, not the client id. The same body would also be stored in the SQLite file. The constraint forbids a credential in any error or stored value. Before this task the error path was covered.
- Fix: in the layer, run every response body's text, pass status and success alike, through redactSecrets with Authorised.secrets before parsing. Then the stored value, observe and every client quote are all clean. Add a test: a 404 problem body that echoes the client id, asserting both the error text and the cache file's bytes.

I2. Capture can no longer redact the Digi-Key bearer token, and the test that would have caught that was made vacuous (implementer concern 1).
- capture.test.ts:450 removed DK_TOKEN from the echoed body. The assertion at :473, `for secret of [DK_ID, DK_SECRET, DK_TOKEN]`, is still there, but it now tests nothing for the token.
- capture.ts:2909-2917 builds its secrets list without the token, so the final scan cannot catch it either.
- The constraint says no bearer token in a capture. This is a dropped redaction assertion, which the brief counts as a finding.
- Fix: the same as I1. If the layer redacts observed and stored bodies with the site's live secrets, the token is covered. Then restore the token in the Digi-Key echo and keep the assertion.

I3. A 200 that the parser refuses is cached for the 3-day TTL (implementer concern 3). This is plan-mandated: the plan's split, with the layer caching any non-throwing response and the client parsing afterwards, produces it.
- access.ts:125 caches every non-throwing response. mouser.ts:3591-3600 (parseErrors) and the Digi-Key USD check refuse only after that.
- Worst case: Mouser InvalidApiKey answered as a 200 with `Errors`. The cache key leaves out the apiKey by design, so the refusal keeps being replayed for 3 days after the user fixes the key. The same applies to a 200 rate refusal and to any malformed 200.
- This breaks the constraint "nothing that fails is cached".
- Fix: give SiteDefinition a body check that runs inside sendOnce, before wrap stores. For Mouser, a non-empty `Errors` array throws. A thrown error stores nothing, and the request is sent again next time.
- Add a test: a 200 with `Errors`, then a valid 200. The second request must be sent.

Minor

M1. Capture's fixture claims are wrong when the answer came from the cache. capture.ts:2967-2969 writes "A live ... lookup ... captured <today> ... what the site stated that day". The answer may be up to 3 days old, as the module comment at :2837-2839 itself says. Reword it, for example: "answers as of no earlier than <today minus TTL>", or simply drop "live" and "that day".

M2. liveCheck's `today` parameter is now unused (live-check.ts:2347). Remove it, or record why it stays. P2 limited the change to the text, but a dead parameter invites someone to reuse it as a date.

M3. Import cycle: real.ts:10 imports safeErrorMessage from clients.ts, and clients.ts:2995 imports realSupplierAccess from real.ts. Move safeErrorMessage into its own module.

M4. Test layers that are never closed. digikey-lookup.test.ts, digikey.test.ts, mouser.test.ts and status-parsers.test.ts each open a layer per test and never close it. That leaves SQLite handles and queues open until the process exits. Also, CREDENTIALS appears to be imported but unused in digikey-lookup.test.ts:7, and there is a stray blank line at :563.

M5. Errors thrown in `finally` can mask the result. In perfboard-select-verb.ts:2716 and parts.ts:2466, an error from close() inside `finally` would replace the verb's own result or error. A close failure should be reported, not allowed to mask.

Assessment

Task quality: Needs fixes.

Reasoning: The migration is faithful and G388/G390/G392 hold in the client code. But I1 removes a redaction that was enforced before, on an error path and in the stored value. I2 empties out the capture token assertion. I3 lets a refused answer be cached, against an explicit constraint. All three need fixing in the layer, with tests, before this can be trusted.
