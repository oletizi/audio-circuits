Task 3 report: hookup section

Commit: 5fc70bd3 (pushed). Files: tools/bench-packet/hookup.ts, tests/bench-packet/hookup.test.ts.

Implemented
- hookupRowsFrom(rig), hookupRows(), assertHookup(rows), renderHookup(rows), HookupEndpoint, HookupRow, as in the brief.
- Rows in order: +5V, GND, CV, VCO (deferred, last).
- Rail rows: J1 pin read off the header component (the one header pin whose net is the rail; refuses unless exactly one), plus `lfo:<rail>` and `drive:<rail>`. Each block is checked to have a pin on the rail. No pin inside a block is chosen.
- CV: walks the net, requires exactly 2 pins (it is a two-ended wire between blocks, not an external point).
- VCO: row endpoints are the full 4-pin net set. renderHookup instructs only the header endpoint (J1 pin 3); the other three appear in the Note cell without backticks, U1 pin 6 among them, designators from pt2399-core DESIGNATORS.
- Missing header throws naming `core_power_signal_header`.
- Render: bold paragraph plus one pipe table, columns Net | Connect | Note | Done. Non-deferred rows have a blank Done cell (writable per the markdown renderer); the VCO row's Done cell reads "waits for the drive procedure", so there is no blank cell to tick.
- Uses rig names (+5V). No translation to VCC.

assertHookup derivation
It calls hookupRowsFrom(rigPt2399Core()) itself and compares per net: endpoint key sets, multiplicity, deferred flag, missing and extra rows, deferred-last ordering. It never reads expectations from its argument.

TDD
RED: bun test tests/bench-packet/hookup.test.ts -> "Cannot find module '../../tools/bench-packet/hookup.ts'" (module did not exist; expected).
GREEN: 10 pass, 0 fail, 25 expect() calls. bun run typecheck clean. One intermediate failure: my CV count check ran before the block-rail check and masked the block-name refusal in the lfo-less-rig test; I reordered it, and it passes.

Controls (mutation -> failing tests)
- M1 assertHookup expects from its own rows (`const want = rows`): fails "exchanging J1 pin 1 and J1 pin 2...", "exchanging two endpoints across two rows fails", "a dropped row and a dropped endpoint...". Message: expect(received).toThrow(/\+5V/), "Received function did not throw". This proves independence from the argument.
- M2 +5V row takes J1's GND pin: fails "each rendered rail row instructs exactly its expected endpoint set" (toEqual set diff) and the J1 pin 1/2 exchange test.
- M3 VCO instruction cell lists every endpoint (U1 pin 6 instructed): fails "the external rows instruct J1 pins; U1 pin 6 appears only as a note" (toEqual).
- M4 VCO not deferred: fails that test and "the VCO row is deferred, printed last..." (toBe).
- M5 header fallback to another core_ component: did NOT fail. The fallback then throws in headerPin, whose message also names core_power_signal_header, so the renamed-header test cannot distinguish them. The by-name refusal is covered but this mutation is equivalent under the test; noted, not strengthened.
- M6 (hard-coding "U1") was a no-op mutation and is discarded.
All mutations restored; file is as committed (git status clean after commit).

