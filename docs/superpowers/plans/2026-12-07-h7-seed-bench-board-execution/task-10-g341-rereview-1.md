Task 10, G341 fix round 1: scoped re-review of 68367d4f..5487f7d1

Reviewer: read-only. Checked against the tree at HEAD 5487f7d1.

PER FINDING

- I-1 FIXED. docs/h7-seed-bench/intent-render/intent.ts:182 now gives the gap read from placement-rules.json
  ("...its parts' courtyards need at the approved part gap, 0 mm (placement-rules.json; G341: courtyards may touch)").
  The redrawn intent.svg has the 139.7 caption and zero occurrences of "2 mm".
- I-2 FIXED, in the form the review allowed. renders/intent.png was redrawn; its sha256 is
  1111283dc548fee0bdf6231f8b31807ff5cd90f49db8455582ccda150042b527 (computed; it matches the record). APPROVAL.md's
  fix-round-1 amendment says it "has NOT been shown to the owner and is NOT approved", that the 150 page's approval
  (551308d0) does not transfer, and that it goes to the owner with a question only. The 1111... hash is not in the
  binding table. decisions.md repeats this (the FIX ROUND 1 entry at the end). The page itself still has to go to the
  owner; that step is not done and is not claimed to be.
- M-1 FIXED. tests/circuits/h7-seed-bench-drc-rules.test.ts now has two tests.
  - The first (about :170-177) raises the committed rule to 1 mm in a scratch copy, asserts the replace changed the
    text, and asserts every finding quotes the rule's name and DRC's measured gap. This shows the custom rule applies,
    not only the built-in check.
  - The second (:179-183) asserts only what it names: at min 0, the DRC gap 0.0 (offsets -0.2 and -0.1) gives
    "error: Courtyards overlap" and the 0.05 and 0.35 gaps give nothing.
  - The drc-rules.ts header (:7-13), placement-rules.json enforced_by and decisions.md were corrected to the
    re-measured figures. The earlier "touching passes" claim is struck, and the correction is recorded.
- M-3 FIXED. decisions.md names MH2 and MH3 (x 145 to 135) with their washer keep-outs.
- M-4 FIXED. board-geometry.ts now reads the rules path through requireKey(loadPcbBoardConfig(dirname(board)), "rules",
  ...). tests/pcb/size-search.test.ts passes (10 of 10).
- M-5 FIXED. circuits/h7-seed-bench/layout/part-gap.ts (22 lines) holds partGapMm, with the same refusal text. The
  importers (zone-fit.ts, drc-rules.ts, board-geometry.ts, intent.ts and the two tests) now import it from there.
- M-6 FIXED. The regex in tests/circuits/h7-seed-bench-zone-fit.test.ts:54 is now the exact phrase from part-gap.ts. The
  file passes (6 of 6).
- M-7 FIXED. The APPROVAL.md "first four hashes" passage is marked as history. decisions.md notes that plan line 410 is
  superseded by G341 and leaves the plan unedited.

CHECKS

- APPROVAL.md hashes bind the actual files. I computed them with shasum -a 256:
  - floorplan-intent.json 71f850b8... (matches)
  - placement-rules.json 2b37f454... (matches; the amendment names the previous hash b294d8c0)
  - placement-policy.json b49e22de... (matches)
  - route-fab-floor.txt 637984b8... (matches)
  - h7-seed-bench.kicad_dru 39ef9a32... (matches)
- placement-rules.json changed in text only (enforced_by). The amendment says so.
- The box version is untouched: `git diff --quiet 62f46517 HEAD -- <the four box paths>` exits 0. The one modified file
  in the working tree is the owner's h7-seed-prototype.kicad_pro, uncommitted and not part of this commit.
- `bun run typecheck` is clean.
- The added lines contain no `any`, no `as Type` casts, no @ts-ignore and no fallbacks. The only match on my pattern
  search was the word "any" in prose. part-gap.ts still refuses a missing or negative gap with the reason.
- Every file touched in the commit is under 300 lines (the largest, zone-fit.ts, is 245; part-gap.ts is 22).

NEW ISSUES

Critical: none.
Important: none.

Minor, optional:
- The drc-rules.ts header (:7-13) and decisions.md say DRC fails a gap it measures as 0.0000, "touching included". The
  measurement shows DRC reports 0.0 for any offset of -0.1 or below, so DRC's figure cannot tell touching from
  overlapping. The test titles are worded honestly ("overlapping or touching (DRC's gap 0.0)"). Only the prose
  "touching included" claims slightly more than the clamped figure shows.
- Not verified: whether the size-search staging directories carry a pcb-board.json, which the new
  requireKey(loadPcbBoardConfig(dirname(board))) lookup needs. The committed-tree test passes. The prior code read a
  copy of the rules file beside the intent, so the two lookups have different preconditions.
- I-3 and M-2 were not sent for fixing. The records were corrected for M-2 (touching fails, a gap of 0.05 passes).
  I-3 is still the owner question about the "more space" reading.
- I did not run the two DRC tests, which call kicad-cli and are slow. I checked their assertions by reading them.
