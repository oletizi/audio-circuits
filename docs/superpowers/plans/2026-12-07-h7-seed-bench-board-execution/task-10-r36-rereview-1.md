Task 10, R36 re-review 1 (3b09bce1..099d854b)

Reviewer: read-only. Nothing edited or committed except this file.

VERDICT: all seven findings sent are fixed. No new Critical or Important findings. One new Minor (n-1).

RAN
- `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype`: exit 0. No box file and no criteria file changed. (Working tree has an uncommitted `.kicad_pro` under drafted/h7-seed-prototype, which predates this task and is not in the commit; `git diff` between commits is what was asked.)
- `bun run typecheck`: exit 0.
- `bun test tests/pcb/closing-scope.test.ts tests/pcb/run-closing.test.ts tests/pcb/unconnected-ignored.test.ts`: 21 pass, 0 fail.
- Added-line grep for `as <Type>`, `any`, `@ts-`: hits are prose only. All new imports are relative `.ts`. Line counts: run-layout.ts 415, run-closing.ts 146, closing-scope.ts 112, drc-policy.ts 170, run-checks.ts 285, run-checks-layout.ts 185. All under 500.

PER FINDING
- I-1 FIXED. tools/pcb/drc-policy.ts `unconnectedIgnored` (new, near line 100) and `verdictOf` sets `refused`; `checkStatusOf` maps it to "refused"; tools/pcb/closing-scope.ts `drcOpenNets` (last lines) throws DrcRefusal "ignored-checks". drc-routed, drc-unrouted and model-parity-drc now use checkStatusOf (run-checks.ts:~129-130, run-checks-layout.ts:~149). This also closes the drc-routed blind spot the review had left to the controller. Tests: unconnected-ignored.test.ts (both policies, and the active-check cases), closing-scope.test.ts ignored-check test.
  - Cannot flip a passing board. The only new input is `ignoredChecks.includes("unconnected_items")`. When it is absent, `unconnectedIgnored` returns null, so no failure is pushed, `refused` is null, and `checkStatusOf` returns exactly `verdict.pass ? "pass" : "fail"` as before. `pass` itself is unchanged except by the added failure. The test "with the check active ... never refused" pins this, including an unrelated ignored check (silk_overlap).
  - A board that does ignore the check changes from pass/fail (zero-count) to refused, which makes run verdict "incomplete" under run-checks verdictOf. That is the intended change.
  - Not added to REQUIRED_ACTIVE_CHECKS, with the reason stated (fab-standard.ts would demand the key everywhere). Reasonable.
- m-1 FIXED. closing-scope.ts `drcOpenNets` does its own version check against PINNED_KICAD_VERSION with a reason about the item-description format; drc.ts:223 `requirePinnedVersion` is private again (drc.ts own callers 202, 273 unchanged). Test asserts /item descriptions/.
- m-2 FIXED. closing-scope.ts "names no item" message now says nothing here writes the list and points at the report and drc-report.ts itemRefs. Test asserts /itemRefs/.
- m-3 FIXED. route-summary.ts:11-13 now reads "as in its one caller, the first-pass verdict".
- m-5 FIXED. decisions.md (~line 1609) says the first-pass verdict CAN still be refused by the 20-name cap, with the correction recorded. Cap unchanged, as agreed.
- m-6 FIXED (test only). closing-scope.test.ts: "/C" vs "/C[1]", "/N1" vs "/N10", and the "/X{slash}Y" vs "/X/Y" collision refused as "more than one board net". Stale comment on the old assertion also corrected.
- m-7 FIXED. run-closing.ts adds SCOPE_STEP "closing-scope", `ScopeRecord`, `scopeStep` on the outcome; run-layout.ts pushes it before the closing step. On success it carries argv, exit, report path and net count; on refusal it carries the reason with a prefix that is not "REFUSED: ", so size-search.ts refusedStepsOf (prefix match, line 150-151) still counts the refusal once, on route-closing. Null when no grid. Typecheck confirms StepRecord accepts `template: null`; run-closing.test.ts covers all three cases.
- m-4 PARKED, as sent.

NEW FINDINGS (changed lines only)
- n-1 (Minor). run-closing.ts, the scope-step refusal record: its `deviation` embeds the full error text, and the same text is embedded again in route-closing's REFUSED deviation, so run.json carries each refusal message twice. Harmless; noting only. When the scope DRC itself fails (exit non-zero), the step has argv [] and exit null, because `drcOpenNets` throws before returning them, so the "argv and exit" the m-7 fix promises appear only for a scope DRC that ran to a report. The refusal text names the exit code, so nothing is lost. Not worth a round.

No new Critical or Important findings.
