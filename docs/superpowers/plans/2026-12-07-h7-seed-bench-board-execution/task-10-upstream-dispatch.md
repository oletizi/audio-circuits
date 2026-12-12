Upstream check: does a newer engine release already fix what fails at 405 mm? (h7 Seed bench board plan, Task 10) -
read this first.

CONTEXT. The pinned layout engine is KiCadRoutingTools v0.21.3 (tools/krt/krt.pin) under .tools/krt, plus three committed
local patches (tools/krt/patches/: route-finalize-strap-floor, place-edge-margin, oracle-via-floor). The board fails at the
largest outline for engine reasons diagnosed in .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-405-report.md -
read it whole; it lists options D1-D5, Z1, Z3, E1, C1, R3 as engine changes. A previous check found upstream v0.23.0
(#1170) already removed one of our patched defects, and that the strap-floor and edge-margin patches are still needed at
v0.24.18. Each further local patch is a cost; re-pinning moves every other engine behaviour too. The controller must
choose between more local patches on v0.21.3 and a re-pin, and needs facts.

QUESTIONS (read the upstream source at its tags; .tools/krt's git already has upstream tags - list them with git tag;
`git show <tag>:<path>` reads a file without checking anything out; read-only network access to the public upstream repo
is fine if a tag is missing):
1. For each engine option in the 405 report (D1, D2, D3, D4, D5, Z1, Z3, E1, C1, R3): does the latest release tag, and
   the default branch head, already behave as the option asks? Cite file:line at that tag and the upstream issue/PR or
   commit that changed it, and the first tag containing it. "Partly" is an answer; say what part.
2. For each of our three local patches: is it still needed at the latest tag (re-check; cite)?
3. What else changed between v0.21.3 and the latest tag that would alter how this repository runs the engine: new
   required flags, renamed or removed flags that tools/pcb/run-layout.ts / run-stage.ts / build/krt/invocations.json /
   the placement-policy.json files pass (list each flag we pass and whether it still exists with the same meaning),
   output-format changes our checks parse (route logs, JSON_SUMMARY, grade output), and Python version requirements.
4. Is there an upstream changelog or release notes? Summarise the entries that touch placement of decoupling capacitors,
   edge connectors, zone containment, clearance relaxation, or routing order / fine-pitch escape.

DO NOT: modify .tools/krt's working tree or checked-out commit (no checkout, no reset, no build, no pip; `git fetch
--tags` is allowed if tags are missing); edit, commit or push anything in this repository; file upstream issues or PRs;
start any layout run. The .tools/krt git remote URL contains a credential: never print, log or quote it (no
`git remote -v`, no `git config --get remote.*`); if a fetch error message would echo the URL, do not print it.

CONSTRAINTS: No `#` inside Bash heredocs or multi-line quoted arguments (write files with the Write tool); no sed writes;
prefer script files. Never type a control-character escape into a tool parameter. No memory files. Do not spawn
subagents. Verify every claim against the source at the tag; say what you read and what you inferred.

REPORT: Write the full report with the Write tool to
.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-upstream-report.md and return only: the latest tag; for each
option and each local patch one line "fixed upstream at <tag> / partly / not fixed"; and the list of flag or format
changes that would affect this repository.
