Task 6 review: the contract freeze, alongside (e92d7ebe..1c1f0159)

Reviewer: a reviewing agent, not the implementer. Read-only. I checked the evidence against:
- the split spec at pedals 5b926d0 (`git show`, from /Users/orion/work/pedals-work/pedals);
- architecture.md, power.md and module-interface.json at HEAD;
- the implementer's extracted SLUSEA4D and AN2606 text in the session scratchpad.

I ran `bun tools/h7-contract/contract-null-classes.ts` once. I did not run the test suite.

### Spec Compliance (⚠️)

Each of the brief's five items is done and recorded in its row. Step 2's count was rewritten. Of the hard constraints:
- No byte of module-interface.json or drafted/ changed: `git diff --stat` on both is empty.
- open-items.md is still 146 lines. The diff replaced 5 lines and added none, and row 39 is still one line.
- decisions.md gained 13 lines. All of them are the new `### CR-CONTRACT-SOURCE-STRINGS` entry, inserted right before `## What this document does not carry`, which moved from line 2454 to line 2467. Nothing above that point changed.

Two departures keep this at ⚠️:
- Blocker 10 uses a third class, "derived", that the brief did not allow. The brief allows two outcomes: a cited line makes the null structural, or the null is missing.
- The closing evidence for blocker 1 contains a false factual sentence.

Both are listed below.

### Strengths

- **Blocker 10 is re-derived on every run, not written as prose.**
  - The scanner's count is checked against a JSON.parse walk.
  - Every null is checked to sit on the line it is reported on.
  - Any null outside `pins[]` makes the classifier throw.
  - The open set is pinned by a test.
  - The architecture.md lines it relies on are asserted.
  - The run reproduces 136 nulls: 96 stated, 33 derived, 7 open.
- **The split-spec citations are accurate.** I read every one at 5b926d0:
  - 466: reason "Required when reservedCompatibility".
  - 468: signal "null for reservedCompatibility".
  - 472: currents "Where relevant", with per-pin examples for pins 21 and 38.
  - 474: protection is named only when failsafeRequired is true.
  - 475: seedMcuPin "null for power and NC pins".
  - 476 to 478.
  - 482: seedOnboardPullTolerance.
  - 764: a reserved pin gets no signal, function or port.