Self-review
- External rows instruct J1 pins by id lookup; U1 pin 6 only in the Note cell.
- No physical description of any part. Note wording is model-sourced (the header being "the core board's external point" is the brief's statement).
- Nothing built beyond the brief. Added tests: unmutated passes, dropped row/endpoint fail, lfo-less rig refuses naming lfo.
- assertHookup does not hard-code the 4-pin measured sets; those are pinned by the unit test EXPECTED.
- Multi-unit key collision: netPins refuses on a duplicate ref:pin within a net. It cannot trigger for CV or VCO.

Concerns
- The Note text of rail rows is fixed prose, not model-derived; it is a statement of what the row does, not a physical claim.
- Rail endpoint `lfo:+5V` / `drive:+5V` uses the block prefix as ref, per the brief's constants.

Fix round 1

Covering tests: tests/bench-packet/hookup.test.ts. Command: bun test tests/bench-packet/hookup.test.ts -> 14 pass, 0 fail, 41 expect() calls. bun run typecheck clean.

Finding 1: the renamed-header test is replaced by three tests, each requiring /the rig has no component with id core_power_signal_header/ and excluding /pins on net/: header deleted; header cloned under a new id with its pin map kept; header deleted with core_delay_ic still present (decoy). Mutations (each restored):
- A, fallback to any core_ component: the deleted, renamed and decoy tests fail (they see the pin-count message).
- B, fallback to a core_ connector: only the renamed test fails (the row is produced silently, no throw), which is the case the old test could not see.
- C, fallback to core_delay_ic: deleted, renamed and decoy tests fail.
Finding 2: renderHookup prints non-header endpoints as designator plus KiCad pin number from each circuit's PIN_NUMBERS, model pin name in parentheses when it differs: SW2 pin 2; RV5 pin 3 (cw); D2 pin 2 (anode), R10 pin 1 (a), U1 pin 6 in the VCO note. Rig ids no longer print; an id with no designator throws naming it (test with lfo_unlisted_part). Data keys unchanged; header and block rail endpoints keep their backticked keys because the rail tests require them. Instruction-cell endpoints are now joined with "; ".
Finding 3: headerPin throws when the pin is undefined; no default.
Finding 4: swap tests match /is expected and is not in the row/; dropped-row and dropped-endpoint tests match the per-net messages.

Fix round 2

Covering tests: tests/bench-packet/hookup.test.ts. Command: bun test tests/bench-packet/hookup.test.ts -> 17 pass, 0 fail, 119 expect() calls. bun run typecheck clean.

DEVIATION RECORDED (finding 2). The test helper instructedEndpoints changed from a scrape of backticked rig ids out of the rendered HTML to an assertion over row data, via an exported accessor instructedEndpoints(row) in hookup.ts (the renderer uses the same accessor). Reason: the scrape forced the page to print rig ids, so a test was dictating what the page says. The criterion is kept: RAIL_PLUS5V, RAIL_GND and the VCO {core_power_signal_header:3} sets are asserted exactly, and the cross-row swap still fails. Printed text is asserted separately (exact strings for the two rail rows, designator-and-board forms for the rest, and no rig component id: the test iterates every rig component id, so none is omitted, plus no backtick at all).
Finding 5: every printed component endpoint carries "on the <prefix> board", prefix taken from the CIRCUITS table; J1 is qualified too; rail block endpoints read "+5V on the lfo board". Test: every designator match on the page is followed by pin number and the board phrase.
Finding 6: a pin with no PIN_NUMBERS number refuses, naming component and pin (mapped kinds: pin not in table; unmapped kinds: pin not numeric).
Finding 7: renderHookup(rows, rig) takes the rig explicitly; test shows it describes the rig handed in.
Mutations seen failing: drop board qualifier (rail print test, never-rig-ids test, qualification test); re-append raw header key (rail print test, never-rig-ids test); pin name printed instead of refusing (refusal test). Restored.

Rendered table as it now prints:
| Net | Connect | Note | Done |
| --- | --- | --- | --- |
| +5V | J1 pin 1 on the core board; +5V on the lfo board; +5V on the drive board | Source on the header; each block's own net named, with no pin inside a block chosen. |  |
| GND | J1 pin 2 on the core board; GND on the lfo board; GND on the drive board | Source on the header; each block's own net named, with no pin inside a block chosen. |  |
| CV | SW2 pin 2 on the lfo board; RV5 pin 3 (cw) on the drive board | Both ends are on the one net. |  |
| VCO | J1 pin 3 on the core board | Made last, after the drive procedure. The same net also reaches D2 pin 2 (anode) on the drive board, R10 pin 1 (a) on the drive board, U1 pin 6 on the core board; those are named here and not instructed, because J1 pin 3 on the core board is the external header point for it. | waits for the drive procedure |

