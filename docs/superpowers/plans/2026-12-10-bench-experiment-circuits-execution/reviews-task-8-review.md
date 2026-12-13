Task 8 review (cf795f0d..c162abc7)

VERDICTS
1. Spec compliance: PASS. Both drawing files match staged-board.drawing.ts, with the captions "CMOS chaos LFO" and "VCO current drive" and netKinds { GND: "ground", VCC: "power" } verbatim. The two exports share the name drawingIntent, and the test imports them with aliases. All five required tests are present. Imports are relative with the .ts extension. Nothing under circuits/ imports from tests/. The commit messages carry no attribution (checked with git log --format=%B). `bun test tests/circuits/bench-drawing-inputs.test.ts` gives 5 pass.
2. Task quality: Approved, with Minor findings only.

FINDINGS (Critical 0, Important 0, Minor 3)
- Minor, tests/circuits/bench-drawing-inputs.test.ts:139-146: the comment says the scan covers "every circuit directory, so a rig drawing file under any name fails". That overstates it. `found` is collected from every directory, then filtered to only the two circuit directories, so a *.drawing.ts file anywhere else (for example circuits/rig/) passes. A file not ending in .drawing.ts also passes. Only the exports check on the one rig module is unconditional. Either drop the filter or reword the comment. The implementer's own "weakness" note understates this.
- Minor, tests/circuits/bench-drawing-inputs.test.ts:117-124: the no-connect test asserts the count of 3 and equality with the model's NC list. It does not assert that those three are the 40106 outputs D, E, F, which are U1.8, U1.10 and U1.12 (I confirmed that by running the intent). The brief's wording is "the three unused 40106 outputs and nothing else". The comment on line 119 names the pins but nothing asserts it. A model change that moved the NC to other pins would still pass, as long as the model and intent agree. Asserting the three refs would fix this.
- Minor, tests/circuits/bench-drawing-inputs.test.ts:44-45 and 77: the test's `pinNumber` helper reimplements `pinNumberFor`. It uses `/^\d+$/` where the real code uses `isPinNumber`, and it reads symbolPins with a "package" key where the real code uses `symbolPinTable`/`pinKey`. This is independence by duplication. It is acceptable and intended, but if `isPinNumber` is ever broader than `\d+`, the test will throw rather than disagree. Low risk.

INDEPENDENCE OF THE PARTITION TEST (confirmed)
`modelPartition` (lines 56-75) imports nothing from tools/draught or lib/kicad. It calls neither intentFromNetwork, pinNumberFor nor pinKey. It walks `network.components`, `component.pins` and `units[].pins` itself (lines 62-67), takes refs from `designators` (line 60), and numbers pins through the local `pinNumber` (lines 40-52), which reads part.symbolPins and PIN_NUMBERS directly. The only shared inputs are the data tables and the Network. It is a second implementation of the algorithm, not a rearrangement of the code's own output. Verified.

THE "WHAT THIS DOES NOT CATCH" COMMENT (confirmed accurate)
The claim is correct. Both sides read part.symbolPins and PIN_NUMBERS, so a wrong number maps identically on both and cancels. The pointer is real:
- tests/circuits/sheet-pin-numbers.ts:23-27 is the "WHAT CHECKS IT IS THE NETLIST COMPARISON" paragraph (I read the lines). It states that a wrong number moves a pin to a net the drawing does not put it on, and that `compareSheetToModel`'s `netMembership` reports it.
- tests/circuits/drafted-kicad-round-trip.test.ts exists and uses `netMembership` (lines 86 and 97, with a positive control at 97 and 188).
- The claim that these two circuits have no committed page is true: drafted/ holds only h7-*, pultec and transistor-preamp.
It is also honest that the pin numbers of the two new circuits stay unverified until their pages are drafted.

THE FIVE TESTS: ONE FALSIFYING EDIT EACH (checked, not copied)
1. Symbol and designator sweep: delete `symbol` from any LFO or drive part, or delete a DESIGNATORS entry, or point two ids at one ref, or add a stale DESIGNATORS key. Red. The stale-key direction is checked here but not in the implementer's list.
2. Partition: in intentFromNetwork.ts, skip the package pins (the `component.pins` group), or merge or drop a net. Red, because the independent walk includes them. A wrong PIN_NUMBERS value is not caught, as the comment states. The `size > 5` guard rejects an empty partition.
3. No-connect: in cmos-chaos-lfo.ts, wire the 40106 D, E or F output to a net. The model and intent NC lists shrink and `length === 3` fails. In the drive, declare any pin NC and `toEqual([])` fails.
4. Net kinds: change either drawing file's netKinds (drop one, change a kind, add a third) and the `["GND","VCC"]` and kind assertions fail. Renaming GND or VCC in the model fails at import, because intentFromNetwork throws. This one is partly a comparison of the drawing constants against literals, which the brief specifies. It still fails on a real edit to non-test source.
5. Rig: add *.drawing.ts to circuits/vco-current-drive/ or circuits/cmos-chaos-lfo/ beyond the two own files, or export drawingIntent or *_DRAWING from rig-pt2399-core.ts. Red. A drawing file elsewhere is not caught (see the first Minor finding).
No test reduces to arithmetic the code cannot influence. The one weak spot is the "ground"/"power" literals in test 4, which is spec-mandated.

OTHER NOTES
- The implementer did not observe the red step (implementation before test), and the report discloses this.
- The test file is 148 lines, within the size limit.
- There are no fallbacks or mocks outside tests. The test's throws name what is missing.

No items I could not verify.
