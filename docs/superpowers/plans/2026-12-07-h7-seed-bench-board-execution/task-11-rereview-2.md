Task 11 re-review 2 (fix round 2, 6c3a9632..8d183e8d)

Verdict: ADDRESSED.

Evidence
- approvedRun in tools/pcb/fab-export.ts now refuses (via refuse(), which throws) when `checks` is missing or not an array. It also refuses an empty array and any entry whose `name` or `status` is not a string. Every message names the run.json path (the resolved `manifest`).
- The `|| "none listed"` fallback and the `Array.isArray ? ... : []` fallback are both gone. `String(name)` is gone. No fallback remains in this path.
- approvedRun runs before any scratch or fab/ write (checked in the previous round, and this diff does not move it). So the refusals precede any write.
- The new test covers four cases: checks missing, not an array, empty, and a malformed entry. Each goes through refusesWritingNothing, which asserts the refusal pattern and that nothing was written. Each pattern matches the run.json path.
- bun test tests/pcb/fab-export.test.ts tests/pcb/fab-package-committed.test.ts: 13 pass, 0 fail.

New breakage
- None Critical or Important.
- Minor, pre-existing and not touched by this diff: a raw JSON.parse failure on run.json throws without naming the file. It does throw, so there is no fallback.
- The empty-checks refusal is stricter than the finding asked for. It is defensible and tested.
