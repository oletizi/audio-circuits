Supplier API access layer: design

Status: approved by the owner, 2026-12-28 (docs/known-gaps.md G391).

Why

Four owner directives, verbatim in docs/known-gaps.md G387-G390. In short: one common access layer is the only way to
reach a supplier API; a read-through cache with a multi-day expiry is built into it and cannot be bypassed; the cache
persists on disk across runs; rate limiting is built into it, so callers never have to be polite themselves; and
caching and rate limiting come from robust, standard engines, configured rather than written. The aim is politeness
to the APIs, not speed.

Until now nothing was cached, and pacing was hand-written (tools/suppliers/pacing.ts). Every `make select` asked
Mouser and Digi-Key about every chosen part, and after a live check rejected a part, the next round asked about all
of them again. That is how the six-board order hit Mouser's per-minute limit.

The engines (configured, not written)

- Read-through cache: cache-manager 7 (MIT), its `wrap(key, fetch)` call. On a hit it returns the stored response; on
  a miss it calls `fetch`, stores the result with the declared expiry, and returns it. A failed fetch throws and
  nothing is stored. Expiry, lookup and storage are all cache-manager's.
- Persistent store: Keyv 6 with @keyv/sqlite 6 (MIT; the Keyv project's own SQLite adapter). The cache is one SQLite
  file, written by SQLite on every store, safe for several runs at once, and kept across runs until entries expire.
  Measured under this repository's Bun (1.3.8) before writing this: one process stored an answer, and a second,
  separate process got it back with no call to the source.
- Rate limiting and retry: p-queue (MIT), one queue per site, with its own interval cap (Mouser 30 calls a minute,
  Digi-Key 120, the figures the current pacing uses), and p-retry (MIT) for retrying a site's "too many requests"
  answer with backoff. Mouser's daily-limit answer is never retried, as now.

The access layer (tools/suppliers/access/)

- It is the only module that holds a fetch function or sends a request to a supplier. It takes a request (site,
  method, endpoint path, body) and returns the response.
- Its whole behaviour is the engines in order: `cache.wrap(key, () => queue.add(() => retry(() => send(request))))`.
  So a cached request never touches the queue, and an uncached one always waits its turn.
- Configuration, in one place: expiry 3 days; store ~/.cache/audio-circuits/suppliers/cache.sqlite (outside the
  repository; deleting it clears the cache); the queue caps above.
- The cache key is site, method, endpoint path and body. Credentials are never in the key or the stored response:
  Mouser's apiKey is added to the query string when sending, and Digi-Key's token travels in a header.
- Digi-Key's token exchange goes through the queue but not the cache, because its answer is a credential and must
  not be written to disk. The token is held in memory for its lifetime, as now.
- Callers do not see, and cannot ask about, whether an answer came from the cache or how old it is. BOM.md and the
  liveCheck record keep stating only the date select ran.

What changes for everything else

- The Mouser and Digi-Key clients keep only building requests and parsing responses. They are given the access layer
  in place of a fetch function, and their pacing code goes.
- tools/suppliers/pacing.ts and its tests are deleted (superseded).
- refresh, select's live check, the part researcher and capture are unchanged in what they do; they reach the sites
  only through the clients, and so only through the layer. Capture records what the layer returns.

Enforcement

A unit test scans every TypeScript file outside tools/suppliers/access/ and fails on a call to the global `fetch`,
an import of a fetch library, or a supplier API host name. It is shown to fail on a planted direct call before it is
relied on. Tests of the layer inject a fake sender in place of the network, at that one point.

Known limit, stated rather than solved

p-queue limits the rate within one run. Two runs at the same moment each keep to the cap, so together they could
exceed it. Rate limiting that spans processes needs a shared server (Redis, with a library such as Bottleneck's
clustering), which this project does not run. With the cache in place, a second run mostly reads the cache instead
of calling the site.

Left to the builder

- How the layer's files are split, within the 500-line limit.
- The exact form of the cache key.
