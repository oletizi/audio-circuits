Shared supplier rate limit: design

Status: approved by the owner, 2026-12-28 ("yes", to the design as stated in conversation). Owner directive
G395 in docs/known-gaps.md; G390 (standard engines only) and G396 (library versions are the agent's call) also bind.

Intent

The owner: "the rate limit should be enforced at the api level." A supplier site's limit is one budget for that
site, shared by every command and process that reaches it through the access layer (tools/suppliers/access/).
Today each process starts its own p-queue spacing, so commands run together or back to back can exceed the site's
limit between them.

Goals

- One shared per-site spacing across all processes: Mouser one request per 2,000 ms (Mouser publishes 30 calls a
  minute), Digi-Key one per 500 ms (the current values, unchanged).
- A shared daily cap where the site publishes one: Mouser 1,000 calls a day (https://www.mouser.com/apihome).
  Reaching it stops the request with an error naming the site and when the budget frees, without waiting and
  without sending. Digi-Key publishes no fixed daily figure (it is assigned per key and reported in response
  headers), so no daily cap is configured for it; a Digi-Key refusal still surfaces loudly through the existing
  path.
- A waiting command waits quietly; client code does not change (G392).

Non-goals

- No change to the cache, its expiry or its store.
- No reading of a site's rate-limit response headers to tune the budget.

Anti-goals

- Hand-written pacing, counting or window logic (G390). The engine is configured, never re-implemented.
- A silent fallback to a per-process or in-memory limiter when the shared store cannot be opened or fails. That
  refuses, as the cache store does.

Approaches

1. rate-limiter-flexible's SQLite store (RateLimiterSQLite). Rejected: it accepts only sqlite3, better-sqlite3 or
   knex clients; under Bun the native sqlite3/better-sqlite3 addons are the problem that ruled out Keyv 5, and
   bun:sqlite's Database fails its better-sqlite3 duck-type check.
2. rate-limiter-flexible's Drizzle store (RateLimiterDrizzle) over drizzle-orm's bun-sqlite driver, waited on
   with RateLimiterQueue. Chosen. A throwaway spike started three processes at once, each taking 4 slots of a
   one-per-second limit from one SQLite file: all 12 slots came 996-1008 ms apart, interleaved across processes.
3. Bottleneck clustering or rate-limiter-flexible's Redis store. Rejected: needs a Redis server running, which
   nothing here has.

Design

- Store: a SQLite file beside the cache, ~/.cache/audio-circuits/suppliers/ratelimit.sqlite, opened with
  bun:sqlite (WAL, busy timeout), through drizzle-orm, as rate-limiter-flexible's Drizzle store. Creating its one
  table is the documented setup for that store, not policy.
- Per site: an interval limiter (1 point per the site's interval, waited on through RateLimiterQueue) and, where
  the site has a published daily cap, a daily limiter (cap points per 86,400 s) that is consumed without waiting
  and refuses when spent. Neither has an insurance (in-memory) limiter.
- Every request actually sent takes a budget slot: each retry attempt and the Digi-Key token exchange included.
  p-queue is removed from the layer (supersede means delete). p-retry stays for "too many requests" refusals.
- The interval must be greater than zero; a site configured with 0 is refused, since the engine reads a zero
  duration as "never resets".
- CLAUDE.md's access-layer paragraph and the layer's own comment lose the "holds within one process" caveat and
  say the limit is shared through ratelimit.sqlite; deleting that file resets the budgets.

Left to the builder

- The exact module split inside tools/suppliers/access/, the error wording, and test timings.
- How tests point the limiter at a temporary file (as they do for the cache).

Known imprecision

- The daily window starts at the first request and runs 24 hours; Mouser does not say when its day resets, so
  the two can disagree and Mouser can still refuse. That refusal is loud (isPerMinuteRefusal excludes
  MaxCallPerDay, so it is not retried).
- A request interrupted or killed while queued for its interval slot has already spent one daily point
  (the daily point is taken before the wait). This errs towards the cap, never past it.
- A per-minute refusal retried by p-retry no longer holds the site's other requests during the backoff (the
  per-process queue that did is gone). This matters only if the key is used outside this layer or by
  concurrent same-site requests; neither happens today. rate-limiter-flexible's `block(key, secDuration)`
  on the site's interval key would hold every process if it ever does.
- A clock stepped backwards can make queued commands wait out the difference. The engine's own deadline
  argument does not help: its expiry sweep only runs when the wait timer fires, which is after that wait.
