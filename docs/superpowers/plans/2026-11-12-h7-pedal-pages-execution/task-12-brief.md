### Task 12: The contract freeze, alongside

This task runs whenever an implementer slot is free. It never blocks a page, and it changes no page. Order (spec, Sequence):
1. **FB-AN2606.** Fetch AN2606 (Rev 70 or later). Cite Table 135 and its page, showing whether PB5 is a bootloader pin, and record the result beside the contract. If the document cannot be fetched, the row stays open with the attempt recorded.
2. **DATASHEET-REVISIONS-RECHECK.** For DS12110, DS12556, AN2606, RM0433 and USBLC6-2: the latest revision fetched, and each fact the contract cites confirmed or its analysis re-run. The same rule on documents that cannot be fetched applies.
3. **MIDI-IN-RECEIVER-STOCK.** A receiver meeting the 2.0 mA allocation, stock checked at LCSC with the date and code recorded. If it closes, the MIDI IN receiver is modelled and its page is redrawn and re-sent.
4. **STACK-HEIGHT-OWNER-REPORT.** The implementer writes the report as a file: the 15.17 mm stack and the 4.97 mm connector-face limit, with their sources. **The controller sends it to the owner as a message of its own, never with a drawing.** The owner's answer is recorded in `decisions.md` if they decide anything.
5. **CONTRACT-FREEZE**, only when rows 1–4 and every freeze blocker the topic documents carry are closed.
   - The step first enumerates those blockers from the documents into the row. The row does not list them today.
   - The freeze edits `module-interface.json`'s `status`, in a commit of its own. That contradicts `contract.ts:4` ("never edited here"), so a controller ruling (CR-PEDAL-CONTRACT-FREEZE) amends that comment in the same commit.
   - **It also breaks the port verifier unless the verifier changes first** (issue 33 P2). `verify.sh`'s `BYTE_PAIRS`/`check_bytes` compares the whole contract byte for byte with pedals at `5b926d0`, so a status-only freeze fails `bytes`. In a commit before the freeze, amend `docs/superpowers/plans/2026-11-10-digital-pedal-platform-port-execution/verify.sh`:
     - the pinned pedals file stays the immutable provenance baseline;
     - the contract leaves `BYTE_PAIRS` and gets its own comparison inside the `bytes` check: the live file must equal the baseline byte for byte, or equal it byte for byte after replacing the one line-3 `"status": "draft",` with `"status": "frozen",`. Any other difference fails, naming the file;
     - the other four pairs stay byte-identical, unchanged; the check count stays 17;
     - controls, run on temporary copies, each with its expected exit: the original contract passes; a status-only freeze passes; a changed pin assignment fails; a changed electrical limit fails; a status of any other value fails; a byte change to one of the other four pairs still fails.
   - A value change to the contract is not authorized by this plan. One would need its own reviewed ruling and its own verifier change.
   - G4 then re-runs on every board, and every page it changes is redrawn and re-sent.
   - If any blocker stays open, the freeze does not happen in this plan. The row says which blocker holds it.

- [ ] **Step 1:** Rows 1–3, each with its fetch record, rows updated, committed.
- [ ] **Step 2:** Write the row-4 report for the controller.
- [ ] **Step 3:** If row 5 can proceed: first the verifier amendment and its six controls, committed on their own, with `verify.sh` still printing 17 `PASS` on the unfrozen contract; then the freeze commit. Otherwise record what holds it.

