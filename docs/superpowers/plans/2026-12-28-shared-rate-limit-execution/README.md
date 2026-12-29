Shared supplier rate limit: execution record

This directory records how docs/superpowers/plans/2026-12-28-shared-rate-limit.md was carried out. It is not
findings; docs/known-gaps.md is what binds, and the owner's directives behind this work are G395 (the rate limit is
enforced at the API level) and G396 (library versions are the agent's call), with G390 and G392.

What was built

The access layer's per-process p-queue spacing is gone. Each site now has one budget shared by every process, kept
by rate-limiter-flexible's Drizzle store over drizzle-orm's bun-sqlite driver in
~/.cache/audio-circuits/suppliers/ratelimit.sqlite: Mouser one request per 2,000 ms and 1,000 a day, Digi-Key one per
500 ms and no daily cap (it publishes none). A spent daily cap refuses without sending. Every request sent takes a
slot, retries and the Digi-Key token exchange included.

What the live run showed

live-check.md: two lookups started together sent their Mouser requests 2,006 ms apart and their Digi-Key requests
502 ms apart; a repeat lookup sent nothing.

Decisions taken on the owner's behalf

- Opening a new limiter file from several processes at once can hit "database is locked" when switching to WAL. The
  switch is retried with p-retry on that one SQLite error code only. Cost if wrong: a slower first open under
  contention.
- A rate backoff in one process no longer holds the site for other processes; each attempt waits for its own slot.
  Cost if wrong: during a Mouser per-minute refusal, other commands keep sending one request per 2 s and may be
  refused too, each then backing off.
- A spent budget or a limiter store failure is never retried. A daily cap that is not a positive whole number, or an
  interval of 0, is refused when the layer opens.
- Not fixed: if the computer's clock is set back, waiting commands can stall quietly until the clock catches up. The
  engine's own deadline option would not shorten that wait. Recorded in the spec's Known imprecision.
- Recorded, not fixed: a command killed while waiting has spent one daily point it never sent.

Files here

- live-check.md: the live run.
- ledger/: the controller's ledger, the task brief and report, the task review, the final review, the fix report and
  the re-review. The diff files the reviewers read are not kept; they regenerate from `git diff`.
