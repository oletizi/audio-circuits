Task 2 report: build stages and coverage

Commit: 75fd783c

Implemented
- tools/bench-packet/stages.ts: BuildStage, renderStages, assertStageCoverage, plus an exported assertPrintedMatches (see Deviation).
- circuits/cmos-chaos-lfo/cmos-chaos-lfo.packet.ts and circuits/vco-current-drive/vco-current-drive.packet.ts: BUILD_STAGES and FRONT_HEADINGS (values verbatim from the brief).
- tests/bench-packet/stages.test.ts: 13 tests.

Stage division
- LFO (6 stages, 21 refs): chip + bypass (U1, C7); oscillator A (R1, RV1, C1-C3, SW1); oscillator B (R2, RV2, C4); oscillator C (R3, RV3, C5); coupling (R12, R4, R13); chaos depth / shape / smoothing (RV4, SW2, R5, C6). Boundaries follow the circuit's own function blocks. Notes: open U1 pins, film caps, R13 collision.
- Drive (4 stages, 19 refs): op-amp + decoupling (U2, C9, C10); control summing (RV5, R6, RV6, R7, R11); current sink and sense (R8, Q1, D2, R9, RV7, R10, C8); startup hold (Q2, C11, R13, D1). Notes: C10 polarity (pin 1 + on VCC), D2 direction, C11 non-polarized, R13 collision, Q2 static-sensitive.
- No part straddled two stages. Because a net prints where its last part is fitted, GND and VCC print in the last stage that touches them; that is the brief's rule, not a choice.
- Output is markdown in the closed set of tools/bench-packet/markdown.ts (bold paragraphs, pipe tables). Net row: name and every pin as code spans, no topology words. Open pins are their own table, "Pins left open".

Deviation
- The brief's controls 3 and 4 (dropped noConnect pin, exchanged pins) cannot fail if the mutated intent is also what renderStages prints from, because the printed text is derived from the intent. So the printed-versus-intent comparison is exported as assertPrintedMatches(printedText, intent); assertStageCoverage calls it on its own render, and controls 3 and 4 render from the committed intent and compare against the mutated one. This is one small export beyond the brief.

TDD
- RED: bun test tests/bench-packet/stages.test.ts -> "Cannot find module .../cmos-chaos-lfo.packet.ts" (expected: packet modules did not exist).
- GREEN: same command -> 13 pass, 0 fail. bun run typecheck clean.

Controls (messages observed by running the assertion directly)
1. Drop LFO_STAGES[0].refs[0]: "U1 is in the model and in no build stage".
2. Push "R999": "R999 is in a build stage and is not in the model".
3. Drop one noConnect from the intent compared against the committed print: "open pin U1.10 is printed as left open and is not open in the model". LFO only; the drive's noConnect is empty (asserted in the test).
4. Exchange one pin between two two-pin nets (net count, per-net pin counts and total pin multiset asserted unchanged): "net CHAOS_W: pin SW1.1 is in the model and is not printed on it | net CHAOS_W: pin RV4.2 is printed on it and is not on it in the model".
- Additional check that the control discriminates: I temporarily replaced the per-net set comparison with a size comparison; the swap test then failed (12 pass, 1 fail). Restored (diff against saved copy identical).

Files changed (all new): the four listed above.

Self-review
- Every designator once per circuit (tests assert multiset equality with DESIGNATORS). All three comparisons are set based. Helper parsing in the test is independent of the implementation's parser. Notes state cautions, no wiring arrangement. stages.ts is about 200 lines.
- C10 note says "+ lead is pin 1": based on KiCad Device:C_Polarized convention and the model putting C10.1 on VCC; I did not open the symbol library to verify.
- The test file was edited once to drop `as const` (typecheck failure with test.each).

Concerns: none blocking.

Fix round 1
- Finding 1: C10 note now reads "C10 is polarized, and its plus lead goes to VCC. Fitted the other way round it is a fault." No marking convention stated.
- Finding 2: stages.ts header comment now says which comparisons are independent of the render (refs versus designators; renderStages refusing an unstaged ref) and which are a print/parse round trip; the two assertPrintedMatches tests renamed and commented to state what they establish. Behaviour unchanged.
- Finding 3: LFO stage-1 note no longer carries pin numbers; it points at the net rows and the open-pin table.
- Covering tests: tests/bench-packet/stages.test.ts, command `bun test tests/bench-packet/stages.test.ts`: 13 pass, 0 fail, 51 expect() calls. `bun run typecheck`: clean (tsc --noEmit, no output).
