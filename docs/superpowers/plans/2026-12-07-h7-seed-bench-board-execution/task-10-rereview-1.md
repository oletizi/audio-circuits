Task 10 Stage A scoped re-review 1 (fix diff 7fc3a572..7f047280)

Ran: bun test tests/pcb/size-search.test.ts size-search-integration.test.ts layout-approval.test.ts: 18 pass, 0 fail.
Read the diff of tools/, circuits/ in full.

PER-FINDING

I-1 ADDRESSED. tools/pcb/size-search.ts:160-165 resumes only non-"refused" seeds (done = prior.seeds.filter(verdict !== "refused")) and logs the seeds to be run again; :208-217 throws SEARCH_STOPPED (naming size, count, each seed's message) when no asked seed passed and any refused, so the search never walks on. :104-110 / fromRun makes runner "incomplete" a "fail" naming "<check> (refused)" (R22), so the stop rule cannot loop on it. size-search-cli.ts:19-20,70-93 exits 0 on pass, 3 when exhausted on judged verdicts, 2 on refusal/stop (printed whole). Test "a refused seed is never resumed..." in tests/pcb/size-search.test.ts covers stop, no move to 155, relaunch re-running only the refused seed. R23 matches the code (one refused seed, no pass, stops).

I-2 ADDRESSED. tools/pcb/layout-approval.ts:51-66 refuses any "|" line that is not header/separator/parseable row, naming file:line; :108-112 reports missing kicad-pcb, run.json, any missing input-set role, and "render:" when no render row. Tests in layout-approval.test.ts cover dropped kicad-pcb/run.json/policy rows, dropped renders, 63-digit hash and lost backticks.

R21 ADDRESSED. size-search.ts:62-72 sizeIdentity = sha256 of canonical { inputs: candidateIdentity, seedInputBoard, engineCommit }; :145-148 reads the committed board sha256 (refuses by name if missing) and loadEngine(...).commit (refuses loudly, "make krt", no default); :158 stores and :160-171 compares it. Test "R21: ..." covers a one-byte board change, a different engine commit, and no engine.

m-1 ADDRESSED (R21). m-2 ADDRESSED in code (size-search.ts:162-163 keeps all judged seeds; stop/pass decisions use only asked seeds at :205); untested, as the implementer says. m-3 ADDRESSED in code (size-search-cli.ts:73-82 counts sizes with an end-to-end seed); CLI untested. m-4 ADDRESSED (size-search.ts:107-112, temp file then rename). m-5 ADDRESSED (:83-88 refuses non-string failing entry naming its index). m-6 MOSTLY ADDRESSED: candidate.ts:134, searchOutline argument refusals and outlineLowerBound context (circuits/h7-seed-bench/layout/outline-size.ts:129-140) now say where to fix and why not defaulted; outline-size.ts:111 not checked changed and "runLayout returned no run" (size-search.ts:181) left as is - it is recorded and stops the search, so no consequence. m-7 PARTLY ADDRESSED as the implementer states (first fit now taken from OUTLINE_SEARCH.bench.lowerBound; the CLI remains untested). None of these leftovers is Critical or Important.

NEW ISSUES FROM THE FIX DIFF

Critical: 0.
Important: 0.

Notes below Important (not counted):
- outlineLowerBound (outline-size.ts:129-140) catches and rewraps with a stray try/catch around a single call; harmless.
- readLayoutApproval now refuses any prose table in LAYOUT-APPROVAL.md whose lines start with "|" and are not the role/path/sha256 table; strict, and loud, so acceptable.
- A "fail" recorded for runner "incomplete" with every check passing and no stoppedAt would have an empty failing list; the runner is not shown to produce that, so left.
- Box behaviour through tools/pcb: the diff touches no runLayout/run-layout.ts code; no any/as casts/ts-ignore added; files all under 500 lines (size-search.ts 212, layout-approval.ts 116, size-search-cli.ts 96); relative .ts imports kept.

COUNT: Critical 0, Important 0, Minor 0 new.
