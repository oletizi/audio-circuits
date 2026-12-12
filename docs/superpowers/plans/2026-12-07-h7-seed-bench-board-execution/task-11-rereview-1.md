Task 11 re-review, fix round 1 (bd677b39..6c3a9632)

Tests: `bun test --timeout 60000 tests/pcb/fab-export.test.ts tests/pcb/fab-package-committed.test.ts` gave 12 pass, 0 fail.

Verdicts
- I-1: ADDRESSED. tests/pcb/fab-package-committed.test.ts runs against the real drafted/h7-seed-bench record and checks all three required things.
  - The manifest's board sha256 equals the kicad-pcb row's sha256.
  - verifyLayoutApproval returns [].
  - Every manifest sha256 equals the zip entry's bytes, with no unlisted or absent entries. It also checks that the zip's MANIFEST.txt is the committed one.
  - The committed zip and MANIFEST.txt were regenerated in the same commit.
- m-2: ADDRESSED. approvedRun runs after verifyLayoutApproval and before any scratch or fab/ write. It refuses unless the top-level verdict is "pass". The manifest states "run: ... verdict pass" and lists the run checks. A test with verdict "fail" asserts the refusal and that nothing was written. The fixture run.json now carries verdict "pass".
- m-3: ADDRESSED. Two tests cover the row-missing refusal and the file-missing refusal, each with nothing written.

New breakage in the fix diff
- Minor: the malformed check entry in tools/pcb/fab-export.ts approvedRun. The implementer's disclosure is accurate, and I judge it a violation of the no-fallbacks rule, because malformed data should refuse. A check entry with no name or status prints "undefined undefined" via String(). A missing or non-array `checks` prints "none listed" through the `|| "none listed"` fallback. A non-array `checks` also silently becomes []. A raw JSON.parse failure does throw, but it names no file.
  - Impact is low. The gate is the verdict, which is checked strictly. run.json is sha-bound by the record, and the checks list only feeds an informational manifest line. So this is Minor, not Important.
  - The fix is cheap: throw, naming the run.json path, when `checks` is not an array or an entry lacks a string name or status. Add a test for it.
- No Critical or Important issues found.
