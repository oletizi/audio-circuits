Task 5 fix round 1 re-review (c7a8fc87..58fcf7fe)

I1: ADDRESSED
- Gate: tools/bom/upload.ts (UploadGate, boardUploadGate, setUploadGate, gatedUploadFiles). boardUploadGate's four counts match report.ts isComplete (lines 117-123) exactly.
- The only non-test caller of uploadFiles( is gatedUploadFiles (upload.ts:122, complete-only). Board path: run.ts evaluate -> gatedUploadFiles. Set path: run-set.ts evaluateSet -> gatedUploadFiles. No other path writes an upload file for an incomplete list.
- Deletion: writeArtifacts removes any upload name the map lacks (artifacts.ts:24-30, test asserts fs.removes). check: staleArtifacts flags a leftover file when uploads lacks it (artifacts.ts:56); test asserts "should not exist".
- BOM.md section and make bom output say withheld and why (upload.ts renderUploadNote gate branch, withheldOutput; run.ts and run-set.ts print it). Both set and board tests cover it.
- pt2399-core: both CSVs deleted, BOM.md section replaced ("12 line(s) with no part chosen"). Staged-preamp untouched by diff.

I2: ADDRESSED
- tests/bom/upload.test.ts new test "each file carries its own supplier's quantity...": Digi-Key min 1, Mouser min 10, asserts plan.buy(a,0)=2 and plan.buy(a,1)=10, then Digi-Key row has 2 and Mouser row has 10. orderAt uses plan.buy(item.id, index) per supplier (upload.ts:167). If both files used one supplier's quantity (index 0 for both), the Mouser row would read 2 and the test fails; using index 1 for both would fail the Digi-Key row. It would catch the regression.

New breakage in the fix diff
- Critical: none.
- Important: none.
- Minor: render.ts's renderBomMarkdown now requires uploadGate, so every render test was edited to pass COMPLETE. That is mechanical and fine, but nothing tests that renderBomMarkdown for an incomplete board omits the table (covered only via runBom in the new test). Acceptable.
- Minor: artifacts.ts header comment line is now over-long (cosmetic).

Out of scope
- None found. Not verified: I did not re-run tests, as instructed. The new tests use chosenBomJson and catalog from the existing file (chosenBomJson is defined at upload.test.ts:132).
