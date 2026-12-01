Task 2 review (a5ff37d9..0ab31233)

Spec Compliance: PASS (✅)
- ldo5v(input, output): Component[] is exported at circuits/h7-platform/pedal/ldo-vmid.ts and returns u_ldo, r_ldot, r_ldob, c_lin, c_lout, c_nr, c_ff, in that order. Ids, values, MPNs and provenance strings are unchanged.
- LDO_FB and LDO_NR stay the private constants FB and NR.
- ldoVmidBlock spreads ldo5v(VIN_A, V5A).
- Fixture check: I archived a5ff37d9 into the scratchpad and ran the old ldoVmidBlock() there. Its JSON.stringify is byte-identical to tests/fixtures/h7-pedal-ldo-vmid-block.json, including key order. The fixture is therefore the true pre-change output (components, ids, values, MPNs, provenance, nets).
- The two named tests exist. The second uses VIN_IN instead of the brief's VIN_MOD, as the controller said it should (CR-CARRIER-CODEC-SUPPLY).
- Ran the two relevant test files: 5 pass, 0 fail.
- No `any`, `as` or `@ts-ignore` in the changed code (the one grep hit for "any" is a comment at ldo-vmid.ts:5). Imports are relative and end in .ts. The commit message has no AI attribution.
- Cannot verify from the diff: the brief's Step 4 (make check, replay.sh, verify-root.sh). I did not re-run them. The report claims they passed. The diff changes no board output, which agrees with that claim.

Strengths
- The refactor moves the code and changes only the nets. The diff is minimal.
- The snapshot test compares the whole network, so any drift in the pedal fails it.
- The unit lookup in the second test throws instead of using a fallback.

Critical: none.

Important: none.

Minor
- tests/circuits/h7-pedal-ldo-shared.test.ts:15-22. The second test checks only U_LDO pins 1, 5 and 8. It does not check that r_ldot and c_lout and c_ff sit on `output`, that c_lin sits on `input`, or that the private LDO_FB and LDO_NR nets stay private. A typo that left r_ldot on "5V_A" would pass. Add assertions for those components' nets.
- ldo-vmid.ts, in the ldo5v provenance strings. They still say VIN_A and 5V_A when the helper is called on other nets. This is kept deliberately and the report discloses it. The carrier block (a later task) must add its own ruling citation.
- The test reads the fixture by a cwd-relative path ("tests/fixtures/..."). It works under `bun test` from the repository root only.

Task quality: Approved
Reasoning: this is a behaviour-preserving factoring, proven against the original output, and the new helper does what the brief asks. Only minor test-coverage gaps remain.
