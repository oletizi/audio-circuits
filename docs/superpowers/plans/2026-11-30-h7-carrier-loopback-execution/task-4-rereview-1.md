Re-review Task 4 fix round 1 (e15e0acc..2edf28c8)

Finding verdicts
1. DATASHEET_PAGE accepted any part number plus "p. n" - ADDRESSED. Probed through the real provenanceProblems (scratch: .../scratchpad/probe.ts).
   Rejected: TL072 p. 3, LM317 p. 2, USB3 p. 2, "from memory, like the TL072 p. 1 app note", OPA2134 p. 4, NE5532 p. 2, LM4562 p. 3, TPS7A49 p. 5.
   Accepted: TI SCDS220M p. 15 section 8.3, TI SLAS533B (rev. March 2008) p. 24, SBOS724A, DS20001733L, DS12110, DS120, SCES296AG, SLVSES2J, SCDS220M (all with p. 4).
   None of the four resembling part numbers passes. Regex: h7-pedal-provenance.ts:183. Controls: h7-carrier-loopback.test.ts (positive loop over 16 document numbers, negatives incl. the four required).
2. Swap control asserts exact strings - ADDRESSED (test ~line 78-83: checkInterface alone [], full check equals the two exact mismatch strings).
3. No as const / as - ADDRESSED (grep finds none; typed ReadonlyArray<readonly [Channel, string]> declaration).

Test run: bun test tests/circuits/h7-carrier-loopback.test.ts: 20 pass, 0 fail.

New breakage in the fix diff: None.

Out-of-scope observations: None. Minor note: the TI shape (S + 3 letters + ...) would accept a hypothetical part-like token such as "SN74LV p. 2"-style only if it matches S[A-Z]{3}...[A-Z]{1,2} with a digit in the 2 positions after; none of the probes did.

Verdict: all findings addressed, no new Critical/Important breakage.
