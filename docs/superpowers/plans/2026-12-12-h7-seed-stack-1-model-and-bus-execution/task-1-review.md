### Spec Compliance

- Spec compliant on the brief as written: all four files exist, `withoutJunctions` and `h7SeedStack` have the briefed signatures, the four named tests exist, CR-STACK-SINGLE-SOURCE is recorded with what/who/why/cost, FORK.md covers read / not read / not copied. No bench files are touched (diff stat lists only the four new files).
- Cannot verify from the diff: (a) the "none" claim for junction-only nets rests on a script the report mentions, and that script is not committed. (b) Typecheck and the passing test run are the implementer's claims. (c) Spec decision 10 and `make pcb-model-check` catching a stack-only change (decisions.md:95-96) are not checkable here.

### Strengths

- Minimal, readable implementation (stack.ts:61-74). It reads `benchRig` and copies nothing.
- It also drops junction ids from each block's `componentIds` (stack.ts:67), so block records stay consistent with the components.
- Test 4 is a real structural guard against copying. The decisions record states the cost if wrong.

### Issues

#### Critical (Must Fix)
None.

#### Important (Should Fix)

- tests/circuits/h7-seed-stack.test.ts:151-158 ("removing the junctions loses no connection") cannot fail. `nonJunctionNets` skips junction components on both sides (line 154 and 155), and the stack has none. The two sets are therefore built from the same non-junction components and are always equal. The test never computes the thing it is named for, which is nets whose only pins were junction pads. As a result the `JUNCTION_ONLY_NETS = []` claim and the "none" in decisions.md:100 are not held by anything in the repo. Fix: compute the nets of ALL rig components, subtract the nets of the stack's components, and assert that difference equals `JUNCTION_ONLY_NETS`. The brief asked for "every net that reaches a non-junction pin", and that set should be taken from the rig's full component list.
- tests/circuits/h7-seed-stack.test.ts:145-149 compares `h7SeedStack(fits)` with `withoutJunctions(benchRig(fits))`. That is the same expression, since `h7SeedStack` is defined as exactly that (stack.ts:73). The test is tautological, but the brief mandated it. Plan-mandated, and the human should decide. Task 2's substitutions will give it meaning only if it is rewritten to compare against something independent.
- Test 1 (lines 138-143) can pass vacuously: it never asserts that the rig itself contains the junction ids. If `junctionBoardId` produced ids that match nothing, the test and `withoutJunctions` would both pass while removing nothing. Fix: assert that every junction id is present in `benchRig(fits)` and absent from the stack.

#### Minor

- circuits/h7-seed-stack/FORK.md:23 hard-codes "sixteen wire junctions". The constraints say a figure belongs in a test assertion, not in prose. Drop the number or assert it in a test.
- stack.ts:67 and the tests cover components and block records only. Whether `Network` has other fields that can reference junction ids (ports, port maps) was not checked. Confirm `Network` has none, or filter them.

### Assessment

**Task quality:** Needs fixes

**Reasoning:** The implementation is correct and small. The "no connection lost" test is vacuous, so the "none" claim in decisions.md and the test's JUNCTION_ONLY_NETS is unverified by any repeatable check. The junction-presence gap in test 1 should also be closed.
