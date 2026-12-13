Outline search order: largest first, then halve (h7 Seed bench board plan, Task 10) - read this first.

WHERE THIS FITS. Task 10 finds the bench board's outline: the side parallel to the Eurorack panel is fixed at 108 mm; the
depth is searched over candidates stepping 5 mm from a computed lower bound (150) to the envelope (405, under 406.4).
Today `bun tools/pcb/size-search-cli.ts <dir> --seeds 1,2,3,4 --jobs 4` walks the candidates ascending and stops at the
first size where any seed passes (tools/pcb/size-search.ts `searchOutline`, tools/pcb/outline-candidates.ts). Each size
takes about 4 hours. THE OWNER HAS CHANGED THE ORDER: docs/known-gaps.md G340 (read it - it is the requirement). In
short:

1. Run the LARGEST candidate first. If no seed passes there (every seed judged "fail"), stop: the search reports that
   the largest size fails, so what fails is not for want of room, prints each seed's failing checks, and exits with the
   existing EXHAUSTED code 3 and a message that says that plainly. If a seed refuses (never judged), the existing
   SEARCH STOPPED behaviour applies unchanged (exit 2, relaunch re-runs refused seeds).
2. If it passes, BISECT over the candidate list (indices, not millimetres, so every probe is a real candidate): keep
   lo = the largest index known to fail (initially "none", i.e. below index 0) and hi = the smallest index known to
   pass; probe the middle index; a pass moves hi down, a fail moves lo up; stop when hi is index 0 or hi - lo == 1. The
   answer is candidates[hi]. A refused size stops the search exactly as now (SEARCH STOPPED); never treat a refused
   size as a fail or a pass.
3. Keep the existing "the engine ran end to end at at least two sizes" rule (size-search-cli.ts lines ~93-101): after
   bisection it is normally met already (the largest size and the answer); if it is not, run the next larger
   unrecorded size(s) as now.
4. Resume by identity stays exactly as it is: a relaunch must replay recorded verdicts without re-running a judged
   seed, and must reach the same probe sequence. The order of probes is a pure function of the candidate list and the
   verdicts so far.

DESIGN. Put the probe order in a new small module, e.g. tools/pcb/outline-bisect.ts, exporting a pure function such as
`nextProbe(candidateCount: number, verdicts: ReadonlyMap<number, "pass" | "fail">): { readonly kind: "probe"; readonly index: number } | { readonly kind: "done"; readonly answer: number } | { readonly kind: "largest-fails" }`
(your call on the exact shape; no defaults, no fallbacks). The driver calls `searchOutline(config, [candidate], seeds,
{ jobs })` for one size at a time (it already supports that: it returns the record, breaks on a pass, throws on refused).
A size "passes" when any seed in --seeds passes, as now. Update the module comments in size-search-cli.ts and
size-search.ts that describe the ascending walk ("the first size that succeeds is taken" etc.) so no comment states the
old order (supersede means delete). Log each probe and why ("PROBE 280x108: bracket 150..405" or similar) so the
detached log shows the bisection.

TESTS (tests/pcb): unit tests of the probe function over the full space: for every possible true threshold index in a
52-candidate list (including "largest fails" and "smallest passes"), simulating monotone verdicts, the function finds
exactly the threshold, never probes the same index twice, and probes at most 1 + ceil(log2(52)) sizes. A test that a
resumed verdict map continues the same sequence. Keep the existing size-search tests passing; adapt the ones that assert
the ascending order to assert the new one (a faithful follow, not a weakening - say in your report which you changed
and why). Write the failing tests first.

RECORD. Write CR-BENCH-OUTLINE-SEARCH in docs/h7-seed-bench/decisions.md if it is not there (check first): the
envelope and lower bound as the plan's decision 13 states them, and the search method as G340 gives it, citing G340 and
saying it replaces the plan's ascending walk; cost if wrong: a non-monotone smaller passing size can be missed (same as
before). Do not edit the plan file.

DO NOT: start the size search or any layout run; stop or touch the running proof process (pid 72886, its child 72894)
or anything under the scratchpad /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/;
touch drafted/h7-seed-bench/h7-seed-bench/size-search*, size-search.json or size-search-records (leave them); edit
the approved criteria (floorplan-intent.json, placement-rules.json, placement-policy.json, route-fab-floor.txt,
h7-seed-bench.kicad_dru, APPROVAL.md in drafted/h7-seed-bench/h7-seed-bench/); edit docs/known-gaps.md. Never edit the
box version (circuits/h7-seed-prototype, drafted/h7-seed-prototype, boards/h7-seed-prototype, docs/h7-seed-prototype;
check with `git diff --quiet 62f46517 HEAD -- <those four>` before every commit) and NEVER touch
drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro. The .tools/krt git remote URL contains a
credential: never print, log, commit or quote it (do not run `git remote -v` there).

CONSTRAINTS: TypeScript with no any, no `as` casts (as const allowed), no @ts-ignore, relative .ts imports with the
extension, files under 500 lines, no fallbacks or defaults (every refusal names what is missing, where to fix it, and
why it is not defaulted). Commit and push early with explicit paths (`git commit -F <msgfile> -- <paths>`); no git
hooks, never --no-verify; no AI attribution in commits (no Co-Authored-By, no Claude lines). No `#` inside Bash
heredocs or multi-line quoted arguments (write files with the Write tool); no sed writes; prefer script files; never
type a control-character escape into a tool parameter. No memory files. Do not spawn subagents. Never say
"production-ready". Run `bun test tests/pcb tests/krt` and classify any failure beyond the 3 known box failures
(anchors-check "anchors survive the run", run-layout R30 "seed input locks J1 and J2", input-set "declares every
role") by running it alone; `bun run typecheck` clean.

REPORT: Write the full report with the Write tool to
.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-bisect-report.md and return only status, commits, a one-line
test summary and concerns.
