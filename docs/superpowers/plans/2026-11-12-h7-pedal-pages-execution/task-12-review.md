Task 12 review (contract-freeze track), diff 81ac4e8f..39902fdc. Reviewer read 8dfba787 as permitted. Line numbers in open-items.md are at 39902fdc: FB-AN2606 :20, CONTRACT-FREEZE :39, DATASHEET-REVISIONS-RECHECK :40, MIDI-IN-RECEIVER-STOCK :73. Datasheet line numbers refer to the implementer's pdftotext output under scratchpad/t12-docs/.

### Spec Compliance

- ❌ Issues found:
  - The CONTRACT-FREEZE blocker list (open-items.md:39) is incomplete. It omits MODULE-PART-HEIGHT-READINGS (open-items.md:110), whose closing evidence ends "before the contract freezes" (Important I3). It also omits the fact that the contract's own datasheet citations are wrong and cannot be corrected by a status-only freeze (Important I4).
  - DATASHEET-REVISIONS-RECHECK (open-items.md:40) says the docs' table numbers "do not match Rev 11's numbering" and that "Rev 11 numbers them 11/12/109/110 and 50/147/148". The report and the controller call this a renumbering. Rev 11's own revision history refutes that (I1). The DS12556 citation the contract carries 60 times was never checked (I2).
  - The fetched data sheets are cited without page numbers, which the binding constraints require (I5).
- ⚠️ Cannot verify from the diff:
  - CONTRACT-FREEZE's own criterion also requires "every plan-time value is present". The row does not say whether anyone checked this. The contract has many `null` fields (`reason`, `protection`, for example module-interface.json:418, :444). They look structural, but that was not established. The controller should decide whether this needs a stated check.
  - The row-4 report file is gitignored and was not reviewed. The owner's answer is recorded in 8dfba787.

Checks run, all passed:
- Cited lines match the row's quotes at 39902fdc: decisions.md:779, :891, :1273 (R-57, FB-AN2606); decisions.md:930 (R-18, "before the contract is frozen"); mechanical-and-controls.md:58 (STACK-HEIGHT-CONFIRM); mechanical-and-controls.md:64 (MODULE-HEADER-SOURCING); decisions.md:1309 (R-61).
- DS12110 Rev 11 (ds12110.txt:59, "January 2026 DS12110 Rev 11"; history at :21401, "13-Jan-2026 11"):
  - Table 11, the FT VIN formula, ds12110.txt:7483-7486.
  - Table 12 and Table 110, ΣIVDD 620 mA, :7518 and :13319.
  - Table 148, 8 mA VOL/VOH and the 20 mA row at 1.3 V, :15271+.
  - Table 147, Ilkg 1500 nA and FT_u 5000 nA, and VIL/VIH at 0.3/0.7 VDD, :15125+.
  - Table 9 pin types for PA0, PA2, PB5, PB8, PB9, PB14, PB15, PD11 and PG9.
- DS12556 Rev 8 Table 7 has the same pin types, including PA1 FT_ha.
- DS4260 Rev 7 (usblc.txt:59): pins 1 and 6 I/O1, 2 GND, 3 and 4 I/O2, 5 VBUS (usblc.txt:20-26).
- No figure was stood in from memory where a fetch failed:
  - an2606.pdf and rm0433b.pdf are HTML pages; rm0433.pdf is a 2.0 MB fragment.
  - The LCSC artifacts match the row: m/isom.html has no "ISOM8710", and m/isom2.json is the quoted `{"code":404,...}`.
  - FB-AN2606 and MIDI-IN-RECEIVER-STOCK state no value.
- No row was closed in the diff, and each changed row still has 9 pipe-delimited fields.
- 8dfba787 closes STACK-HEIGHT-OWNER-REPORT on the owner's verbatim "yes", recorded in decisions.md. That meets the row's criterion.
- Row 3 models nothing and redraws nothing. verify.sh and module-interface.json are untouched.

### Strengths

- Failed fetches are recorded honestly, with URL, HTTP result and attempt count. Nothing is stood in: FB-AN2606 and MIDI-IN-RECEIVER-STOCK both say "no text read" and name the next step.
- Every figure in DATASHEET-REVISIONS-RECHECK that I spot-checked is correct and sits in the table it is cited to. The row keeps rev Y and rev V tables apart.
- The freeze is correctly held. Six of the blockers are sourced to real lines that say what the row claims. Blocker (7) correctly separates R-18's buck loop-stability half, which has no row, from the damping-leg half, which has VDDA-DAMPING-LEG.

### Issues

#### Critical (Must Fix)

None.

#### Important (Should Fix)

**I1. The "renumbering" is refuted by DS12110 Rev 11's own revision history. The old citations were wrong when they were written, and they stay in force.**

open-items.md:40 implies Rev 11 renumbered the tables ("Rev 11 numbers them 11/12/109/110 and 50/147/148"), and the report and brief call it a renumbering. The history table in the same PDF says otherwise:
- The Rev 9 entry already names "Table 50: I/O static characteristics and Table 147: I/O static characteristics" (ds12110.txt:21373).
- The Rev 10 entry names "Table 12: Current characteristics and Table 110: Current characteristics" (:21379) and "Table 112: General operating conditions" (:21383).
- Rev 11's change list adds no tables before these (:21401-21430).

