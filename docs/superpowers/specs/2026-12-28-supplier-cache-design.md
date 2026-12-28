Supplier lookup cache: design

Status: proposed, awaiting the owner's review.

Why

The owner's directive, verbatim in docs/known-gaps.md G387: supplier API calls are cached, with a sensible expiry measured
in days, using an off-the-shelf library that declares the policy. Until now nothing was cached. Every `make select`
asked Mouser and Digi-Key about every chosen part, and after a live check rejected a part, the next round asked about
all of them again. That is how the six-board order hit Mouser's per-minute limit.

Goals

- Every supplier lookup goes through the cache: catalog refresh, select's live stock check, the part researcher's
  searches. Capture is the one exception (below).
- The expiry is declared once, as a setting the library enforces, not as logic written here.
- A stock or price answer up to the expiry's age is accepted (G387).

Non-goals

- No change to pacing (tools/suppliers/pacing.ts). It still governs the calls that do go out.
- No cache of refusals. A rate limit, a 4xx/5xx, or no network is never stored, so a refusal is retried on the next run.
- Nothing is cached on disk that could hold a credential.

Approaches considered

1. An HTTP-level cache (for example make-fetch-happen) that follows the sites' cache headers. Rejected: Mouser's
   lookups and Digi-Key's keyword search are POST requests, which HTTP caches do not store, and the expiry would be
   whatever the sites' headers say rather than a policy declared here.
2. Keyv or cacheable with an SQLite store. Rejected: @keyv/sqlite depends on better-sqlite3, a native module that Bun
   does not load.
3. flat-cache 6 (MIT, same maintainers as Keyv and cacheable, built on cacheable). It is pure JavaScript, stores to a
   file, and takes a `ttl` setting that it enforces on read. This is the choice.

Design

- A wrapper around the SupplierClient interface (tools/suppliers/types.ts) caches `lookup`, `lookupSku` and `search`.
  The key is the supplier, the method and its arguments. The stored value is the parsed offer list, which holds no
  credential. Digi-Key's login token stays in memory only, as now.
- "The site does not list this part" is an answer and is cached. A thrown error is not.
- Expiry: 3 days, declared as flat-cache's `ttl`.
- Location: ~/.cache/audio-circuits/suppliers/, outside the repository, so nothing is committed. Deleting that folder
  clears it.
- Each stored answer carries the date it was fetched. select's `liveCheck` records the oldest fetch date among the
  answers it used, and BOM.md states it, so a three-day-old stock figure is never presented as today's.
- The cache is built in tools/suppliers/clients.ts, where clients are built, so refresh, select, the researcher and
  capture all get it without each knowing about it. Tests inject a temporary cache folder and a clock.

Left to the builder

- The exact key format, and how the fetch date is stored beside the value.

Agent's call, for the owner to overrule: capture (`bun run parts capture`) skips the cache. Its purpose is recording
what a site actually sends to make a test fixture, and a fixture recorded from the cache would not be a capture.
