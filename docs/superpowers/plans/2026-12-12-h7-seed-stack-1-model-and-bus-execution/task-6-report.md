Task 6 report: one network per board, and the bus extender

Status: done, pending the full-suite line recorded at the end.

Commit: 05ee2dd4 (pushed). Files: circuits/h7-seed-stack/boards.ts (new), circuits/h7-seed-stack/bus.ts (edited), tests/circuits/h7-seed-stack-boards.test.ts (new).

What was built
- bus.ts: `BUS_HEADER_PARTS` entries gain a `footprint`; new `busPinPlacement(pin)` is the one mapping from bus pin to (part, part pin). Part 1 takes bus pins 1-40, part 2 bus pins 41-78 renumbered 1-38. Refuses a pin outside the header.
- boards.ts: `boardNetwork(fits, board)` = the stack's components `boardOf` puts on the board, with block records cut to them, plus `bus_<board>_1` and `bus_<board>_2` (connectors, electricallyInert, pinField "bus"/stacking, pads = identity). Reserved pins are NC. `busExtender()` has `bus_a_1`, `bus_a_2`, `bus_b_1`, `bus_b_2`.
- Footprints: Connector_PinSocket_2.54mm:PinSocket_2x20_P2.54mm_Vertical and ...2x19_P2.54mm_Vertical; both files exist on disk under /Applications/KiCad/KiCad.app/Contents/SharedSupport/footprints (the test checks existence). KiCad has no Samtec ESQ stackthrough body, so the footprint stands for the pad field.

Decisions and deviations
1. Components are assembled as plain data and passed to `validateNetwork`, not built with `circuit()`: tests/circuits/h7-seed-stack.test.ts forbids `circuit()` and `include(` anywhere in circuits/h7-seed-stack (its job is to stop the bench circuit being copied). I did not touch that test.
2. Every bus net is declared a port of every board. A board that does not use a net still passes it through, so the header pin is that net's only pin there, and the model refuses a floating net that is not a port.
3. Dangling nets: 11 nets across the 64 fits have a single pin in the whole stack (USB_EN_N, CODEC_DOUT, CODEC_DIN, CODEC_LRCK, CODEC_BCK for all 64 fits; panel_POS1_BTN to panel_POS6_BTN for 32 fits each). They are the bench's lab-wire ends whose other pad was a junction; without junctions the model's floating-net check refuses them. A board holding one declares it a port (named in `danglingNets`, boards.ts). This is a real property of the stack model as it stands (Task 1), found here, not introduced here; it may deserve a look (are the CODEC_* Seed pins meant to be unconnected?). Not recorded in decisions.md by me; the controller should decide where it goes.
4. Extender: each position is its own net `bus_pin_<n>`, reserved positions included, so the test can show no two positions share a net (the bus file repeats GND and rails across many pins, so bus net names could not tell positions apart). The brief said a reserved pin is NC on a board; on the extender a spare passes through. Say if that should be NC.
5. Test names carry no figures.

Tests (tests/circuits/h7-seed-stack-boards.test.ts, 7 tests, all 64 fits where it matters)
- boards joined by net name canonically equal `h7SeedStack(fits)`;
- each board's two header parts equal the bus file pin for pin through `busPinPlacement`;
- the mapping covers every bus pin once and fills each part's numbering;
- a board's nets reach the bus only through its header (crossing nets have a header pin, others none), every fit;
- each board validates, header parts inert, footprint files exist;
- an unknown board name refuses;
- extender joins each position at end a to the same at end b and nothing else.

RED: first run failed with "Cannot find module ../../circuits/h7-seed-stack/boards.ts" (0 pass, 1 fail, 1 error). GREEN: after implementing, 7 pass, 0 fail. During the work one existing test (h7-seed-stack.test.ts, the no `circuit()` guard) failed on my first version; fixed per decision 1.
After fix: `bun test tests/circuits/h7-seed-stack tests/stack`: 61 pass, 0 fail. `bun run typecheck`: clean. Bench/prototype guard: exit 0.
Full suite: see the line below.

Full suite (bun test --timeout 60000, detached): 5253 pass, 16 skip, 0 fail, Ran 5269 tests across 481 files.

Fix round 1
- Removed both casts from the boards test: a typed local replaces `({} as Record...)`; `boardNetwork` now takes `board: string` (it already refuses a non-board), so the refusal test passes a string-typed local.
- docs/h7-seed-stack/decisions.md: new entry "CR-STACK-BUS, header footprints and open nets" records the footprint substitution (KiCad PinSocket 2x20/2x19 stand for the ESQ pad field only; layout plan must confirm the ESQ hole size against Samtec's drawing) and the single-pin nets declared as ports. boards.ts comment now names decisions.md.
- `danglingNets` exported; new test pins the set exactly: the five always-open nets in every fit, and each panel_POS<n>_BTN open in exactly half the fits (each position independent), nothing else.
- Command: bun test tests/circuits/h7-seed-stack tests/stack -> 62 pass, 0 fail. Typecheck clean. Guard exit 0.