- **The architecture.md citations are accurate:** 191, 270, 276 and 288 to 291.
- **Blocker 7's start-up bound uses only cited inputs, and I verified each one.**
  - Against SLUSEA4D:
    - ISS 4.5/5.5/6.5 µA for the TPS62933F, p. 7;
    - IHS_LIMIT minimum 4.2 A, p. 6;
    - ILS_LIMIT minimum 2.9 A, p. 7;
    - fSW minimum 450 kHz with RT floating;
    - Eq. 6 on p. 22, and Eq. 11 and 12 on p. 25. The code's `ihs − ripple/2` is Eq. 12 exactly.
    - The p. 32 "careful study of start-up at full load" text.
  - Against the repository:
    - power.md lines 353 (892 mA), 376 (4.7 µH) and 379 (33 nF, 3.66 ms at its fastest, which matches the code's 3.655 ms);
    - contract lines 138 to 139 (18 V), 241 (3.513 V), 258 to 263 (10 µF) and 330 to 335 (4 µF).
  - The worst-case corners point the right way: ISS at its maximum, CSS −10 %, L −20 %, fSW at its minimum, VIN at its maximum, the current limits at their minimum.
  - The external capacitance is read from the contract file, not typed in.
  - The test can fail: demand and limit are both computed live, and the module capacitance comes from the model.
  - The loop-stability half honestly says what is missing.
- **The AN2606 and RM0433 records are complete.** Each gives the URL, the date, HTTP 200, the size and sha256, and the revision as read from the page footer: AN2606 Rev 71, November 2026; RM0433 Rev 9, 02-Oct-2026.
  - In the extracted text, PB5 is absent from the H74/75 section. Table 145 runs from p. 342.
  - The PB14 USART1_TX row has no "set as input until" note. The PA2 row carries the odd "until USART3 is detected" wording, which the implementer quotes as the table's own.
- **The LCSC read meets MIDI-IN-RECEIVER-STOCK's own criterion:** a code (C22427584), stock on a stated date, and the URL including the redirect.
- **CR-CONTRACT-SOURCE-STRINGS follows ruling 14.** It is labelled "Controller ruling (the owner may override)", makes no byte change, and keeps relayed mappings separate from verified ones, saying plainly that none is verified.
- The implementer caught and corrected the row's earlier false claim that no row covered the buck half (line 61), and fixed the row's internal "six" against "Nine" disagreement.

### Issues

**Critical:** none.

**Important**

1. **The open-items.md:39 condition for closing blocker 10 lets the 33 "derived" nulls through on the producing agent's own reading.**
   - Where: open-items.md:39, blocker (10) and the summary sentence "10 needs a ruling on the per-pin currents of the supply and ground pins"; also tests/circuits/h7-contract-nulls.test.ts:43-56.
   - What: the brief allows two outcomes per null, a cited line that makes it structural, or a missing value. The implementer added a third class, "derived", where the step from the cited lines to "structural" is the implementer's own (tools/h7-contract/contract-null-classes.ts:72, 76, 80, 83, 98, 102, 107, 113). The test pins only the open set, so these 33 are accepted automatically. The row then says blocker 10 closes once the 7 per-pin currents are ruled on.
   - I sampled 7 nulls across all three classes against their cited lines. They are below.
     - Stated:
       - pin 16 `signal` (468 literal). Accurate.
       - pin 38 `seedOnboardPullTolerance` (ARCH 270 "For each signal pin"). Accurate.
       - pin 5 `protection` (474, failsafeRequired false). A fair reading of "then".
       - pin 1 `reason` (466 plus ARCH 276). A fair reading, though 466 does not say "null otherwise".
     - Derived:
       - pin 20 `seedMcuPin`: reads 475's "power" to include ground. ARCH 191 itself lists "power, reference and ground" as separate things, so the cited line argues against the reading as much as for it. The physical conclusion, no MCU port on a ground pin, is surely right; the citation does not make it so.
       - pins 16 to 19 `resetState`: the null follows from 478 plus "no port". Sound.
       - pin 21 `maxSinkCurrent`: ARCH 289 plus 472's "Where relevant". Sound.
   - Why: under the project's invariant, the producing agent may not author the criterion its artifact is judged by. The derived readings are sensible, but nothing records anyone other than their author accepting them, and the row's closing condition does not mention them.
   - Fix: amend blocker (10) within line 39 so it says the derived nulls also need a reviewer or controller acceptance, or fold them into the same ruling the per-pin currents need. For pins 20 and 40, `seedMcuPin`, `moduleMcuPin`, `function` and `resetState` rest on reading "power" as "power, reference and ground". In the classifier, keep `derived` visibly distinct; it already is.

2. **The closing evidence for blocker 1 contains a false sentence.**
   - Where: open-items.md:20 (FB-AN2606, status column), the sentence "its only occurrences in the document are in other families' tables (STM32C5, STM32F105/107, STM32F2, STM32F318)". The report repeats it.
   - What: in the implementer's own extracted text, PB5 appears in about 30 family tables, including:
     - STM32F378, F40x/41x, F410, F411, F413, F42x/43x, F74x/75x, F76x/77x;
     - STM32H503, H523/533, H543/553, H562/563/573, **H7Rxxx/7Sxxx (Table 149) and H7P4/P5 (Table 152)**;
     - STM32L552, and U3/U5.

     I mapped this with a script over an2606.txt, assigning each line to the most recent "Table N. ... configuration in system memory boot mode" heading.
   - The conclusion stands: PB5 is absent from §63 / Table 145.
   - Why: a closed blocker's evidence is what a later reader trusts without re-reading. A wrong transcription in it is the "figure in prose" failure, and here it understates exactly the fact a reader would check: how close PB5 comes to being a bootloader pin in neighbouring H7 parts.
   - Fix: within line 20, replace the list with "it appears in many other families' tables (including STM32H7Rxxx/7Sxxx and H7P4/P5), and nowhere in §63 (pp. 342 to 349)".

**Minor**

3. **The FB-AN2606 row states as un-analysed something the repository already analyses, and the report calls it "new".**
   - Where: open-items.md:20, "Whether ROM boot driving any of these matters for IF-PD-1, the SAI isolation or the USB isolation switch is not analysed here"; report concern 2.
   - What: all four outputs, PB14, PA2, PA6 and PC11, are already recorded and designed for:
     - architecture.md:392;
     - firmware-facing-requirements.md:146, 155 and 165;
     - decisions.md:853, where the 470 Ω "bounds the fight with the ST ROM bootloader driving PA2";
     - decisions.md:887, R-14, the USB isolation switch "PB14 under the ST ROM bootloader".
   - Rev 71 confirms the same four outputs the Rev 70 transcription named, which is useful confirmation and is not stated.
   - Fix: within line 20, say that Rev 71 agrees with the four outputs those entries rely on, and cite them, instead of implying an open question in a closed row.
   - Answer to named risk 4: it is not an open question that needs a home; it is already settled elsewhere, and the row should point there.
4. **Two architecture.md lines are now stale.**
   - Where: architecture.md:389 still says "AN2606 Rev 70 … st.com could not be reached", and architecture.md:392 cites "Rev 70 §60, Table 135" and says PB5 is "the fact FB-AN2606 requires re-reading before the freeze".
   - The brief only required updating the rows, and the implementer flagged this (concern 3). Still, the design document now disagrees with the closed row.
   - Fix: a one-line amendment in a later commit, pointing to Rev 71 Table 145 and to FB-AN2606 as closed.
5. **"Recorded beside the contract", the FB-AN2606 criterion at open-items.md:20, column 5.**
   - The record is in the open-items row, not next to module-interface.json. The plan forbids contract byte changes, and facts.md is not in this repository, so the row is the only durable place this task could use.
   - I judge that this meets the criterion's intent, which is a committed record that names revision, table and page.
   - It should be stated as a reading of the criterion. The closure currently presents it without comment, and only the report mentions it.
6. The test's "cited lines still say what the code reads" check covers architecture.md and contract lines only, not the split-spec lines. The split spec is at a pinned commit and cannot drift, so this is acceptable, but the report overstates it slightly.
7. tests/circuits/h7-module-buck-startup.test.ts:39-41 asserts a substring of a constant defined in the same change, so it cannot fail in any useful way. Either drop it or test something about the missing inputs.
8. The CONTRACT-FREEZE row at open-items.md:39 says "The freeze does not happen in that plan." The phrase "that plan" has no clear antecedent; it means "this (loopback) plan".
9. In circuits/h7-platform/module-buck-startup.ts:46, the comment labels the ripple term "(Eq. 12)". The ripple expression is inside Eq. 12, so this is fine, but power.md:376 cites Eq. 15 and 17 for ripple. One sentence would stop a reader thinking they disagree.
10. The downloaded PDFs exist only in the session scratchpad. The sha256 values are recorded, which is enough to re-identify the documents. It is noted here only so nobody assumes copies are vendored.

### Assessment

**Task quality:** Needs fixes

**Reasoning:** The engineering is sound:
- the null enumeration is mechanical and tested;
- every start-up input is cited and checked against the data sheet text;
- the AN2606, RM0433 and LCSC records carry URL, date, revision and hash;
- the ruling and the line discipline are as instructed;
- the contract and drafted/ are untouched.

Two things cannot be trusted as they stand:
- Blocker 10's row lets 33 nulls through on readings their author chose. One of them, pin 20 and 40 `seedMcuPin`, cites a line that cuts against it. The row's closing condition does not ask anyone else to accept them.
- A closed blocker's evidence carries a false sentence about where PB5 appears.

Both fixes are edits within lines 39 and 20 of open-items.md. Neither touches the contract. The Minor items are about accuracy of the record and can follow.
