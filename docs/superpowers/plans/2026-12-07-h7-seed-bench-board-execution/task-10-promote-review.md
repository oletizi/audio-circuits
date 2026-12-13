Task 10 review: promote the compact criteria (G345), OUTLINE_SIZE 165, m-1/m-3/m-4/m-6, size search prepared
Range reviewed: e121d403..849d93db (55313de8, dc4fb4b3, 634bfa61, 849d93db)

Spec verdict: PASS (✅)
Quality verdict: changes requested. There are 2 Important findings, both in records or tests and neither in a tool. Neither
blocks the promotion. Both should be settled before the size search is launched.
Findings: Critical 0, Important 2, Minor 4

How this was checked. Each point below is a check I ran, not the implementer's report repeated.
- sha256 of both promoted files, both proposal files, and `git show e934a398:` of each.
- sha256 of the replaced files at 1b50009c, 2dfa51ca and e121d403.
- `git diff --stat e121d403 HEAD` over every path the brief says must not change. The output was empty.
- The box diff against 62f46517. The output was empty.
- verifyLayoutApproval on the current tree, from a scratch script. It named five rows.
- measure-first-fit.ts. It gave 161.2.
- render-intent.ts, written to scratch. intent.png and intent.svg matched byte for byte.
- The fixture against the 1b50009c orientations block. They are equal.
- Shape of the board diff, compared with 1749e2be.
- A simulation of the bisection probe order against the current size-search.json
  (scratchpad simulate.py, results in section 4).
- Targeted tests with KiCad on PATH: geometry, intent, zone-fit, orientation-approved-unchanged, orientation,
  size-search, layout-approval. 61 pass, 0 fail.
- I did not re-run the full suite. CLAUDE.md is 700 lines at HEAD. I compared the passages this review relies on and
  did not byte-diff the whole file against my injected copy.

---------------------------------------------------------------------------------------------------------------------
1. PROMOTION AND RECORDS

Done as the brief asks.
- drafted/h7-seed-bench/h7-seed-bench/floorplan-intent.json is f3433b6a...2cec and placement-rules.json is
  ed449abe...3ebc. These equal proposed-compact/ on disk, equal e934a398, and equal the APPROVAL.md G345 table.
- h7-seed-bench.kicad_dru is 39ef9a32... and unchanged.
- No change in this range touches any of these:
  - placement-policy.json and route-fab-floor.txt;
  - proposed-compact/{CHANGES.md, floorplan-intent.json, placement-rules.json, intent.png, intent.svg};
  - size-search.json, size-search-records/ and runs/;
  - docs/known-gaps.md.
- The box version is unchanged against 62f46517. The h7-seed-prototype .kicad_pro is still unstaged.
- Commit messages carry no AI attribution. The range is on origin/feature/digital-pedal-platform.

Figures in the records, spot-checked:
- APPROVAL.md binding table (lines 21-40). It holds the two new hashes. The paragraph beside it gives the old hashes
  4c0335bb/83b2e017. I confirmed those are the bytes at 1b50009c and also at 2dfa51ca and e121d403, so "same bytes as
  at 2dfa51ca" is true.
- APPROVAL.md "Promoted" paragraph (lines 258-270):
  - the commit dc4fb4b3, the two sha256s and the dru sha256 are correct;
  - "its review found no critical or important issue" matches task-10-text-angle-review.md (C0, I0, M8);
  - CHANGES.md line 106 does say JUNCTION_ROTATION;
  - "161.2, the figure the proposal gave" matches CHANGES.md:148.
- LAYOUT-APPROVAL.md paragraph (lines 50-58). verifyLayoutApproval on the current tree returns exactly intent, rules,
  anchors, keepouts and volumes. kicad-dru is not among them. The table and the owner's words are untouched. I did not
  reproduce "run on e121d403 it named none", which needs a checkout of e121d403.
- decisions.md CR-BENCH-COMPACT:
  - 81.5 / 0.559 = 145.8;
  - the 49 candidates run 165..405;
  - the second probe is index 23, which is 280;
  - 1b50009c and e934a398 are cited correctly.
