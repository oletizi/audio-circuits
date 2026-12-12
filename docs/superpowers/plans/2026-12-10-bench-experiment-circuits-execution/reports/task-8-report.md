Task 8 report

Files: circuits/cmos-chaos-lfo/cmos-chaos-lfo.drawing.ts, circuits/vco-current-drive/vco-current-drive.drawing.ts, tests/circuits/bench-drawing-inputs.test.ts.
Both drawing files export drawingIntent() (aliased in the test) plus LFO_DRAWING / DRIVE_DRAWING.
Result: 5 pass; typecheck clean.

Deviation: I wrote the implementation before running the test, so the "fails for no modules" red step was not observed.

Independence of the partition test: expected nets are built by walking Network components/pins, DESIGNATORS, part.symbolPins (unit name, or "package") and PIN_NUMBERS / numeric switch pins directly. intentFromNetwork is not called for the expectation. Compared as sets of sorted REF.PIN strings, plus net names and part refs.

Falsifying edits (non-test source):
1. Remove a component's part.symbol or its DESIGNATORS entry, or point two ids at one designator.
2. Change a PIN_NUMBERS entry or symbolPins number in a way the independent walk reads differently, or edit intentFromNetwork to drop or merge a net or pin (e.g. ignore package pins). Caveat: a wrong number edited in symbolPins/PIN_NUMBERS is read by both sides, so is NOT caught; only drift in intentFromNetwork's handling is.
3. Tie a 40106 unused output (D/E/F out) to a net instead of NC, or make intentFromNetwork emit an NC for a connected pin.
4. Rename GND or VCC in either circuit (intentFromNetwork also throws at import time).
5. Add circuits/vco-current-drive/rig-pt2399-core.drawing.ts, or export drawingIntent / *_DRAWING from the rig module.

Weakness: test 5 only guards the one rig path; a rig drawing file under another name would not be seen.
