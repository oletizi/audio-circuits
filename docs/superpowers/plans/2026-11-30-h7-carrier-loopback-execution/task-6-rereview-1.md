Task 6 re-review 1 (fix round 1, 1c1f0159..52967a08). Read-only. I read the diff and the committed files, counted control characters with a script, and ran tests/circuits/h7-contract-nulls.test.ts and tests/circuits/h7-module-buck-startup.test.ts (11 pass, 0 fail). I did not re-read the SLUSEA4D PDF.

Per-finding verdicts

Important 1, the derived class (open-items.md:39, tools/h7-contract/contract-null-classes.ts, tests/circuits/h7-contract-nulls.test.ts): ADDRESSED.
- contract-null-classes.ts:7-10 now states that a derived null is not a closure and stands only once a reviewer who did not class it accepts it (ruling 15).
- PORTLESS no longer contains ground or reference (:37-43). The seedMcuPin "derived" branch is deleted. Ground and reference fall through to `missing` (:99-101).
- Pins 20, 21 and 40 seedMcuPin, moduleMcuPin, function and resetState are now missing, which covers "pins 20/40 port fields first". The old `open` class is renamed `missing`.
- The test pins both lists: missing (h7-contract-nulls.test.ts:50-70, 18 entries) and derived (:72-100, 21 entries).
- Row 39 blocker (10) was rewritten to name both lists and the reclass.
- Remaining residue, which is the disclosed design of ruling 15 and not a defect: the derived list still includes 38/39 moduleMcuPin, function and resetState. These go from the Seed's port (line 475) to the module's, and the classifier's basis says the step is its own.
  - They are visibly distinct, pinned, and awaiting independent acceptance by the final whole-branch review. The row must keep saying so.

Important 2, false PB5 sentence (open-items.md:20): ADDRESSED. The "only occurrences" list is gone. The row states only that PB5 is absent from Table 145 and from §63, pp. 342 to 349.

Minor 3, "not analysed": ADDRESSED. The row cites architecture.md:392, firmware-facing-requirements.md:146, 155 and 165, and decisions.md:853 and 887, and states that Rev 71 agrees on the four outputs.

Minor 4, architecture.md:389 and 392: ADDRESSED, within the existing lines. Line count is 449 at both commits.

Minor 5, "recorded beside the contract": ADDRESSED. open-items.md:20 states it as a reading of the criterion.

Minor 6: ADDRESSED in the report only. This was a report overstatement, so there is nothing to commit.

Minor 7, the vacuous assertion: ADDRESSED. tests/circuits/h7-module-buck-startup.test.ts:39-45 asserts that moduleCapacitance_F plus externalCapacitance_F exceeds `SLUSEA4D.table10_2TypicalCout_F` (module-buck-startup.ts:34-38, 40e-6, p. 32 Table 10-2).
- It can fail. The capacitance comes from the model and from the contract file, and the threshold is a cited constant defined in a different change. It is no longer a substring check on a constant written beside it.
- Not verified by me: that 40 µF is Table 10-2's value for 3.3 V, 500 kHz and 4.7 µH. I did not re-read the PDF. The final reviewer should spot-check it. The unit ratio is large (about 131 µF against 40 µF), so the test is not marginal.

Minor 8, "that plan": ADDRESSED. It now reads "the h7 carrier loopback plan".

Minor 9, the ripple comment: ADDRESSED (module-buck-startup.ts:51 and 107-108).

Minor 10: no change was needed. The sha256 values stay recorded.

Specific checks

- Line counts. open-items.md is 146 lines at both commits, and row 39 is still one line. decisions.md is 2483 at both commits and is absent from the diff stat. architecture.md is 449 at both commits, with 4 lines changed (2 insertions and 2 deletions).
  - Files changed: module-buck-startup.ts, architecture.md, open-items.md, the two tests, and contract-null-classes.ts.
  - module-interface.json, drafted/ and firmware-facing-requirements.md are untouched.
- Buck-startup assertion: it can fail, as above.
- PB15 and V9.1 claims. They are recorded in a committed file. open-items.md:20 says that firmware-facing-requirements.md line 146's "PB15 must not be held low at boot" and its V9.1 cross-driving of PB14 or PA9 are not in Table 145, which gives PB15 only as USART1_RX in input pull-up mode (p. 342), and that they were not looked for elsewhere in Rev 71. This is not a finding.
  - The two claims remain asserted unchanged in firmware-facing-requirements.md:146 with no pointer to the row. That is a Minor suggestion, not required: add a pointer from line 146 to the FB-AN2606 row in a later amendment.
- Control characters. A script counted 0 characters other than newline and tab, and no CR, in the buck-startup test, the nulls test, contract-null-classes.ts, module-buck-startup.ts, open-items.md and architecture.md. The import at h7-module-buck-startup.test.ts:11 is `{ SLUSEA4D, contractExternalCapacitance_F, moduleBuckStartup }` from the correct path. LOOP_STABILITY_MISSING is no longer imported, and the test file is not left importing a symbol it does not use.

New issues introduced

- Critical: none.
- Important: none.
- Minor: none introduced. The sed -i write was disclosed and left no stray bytes.

Assessment: the fix round addresses both Important findings and all Minor findings. Blocker 10 correctly stays open pending independent acceptance of the 21 derived nulls (the list is pinned in the test) and a ruling or values for the 18 missing ones. The final whole-branch review is asked to accept or reject each derived null.
