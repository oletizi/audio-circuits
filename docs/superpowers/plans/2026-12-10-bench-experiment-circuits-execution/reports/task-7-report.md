Task 7 report: the rig

STATUS: DONE_WITH_CONCERNS. The gate "nothing fails except h7_seed_bench:Junction_" is NOT met: `bun run check` reports 29 failures.

Implemented
- circuits/vco-current-drive/rig-pt2399-core.ts: LFO_PREFIX "lfo", DRIVE_PREFIX "drive", CORE_PREFIX "core", rigPt2399Core(). Three flat includes with every port bound, four rig ports (vcc, gnd, input, output). The module comment says why CV and VCO are not ports. No component declared.
- tests/circuits/rig-pt2399-core.test.ts: 8 tests.
- Commit 23f73780. No earlier file touched.

TDD
- RED: with the module moved aside, `bun test tests/circuits/rig-pt2399-core.test.ts` gave "Cannot find module '../../circuits/vco-current-drive/rig-pt2399-core.ts'", 0 pass, 1 fail. Expected, as the module did not exist.
- GREEN: 8 pass, 0 fail, 31 expect() calls. `bun run typecheck` is clean.

bun run check (full log: /private/tmp/claude-501/s/033689413881/scratchpad/check.log)
Final lines: 5191 pass, 29 fail, Ran 5220 tests across 463 files, script "check" exited with code 1.
The 29 failures fall in three groups:
1. The expected pre-existing one: "every footprint name swept out of the repository resolves in an installed KiCad library", received `h7_seed_bench:Junction_ (tests/circuits/h7-seed-bench-intent.test.ts)`.
2. One that may be this plan's: "every mkdtemp site under tests/ either removes its own directory or registers it", received "circuits/pt2399-datasheet.test.ts: 1 unnamed site(s)" and "circuits/vco-current-drive-hold.test.ts: 1 unnamed site(s)". Both files come from earlier tasks of this plan (commits 1ec47dfa and c246ef14..edbda675). Their mkdtempSync calls are at pt2399-datasheet.test.ts:52 and vco-current-drive-hold.test.ts:168. I did not touch them, and they are not mine to fix. I did not check them against a pre-plan commit. The caller should decide whether these are the plan's.
3. Twenty-seven failures in tests/pcb and the h7 seed board suites: run-layout, run-layout-pour, the search records, anchors, "THE BOARD PLACES", and the like. A visible cause is "/build/krt/invocations.json was recorded against engine 749cfa83...patch@sha256:68c8..., and the engine built at .tools/krt is ...; Run `make krt-preflight`". That is a KRT engine mismatch in this worktree. None of these import the rig or any file of this plan. I did NOT run them at a baseline commit, so "pre-existing" is an inference.
Nothing was added to silence any of them.

Refusal messages (from lib/model/include.ts), asserted:
- Unbound port: `port "input" of the included network is not bound. There are no implicit global nets: bind every declared port explicitly.` The test matches the substring `port "input" of the included network is not bound`.
- Nested network: `cannot include "drive": the included network itself includes blocks (lfo). Nested composition is not yet drawn (C3 draws one level), and flattening would lose the inner boundary, so it is refused rather than flattened. Include the inner blocks directly in the parent instead.` The test matches /the included network itself includes blocks \(lfo\).*flattening would lose the inner boundary/.

What would make each assertion fail
- Blocks equal ["lfo","drive","core"]: a changed prefix, order, or a missing block.
- CV: net found from SW2 (lfo_shape_select) pin "2". The full scan of all pins must equal exactly {lfo_shape_select:MAIN:2, drive_depth_pot:MAIN:cw}. A wrong cv_out or cv_in binding, or any extra pin on CV, fails it. The pot's cw is also compared to the switch's pin directly.
- VCO: net found from U1 pin 6. The scan must equal exactly {D2 anode, R10 a, U1 pin 6, and J1 pin 3}. The brief says three pins. The core's own header J1 pin 3 (power_signal_header) is also on VCO, so the real count is four. I asserted the four and noted why. A dropped binding or a stray pin fails it.
- Ports equal [gnd,input,output,vcc]: any extra or missing port, such as making CV or VCO a port.
- Unbound core port: omitting "input" from the portMap must throw by name. A change to include's check fails it.
- Nesting: the nested network is built successfully, and including it must throw with the inner block named. A control asserts that the unnested drive is accepted, so the test cannot pass merely because every include throws.
- One rail: twelve prefixed net names are absent (lfo_GND, lfo_VCC, lfo_CV_OUT, drive_GND, drive_VCC, drive_CV_IN, drive_VCO_DRIVE, core_GND, core_+5V, core_VCO, core_INPUT, core_OUTPUT). +5V and GND must each be touched by components of exactly lfo, drive and core. rig.ports.vcc and gnd must be "+5V" and "GND". An unbound or private rail fails it.
- No component of its own: each block's componentIds must equal its source circuit's ids, prefixed (the source is rebuilt independently, so a dropped or added part changes the list). Every rig component must be in exactly one block. The total must equal the sum of the three sources. The per-block id lists are the strong part, since the total alone would be the weak sum-versus-sum shape.

Self-review
- The brief's prefixedName import is used in the test. The rig module exports only the four names the brief lists. I briefly had an extra rigId helper and removed it.
- The rig's own constants (RAIL, CV and so on) are read by no test. The tests scan pins instead.
- No `any`, no `as`, explicit .ts relative imports.

Concerns
- The check gate is not met (29 failures, groups above). Group 2 may implicate earlier tasks' tests.
- The VCO test asserts four pins, against the brief's three, for the reason above.
