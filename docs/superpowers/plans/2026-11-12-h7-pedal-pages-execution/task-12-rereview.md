Task 12 fix round 1 re-review (8dfba787..e2d3c3b3)

Diff scope: docs/h7-platform/open-items.md only (2 rows changed, CONTRACT-FREEZE and DATASHEET-REVISIONS-RECHECK). Both rows keep the same field count as at 8dfba787 (9 awk fields, 8 pipes; same as the untouched rows).

Finding verdicts
- I1 (renumbering refuted): ADDRESSED. Row now says "not a renumbering", cites Rev 9 (p. 355, Table 50/147) and Rev 10 (p. 355, Tables 12/110/112) history entries, and names the carriers. Checked against ds12110.txt: all three entries are on PDF page 355. Rev 11 Tables 21/22 are run-mode current (lines 7889, 7922), and 60/61 are FMC timings (lines 9952, 9975). The carrier counts match the repo: module-interface.json has 61 "Rev 10 Table 61", 2 "Table 60", 62 lines with Table 21/22.
- I2 (DS12556 Table 59/57): ADDRESSED. The row records 60 + 1 citations (verified: 60 and 1 in module-interface.json). Rev 8 Table 59 is the read-NWAIT timing (p. 140) and Table 57 is the FMC write-timing table (p. 139). The output table is Table 49 (p. 129). Rev 7 history already numbers I/O static Table 145 (p. 333, under the Rev 7 entry).
- I3 (MODULE-PART-HEIGHT-READINGS): ADDRESSED. It is now blocker 8.
- I4 (wrong citations are contract bytes): ADDRESSED. It is now blocker 9, naming the need for a reviewed ruling plus a verifier change, or an explicit ruling to freeze as-is.
- I5 (page numbers): ADDRESSED. Spot-checked against the fetched text, all correct: Table 11 p. 103; Table 12 p. 104; Table 109 p. 207; Table 110 p. 208; Table 147 p. 241; Table 148 p. 243; history p. 355 (Rev 9, Rev 10); Table 9 starts p. 64 (the row's "pp. 64 to 86" end was not checked); DS12556 Table 7 starts p. 59 (and runs p. 62 on); DS12556 Table 49 p. 129, Table 59 p. 140, Table 57 p. 139, Table 145 history p. 333; DS4260 150 nA at p. 1 and IRM at p. 2.
- M1 (Rev 11 change list): ADDRESSED. Now lists Tables 8, 9, 10, 112, 114, 147, 174, 180, 181, Figures 66, 71, 88, the LSE and I2C sections, and Tables 211/214/215/221. Table 8 appears on p. 355 of the history.
- M2 (USBLC6-2 leakage): ADDRESSED. Recorded 10 nA typical, 150 nA max at 5.25 V (p. 2; p. 1 features). The row notes the Rev 5 figure was not compared.
- M3 (not-re-read list): ADDRESSED. Extended with Tables 59, 87, 115, 137, 167 and 176.
- Controller ruling on "every plan-time value is present": followed. It is blocker 10, named as an unchecked open precondition, and the row does not perform the check.

Deviations
- DS12556 Rev 7 history "at or before its Rev 7 entry (p. 333)": acceptable. The hedge fits the evidence: the Table 145 line sits in the Rev 7 continuation entry (ds12556.txt:19362), and the Rev 8 contents give the same number.
- Table 49 page taken from the contents (p. 129): acceptable, and now moot. The body table is on PDF page 129 (ds12556.txt:8081), matching the contents page.

New breakage in the fix diff
- None Critical or Important.
- Minor: the row says "pp. 64 to 86" for Table 9 and "3 citations" in interface-analysis-results.json. I could not confirm the 86 end page, and grep finds 2 Table 60/61 lines there (a citation may be on a line without the matching text). Neither affects an open row.

Out-of-scope observations: none.

All addressed: yes.
