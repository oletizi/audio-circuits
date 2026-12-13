Placer and routing-order fixes (h7 Seed bench board plan, Task 10, controller ruling R33) - read this first.

WHERE THIS FITS. The outline search (owner decision G340) ran the largest size, 405 x 108, first; all four seeds failed for
reasons more room does not fix. Read the diagnosis whole: .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-405-report.md
(it names the engine lines and options D1-D5, Z1-Z3, E1, C1-C3, R1-R3). Read also task-10-upstream-report.md: upstream
retired this placer at v0.23.7 (place_simple.py replaces place_seed.py), fixed E1 at v0.21.5 (#797, commit 11baa9f8c), and
its new placer has no flag for the owner's 2 mm part-to-part gap (G315) and needs a new authored --groups input.

RULING R33: stay on the pinned v0.21.3 and fix the engine with committed local patches, plus one tooling change. A re-pin
would change the approved placement-policy.json (both boards), lose G315's 2 mm flag path, and need a new criteria input;
that is the owner's, and is not done now. Cost if wrong: we carry more local patches on a placer upstream no longer
maintains. No approved criteria file changes (floorplan-intent.json, placement-rules.json, placement-policy.json,
route-fab-floor.txt, h7-seed-bench.kicad_dru, APPROVAL.md). Ruling R33a, the box: these patches change how the box
version would place if re-run. That is accepted where the change moves placement toward the box's OWN approved criteria
(its floorplan-intent.json also binds decaps at 10 mm and has zones and edge connectors) - the same reasoning as R32a. No
box file is edited. Say in the record, per patch, what changes for the box. If any patch would make a box run violate a
box criterion it met before, STOP and report.

THE WORK, in this order, each its own committed patch file under tools/krt/patches/ (a `patch` line with a comment in
krt.pin, applied by tools/krt/acquire.ts like the others, named in the stamp identity, refusing loudly if it no longer
applies), with tests in tests/krt that fail on the unpatched engine and pass on the patched one:

1. DECAPS (report D1, D2, D3, D4 together - the largest failure, 31-32 per seed). The seeder must seat EVERY bound decap
   (the intent's decaps block: bound = not exempt) within decaps.max_distance_mm of the IC it decouples, choosing the IC
   the way the grader does (D4: the grader's four-or-more-pads test, so C5/C7 measure against the IC the grade uses -
   read the grader to match it exactly, and say where), seating all same-rail caps of a supply pin (the hf/bulk pair),
   sending no bound cap to the generic board-centre stage, and seating decaps BEFORE the zone pack fills round the ICs.
   A cap that cannot be seated within the limit is reported loudly by name with the reason - not parked silently.
   Upstream v0.23.7's simple.py:897-921 matches caps to supply-pin sites; read it for the idea, but this is a patch to
   v0.21.3's seeder, not a port.
2. EDGE JUNCTIONS (Z1, and J35's edge_connector). Each edge connector's along-edge position comes from its declared zone
   (the part of the named edge inside that zone), spreading connectors of one zone within that zone's span, instead of
   spreading the whole edge in ref order (seeder.py ~1012-1060). The courtyard-to-edge seat (0.5 mm, R31) is unchanged.
3. EXCLUSIVE ZONES (E1). Backport upstream #797 (commit 11baa9f8c, v0.21.5) as narrowly as it can be taken: another
   block's exclusive zone is a keep-out for a part not assigned to it. Say whether the 0.5 mm zone tolerance still lets a
   part stand inside an exclusive zone, and if so, close that for exclusive zones only.
4. SEARCH WINDOW (C1). Before seating a part at reduced courtyard clearance, search its whole zone (not the fixed 60 mm
   window, seeder.py ~607-645) at full clearance. Reduced clearance stays the last resort and stays reported.
5. ROUTING ORDER (R1, tooling only, no engine patch). In tools/pcb/run-layout.ts / run-stage.ts: route the fine-pitch
   codec parts' nets first, then the rest, using the policy's allowed --nets. Which nets are "fine-pitch" must come from
   the board itself (pad pitch measured from the footprints, with the threshold stated and its reason), never a typed
   list of refs. Check the route policy (placement-policy.json route.allowed / required) permits exactly what you pass;
   if it does not, STOP and report - do not edit the policy. R2 (--grid-step) is NOT in scope: it changes an approved file.

For each step: `make krt`, `make krt-preflight`, re-record build/krt/invocations.json if the identity changes it (as
3a9969e3 did). Then run ONE layout of the bench at 405x108 seed 1 in a scratch directory under
/private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/placer-fix/
(stage it the way tools/pcb/size-search.ts stages a candidate and run run-layout-cli; nohup; one process at a time) after
step 1, and again after all five, and report per run: decap_distance, zone_containment, zone_exclusive, edge_connector,
courtyards_overlap / drc errors, unconnected items, kept-parts, and every check's status, against
drafted/h7-seed-bench/h7-seed-bench/size-search/405x108/runs/1 as baseline. You may return DONE with the final proof run
LAUNCHED (log path, pid) if it outlasts you; say so plainly.

Record CR-BENCH-ENGINE-DECAPS, -EDGE-ZONES, -EXCLUSIVE, -SEARCH-WINDOW and CR-BENCH-ROUTE-ORDER in
docs/h7-seed-bench/decisions.md, each with what changes for the box (R33a) and the cost if wrong.

DO NOT: edit the approved criteria; edit docs/known-gaps.md; start the size search; touch
drafted/h7-seed-bench/h7-seed-bench/size-search* (read only - the baseline runs live there); re-pin the engine; file
upstream issues or PRs. Never edit the box version (circuits/h7-seed-prototype, drafted/h7-seed-prototype,
boards/h7-seed-prototype, docs/h7-seed-prototype; check `git diff --quiet 62f46517 HEAD -- <those four>` before every
commit) and NEVER touch drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro. The .tools/krt git
remote URL contains a credential: never print, log, commit or quote it (no `git remote -v`).

CONSTRAINTS: TypeScript with no any, no `as` casts (as const allowed), no @ts-ignore, relative .ts imports, files under
500 lines; Python patches keep the engine's style. No fallbacks or defaults: every refusal names what is missing, where to
fix it and why it is not defaulted. Commit and push early with explicit paths (`git commit -F <msgfile> -- <paths>`); no
git hooks, never --no-verify; no AI attribution in commits (no Co-Authored-By, no Claude lines). No `#` inside Bash
heredocs or multi-line quoted arguments (write files with the Write tool); NO sed writes (use the Edit tool); prefer
script files; long runs `nohup <cmd> > <log> 2>&1 &`. Never type a control-character escape into a tool parameter. No
memory files. Do not spawn subagents. Never say "production-ready". Run `bun test tests/pcb tests/krt` (use
--timeout 60000 if the pour tests time out) and classify any failure beyond the 3 known box failures (anchors-check
"anchors survive the run", run-layout R30 "seed input locks J1 and J2", input-set "declares every role") by running it
alone; `bun run typecheck` clean.

REPORT: Write the full report with the Write tool to
.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-placer-report.md and return only status, commits, a one-line test
summary, the proof runs' figures (or log path and pid) and concerns.
