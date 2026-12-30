### Spec Compliance

- ✅ Spec compliant. The rule, the explicit block table, the id-naming refusal and all four required tests are present, and the controller's dispatch resolutions are followed.
  - `STACK_BOARDS`, `StackBoard` and `boardOf` match the interface (ownership.ts:14-15, 38).
  - The panel block maps to controls through `BLOCK_BOARD.panel` (ownership.ts:18-26).
  - Off-board part ids are derived from `OFF_BOARD` (ownership.ts:29), not from a hand list.
  - The USB4085 goes to controls through the `PANEL_FEEDTHROUGHS` benchMpn (ownership.ts:31, 40).
  - Test pads fall through to the prefix rule (ownership.ts:42-45).
  - The refusal names the id and says where to fix it and why it is not defaulted (ownership.ts:46-49).
  - Block prefixes are checked against the network's blocks (test, "every block of the network has a row").
  - The tests cover all 64 fits, non-empty boards, the substituted, off-board and USB parts, `power_j_dc` on controls, the `power_d_mod` and `power_d_9v` reverse protection on power, and the unknown prefix `nowhere_r1`.
- ⚠️ Cannot verify from diff: the 7-pass/typecheck/guard evidence is the implementer's own. I did not re-run it. `Component.part?.mpn` and the `OFF_BOARD` `fits[].component.id` shapes are used as typed. The implementer reports a clean typecheck.

### Strengths
- Off-board and feedthrough sets are derived from the existing tables, so a new off-board item moves to controls without an edit here.
- The longest-prefix match is explicit (ownership.ts:41-44). The block table is pinned to the network's block prefixes by an equality test, so a new block fails loudly.
- The refusal is specific and states its reason. The module doc states the rule.
- The tests assert behavior on the real network across all 64 fits, with `toBeGreaterThan(0)` guards so a loop cannot pass vacuously.

### Issues

#### Critical (Must Fix)
None.

#### Important (Should Fix)
None.

#### Minor (Nice to Have)
- tests/circuits/h7-seed-stack-ownership.test.ts:66-68: the test pad check re-implements the production prefix rule inline (the same filter, sort and index expression). It could pass if both were wrong in the same way. Assert the literal expected board per pad instead, for example `power_*` pads on `power` and `io_*` pads on `io`, by prefix map or a small explicit table. A long one-line expression also hurts readability.
- circuits/h7-seed-stack/ownership.ts:47-48: the `board === undefined` throw is unreachable, since the prefix is drawn from `Object.keys(BLOCK_BOARD)`. It exists to satisfy `noUncheckedIndexedAccess`. Harmless, but the message does not follow the repo's "what is missing, where to fix" form.
- tests/circuits/h7-seed-stack-ownership.test.ts:55: the guard `c.part?.mpn !== PANEL_FEEDTHROUGHS[0].benchMpn` indexes only the first feedthrough. It is correct only while the table holds one entry. Use `PANEL_FEEDTHROUGHS.some(...)`.
- The test name "every component of every fit is on exactly one board" asserts only membership in `STACK_BOARDS`. It cannot fail on "exactly one", because the function returns a single value. Rename it, or leave it, since the plan used this wording.

### Assessment

**Task quality:** Approved

**Reasoning:** The implementation is small, matches the brief and the controller's resolutions, and derives its sets from existing data. It refuses unknown prefixes by id. The tests exercise the real network. The only findings are Minor test-hygiene points.