- Owner words. None are invented. The only owner text quoted or paraphrased is G344/G345 content ("approved", the
  0.441/0.713 fractions, rotation 0 with text 270). "The J37 keep-out failure seen at 165 on the old criteria" adds
  "on the old criteria" to G345's sentence. That is a factual gloss and is true: the 165 failure came from the old
  search. It is not presented as the owner's words.

I-1 (Important). The promoted binding files say of themselves that they are unapproved proposals that no run reads.
Nothing records this.
- Where:
  - drafted/h7-seed-bench/h7-seed-bench/placement-rules.json:6, `"status": "PROPOSAL, NOT APPROVED, AND NOT THE FILE ANY
    RUN READS ... It binds nothing until the owner approves it."`
  - drafted/h7-seed-bench/h7-seed-bench/floorplan-intent.json:121, context.status, which opens the same way.
  - Both files carry a dozen "PROPOSED (G344)" texts. placement-rules.json also says "WITH THE CURRENT RUNNER NO RUN CAN
    START" and "which the current runner cannot produce" (junctions.silkscreen_reads_from_front, orientations.required[1]).
- Why it matters. These are now the files every run and every size search reads and binds by hash. After e121d403 the
  runner does set the text angle, so those sentences are false. Their bytes are approved and must not change, so the fix
  is the same treatment the brief gave CHANGES.md:106: record it.
- What the record misses. The APPROVAL.md Promoted paragraph (lines 266-270) records the one stale sentence in
  CHANGES.md and says nothing about the binding files' own status texts. Those are the texts an agent reading the board
  directory meets first.
- Precedent. On the 2026-12-09 approval, status text was rewritten and re-hashed, and the owner bound the new bytes
  (APPROVAL.md lines 42-47). Restamping the status this time needs the same owner path. That is for the controller to
  decide.
- Settle by: a sentence in the Promoted paragraph, and in decisions.md CR-BENCH-COMPACT, naming these texts as no
  longer true and saying why the bytes are kept. Optionally, a question to the owner on restamping.

---------------------------------------------------------------------------------------------------------------------
2. OUTLINE_SIZE 165

- R37h. decisions.md:1900 reads "OUTLINE_SIZE follows the new first fit (135), as the tests hold it to the first fit".
  decisions.md:1954 reads "R37h. OUTLINE_SIZE follows the first fit, as the ruling's principle states". APPROVAL.md's
  G343 consequence reads "ruling R37h says the provisional size follows the first fit".
- R37h was made under G343, before any search had answered. Applying it again now that G345 has replaced the criteria
  a search answered on is an inference. It is the inference the brief names, and it is stated in OUTLINE_SIZE.source
  and in decisions.md. So the brief's conditional case applies.
- The board was rewritten the way 1749e2be did it. The kicad_pcb diff has the same shape: 130 `(xy` lines and 5 `(at`
  lines changed in each, which are Edge.Cuts, the keep-outs, J1/J2/J19 and MH2/MH3. The geometry test holds the Edge.Cuts
  outline, the keep-outs and the anchor poses equal to BOARD_GEOMETRY_SOURCE at OUTLINE_SIZE, and it passes.
- No value is hidden behind a literal in the tests:
  - geometry.test.ts:191-200 derives the step from OUTLINE_SEARCH.bench.lowerBound, the CLI's own derivation, and
    requires the source to quote the depth.
  - intent.test.ts:145-156 reads centre_west.x1 from the committed intent.
  - zone-fit.test.ts:112 and 126 read the fraction and each junction's rotation from the committed files.
  - The assertions removed from the geometry test held OUTLINE_SIZE to the old search's answer and quoted the old
    per-seed results. They cannot hold for a provisional size, and the source-quote assertion that replaces them is
    narrower. That narrowing is a consequence of the provisional state, not a loosened assertion.

---------------------------------------------------------------------------------------------------------------------
3. m-1, m-3, m-4, m-6

