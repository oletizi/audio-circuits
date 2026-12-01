Task 2 report: one 5 V LDO for both boards

Status: done. Commit 0ab31233 (pushed to feature/digital-pedal-platform).

Files changed
- circuits/h7-platform/pedal/ldo-vmid.ts: new exported `ldo5v(input, output): Component[]` returning u_ldo, r_ldot, r_ldob, c_lin, c_lout, c_nr, c_ff; `ldoVmidBlock` spreads `ldo5v(VIN_A, V5A)` and is otherwise unchanged. LDO_FB and LDO_NR stay private constants.
- tests/fixtures/h7-pedal-ldo-vmid-block.json: JSON of ldoVmidBlock() taken BEFORE the edit.
- tests/circuits/h7-pedal-ldo-shared.test.ts: (1) JSON round-trip of ldoVmidBlock() deep-equals the fixture; (2) ldo5v("VIN_IN", "5V_A_CODEC") has U_LDO pins 8 and 5 on VIN_IN, pin 1 on 5V_A_CODEC, and the seven ids in order.

Process note: the fixture was taken before editing; the test file was written before the helper existed, so both tests failed on the missing export (not just the second). After implementation both pass, and the existing h7-pedal-ldo-vmid test passes (5 pass across the two files).

Checks
- bun run typecheck: clean.
- make -C boards/h7-pedal check: passes (43 tests, h7Pedal built and validated, 312 components).
- Replay: drafted/h7-platform/h7-pedal/repair/replay.sh into scratchpad/task2-replay/, final line "replay.sh: every sha256 reached"; the kicad_pro is byte-identical (f2c88fa3...); every block sheet unchanged by the root assembly; no mismatch lines in the log (log: scratchpad/task2-replay.log).
- sh draughting/pages/verify-root.sh drafted/h7-platform/h7-pedal: exit 0, "verify-root.sh: every check passed".
- bun test: 3437 pass, 1 fail; the one failure is tests/stripboard/temp-scratch.test.ts flagging schgen-trial/comparator-controls.test.ts (pre-existing).
- Port verifier: 17 PASS.

Concerns
- Provenance strings are byte-identical, so they still say VIN_A and 5V_A (for example "OUT (1) = 5V_A"). Called as ldo5v("VIN_IN", "5V_A_CODEC") those strings name the pedal's nets; the carrier block must add its own CR-CARRIER-CODEC-SUPPLY citation in the later task.
- Replay writes build/draw/h7-pedal* inside the repository (gitignored; git status clean).
