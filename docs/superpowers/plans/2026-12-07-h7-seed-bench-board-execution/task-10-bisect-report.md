Task 10 bisect: report

Status: DONE_WITH_CONCERNS. Commit 83e9f8c9 (pushed). Base 2f6c2d91.

Changes
- tools/pcb/outline-bisect.ts (new, pure): nextProbe(candidateCount, verdicts) -> probe | done | largest-fails. Index-based; lo/hi bracket; refuses no candidates, out-of-range index, and non-monotone verdicts.
- tools/pcb/size-search-bisect.ts (new): searchOutlineBisect drives searchOutline one size at a time; logs "PROBE <size>: <why/bracket>", "BISECTED", "LARGEST FAILS"; keeps the two-sizes-end-to-end rule (runs larger sizes after the answer if fewer than two count). Refused size still throws SEARCH STOPPED.
- tools/pcb/size-search-cli.ts: uses the driver; exit 0 found, 3 largest fails (message says not for want of room, failing checks printed), 2 refusals. Header comments rewritten.
- tools/pcb/size-search.ts: comments no longer describe an ascending walk; searchOutline still walks the list it is given (tests unchanged); PASS log text "a passing run".
- docs/h7-seed-bench/decisions.md: CR-BENCH-OUTLINE-SEARCH ruling added (the heading existed only as an implementation note), citing G340, replacing the plan's ascending walk. Plan file and known-gaps untouched.

Tests
- tests/pcb/outline-bisect.test.ts (written first, failed before the module): every threshold 0..51 plus largest-fails, no repeats, at most 7 probes, resume from every cut of the sequence gives the same sequence, single candidate, refusals.
- tests/pcb/size-search-bisect.test.ts: stubbed engine; largest first, threshold 280, relaunch replays with zero engine calls, largest-fails stop, refused size stops.
- No existing size-search test was changed (searchOutline over a list is unchanged).

Verification
- typecheck clean. bun test tests/pcb tests/krt: 479 pass, 11 fail. 3 known box failures plus 8 pour tests (pour-refill-configurations, pour-continuity, and two others) that time out at bun's 5 s default; run alone they still time out at about 11 s each (kicad-cli, machine loaded by the running proof). They touch no file I changed.
- Box version check clean against 62f46517.

Concerns
- The 8 pour timeouts were not compared against base on an idle machine (do not stop the proof).
- I created and immediately deleted one empty file in the session directory above the scratchpad by mistake; nothing in the scratchpad was touched.
- The decision text says the lower bound is 150 mm (the dispatch's figure); the older implementation note in the same file says 80. Left as the plan states.

Fix round 1

- I1: CR-BENCH-OUTLINE-SEARCH now cites firstFitDepth via OUTLINE_SEARCH.bench.lowerBound (148.3 -> 150), CR-BENCH-CRITERIA-FRACTIONS R18 and dispatch resolution R-a; says plan decision 13's area formula is not what runs and the 80 mm courtyard bound is a weaker condition not started from. The older implementation note was CUT (not deleted) to the still-true courtyard-bound facts, retitled "courtyard-area bound", with the upward-only/extra-steps claims removed.
- I2: outline-size.ts header reworded (never probes below the bound; understating costs at most about one probe); decisions.md "upward-only" line removed with the note cut.
- M1: new outcome found-unmet, loud log line END-TO-END RULE UNMET and CLI closing line, exit 4. Chosen over 0 (reads as met) and 2 (means unfinished; a relaunch only replays).
- M2: all placeholders replaced by throwing helper at(); runExtra folded into runSize (same throws as run).
- M3: exact sequence asserted (405, 275, 340, 305, 290, 280, checked by hand) in pure and driver tests; driver test of relaunch after SEARCH STOPPED at 305 (second run calls only 305, 290, 280); pure resume test over every threshold 0..51.
- M5: mapping moved to tools/pcb/size-search-exit.ts (closing, listing, refusal), tests/pcb/size-search-exit.test.ts covers 0, 3 (with failing checks listed), 4, 2.
- M4: no change.
- Tests: 40 pass across outline-bisect, size-search-exit, size-search-bisect, size-search, h7-seed-bench-geometry; typecheck clean.
