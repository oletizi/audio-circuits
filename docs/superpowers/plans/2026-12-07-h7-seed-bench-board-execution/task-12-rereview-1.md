Task 12 fix round 1 re-review (diff bce8bced..52b47901)

Test run: `bun test --timeout 60000 tests/circuits/h7-seed-bench-bring-up.test.ts` gives 7 pass, 0 fail.

Verdicts

- I-1: ADDRESSED. The test now resolves the board through `readLayoutApproval(LAYOUT-APPROVAL.md)`, finds the `kicad-pcb` row and throws if the row is absent. A new test also asserts MANIFEST.txt's `board:` line starts with that same row path, so the fab package and the checked board cannot diverge silently.
- I-2: ADDRESSED. `JUNCTION_KIND` plus `WORDS[kind][fit]` replace the fall-through. Unknown junction, fit and terminal each throw, naming where to add the entry. `fitTitle` throws for an unknown fit. `selectorRegion` throws for a side missing from `SELECTOR_SHUNT`. A new test covers the three terminal-words refusals.
- I-3: ADDRESSED. bring-up.md lines 93-98 say the part has four legs joined in two pairs, tell the builder to wire one leg from each pair, and give a continuity check, unpressed to find the pairs and pressed to confirm. No leg numbers are stated. The table words are "a leg on one side" and "a leg on the other side", and the text defines them as one leg from each pair.
- m-1: ADDRESSED. Lines 100-104 add the meter step for a pot's ends and wiper and define "seen from the shaft end". Lines 106-109 state that unused jack lugs, the DC jack's third lug and the MIDI IN sleeve stay unconnected.
- m-5: ADDRESSED. Lines 73-76 now say G346 records the overlap and no longer claim a fresh measurement.
- m-6: ADDRESSED. The "plan's wording" line is gone. The region is split into `usb-rule`, which holds only the two USB rule notes, and `page-notes`, which holds the other two notes. The generator refuses unless each rule opening matches exactly one note.

New breakage in the fix diff

- Critical: none.
- Important: none.
- Minor: bring-up.md lines 381-384 still say the drawn pages' notes "say the same, word for word" as the numbered steps above them. The notes are the rule, not the three-step list. "State the same rule" would be accurate. The same wording appears in the section 6 lead-in.
- Minor: the pot step has the builder find the wiper as "the third lug" after the two end lugs read full value. That is correct, but it gives no hint if the meter shows no pair at full value (a damaged pot or a bad probe contact). This is cosmetic and not a misdirection.

Builder read-through: nothing found that would mislead at the bench. The button check is plain, and the "do these checks before soldering" line sits before it.
