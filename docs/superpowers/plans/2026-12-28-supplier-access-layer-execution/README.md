Supplier API access layer: execution record

This directory is the record of how the supplier access-layer plan
(docs/superpowers/plans/2026-12-28-supplier-access-layer.md) was carried out. It is not findings.
docs/known-gaps.md is what binds; the owner's directives behind this work are G387-G394 there.

What was built

Every request to Mouser or Digi-Key now goes through one access layer, tools/suppliers/access/. Inside it, a
read-through cache (cache-manager over a Keyv SQLite store at ~/.cache/audio-circuits/suppliers/cache.sqlite, 3-day
expiry) answers repeats, and a per-site queue (p-queue, with p-retry for "too many requests") spaces what goes out.
None of that is hand-written: the engines are configured. The Mouser and Digi-Key clients only build requests and
read answers, and carry no date. A test (tests/suppliers/access/no-direct-calls.test.ts) fails on a direct call
anywhere else. `make availability` checks an approved parts list against the sites when someone asks; nothing else
runs it.

What the live run showed

live-check.md: a repeated lookup sent nothing; `make availability` on the staged preamp sent 22 requests the first
time and none the second, and wrote nothing; the six-board set refused, naming the power board as incomplete; the
real cache file holds none of the supplier keys.

What is still open

- The rate limit holds within one command. Separate commands, at the same time or one after another, each start their
  own spacing, so many short commands in a row can still reach a site's limit, after which p-retry waits the refusal
  out. A limiter sharing one count across commands would need the owner's decision (ledger, final I1).
- package.json forces keyv 6.2.0 under cache-manager, which declares keyv 5 (ledger, Ruling T1-b).
- About 689 test cache directories that earlier tests in this plan left in the system temp directory are still
  there; the leak itself is fixed (ledger, Task 4).
- Deferred minor findings are listed in ledger/progress.md, with the final review's triage in ledger/final-review.md.

Files here

- live-check.md: the live run's commands and counts.
- ledger/: the controller's ledger (progress.md, every ruling), each task's brief and report, every review and
  re-review, and the final review and its fix report. The diff files the reviewers read are not kept; they
  regenerate from `git diff`.
