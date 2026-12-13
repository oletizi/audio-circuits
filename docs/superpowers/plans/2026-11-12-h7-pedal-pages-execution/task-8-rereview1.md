Task 8 re-review, fix round 1 (6b7c378..2a09b8a)

### Finding Verdicts

- **Important 1: no codec passes silently** - ADDRESSED. `population.ts` codecFindings now returns a "no PCM3060" finding when there are zero codecs. Control: "a network with no PCM3060 is a finding" (test file, codec block with u_codec removed). I ran the population test file: 16 pass, 0 fail.
- **Minor 1: no structural rule for R_RST_PD** - ADDRESSED. New rule on pin 15's net: no resistor to GND, under any id. Control with `test_only_rst_pd` expects exactly that one finding, so it fails without the rule.
- **Minor 2: exemption not paired by position; VREF_A pull-up unchecked** - ADDRESSED.
  - `exemptPairs` builds (pot, alternative) pairs from one VARIANT_POSITIONS entry, by full id. On the board the id carries the prefix of the controls block that holds the position (`CONTROL_BLOCK_POSITIONS`, now exported and used by both block builders).
  - No prefix stripping is left in the exemption.
  - New `vrefPullUpFindings` has no exemption.
  - Three controls fail without their rule: rv_pos1 beside sw_btn4; `fsw_led_r_pu1` beside controls_a's wiper; r_pu1 pulled to VREF_A.
  - A test pins VARIANT_POSITIONS' ids to VARIANT_PART_IDS.
- **Minor 3: wrong line cited for the BCK/LRCK join** - ADDRESSED. Now architecture.md:213 in the decisions.md bullet (edited in place), u_codec's provenance, the codec.ts module comment and the codec test cite. The bullet says only the position of the join relative to the 33 ohm is a reading.
- **Minor 4: two bullets without a cost** - ADDRESSED. The Costs line has a clause for the `power` unit and one for the U_EXP follower and its filter order.
- **Minor 5: Neutrik contact map unrecorded** - ADDRESSED. The jack bullet says the data sheet was not fetched and says what depends on it (EXP_RN, EXPR_DETECT). New open-items row EXPR-JACK-CONTACT-MAP (open-items.md:130). TEST_PADS' citation moved from :144 to :145 (pedal-rulings.ts:122); line 145 is the "Why neither is picked" line. A grep found no other citation past line 129 in circuits, tests, lib or tools.
- **Minor 6: `withMpn` copied four times** - ADDRESSED. One export in `pedal/build.ts`; the four copies and their unused PartSpec imports are gone. (The Task 6 power-group copies are untouched, as the report says.)
- **Minor 7: VDD name taken from the IFMD constant** - ADDRESSED. `codec.ts` uses the literal "3V3_CODEC". The codec test still checks pin 27 against PCM3060_VALUES.ifmd and pin 7's net.
- **Minor 8: report misnames U_XO's part** - ADDRESSED. Report line 54 now reads SG_210STF, MPN X1G0041710019, symbol Oscillator:SG-5032CAN per CR-PEDAL-SYMBOL-SG-210STF.
- **Controller instructions**
  - Each new population rule has a control that fails without it: met.
  - decisions.md edited within existing lines: met. The diff shows only in-place line changes in the CR-PEDAL-DIGITAL-READINGS entry, with no insertion above other cited entries.
  - Set by line reads "Drafted by the Task 8 implementer; adopted by the controller after the Task 8 review.": met (diff line 545).

### New Breakage in the Fix Diff

None.

Minor, non-blocking: in a network with no blocks, the exemption is by bare id, so `r_pu1` and `rv_pos1` are exempt together even if they were not on one node. That path is only for block-less test networks, and the board path uses full ids.

### Out-of-Scope Observations

None.

### Verdict

**Fix round:** All findings addressed, no new Critical/Important breakage.