- m-1. tools/pcb/run-stage.ts:19-22 now says the runner sets the angle. Done.
- m-4. tools/pcb/footprint-orientations.py:60-66 refuses before any save, and the message says why. The test at
  orientation-approved-unchanged.test.ts:128-138 covers both null and true, and that no file is written. Done.
- m-3. tests/pcb/orientation-approved-unchanged.test.ts fails if a required junction's text position or angle changes:
  - The full `(at x y angle)` line of each silkscreen text is compared between the new path and the old-spec path,
    which catches a change made in the new path.
  - Each text's footprint-local position is compared against the board before the turn, which catches a position
    change in either path.
  - orientationFindings(now) == [] holds the drawn angle at 270.
  - The whole board must be equal with uuids masked.
  - The fixture equals 1b50009c's orientations block. I checked this by parsing both.
  - Disclosed limit: "old" is today's script run with the 1b50009c spec, not bytes produced at 1b50009c. The script path
    without textAngle is unchanged since 1b50009c apart from the m-4 guard, which that spec never triggers. A change to
    the shared path that altered a stored angle and still drew 270 would pass, which is not a realistic case. This
    meets what m-3 asked.
- m-6. Both scripts wrap their bodies in withRequiredRotations, and the stale comment is fixed. I re-ran both:
  - measure-first-fit gives 161.2, binding controls_north 44.84 / 44.82.
  - render-intent, written to scratch, reproduces intent.png 00e80cb8... and intent.svg e5be0559... byte for byte.
  - render-intent.ts now requires an output directory and refuses its own directory. That interface change keeps the
    approved bytes from being overwritten, and I agree with it.

