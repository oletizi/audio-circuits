Task 1 re-review, fix base 077f2fea to head fc6b434b (diff read once; no tests re-run)

I1, polarity not compared on radial capacitors: ADDRESSED.
- tools/bom/fit.ts, the capacitor-body arm: `push(checkEqual("polarised", physical.kind === "radial-electrolytic", specs.polarised))`. It runs for both radial-capacitor and disc-capacitor lines (the shared arm) and for the electrolytic line.
- checkEqual and foundText were widened to accept boolean. An unstated `specs.polarised` is a misfit ("not stated"), so there is no fallback.
- tools/bom/catalog.ts: `polarised?: boolean` was added to Specs and to SPEC_KEY_LIST. optionalBoolean rejects a non-boolean. The existing "present spec needs evidence" rule applies to it.
- All six capacitor entries in parts/ now carry `polarised` plus an evidence entry: five electrolytics true, the ceramic false.
- Tests:
  - tests/bom/fit.test.ts, the new polarity test: polarised on a radial line, polarised on a disc line, bipolar on an electrolytic line, and unstated each misfit. The two correct pairings fit.
  - tests/bom/catalog.test.ts: parse, evidence required, and a non-boolean refused.
  - tests/bom/catalog.test.ts: "every capacitor entry in the shared catalog states its polarity".

I2, an ic with no part.mpn matches any package-equal part: ADDRESSED.
- tools/bom/line-input.ts, packagedPartInput: `if (component.kind === "ic") requiredPartType(...)` runs before physicalFor. So a TO-220 or DIP ic with no mpn refuses, naming part.mpn.
- The header comment was updated to match.
- tests/bom/needs.test.ts, the new refusal test: a TO-220 ic with no mpn and a DIP-16 ic with no mpn both throw and name the component id and `part.mpn`.

New breakage from the fix diff only:
- Critical: none.
- Important: none.
- Minor, evidence provenance (hard to check, so worth a look by whoever owns the catalog evidence rule):
  - The ceramic entry's new polarised note cites "Vishay K Series datasheet (document 45171, revision 11-Dec-2026, fetched 2026-12-25)". The same file's earlier notes cite the same document as "Rev. 05-Sep-2025". The two revision dates disagree and a December 2026 revision is odd. If the note was not read from the fetched document, correct it.
  - The five electrolytic notes say a "Dimensions drawing marks the two leads + and -". That is plausible but I cannot confirm it from the diff.
  - The Nichicon note cites "CAT.8100M". Only a re-fetch would confirm it.
- Minor, behaviour: the ic requirement now refuses any ic that has only a `part.value` and no mpn. The header comment says so. The implementer's report is the evidence that every board still passes. I did not re-verify it.
- Minor, behaviour: a bipolar or non-polarised part on a radial-electrolytic (CP_Radial) line is now a misfit. That is deliberate and tested.

Out of scope, not caused by this fix:
- The DIP and TO-220 shared-hole matching problem existed before this change. It is now closed for ics by the mpn requirement.
