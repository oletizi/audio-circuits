Task 1 report

Implemented: circuits/h7-seed-stack/stack.ts (withoutJunctions, h7SeedStack, both reading benchRig and JUNCTIONS), FORK.md, docs/h7-seed-stack/decisions.md (CR-STACK-SINGLE-SOURCE; nets whose only pins were junction pads: none, computed by script over all 64 fits), tests/circuits/h7-seed-stack.test.ts (4 tests as briefed; JUNCTION_ONLY_NETS is empty).

TDD: RED was "Cannot find module .../h7-seed-stack/stack.ts" (0 pass, 1 error). GREEN: 4 pass, 0 fail. bun run typecheck clean. Bench-untouched guard exits 0.

Self-review: withoutJunctions also drops junction ids from each block record's componentIds (keeps the record consistent). Nets are implicit, so "drop a net with no pins" is automatic. Concern: none. Not run: full suite.

Fix report (review of Task 1)

Changes in tests/circuits/h7-seed-stack.test.ts: (1) net-loss test compares all nets of benchRig less all nets of the stack to the exported JUNCTION_ONLY_NETS (empty); (2) canonical test compares canonicalNetwork(h7SeedStack) to canonicalNetwork(benchRig) filtered by junction id directly; (3) junction test asserts each junction id is present in benchRig first. FORK.md: figure removed. Network fields: ports maps port name to net name and BlockRecord.ports likewise (lib/model/types.ts:154-168), neither names a component id; BlockRecord.componentIds is already filtered by withoutJunctions.

Negative controls (stack.ts temporarily altered, then restored byte for byte; git status clean for it): keeping junctions fails the junction and canonical tests; dropping one extra part fails the canonical test; dropping the first 40 parts fails as shown below.
