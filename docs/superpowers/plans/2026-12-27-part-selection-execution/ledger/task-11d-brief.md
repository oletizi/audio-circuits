Task 11d brief: pace Mouser requests so a large live check can finish

Where this fits: Task 11c ran `make select` live. The staged preamp selected (4823bb3b). The h7 stack set (six boards,
one order) refused on every attempt: Mouser answered HTTP 403 `MaxCallPerMinute`. tools/bom/live-check.ts sends one
lookupSku per chosen source back to back, with no pacing, so any order with more Mouser sources than one minute allows
can never finish. The refusal path itself worked as designed (nothing written, supplier named). Read
.superpowers/sdd/2026-12-27-part-selection/task-11c-report.md for the run.

Requirement:
1. Mouser's published API limits are 30 calls per minute and 1,000 per day. Confirm the per-minute figure from Mouser's
   own API documentation or the API's response before using it (Mouser's API help pages; search the web if needed) and
   cite where you read it in a code comment. Do not guess a number.
2. Pace every request the Mouser client makes (tools/suppliers/mouser.ts, `mouserClient`) so it never exceeds that
   per-minute limit. Put the pacing in the client, so source adds, refresh and the live check all obey it, not in
   live-check.ts alone. Inject the clock and the wait (for example `now: () => number` and `wait: (ms) => Promise<void>`)
   through the client's construction in tools/suppliers/clients.ts, the way `fetch` and `today` are injected now, so
   tests run without real waiting. No fallback defaults inside the client: the wiring in clients.ts supplies the real
   ones.
3. A 403 or 429 that still names `MaxCallPerMinute` is retried after waiting out the minute, a bounded number of times
   (state the bound and why in a comment); `MaxCallPerDay` is never retried and refuses as today. Every other refusal
   is unchanged. A retry is printed to stderr with the sku and the wait, so a long run is visibly waiting rather than
   hung.
4. Digi-Key: check tools/suppliers/digikey.ts for the same problem (its published per-minute limit). Pace it the same
   way only if its documented limit could be hit by a set-sized live check (about 150 lookups); otherwise state in your
   report why not.
5. Tests first (TDD): with a fake clock and fake wait, show (a) 31 lookups wait before the 31st, (b) a
   MaxCallPerMinute 403 is retried and then succeeds, (c) MaxCallPerDay is not retried and refuses, (d) the retry bound
   is honoured. Show each test failing before the code.
6. Do not run live network calls. The controller re-runs the live select afterwards.

Files you may edit: tools/suppliers/*.ts, tests/suppliers/*. Nothing else. Keep files under 500 lines.

Verification: `bun test tests/bom tests/suppliers tests/cli` and `bun run typecheck` both clean.

Commit with explicit paths and push. Before every commit run both freeze guards; both must exit 0:
- bash docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics-execution/freeze-check.sh
- git diff --cached --quiet 2cb8598c2690bd60a4c49769d3d8ee1ab2921197 -- ':(glob)circuits/h7-seed-stack/*.ts' circuits/h7-seed-stack/drawing circuits/h7-seed-stack/footprints.pretty ':(glob)drafted/h7-seed-stack/h7-seed-stack-*/*.kicad_sch'

Rules: TypeScript with no any, no `as` except `as const`, no ts-ignore, relative .ts imports. Supplier credentials are
read only by tools/suppliers/credentials.ts: never read, print, log or commit a key. No subagents. No memory files. No
AI attribution in commits. No `#` in Bash heredocs or multi-line quoted args (Write the message, `git commit -F`). No
sed writes. Stage explicit paths only; never add drafted/h7-seed-stack/h7-seed-stack-seed/fab/h7-seed-stack-seed-fab/.
Scratch in /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/task-11d/.

Report: Write it to .superpowers/sdd/2026-12-27-part-selection/task-11d-report.md (the limit and its source, design,
red/green evidence, Digi-Key finding, commits). Reply in under 10 lines: status, commits, tests, concerns, report path.
