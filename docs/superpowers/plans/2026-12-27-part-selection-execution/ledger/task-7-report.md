Task 7 report: the local search and couplings

Status: DONE. Commit 2769e1e4 on feature/digital-pedal-platform, pushed.

What was done

- tools/bom/coupling.ts (107 lines): `CouplingCheck { board, coupling, regulatorLine, capacitorLine }` (the
  brief's inline element type, named), `CouplingFailure { coupling, board, reason }`, `checkCouplings`, and
  `pairReasons(check, regulator, capacitor)` which the search's start step uses to compare candidate pairs.
  Checks `specs.farads >= cout-min-farads` and `cout-esr-min-ohms <= specs.esrOhms <= cout-esr-max-ohms`.
  A missing or non-numeric window parameter, a missing `farads` or a missing `esrOhms` is a failure naming
  it. Each reason names both lines (id plus entry@site). An assignment that does not assign a coupling's
  line throws (incomplete input, not a coupling failure). One failure per reason.
- tools/bom/search.ts (224 lines): `searchAssignment(lines, couplings, purchasing, sets, options?)` and
  `improvingMove(...)`.
  - Refuses any line with no candidates before anything else, naming the line.
  - Start: each line takes the best of `assignmentCost([line], {line: c})` over its candidates, ties per
    step 4. Then per coupling, if the pair fails, every pair of the two lines' candidates is checked; the
    cheapest passing pair (the two lines priced together, alone, ties per step 4) replaces them. None
    passing throws naming both component ids, `board "<b>"`, the coupling source and every pair's reason.
    After all repairs, checkCouplings runs over the whole start and throws if any still fail (possible only
    when one line is shared by couplings; loud rather than silently searching from a failing start).
  - Moves: every single-line change; with consolidate, one move per distinct (entry.id, site) across all
    candidates, where every line holding that entry at that site takes it. Moves that change nothing are
    dropped. Moves failing checkCouplings are dropped.
  - Takes the move lowering totalMicros most; stops when none lowers it.
  - Ties: more `stock: true` entries in `cost.parts`, then the lexically smallest list of chosen ids, per
    line in input order, each compared as (entry id, site, sourceIndex).
  - `options` defaults to `{ consolidate: true }`; omitted and passed-true are the same code path (tested).
- tests/bom/selection-fixture.ts: shared `candidate`/`line` builders and PROTOTYPE/RUN purchasing.
- tests/bom/search.test.ts (6 tests), tests/bom/coupling.test.ts (5 tests). Every price carries an
  "invented" comment.

TDD evidence

- RED: `bun test tests/bom/search.test.ts tests/bom/coupling.test.ts` -> "Cannot find module
  '../../tools/bom/coupling.ts'" (and search.ts), 0 pass, 2 fail, 2 errors.
- GREEN: same command -> 11 pass, 0 fail, 31 expect() calls.
- `bun test tests/bom` -> 423 pass, 0 fail across 32 files. `bun run typecheck` clean.
- Both freeze guards exited 0.

Brief tests covered: Task 6 counterexample (B, 500_000); consolidation reaches a shared break (400_000;
consolidate:false gives P/Q at 1_000_000); same across boards p and q; ESR window refuses the cheaper A,
search picks B, checkCouplings on A gives one failure naming p|c_out and p|u_reg; from B the single move to
A is rejected (`improvingMove` returns undefined although A is asserted cheaper). Extra: stock and id
tie-breaks (run mode, so stock does not change cost), no-candidate refusal, capacitance below minimum,
unstated ESR and unstated window parameter, no passing pair refused.

Self-review

- No `any`, no `as` except `as const`; relative `.ts` imports; no board/part names in tools/.
- All costs go through `assignmentCost`; nothing re-prices.
- Deterministic: candidate order and line order are the only iteration orders, and the tie-break is total.
- Terminates: each accepted move strictly lowers an integer total.

Concerns / interpretations for the reviewer

1. `improvingMove` is exported as a test seam for "changing only the capacitor reruns the coupling", since
   the brief gives searchAssignment no starting-assignment parameter. It is also a coherent API (one step).
2. "Cheapest passing pair" is priced with the two coupled lines alone, matching "cheapest at its own need";
   pricing it within the whole start assignment would be another reasonable reading.
3. Consolidation: if one line has the same entry at the same site under several source indices, it takes
   the first in its candidate order; a later single-line move can change the source. Commented in code.
4. Each failing condition is its own CouplingFailure, so a capacitor that fails both capacitance and ESR
   yields two failures for one coupling.
5. Cost: each iteration evaluates every move with a full assignmentCost (O(moves x lines)). Fine for board
   sizes here; not measured on large sets.

Fix report (review: Needs fixes) - commit 28829929, pushed

1. Joint coupling repair (Important). search.ts now groups couplings into connected groups by shared line
   ids (`couplingGroups`). A group that fails at the start enumerates every combination of its lines'
   candidates (`combinations`), keeps the cheapest that passes every coupling in the group, priced on the
   group's lines alone with the step-4 tie-breaks. None passing throws naming every coupling in the group
   (regulator, capacitor, board, source) and each failing combination with its reasons; past 20 failing
   combinations the rest are summarised as a count. The post-repair whole-start check remains, now worded
   as a bug guard (groups share no line, so it cannot fire on correct code). `pairReasons` in coupling.ts
   is no longer exported (the search uses checkCouplings over combinations).
   Covering tests, tests/bom/coupling-group.test.ts: "two couplings sharing a capacitor line are repaired
   jointly, where one at a time would fail" (R1 window 0.1-1 ohm, R2 0.2-2 ohm; capacitors A 0.05, B 0.15,
   D 1.5, E 0.5 ohm, invented prices rising A to E; sequential repair takes B then D and breaks R1; joint
   takes E), and "two couplings sharing a line that no combination meets are refused, naming both"
   (without E; asserts u_r1, u_r2, c_out, board "p", a combination "p|c_out=cap-d@Mouser" and a reason).
2. Single-line move in the loop (Minor). tests/bom/search.test.ts "the move loop takes a single-line move
   that beats the start": X has P and S, Y has only S; X starts on P priced alone (0.50 < 0.60), the
   start totals 1_100_000, and with consolidate:false the loop moves X onto S for 400_000.
3. Header (Minor). Added: the start pair or group is priced on its own lines alone, and the local search
   then corrects interaction across the order; a consolidation that would break a coupling is rejected as
   a whole, which limits what "no consolidation lowers this order's cost" covers.

Evidence
- RED, with HEAD's search.ts restored temporarily:
  `bun test tests/bom/coupling-group.test.ts tests/bom/search.test.ts` ->
  (fail) two couplings sharing a capacitor line are repaired jointly, where one at a time would fail;
  (fail) two couplings sharing a line that no combination meets are refused, naming both; 7 pass, 2 fail.
  The new single-line-move test passed against HEAD too: it adds coverage of existing behaviour, it does
  not drive a change.
- GREEN: the same files plus coupling.test.ts -> 14 pass, 0 fail.
- `bun test tests/bom` -> 426 pass, 0 fail, 980 expect() calls, 33 files. `bun run typecheck` clean.
- Both freeze guards exited 0.

Remaining concern: combination enumeration is the product of the group's candidate counts and has no
cap. Groups are small on the boards in hand; a large group would be slow, not wrong.
