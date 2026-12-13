Task 10 scoped re-review 2: 7f047280..dc89df89 (fix round 3)

Ran (read-only): tests/pcb/size-search.test.ts, layout-approval.test.ts, run-layout-pour.test.ts: 18 pass, 0 fail. The running search was not touched.

Verdicts

1. Pour bug: ADDRESSED.
   - tools/pcb/run-layout.ts: `pourNet(config)` returns `pourSubject.groundNet`; the pour step uses it (the `const net = pourNet(config)` line inside routeAndCheck, before `fill(...)`). The bench's pcb-board.json:16 declares groundNet "/GND". pt2399-core declares "GND".
   - A board with no pourSubject and no named entry is refused with a message saying it is not defaulted. `preflightLayout` calls `pourNet(config)` first, so the refusal comes before hours of seeding.
   - The pour stop message now names the net when route_planes.py exits 0 and writes nothing. run-layout-pour.test.ts drives the real engine with an absent net and passes.
2. R24: ADDRESSED. `fromRun` in tools/pcb/size-search.ts (new `GRADE_VIOLATIONS = 4`; "fail" iff gradeFailed or some check has status "fail"; otherwise "refused"). A seed that judged nothing is "refused", and the existing stop/resume rules treat "refused" as stopping the search and re-running on relaunch. tests/pcb/size-search.test.ts "R24" covers the 150x108 shape, an incomplete run, and the pass case.
3. R25: ADDRESSED. `--jobs` is required in size-search-cli.ts (`/^[1-9]\d*$/`, no default), and `searchOutline` refuses jobs < 1 (not defaulted). `bounded()` runs seeds at most `jobs` at once. Each seed runs in its own process (`seedInProcess`), with its own `runs/<seed>/` and its own `seed-<seed>.log`. The test asserts max concurrency 2 of 4 seeds, whole records, no `.writing` file left, and per-seed run dirs and copies.

Focus points

(a) POUR_NET_WITHOUT_POUR_SUBJECT = { "h7-seed-prototype": "GND" }: an explicit, named, exported per-board statement. It is keyed on `config.basename`, which is "h7-seed-prototype" in that board's pcb-board.json. The comment states why, says it is to be deleted once the box declares pourSubject, and says plainly that the box's real ground net is "/GND", so a box run still stops at the pour as before. A test pins the map's contents and the box's result. It is not a hidden default: any other board without pourSubject throws. The box's runner behaviour is unchanged ("GND" before and after), and no box files are edited. Acceptable.

(b) Counting placement-grade exit 4 as "fail": it cannot make a refused or defective later step look like a judged size. `fail` needs a check that judged the seed failing, or exit 4, which is the grader's own "graded successfully, error-severity violations found" (a judgement of the placement on its merits). The record keeps `stopped: ...` and every "(refused)" check in `failing`, and the CLI's end-to-end count excludes seeds that carry a `stopped:` entry. Residual (Minor n-1): a config defect at a later step is hidden at any size whose placement fails on merits. The search walks past that size, as it must, since a larger size is needed regardless, and the defect is refused loudly at the first size whose placement passes. The pour defect itself is now also caught up front by `preflightLayout`.

(c) Concurrency: no lost update.
   - After the `await` of the run there is no further `await` before `done`, `records` and `writeSizeRecords`, so the single-threaded event loop never interleaves two record updates.
   - Each record file is written to `.writing` and then renamed. There is a single writer process (the search); the seed children write only under their own `runs/<seed>`.
   - Nothing in run-layout, run-stage or run-checks writes outside `runs/<seed>`. I grepped every write call.
   - `done` replaces a seed's entry by seed number and sorts, so order is deterministic.
   - Stop and resume are unchanged: the judged-vs-refused resume filter, SEARCH_STOPPED after the size's seeds finish, and the identity checks (all unchanged lines in the diff).
   - run-layout-cli exits 0 whatever the verdict and 2 only on REFUSED, so a judged fail is not misread as a refusal.
   - The R25 test uses the stub path. The real process path is exercised only by the refusal test (see n-2).

New findings: Critical 0, Important 0, Minor 3.
- n-1 (Minor): see (b) residual. A later-step config defect stays invisible at sizes whose placement fails on merits. It does not mislabel the size.
- n-2 (Minor): `seedInProcess`'s success path and real multi-process concurrency have no test. The stub path replaces it, and the real path is covered only by the refusal test and by the live search.
- n-3 (Minor): `bounded()` lets a throw from `writeSizeRecords`, which sits outside the per-seed try, reject `Promise.all` while sibling seed processes keep running. This is loud, not silent, and the records already written are intact.

Rules check: no `any`, no `as` casts and no ts-ignore in the diff; relative .ts imports; files are 308, 288, 119 and 260 lines.
