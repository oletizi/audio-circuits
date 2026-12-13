Task 6 re-review 1 (9d4326ac..435b5699)

Verdicts
- I-1 ADDRESSED. tools/pcb/run-checks-layout.ts:131-141 now lists checks from layoutCheckNames, which reads only layoutData (bench key); a refused model/geometry/heights input yields a refused faces entry. Test tests/pcb/layout-checks-profile.test.ts:292 (heights refusing via throughPanel keeps faces, refused) and :280 (box six, bench seven). The remaining unreadable-layout-data case lists six and is documented (decisions.md, run-checks-layout.ts header), test at :304.
- I-2 ADDRESSED. tools/pcb/layout-check-inputs.ts:52-66: designator refusal names sources.model; the "main" refusal is prefixed with panel.geometry. Test layout-checks-profile.test.ts:323.
- I-3 ADDRESSED. docs/h7-seed-bench/decisions.md records the which-checks-listed reading (I-1), the stopped-run gap (CR-BENCH-STOPPED-CHECKS R7) and the unreadable-layout fallback in a committed file.
- I-4 / R6 ADDRESSED. tools/pcb/face-check.ts:55-75 (facesFitted over every configuration) and faceFindings (through-hole fitted elsewhere held; SMD fitted only elsewhere exempt, seed-default held regardless). Test tests/pcb/face-check.test.ts:198 puts C9 (THT, board-codec only) on B.Cu and requires a finding; also a bench codec-path test pad and SMD U8 exemption.
- R7 ADDRESSED. tools/pcb/run-checks.ts:787 stoppedChecks(reason, layout); run-layout.ts:178 passes layoutCheckNames; test layout-checks-profile.test.ts:313 requires faces refused "not run: ...".

Ran: mechanical-profile, face-check, layout-checks-profile tests: 14 pass, 0 fail. Box version paths untouched in the diff. No any/as/@ts-ignore seen. Files under 500 lines.

New breakage: none Critical/Important.
Minor: layout-check-inputs.ts:81-82 uses `config.model ?? "model"` / `config.geometry ?? "geometry"` as message labels only (a placeholder path in a refusal if unset). run-checks-layout.ts and run-checks.ts now import each other at runtime (constants used only inside functions, so it works).

Deferred: none.
