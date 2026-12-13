Task 3 report: interface check learns the prototype

Status: DONE.

Implementation
- interface-check.ts: BoardKind gains "prototype"; exported PROTOTYPE_RESERVED_NETS (16..19 -> SEED_AUDIO_IN_L/IN_R/OUT_L/OUT_R); checkPin on prototype requires reserved pins on those nets (message names the expected net); throws naming the fix if a reserved pin has no entry. Signal pins unchanged (same path as pedal). carrier/module/pedal behaviour untouched.
- socket-pads.ts: socketPads accepts "prototype"; reserved pins carry PROTOTYPE_RESERVED_NETS and those nets join `nets`. module/pedal still NC.
- No other switch/record over BoardKind exists (grep: only tools/perfboard has an unrelated BoardKind).

Tests (tests/circuits/h7-interface-check.test.ts, +5 cases)
- prototype fixture passes; pin 16 on other net reported naming SEED_AUDIO_IN_L; pin 19 nc reported; signal pin misnamed reported; socketPads prototype vs module/pedal.
- RED: bun test tests/circuits/h7-interface-check.test.ts -> SyntaxError: Export named 'PROTOTYPE_RESERVED_NETS' not found (0 pass, 1 fail).
- GREEN: same command -> 19 pass, 0 fail. bun test tests/circuits/h7- -> 475 pass, 0 fail. typecheck clean.
- Full bun test: 3513 pass, 1 fail (tests/stripboard/temp-scratch.test.ts, schgen-trial/comparator-controls.test.ts, the known pre-existing one).
- verify.sh: 17 PASS.

Files changed: circuits/h7-platform/interface-check.ts, circuits/h7-platform/socket-pads.ts, tests/circuits/h7-interface-check.test.ts. Pushed.

Self-review: socket-pads.ts now imports from interface-check.ts (no cycle; interface-check does not import socket-pads). The test fixture's `?? UNEXPECTED_n` is test-only.
Concerns: none. The socket-pads.ts header comment still says module/pedal only; left as is.
