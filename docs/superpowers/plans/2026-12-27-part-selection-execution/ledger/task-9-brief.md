### Task 9: Requirements for the eight boards, proposed and reviewed

**Files:**
- Create or modify the `bomRequirements` export in each board's conditions module, or in its circuit module when it
  has no conditions module:
  - the six `circuits/h7-seed-stack/bom/*.ts` files (not `conditions.ts`);
  - `circuits/pt2399-core/pt2399-core.ts`;
  - `circuits/transistor-preamp/staged-board.ts`.
- Create `boards/<board>/requirements-review.json` and the reviewer's verdict files under
  `docs/superpowers/plans/2026-12-27-part-selection-execution/reviews/`.
- Test: `tests/bom/board-requirements.test.ts`. For each of the eight boards, it loads the module, calls
  `declaredRequirements` and `checkRequirementsReview`, and runs `deriveNeeds`. This proves every bought position is
  covered.

**Interfaces:**
- Consumes: Tasks 3 and 4.

This task is judgement work under the CLAUDE.md invariant: the producer of a criterion never reviews it.

- [ ] **Step 1: Propose (implementer).**
  - For every bought position, write a role or envelope with a one-line `why` citing the circuit or its design notes.
  - Carry every requirement the model's own comments cite as a constraint. These include `c_div_top_*` and `c_t_*`
    (C0G at +/-2 %, analog.md section 6.4) and `c_va_out` (COUT >= 22 uF, ESR 100 mOhm to 1 ohm, SNVS769J p. 15).
  - Declare the coupling `u_va`/`c_va_out` on the power board.
  - Give every active, socket, relay and connector an envelope. U2 (`u_va`) is the regulator envelope named LM2940
    with tier-2 parameters, carrying the G382 LM2940CT-12 case: output volts, dropout, current and the cout window.
  - Operating conditions are 0 to 40 C, "low-voltage, low-power, indoor".
- [ ] **Step 2: Review (a separate reviewer the controller dispatches; never the proposer).**
  - Check each position against the circuit.
  - Fail any role that is looser than a requirement the circuit cites with no constraint to tighten it.
  - Write the verdict file.
- [ ] **Step 3: Handle unsettled positions.** A position the two cannot settle from the circuit takes the strictest
  requirement that is plausible: audio-precision, or the envelope's named device only. The controller writes the
  plain-words owner question into `docs/superpowers/plans/2026-12-27-part-selection-execution/owner-questions.md`. Work
  continues.
- [ ] **Step 4: Write each `requirements-review.json`** with the sha256 of `canonicalRequirementsJson`, then run the
  test and expect PASS.
- [ ] **Step 5: Run both freeze guards, then commit.**

