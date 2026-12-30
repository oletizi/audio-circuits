Task 6 fix round 1 re-review (8793e932..40623c53)

1. I1 (io_r_rc vs external transmitter): ADDRESSED.
   - circuits/h7-seed-stack/bom/io.ts: new REMOTE_3V3_TX_V = 3.3 x 1.05 = 3.465 V, REMOTE_RC_OHMS = 10; RC_A = 3.465 / (10+10) = 0.1733 A. Power in RC = 0.1733^2 x 10 = 0.300 W, doubled 0.600 W, over 1/4 W. Arithmetic checks.
   - The bound is the honest figure, not trimmed to pass. Header comment and basis both state it is over the claim after doubling and that the board refuses until the owner rules. The board's own ring-to-tip fault (80 mA) is kept as a separate figure.
   - io_r_rb now cross-references the same transmitter: 3.465 / 262.5 = 13.2 mA, within its 5.25 V / 262.5 = 20 mA bound. The two bounds now state one judgement.
   - The "tip meets tip, buffer ideal" premise is stated as a judgement, not hidden.

2. C1 basis text (audio-out R35/R43): ADDRESSED.
   - circuits/h7-seed-stack/bom/audio-out.ts header comment and seriesBound basis cite p. 5 section 6.1 IO +/-50 mA, no IOS row, p. 5 note 4, Fig. 20 axis 16 mA and Fig. 21 axis 15 mA.
   - Arithmetic: 0.05^2 x 100 = 0.25 W, doubled 0.5 W, over the 1/4 W claim. 35.4 mA threshold = sqrt(0.125/100), correct.
   - TLC2272_SHORT_A stays 0.03 as agreed, and the text says so and names the owner as pending.

3. Controller ruling (pcb board's make check runs the BOM check): ADDRESSED.
   - make/board.mk: pcb branch `check: netlist-agrees pcb-circuit pcb-test pcb-bom`, with `pcb-bom` running `bom --check -C`. The perfboard branch gets a refusing stub, and .PHONY is updated.
   - tools/cli/perfboard-bom-verb.ts: the old set-only refusal is removed. `boardCheck` calls `checkBoardBom`. A board with no bom.json returns exit 0 ("no parts list to check"). A stale BOM.md or upload file returns exit 1 with FAIL output.
   - tests/cli/perfboard-bom-verb.test.ts: fresh passes; stale BOM.md fails and writes and removes nothing; no bom.json passes untouched.
   - tests/bom/pcb-bom-mk.test.ts (`make -n`): the pcb check includes `bom --check`; the perfboard check does not.
   - TOOLING.md updated.

R120 change (beyond the brief): io_r_txs volts changed from 3.513 V to SEED_GPIO.vddMaxV = 3.6 V (panel-io-figures.ts:77, the same figure midiTxSeries uses). 3.6^2 / 1000 = 0.01296 W, doubled 0.026 W, far under 1/4 W. Arithmetic is correct and the change is the more conservative figure. The basis text is consistent.

NEW breakage: none Critical or Important.
- Minor: make/perfboard.mk comment (~line 370-371) has one over-long line. Cosmetic.
- Minor: `bom --check` on a perfboard board now runs the same check that perfboard.ts check already carries. This is harmless duplication and not wired into make check for that kind.
- The `bom --check` tests do not exercise the pcb check through actually running make (only `make -n`). Adequate.

Out of scope, for the owner:
- With I1 left honest, h7-seed-stack-io's `make check` (pcb-bom) will refuse on io_r_rc (0.6 W vs 1/4 W) until he rules. The same applies to R35/R43 if he rejects the 30 mA judgement (0.5 W at the 50 mA absolute maximum).

Counts: 3 items ADDRESSED, 0 NOT ADDRESSED; 0 Critical, 0 Important, 2 Minor new.
