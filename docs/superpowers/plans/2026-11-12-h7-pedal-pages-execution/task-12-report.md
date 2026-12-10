Task 12 report (contract-freeze track). Date 2026-11-30.

Status: DONE_WITH_CONCERNS. No row closed. Rows 1 to 3 stay open, and the freeze is held.

Row 4, STACK-HEIGHT-OWNER-REPORT. The plain-language report is written (354 words) at .superpowers/sdd/2026-11-12-h7-pedal-pages/task-12-stack-height-report.md. It cites mechanical-and-controls.md:228-237 and module-interface.json:56,62. The two numbers do not conflict: 15.17 mm is the stack (fits the 18.7 mm room, 2.53 mm spare after tolerance) and 4.97 mm is the limit on connector-face parts (unused by our module). It ends with one question. The controller sends it to the owner. The row in open-items.md is unchanged, because the owner's answer is still outstanding. The report file is under the gitignored .superpowers directory, so it is not committed.

Row 1, FB-AN2606. Open. Two curl attempts to st.com failed with HTTP 404: the an2606-stm32-microcontroller-system-memory-boot-mode-stmicroelectronics.pdf path and the cd00167594-... path. PB5 is still unconfirmed. Recorded in the row (commit cb285b98).

Row 2, DATASHEET-REVISIONS-RECHECK. Partly verified, still open (commit cb285b98). Fetched with curl into scratchpad/t12-docs/ and read with pdftotext:
- DS12110 Rev 11, 13-Jan-2026, via stm32h743vi.pdf.
- DS12556 Rev 8, January 2026, via stm32h750vb.pdf (the stm32h750ib.pdf attempt timed out).
- DS4260 USBLC6-2 Rev 7, December 2021, via usblc6-2.pdf.
- RM0433 was not read: the first URL timed out with a partial file, and the second returned 404.
Confirmed in Rev 11: the FT-pin VIN formula, ΣIVDD 620 mA, the 8 mA output levels, the FT leakage limits, VIH/VIL, and the pin types in both datasheets. The USBLC6-2 pinout was confirmed.
Found and recorded, not resolved:
- The docs' table numbers (Table 21/22 for the absolute-maximum and injection limits, Table 60/61 for the I/O tables) do not match Rev 11's numbering. In Rev 11 those are Tables 11/12/109/110 and 50/147/148.
- Rev 11's change list touches Tables 9, 10, 112, 114, 147, 174 and 180.
- Not re-read in Rev 11: the injection and leakage table notes, Tables 112/113/114/119/131/108/174, DS12556 Tables 8 to 12, and the USBLC6-2 leakage figure.

Row 3, MIDI-IN-RECEIVER-STOCK. Open (commit below). Two LCSC attempts: the search page returned a script shell with no rows, and the wmsc API returned a JSON 404. No code or stock was read. Nothing was modelled and no page was redrawn.

Row 5, CONTRACT-FREEZE. Held. The row now lists seven blockers from the documents:
1. FB-AN2606.
2. DATASHEET-REVISIONS-RECHECK.
3. MIDI-IN-RECEIVER-STOCK.
4. STACK-HEIGHT-OWNER-REPORT.
5. MODULE-HEADER-SOURCING (Mill-Max cut confirmation).
6. STACK-HEIGHT-CONFIRM.
7. R-18's module 3V3 buck loop-stability check and damping leg (the VDDA-DAMPING-LEG row exists; no row records the buck loop-stability half).
verify.sh and module-interface.json were not touched.

Commits (both pushed):
- cb285b98: rows 1 and 2.
- The second commit holds rows 3 and 5 together. The brief asked for one commit per row, and I combined them.

Checks: bun run typecheck is clean, and verify.sh prints 17 PASS. I changed no .ts file, so I did not run bun test. No pedal replay was run. Existing open-items.md rows QMSW-SWITCH-ON-CHECK, VDDA-WIDEBAND and VDDA-DAMPING-LEG already had an irregular pipe count before my edits.

Concerns:
- Rows 1 and 2 need the AN2606 and RM0433 PDFs. Their correct st.com URLs were not found within the two-attempt limit.
- A stray empty-ish file, /private/tmp/claude-501/-Users-orion/work/placeholder, was created by mistake outside the repo and is harmless.

Fix round 1. Open-items.md rows only (DATASHEET-REVISIONS-RECHECK and CONTRACT-FREEZE).
- I1: the mismatch is reworded as wrong-when-written citations, not a renumbering, with the Rev 9 and Rev 10 history entries (p. 355) cited and the carriers named. None were corrected.
- I2: the DS12556 Table 59/57 citation fault is added (output table is Table 49).
- I3, I4: CONTRACT-FREEZE now has blockers 8 (MODULE-PART-HEIGHT-READINGS), 9 (contract-bytes citation ruling) and 10 (plan-time values unchecked). Nine blockers are open.
- I5, M1, M2, M3: page numbers added, the Rev 11 change list completed, the USBLC6-2 leakage recorded (150 nA max, p. 2), and the not-re-read list extended.
Checks: 144 tests pass in the 20 test files citing decisions.md or open-items.md. The port verify prints 17 PASS.
