### Task 6: The contract freeze, alongside

This task runs whenever an implementer slot is free. It never blocks a page, and it changes no page or contract byte.

The CONTRACT-FREEZE row (`open-items.md`:39) lists nine open blockers. Work on the ones that need no owner and no outside party, in this order, recording each result in its row:
1. **Blocker 10, "every plan-time value is present".** Enumerate every `null` in `module-interface.json`, and for each one cite the schema or document line that makes it structural, or record it as a missing value.
2. **Blocker 7, the module 3V3 buck's loop stability and start-up** with the contract's external capacitance (R-18). Do the analysis from the TPS62933F data sheet's compensation and start-up sections, with inputs cited. If the data sheet does not give what the analysis needs, the row says what is missing.
3. **Blockers 1 and 2, AN2606 and RM0433.** One fetch attempt each, from st.com and from any mirror whose document number and revision can be verified. Record the attempt. No figure comes from memory.
4. **Blocker 3, MIDI-IN-RECEIVER-STOCK.** One LCSC read, with the date and the code.
5. **Blocker 9, the wrong source strings.** Write a controller ruling choosing between correcting the strings (a contract byte change, with its own verifier amendment and controls, done in a later plan) and freezing with them as they are (with the correct citations recorded beside the contract). The ruling makes no byte change in this plan.

Blockers 5 (Mill-Max confirmation), 6 (STACK-HEIGHT-CONFIRM) and 8 (part-height readings) need an outside party or a built board. The row keeps them open, and says why.

- [ ] **Step 1:** Items 1–5, each with its record, rows updated, committed and pushed.
- [ ] **Step 2:** Rewrite the CONTRACT-FREEZE row's blocker count. The freeze does not happen in this plan unless every blocker closes. Plan Task 12 of the pedal plan governs how it would.

