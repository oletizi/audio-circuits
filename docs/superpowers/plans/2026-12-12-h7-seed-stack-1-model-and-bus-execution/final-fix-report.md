Final-fix report (items I-1, I-2, M-1, M-2, M-3, M-5)

I-1: Open entry plus the extender pass-through ruling, parked audio-beside-audio observations and the rig-plan check,
appended to docs/h7-seed-stack/decisions.md (section "CR-STACK-BUS, the extender and parked observations"). No counts in prose.
I-2: tools/stack/bus-rules.ts gains `netsBesideAudio`, which reuses `neighbourPins`. bus.ts exports
`SWITCHED_CURRENT_SUPPLIES` (V_COIL, V_LED, V_MIDI) with the reason; NET_CLASSES untouched. Test in
tests/circuits/h7-seed-stack-bus.test.ts asserts the real pinout is clean and that V_COIL swapped onto pin 2 (beside
audio pin 1) is caught. Unit test with its own negative control in tests/stack/bus-rules.test.ts (VCC on pin 3 beside
audio pin 1 is reported). The negative controls are the RED: each asserts a non-empty result for the bad pin list.
M-1: bus.ts header comment reworded: hand-written table, reasoned in CR-STACK-BUS.
M-2: test names "GND crosses every board for every fit" and "it has the header's parts at each end, ...".
M-3: decisions.md cites `make -C drafted/h7-seed-bench/h7-seed-bench pcb-model-check` and the board test.
M-5: footprints.ts: `[half[0] ?? 0, half[1] ?? 0]` replaced by `half`; typecheck clean.

Checks: typecheck clean; `bun test tests/circuits/h7-seed-stack tests/stack`: 71 pass, 0 fail, 9 files; guard exit 0;
pinout.png sha256 c638fd5a...ce89d unchanged; no pin or class moved; the render test still holds the SVG to the render.