---------------------------------------------------------------------------------------------------------------------
4. THE SIZE SEARCH ON THE CURRENT size-search.json (implementer's concern 1)

Resume identity.
- sizeIdentity = sha256 over three things: candidateIdentity, the committed board's sha256, and the engine commit
  (tools/pcb/size-search.ts:88-90). candidateIdentity is every input role's sha256: intent, rules, anchors, keepouts,
  volumes and the rest.
- The intent, the rules and the committed board have all changed, so no old record can match.
- Old records are never reused. For each size the new search PROBES (size-search.ts:278-289), the old record is
  replaced: it logs "DISCARD", removes size-search-records/<W>x<H>/ and re-runs the size.
- A size it never probes is never looked at. Its old record stays in size-search.json, because the file is read whole
  and only `prior` is filtered out (line 291). Its size-search-records/<W>x<H>/ directory stays too.
- The search's own answer is not contaminated. searchOutlineBisect builds its verdicts only from the sizes this call
  ran (size-search-bisect.ts:49-58), and the CLI lists only outcome.records. Only the committed FILE mixes.

What the final file contains.
- The new search's records, plus the old search's records at every old size the new probe order skipped.
- The old sizes are 165, 170, 175, 180, 200, 270 and 405. The new order is 405 first, then 280, then 220 and 190 if each
  passes, and so on.
- I simulated the probe order (nextProbe, ascending 165..405) for each true answer from 165 to 220:

  | true answer | new probes | old records left |
  | --- | --- | --- |
  | 165 | 405 280 220 190 175 165 | 170, 180, 200, 270 |
  | 170 or 175 | ... 175 165 170 | 180, 200, 270 |
  | 180 to 190 | ... 175 180 (185) | 165, 170, 200, 270 |
  | 195 to 220 | 405 280 220 190 205 ... | 165, 170, 175, 180 (pass), and 200/270 where not probed |

What the geometry test does then (tests/circuits/h7-seed-bench-geometry.test.ts:202-224).
- While the search runs, the test FAILS. The file is rewritten after every seed, so a size in progress has fewer than
  four seeds, and a stopped search leaves "refused" seeds. Both trip lines 211-212.
- After the search, until OUTLINE_SIZE is set from it, the test FAILS on line 223. The source still says "answered 180",
  and the file's smallest passing size is 180 only by chance.
- After OUTLINE_SIZE is set to the new answer N, with "answered N" in its source:
  - N = 170 to 190: the test PASSES while mixing two searches. For example, with N = 175 the "every larger size passes"
    check counts the old criteria's 180, 200 and 270 passes as this search's.
  - N = 195 or larger: the test FAILS on the monotone check (line 218). The old 180 pass stays below the new 190 fail, so
    the test takes 180 as the answer and reports a contradiction that is an artefact of mixing, not a result.
  - N = 165: the test FAILS on the monotone check (old 170 fail above 165). See m-3 below: it would fail on a clean file
    too.
  - 405 fails (largest-fails): the test FAILS. The old 180 pass stays below the new 405 fail.

What has to happen before launch. This needs a controller decision, because the brief forbids editing these files.
- Start the search from an empty record. Remove size-search.json and size-search-records/ in a commit of their own that
  says the old search's records stay at 094c8be4, read through CR-BENCH-OUTLINE-SEARCH, RESULT.
- In the same change, make the geometry test's size-search case say what holds in the no-search-yet state. At the moment
  it demands records.length > 0 and "answered N" in OUTLINE_SIZE.source (lines 206 and 223), so an empty record fails
  it. Either it states that the search on these criteria has not run, or the failure is accepted and recorded until the
  search finishes.
- Also decide how the test treats an answer at the search's lower bound (m-3 below).
- The command itself is right: `nohup bun tools/pcb/size-search-cli.ts drafted/h7-seed-bench/h7-seed-bench --seeds
  1,2,3,4 --jobs 4 > build/size-search-compact.log 2>&1 &`, with KiCad on PATH and `make krt` done first. --jobs has no
  default, and 4 is the controller's choice.

I-2 (Important). The size-search hazard is real, unresolved before launch, and two committed texts state the opposite:
- tests/circuits/h7-seed-bench-geometry.test.ts:203-204: "these checks are on the record itself and hold for whichever
  search it records". This is false for the mixed file the next launch produces.
- circuits/h7-seed-bench/layout/outline-size.ts:131: the old record is "still in size-search.json until the search is
  run again". This implies a run replaces it. Only the probed sizes are replaced, as decisions.md's own "What it does NOT
  do" paragraph says.
The implementer flagged the hazard correctly and was right not to edit the record. These two sentences should be
corrected when the controller settles the pre-launch step above.

---------------------------------------------------------------------------------------------------------------------
5. OTHER FINDINGS

m-1 (Minor). Stale comments that say OUTLINE_SIZE is the search's answer held to size-search.json. Since 634bfa61 it is
provisional and is not held to that file:
- tests/circuits/h7-seed-bench-zone-fit.test.ts:93 (test title "the searched outline") and lines 98-100;
- tests/pcb/size-search.test.ts:68.

m-2 (Minor). Two parsers for the same field, centre_west.x1:
- intent.test.ts:145-156 walks it with isRecord.
- zone-fit.test.ts:136-141 walks it with Object.getOwnPropertyDescriptor(...).value, which is typed `any` before it
  narrows to unknown.
Moving one shared reader next to resolve-intent-zones.ts would remove the copy.

m-3 (Minor, after the search). The geometry test cannot accept an answer at the search's lower bound. If 165 passes,
the bisection ends at index 0 (outline-bisect.ts, hi === 0), no 160 record can exist, and line 221 throws "not
bracketed". This happens even on a clean file. The search's documented bracket at index 0 is the lower bound itself.

m-4 (Minor). render-intent.ts:44-53 resolves the output directory with path.resolve and compares it to import.meta.dir
by string. A symlinked or differently spelled path to proposed-compact/ would get past the guard. In this repository
that is unlikely. A realpath comparison would close it.

Not findings, noted:
- The OUTLINE_SIZE change also moves anchors, keepouts and volumes in verifyLayoutApproval, which the brief did not
  anticipate. It is recorded truthfully in LAYOUT-APPROVAL.md.
- The first fit's 0.02 mm margin (concern 4) is a property of the approved criteria and is reported, not altered.
