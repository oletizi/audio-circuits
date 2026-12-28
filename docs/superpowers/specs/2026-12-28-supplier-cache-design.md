Supplier API access layer, with a read-through cache: design

Status: proposed, awaiting the owner's review.

Why

Two owner directives, verbatim in docs/known-gaps.md:

- G387: supplier API calls are cached, with a sensible expiry measured in days, using an off-the-shelf library that
  declares the policy.
- G388: "You need a common api access layer with a read-through cache built in behind it so caching and policy is not
  optional. No client code should be able to call apis directly."

Until now nothing was cached. Every `make select` asked Mouser and Digi-Key about every chosen part, and after a live
check rejected a part, the next round asked about all of them again. That is how the six-board order hit Mouser's
per-minute limit.

Goals

- Exactly one module sends requests to a supplier API: the access layer. Its cache, expiry and pacing are inside it
  and cannot be switched off by a caller.
- Everything else reaches a supplier only through it: the Mouser and Digi-Key clients (which keep only their request
  shapes and response parsers), catalog refresh, select's live stock check, the part researcher's searches, and
  capture.
- A check that can fail enforces this.
- The expiry is declared once, as a setting the library enforces, not as logic written here. A stock or price answer
  up to that age is accepted (G387).

Non-goals

- No cache of refusals. A rate limit, a 4xx/5xx other than a site's "not found", or no network is never stored, so a
  refusal is retried on the next run.
- Nothing is written to disk that could hold a credential (below).

Approaches considered for the cache library

1. An HTTP cache that follows the sites' cache headers (for example make-fetch-happen). Rejected: Mouser's lookups and
   Digi-Key's keyword search are POST requests, which HTTP caches do not store, and the expiry would be whatever the
   sites' headers say rather than a policy declared here.
2. Keyv or cacheable with an SQLite store. Rejected: @keyv/sqlite depends on better-sqlite3, a native module that Bun
   does not load.
3. flat-cache 6 (MIT, same maintainers as Keyv and cacheable, built on cacheable). It is pure JavaScript, stores to a
   file, and enforces a declared `ttl` on read. This is the choice.

Design

- The access layer (tools/suppliers/access/) is the only holder of a fetch function. It takes a request (site,
  method, endpoint path, body) and, in order: looks the request up in the cache; on a hit, returns the stored response;
  on a miss, waits its turn under that site's pacing, sends the request, stores a successful response, and returns it.
- The site clients no longer receive a fetch function. They receive the access layer, build requests, and parse what
  it returns. Pacing moves from the clients into the layer.
- Cache key: site, method, endpoint path and body. The credential is never part of the key or the stored value:
  Mouser's apiKey travels in the query string, which the layer adds when sending and leaves out of the key, and
  Digi-Key's bearer token travels in a header.
- The one call not cached is Digi-Key's token exchange, because its response is a credential. It still goes through
  the layer (and its pacing); the token stays in memory only, as now. This is the only exception, and the layer names
  it rather than letting a caller ask for it.
- Every stored response carries the date it was fetched. Offers carry that date up to their callers. select's
  `liveCheck` records the oldest fetch date among the answers it used, and BOM.md states it, so a three-day-old stock
  figure is never presented as today's.
- Capture records what the layer returns. On a cache hit that is the body the site sent on the stored date, and the
  fixture records that date.
- Expiry: 3 days, declared as flat-cache's `ttl`.
- Location: ~/.cache/audio-circuits/suppliers/, outside the repository, so nothing is committed. Deleting that folder
  clears it.
- Persistence (G389): the cache is on disk, not in memory. At the start of every run the layer loads the file; each
  stored response is written to disk before the request that fetched it returns (flat-cache's `save()` after every
  store, not its timed `persistInterval`), so a run that is stopped or fails part-way keeps every answer it already
  got. The expiry is stored with each entry, so it holds across runs. Tests prove it: one process stores an answer,
  a separate process started afterwards gets it without a request; an entry past 3 days on an injected clock is
  fetched again; a run killed after its first store leaves that store on disk.
- Several runs at once (for example a researcher and a select) may share the file. Each write re-reads the file
  and merges before saving, so one run never wipes another's entries; the builder confirms this with a test of two
  writers.

Enforcement

A unit test scans every TypeScript file in the repository outside tools/suppliers/access/ and fails on any of:

- a call to the global `fetch`, or an import of a fetch library;
- a supplier API host name (api.mouser.com, api.digikey.com);
- an import of the access layer's sending internals.

Tests reach the layer by injecting a recording fake in place of the real fetch, and that injection point is in the
access layer only. Before it is relied on, the test is shown to fail on a planted direct call.

Left to the builder

- The exact key encoding, and how the fetch date is stored beside the response.
- How the layer's files are split, within the 500-line limit.