So in Rev 10, the revision the docs claim to cite, Tables 22 and 61 were almost certainly not the current-limit and output-voltage tables either. The citations "DS12110 Rev 10 Table 61" and "(not the 20 mA absolute maximum of Table 22)" are wrong citations, not stale ones. They remain in force in:
- module-interface.json, in the `source` strings at :430, :436, :479, :485 ... :2138 (61 occurrences);
- interface-analysis-results.json:55 and :95 ("Rev 10 Table 60 note 6");
- analog.md:347 and firmware-facing-requirements.md:161;
- the unqualified "DS12110 Table 21/22/60/61" citations elsewhere in docs/h7-platform.

This matters because a later agent reading "Rev 11 renumbered" will repair these citations by mapping old numbers to new ones. That repair hides the real question: where did the numbers 21/22/60/61 come from? They may not match Rev 10 or the facts they claim.

Fix: reword the row to say the Rev 10 citations disagree with the table numbers that Rev 11's history assigns to Rev 9 and Rev 10. Cite the history lines. Name module-interface.json and interface-analysis-results.json as carriers.

**I2. DS12556's contract citation was never checked, and it is wrong the same way.**

The contract cites "DS12556 Rev 7 Table 59" for the VOH/VOL figures 60 times (module-interface.json:430 onward). One doc citation reads "DS12110 Rev 10 Table 59, DS12556 Rev 7 Table 57". In DS12556 Rev 8:
- Table 59 is "Asynchronous multiplexed PSRAM/NOR read-NWAIT timings" (ds12556.txt:413).
- Table 57 is an FMC write timing table (:411).
- The output-voltage table is Table 49 (:403).

Rev 7's own history entry already numbers I/O static characteristics as Table 145 (ds12556.txt:19362), the same as Rev 8. So the Rev 7 citation was wrong too.

open-items.md:40 records only "Confirmed in DS12556 Rev 8: the same nine pin types in its Table 7", and lists "DS12556 Tables 8 to 12" as unread. It never mentions Table 59 or 57. The GPIO-current fact is one the row's own criterion names ("GPIO currents"). Add it to the row's found-not-resolved list.

**I3. The CONTRACT-FREEZE blocker list omits MODULE-PART-HEIGHT-READINGS.**

open-items.md:110 closes on "each height taken from a dimensioned drawing ... FIG-STACK-HEIGHT recomputed if the PTS645VL body exceeds 6.2 mm, before the contract freezes". That is a stated freeze precondition, and it is open ("readings, not dimensions"). The 6.2 mm reading sets the 15.17 mm stack the owner has just accepted. 8dfba787's own "Does not decide" clause names "the unconfirmed 6.2 mm button height" as outside the decision.

open-items.md:39 says "When all seven close", now "six" after 8dfba787, which would let the freeze proceed with this row open. Add it as a numbered blocker.

**I4. The blocker list omits that a status-only freeze would freeze the wrong citations of I1 and I2.**

The brief's verifier amendment lets the contract differ from the pedals baseline only in the line-3 status. It says: "A value change to the contract is not authorized by this plan. One would need its own reviewed ruling and its own verifier change." The 120-plus wrong `source` strings in module-interface.json are contract bytes. Correcting them before the freeze needs exactly that ruling and verifier change. Freezing without them puts wrong provenance into the frozen contract.

Either way it is a freeze precondition the row should name. It needs either a ruling that source-string corrections are allowed, with a verifier change, or an explicit ruling to freeze with them as they are.

**I5. The fetched data sheets are cited without page numbers.**

The binding constraints say: "A fetched data sheet is cited by document number, revision, page and table, with the URL." open-items.md:40 gives document, revision, table and URL, but no page. The pages are in the fetched text:
- Table 9, p. 64;
- Table 11, p. 103;
- Table 12, p. 104;
- Table 109, p. 207;
- Table 110, p. 208;
- Table 147, p. 241;
- Table 148, p. 243;
- DS4260, p. 1;
- DS12556 Table 7, p. 59.

#### Minor (Nice to Have)

**M1. The Rev 11 change list in open-items.md:40 is incomplete.**

It names Tables 9, 10, 112, 114, 147, 174 and 180. Rev 11's history (ds12110.txt:21401-21430) also updates:
- Table 8, the pinout legend, which bears directly on the FT_a/FT_u/FT_fh types the row confirms;
- Figure 66, the power supply scheme;
- the LSE external-clock section and Figure 71;
- Figure 88 and Table 181;
- the I2C interface characteristics section;
- Tables 211, 214, 215 and 221.

**M2. The USBLC6-2 leakage figure is listed as "not re-read", but it is in the fetched copy.**

usblc.txt:12 says "Very low leakage current: 150 nA max", and usblc.txt:90 gives IRM 10 typ / 150 max nA at VRM 5.25 V. Both are on DS4260 Rev 7 p. 1-2. Reading and recording it would close one of the row's named criterion facts.

**M3. The "Not re-read" list in open-items.md:40 reads as complete, but it is not.**

The docs also cite DS12110 Tables 59, 87, 115, 137, 167 and 176, none of which are listed. The row stays open, so this is not a false closure.

### Assessment

**Task quality:** Needs fixes

**Reasoning:** The fetch records are honest and nothing was stood in from memory. But the row explains the table-number mismatch with a "renumbering" that the fetched document's own history refutes. It misses the identical DS12556 citation fault that the contract carries 60 times. The freeze blocker list omits MODULE-PART-HEIGHT-READINGS, and omits that a status-only freeze would lock in the wrong provenance.
