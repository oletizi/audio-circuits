The h7 Seed stack's circuit: read, not forked

The stack's network, `h7SeedStack` in `stack.ts`, is `benchRig(fits)` from `circuits/h7-seed-bench/rig.ts` with the bench's
sixteen wire junctions removed (`withoutJunctions`). Spec decision 10 is the reason: the spec asked for a fork record and an
equivalence check, and reading the circuit meets the criterion (a fix to the circuit reaches both the bench and the stack)
without a copy that can drift. Ruling: CR-STACK-SINGLE-SOURCE, `docs/h7-seed-stack/decisions.md`.

Read from the bench

Every block, part, value and Seed pin: `benchRig` itself, and through it the bench's blocks and its off-board items fitted
for each of the 64 control-fit combinations.

Not read

The junctions listed in `circuits/h7-seed-bench/junctions.ts` (`JUNCTIONS`, ids from `junctionBoardId`), and their ids in each
block's record. Nothing else is removed; no net is lost (tests/circuits/h7-seed-stack.test.ts computes it).

Not copied

No file here defines a block or calls `include()`; the test fails if one does. Panel-part substitutions, board ownership and
the bus are added in later tasks, each on top of this network and each recorded in `decisions.md`.
