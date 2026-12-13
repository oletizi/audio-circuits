Decisions: the h7 Seed stack

CR-STACK-SINGLE-SOURCE

What: the stack's network is read from the bench rig (`benchRig`, `circuits/h7-seed-bench/rig.ts`) less its junctions, with
no copy of the bench's model.

Who: ruled by spec decision 10 (docs/superpowers/specs/2026-12-12-h7-seed-stack-design.md).

Why: the spec asked for a fork record and an equivalence check. The criterion behind both is that the stack is the bench's
circuit and that a fix to one reaches the other. Reading the bench circuit meets that criterion without a copy that can
drift, so no equivalence check against a fork is needed: the stack is canonically equal to the bench rig less its
junctions by construction, and a test holds it for all 64 control fits.

Cost if wrong: a change made only for the stack would also change the bench's model. The bench's approved partition check
(`make pcb-model-check`) would catch it, because the bench's model would no longer match its approved board.

Nets whose only pins were junction pads

Computed for all 64 control fits: none. Removing the junctions removes no net.
