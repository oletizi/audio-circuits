Task 4 report: a set of boards bought as one order

Status: DONE_WITH_CONCERNS (the concerns are design calls listed at the end; nothing is failing)
Commit: 30237b83 on feature/digital-pedal-platform, pushed.

WHAT WAS BUILT

- tools/bom/set.ts
  - `BomSet`, `parseBomSet(json, file)`. Boards resolve against the file's own directory.
    It refuses: a board listed twice (compared as resolved paths, so "../a" and "../a/"
    count as the same board), an empty or missing board list, a `sets` value that is not a
    positive integer, and run-mode purchasing whose `boards` is not 1 (see concern 1).
    Purchasing is checked by `parsePurchasing`, now exported from board-bom.ts, so a set
    gets exactly a board's rules.
  - `sumSetParts(members, sets, purchasing)`. It takes each member's `buyItems` (chosen
    lines with a known catalog entry, plus extras; excluded, unchosen and unknown ones are
    already left out there) and sums them by catalog id. Lines and extras with the same id
    go on one part. The sum is multiplied by `sets`. Output is sorted by catalog id, and the
    id is also the overage tie-break key. Each part carries `covers` (board, count, and
    either the designators or the extra's reason) and one `BuyItem` for `planBuys`.
  - Shrinkage is applied once, to the summed need, per the controller ruling. One case
    needed a decision: a part that some members buy with spares and others buy without (a
    line plus a `"spares": false` extra). There the margin is applied to the spares share
    and the item goes to `planBuys` without spares, so the cover is
    `ceil(withSpares*(1+s) + withoutSpares)`. That is still a single rounding, on the sum.
- tools/bom/run-set.ts: `runBomSet(dir, deps?)`, `holdsBomSet`, `bomSetPath`.
  - Each member is evaluated with run.ts `evaluate`, which is now exported and also returns
    lines, bom, catalog and nothingToBuy. That is the same evaluation `make bom` runs, so
    each member's own choices, extras and exclusions apply.
  - It writes only the set's BOM.md. Exit code is 1 while any member is incomplete, and the
    output names each incomplete member with its own report indented below it. A refusal
    writes nothing.
  - `BomDeps` gained an optional `loadDeclaration`, injected so tests need no member
    perfboard.json on disk.
- tools/bom/render-set.ts: the set's BOM.md, with these sections:
  - a summary line naming the boards and the set count, and an "Incomplete:" line naming
    the incomplete members;
  - "Parts": catalog id, covers (`board (n): designators`, one per line), total, buy,
    description, MPN, links, unit price, line price;
  - "Not chosen": Board, Designators, Needs, State (not chosen, or unknown part);
  - "Not bought here": a member's excluded lines with the board and the reason;
  - "Nothing to buy": the board, designators, what, footprint;
  - Totals, and the Bulk buys note.

  Together these sections account for every model part of every member (Review Focus 1).
  The cell, totals and bulk-note helpers are reused from render.ts. They are now exported,
  and nothing else in that file changed.
- tools/cli/perfboard-bom-verb.ts: a directory that holds bom-set.json and no perfboard.json
  runs the set. A directory holding both refuses, because it cannot tell whether to buy the
  board or the set. The board path is unchanged.
- make/bom-set.mk: `bom` and nothing else. It is the default goal and runs
  `bun tools/cli/perfboard.ts bom -C $(CURDIR)`. A set directory opts in with one include
  line. It must not include perfboard.mk, which would make the directory an aggregate.
  Task 6 writes boards/h7-seed-stack-set/ and its Makefile. Neither was created here.

TDD EVIDENCE

RED: bun test ./tests/bom/set.test.ts ./tests/bom/run-set.test.ts ./tests/cli/perfboard-bom-verb.test.ts
  error: Cannot find module '../../tools/bom/set.ts' from '.../tests/bom/set.test.ts'
  error: Cannot find module '../../tools/bom/run-set.ts' from '.../tests/bom/run-set.test.ts'
  (fail) bom in a directory holding bom-set.json runs the set and writes the set's BOM.md
  (fail) bom refuses a set whose member is missing, naming the set file
  5 pass, 4 fail, 2 errors

GREEN, same command after implementing: 25 pass, 0 fail, 74 expect() calls.
Then bun test ./tests/bom/ ./tests/cli/perfboard-bom-verb.test.ts ./tests/stripboard/temp-scratch.test.ts: 315 pass, 0 fail.

The six tests the brief names are all present, verbatim:
- "the same part on two boards is one line with the summed need": in set.test.ts and in
  run-set.test.ts. The run-set version checks the rendered row, and that the part appears
  exactly once.
- "sets multiplies the need": in both files.
- "a 0.05 USD stock part needed 6 times across three boards is bought 100 once, not per
  board": uses the stack's purchasing verbatim (100 / 0.15 / 0.5 / 0.1). A 20.00 non-stock
  extra gives the order enough base for the 0.5 overage cap to allow the bulk buy. The plan
  buys 100 @ 0.05, and there is one bulk decision for the part.
- "an incomplete member makes the set incomplete and is named": exit 1, "board-b is
  incomplete", and board-b's R1 under "Not chosen".
- "a board listed twice refuses": in both files.
- "a member directory with no perfboard.json refuses": names the missing path and writes
  nothing.

Other tests added:
- excluded and nothing-to-buy rows name their board;
- extras are summed with lines of the same part;
- shrinkage is applied once when spares are mixed;
- a directory with no bom-set.json refuses;
- the sets/parse refusals;
- two CLI verb tests;
- tests/bom/bom-set-mk.test.ts, which uses `make -n` to show that `bom` runs the verb in the
  directory and that `check` has no rule. It is its own file because the static mkdtemp
  guard in tests/stripboard/temp-scratch.test.ts requires the call to be spelled
  `fs.mkdtempSync`. The first unit run caught that.

FILES CHANGED

New: tools/bom/set.ts, tools/bom/run-set.ts, tools/bom/render-set.ts, make/bom-set.mk,
tests/bom/set.test.ts, tests/bom/set-fixture.ts, tests/bom/run-set.test.ts,
tests/bom/bom-set-mk.test.ts.
Modified: tools/bom/run.ts (exported `evaluate` and `Evaluation` with more fields,
`REAL_BOM_FS`, `BomDeps.loadDeclaration`), tools/bom/render.ts (`export` keywords only),
tools/bom/board-bom.ts (`parsePurchasing` exported), tools/cli/perfboard-bom-verb.ts,
tests/cli/perfboard-bom-verb.test.ts.
Every file is under 310 lines.

VERIFICATION

- bun run typecheck: clean.
- Unit tier (bun run test): 4627 pass, 6 skip, 3 fail. The 3 failures are the known ones:
  print-pdf timeout, the bench-isolation timeout, and the h7-seed-stack-controls round-trip.
  The 20 extra passes over the 4607 baseline are this task's tests.
- boards/pt2399-core/BOM.md and boards/transistor-preamp-staged/BOM.md were regenerated with
  make bom, and `git diff --quiet` confirms both are byte-identical. pt2399-core still
  exits 1 with its 12 unchosen lines, which predates this plan.
- Both freeze guards exit 0.
- The untracked drafted/.../h7-seed-stack-seed-fab/ folder was left alone.

CONCERNS (design calls for the controller to confirm)

1. Run-mode purchasing in a set must say `boards: 1`. A run's `boards` and the set's
   `sets` would both multiply the need, so the number of builds is stated once, in `sets`.
   The alternative was to refuse run mode in a set outright; I kept run mode available.
2. The same part bought with spares by some members and without by others is folded into
   one item without spares, with the margin pre-applied to the spares share (described
   above). The arithmetic is exact, but it is a choice the brief does not state.
3. The set's report output does not repeat the set-level bulk buys that were not taken.
   BOM.md's Bulk buys note carries them. Members' own stale-price lines show up only inside
   the report of an incomplete member.
4. The set's BOM.md lists unchosen and unknown-part lines under "Not chosen". That goes
   beyond the three headings in the ruling, but without it an incomplete member's parts
   would be absent from the set's sheet.
5. No `check` hook for the set's BOM.md yet. Per the ruling, that is Task 5's.
