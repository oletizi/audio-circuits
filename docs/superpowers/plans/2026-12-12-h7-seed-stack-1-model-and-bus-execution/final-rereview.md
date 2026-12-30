Re-review of 420e11ec (fix wave for I-1 record, I-2, M-1, M-2, M-3, M-5)

Verdict: all findings addressed, no new Critical/Important breakage.

Findings
- I-1 (record only): ADDRESSED. docs/h7-seed-stack/decisions.md gains an Open entry (ribbon adjacency vs header adjacency, G349 approval, what settling needs), the pass-through ruling, parked audio-beside-audio, the rig-plan check. No figures.
- I-2: ADDRESSED. tools/stack/bus-rules.ts `netsBesideAudio` calls `neighbourPins` (no re-implemented adjacency) and reports each pin of a named net beside an audio-class pin. bus.ts exports SWITCHED_CURRENT_SUPPLIES (V_COIL, V_LED, V_MIDI) with the reason. Negative controls are real: tests/circuits/h7-seed-stack-bus.test.ts puts V_COIL on pin 2, header-adjacent (across) to audio pin 1, and asserts a non-empty result; tests/stack/bus-rules.test.ts puts VCC beside AUD and asserts the message names both pins. Real pinout asserted empty. Re-ran both test files: 25 pass, 0 fail.
- M-1: ADDRESSED. bus.ts header comment now says hand-written table, reasoned in CR-STACK-BUS.
- M-2: ADDRESSED. Counts removed from the two test names (crossing test, boards test).
- M-3: ADDRESSED. `make -C drafted/h7-seed-bench/h7-seed-bench pcb-model-check` resolves (Makefile exists there; target defined in make/pcb.mk:77); tests/circuits/h7-seed-bench-board.test.ts exists.
- M-5: ADDRESSED. footprints.ts `const [bx, by] = half`; no fallback left.

Specific checks
- No pin moved, NET_CLASSES unchanged: the bus.ts diff touches only the header comment and adds the new export; BUS_PINS and NET_CLASSES lines are context only. Guard git diff --quiet 1d87b315 HEAD on the bench and prototype paths: exit 0.
- Drawing artifacts: not in the diff's file list.
- No figure in prose or test names added (the new test names and decisions text carry none).

New breakage in the fix diff: None.

Out-of-scope observations
- Minor: the new check is a separate call the bus test makes; busRuleViolations itself does not run it, so a future caller of busRuleViolations alone does not get the switched-supply guard. Documented in the doc comment; not blocking.
