## Global Constraints

- No caching, expiry, persistence, merge, staleness or pacing logic is written here (G390). Expiry, storage and
  read-through are cache-manager's and Keyv's; spacing is p-queue's; retry and backoff are p-retry's. Code here only
  configures them, builds requests, attaches credentials, and parses responses.
- No caller can bypass the cache or the queue, ask whether an answer was cached, or learn its age (G388, G390).
- Expiry: `SUPPLIER_CACHE_TTL_MS = 3 * 24 * 60 * 60 * 1000`.
- Store: `~/.cache/audio-circuits/suppliers/cache.sqlite` (built from the home directory; never inside the
  repository). Keyv namespace `suppliers-v1`.
- Rate: Mouser one request per 2,000 ms (30 a minute); Digi-Key one per 500 ms (120 a minute). p-queue with
  `concurrency: 1, intervalCap: 1, interval: <ms>`, so requests are evenly spaced, never bunched at a window edge.
- Retry: Mouser's per-minute refusal (HTTP 403 or 429 naming `MaxCallPerMinute`, not `MaxCallPerDay`) and Digi-Key's
  HTTP 429 are retried twice, 60,000 ms apart (p-retry `retries: 2, minTimeout: 60_000, factor: 1`). Mouser's
  `MaxCallPerDay` and every other error are not retried.
- Nothing that fails is cached: a thrown error passes through `wrap` and stores nothing. A pass status (Digi-Key's
  404 for a product it does not list) is an answer and is cached.
- The cache key is site, method, endpoint path and body. No credential (Mouser apiKey, Digi-Key client id, client
  secret, bearer token) is ever in a key, a stored value, an error, a log line or a capture.
- Digi-Key's token exchange goes through the Digi-Key queue and never through the cache. The token is held in memory
  until 30 s before it expires, as today's code does (moved, not rewritten).
- A cache store that cannot be opened or that reports an error refuses loudly, naming the cache file, and sends
  nothing. Measured before this plan: with an unopenable path, cache-manager returned the fetched value and stored
  nothing while Keyv emitted three "error" events, so a silent bypass is the engines' default and must be refused.
- Supplier credentials are read only by tools/suppliers/credentials.ts. Never print, log or commit a key; never read
  ~/.config/digikey/ or ~/.config/mouser/ directly.
- Client code knows nothing about where a supplier answer came from (G392). A parsed offer carries no date: the
  `fetched` field and the parsers' `today`/`fetched` parameters are removed. Where a command writes a catalog entry
  (`source`, `refresh`), the `checked` and status `seen` dates it writes are the date that command wrote the entry.
- A BOM is an approved parts list and needs no lookups (G393). `make bom`, `make check`, the catalog's stored prices
  and the stale-price report are not touched by this plan.
- Repository rules: no `any`, no `as` except `as const`, no ts-ignore, relative `.ts` imports, files under 500 lines,
  no fallbacks, refusals name what is missing. No `#` in Bash heredocs or multi-line quoted arguments (write a file
  and use `git commit -F`); no `sed` writes; no AI attribution in commits; commit and push each task with explicit
  paths. Both freeze guards exit 0 before every commit:
  `bash docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics-execution/freeze-check.sh` and
  `git diff --cached --quiet 2cb8598c2690bd60a4c49769d3d8ee1ab2921197 -- ':(glob)circuits/h7-seed-stack/*.ts' circuits/h7-seed-stack/drawing circuits/h7-seed-stack/footprints.pretty ':(glob)drafted/h7-seed-stack/h7-seed-stack-*/*.kicad_sch'`.
- Never add or delete the untracked `drafted/h7-seed-stack/h7-seed-stack-seed/fab/h7-seed-stack-seed-fab/`.
- Every test uses its own temporary cache file. No test may open the real `~/.cache` store or touch the network.

## Review Focus

1. An unopenable or failing cache file: the layer refuses at creation, naming the file, with zero sends (Task 1,
   `refuses a store it cannot open`).
2. Credentials in the store: after Mouser and Digi-Key requests, the SQLite file's bytes contain no apiKey, client
   id, client secret or token (Task 2, `stores no credential`).
3. A refusal followed by a success: a 500, a network failure, invalid JSON, or a per-minute refusal that outlasts its
   retries is not cached, so the next identical request is sent again (Task 1 `caches no failure`, Task 2
   `exhausted retries are not cached`).
4. Digi-Key's "Requested Product ... Not Found" 404 is cached: a second `lookupSku` for that SKU in a new process
   returns `undefined` with no send (Task 3, `not-found is a cached answer`).
5. Two processes using one cache file at the same moment both finish with every entry stored, no "database is
   locked" refusal (Task 1, `two writers`; @keyv/sqlite's `busyTimeout: 10_000` is configuration).

