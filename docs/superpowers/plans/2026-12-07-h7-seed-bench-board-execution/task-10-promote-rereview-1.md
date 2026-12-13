Task 10 promotion, fix round 1 re-review

I-1: ADDRESSED. The APPROVAL.md quotes match the files at the stated lines.
- floorplan-intent.json line 121 is context.status and opens "PROPOSAL, NOT APPROVED, AND NOT THE FILE ANY RUN READS".
- placement-rules.json line 6 opens with the same phrase.
- placement-rules.json line 63 says "which the current runner cannot produce".
- Line 84 holds the "WITH THE CURRENT RUNNER NO RUN CAN START" text. It sits mid-line in the J23 J24 J35 J25 J26 entry's `why`, which is what the paragraph cites.
- "PROPOSED (G344)" appears in both files.
- Hashes are unchanged. floorplan-intent.json is f3433b6a... and placement-rules.json is ed449abe..., and both match proposed-compact/.
- The paragraph says the bytes are kept, that restamping is an owner question, and that no tool or test reads these texts. decisions.md CR-BENCH-COMPACT says the same.
- I did not re-run the "nothing reads status" search. That claim is the implementer's.

I-2: ADDRESSED.
- outline-size.ts and the geometry test no longer say a search replaces the whole record. Both now say a search replaces only the sizes it probes.
- Controller ruling: e88863bb removes size-search.json and size-search-records/ in its own commit, and the message names 094c8be4.
- The working-tree size-search/ directory is gitignored (.gitignore:124) and is not the record.
- Tests: the geometry, size-search, zone-fit and layout-approval tests all pass. The first three files ran together, 34 pass and 0 fail. layout-approval ran alone, 6 pass and 0 fail.
- Vacuity:
  - With the file absent, test 1 pins the source prefix "provisional, for the size search on the compact criteria", width equal to the computed first step, and the depth quoted in the source. A wrong OUTLINE_SIZE fails.
  - With the file present, test 1 requires a non-provisional source.
  - Test 2 returns early only when the file is absent, and test 1 covers that state.
  - A present-but-empty file throws by name ("records no size"). A file with no passing size also throws.
  - A present file must have all seeds 1-4, none refused, and no size below the first candidate. It must be monotone and bracketed. OUTLINE_SIZE width and height must equal the answer.
- I judge it non-vacuous.

m-3: ADDRESSED. An answer at the first candidate skips the bracket check, and the code comment gives the reason.

m-1: ADDRESSED. The stale "searched outline" comments in the zone-fit and size-search tests are reworded.

New breakage: none Critical or Important.
- Minor: the final check `OUTLINE_SIZE.source` contains `${answer.width}` is a substring match. For example "165" would match "1650". It is weak but harmless.
- Minor: the working-tree change to h7-seed-prototype .kicad_pro predates this work and is not in the fix diff.
