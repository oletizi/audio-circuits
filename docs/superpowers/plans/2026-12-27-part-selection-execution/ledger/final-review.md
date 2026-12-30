Final whole-plan review: part selection (base 0dda54f1, head df61ce5a, 62 commits)

Reviewer: final whole-plan reviewer. I read the spec, the plan, the global constraints, the ledger and the
deferred-minors list. I read the core code at HEAD in full: search.ts, site-plan.ts, selection.ts, select.ts,
live-check.ts, candidates.ts, plan-cost.ts, coupling.ts, order-notes.ts, picked.ts, board-inputs.ts,
requirement-fit.ts, needs.ts deriveRequiredNeeds, status-map.ts, clients.ts, perfboard-select-verb.ts, and
render-selection.ts from line 60 on. Elsewhere I sampled the code-only package rather than reading it line by
line; I did this in passes and did not read all 17,606 lines. I also sampled the data: the set's and members'
BOM.md, parts/ entries, requirements-review.json, comparison.md, owner-questions.md and the README.

What I ran, all offline:
- `bun test tests/bom tests/suppliers tests/cli`: 806 pass, 0 fail.
- `bun run typecheck`: clean.
- `make bom` in boards/h7-seed-stack-set, in all six members, in transistor-preamp-staged and in pt2399-core.
  Afterwards `git status` was unchanged: the regenerated files were byte-identical, and only the owner's untracked
  fab folder showed.
- A scratch script, /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/split-diff.ts.
  It imports the tool's own functions and diffs the offline plan against the recorded picks. It writes nothing.

I did not run `make select` or any supplier call. I did not read any credential file.


Strengths

- The cost procedure is single. `assignmentCost` (plan-cost.ts:67) does no pricing of its own: it builds the items
  and delegates to `sumItems` and then `planBuys`. The search, the site comparison, the split figure, the offline
  "cheaper" note and `make bom`'s recorded order (picked.ts:44) all price through it. Because of this, BOM.md totals
  and the upload files are read from one plan.
- The search does what search.ts:1-23 says it does. The start is cheapest at need. Coupled lines are grouped
  transitively and repaired as a group. Moves are single-line changes plus consolidation per (entry, site). A move
  that breaks a coupling is rejected. The tie-break follows the spec. The header also discloses the one honest limit
  of the guarantee: a consolidation that would break a coupling is excluded.
- Strike-and-recompute is real. select.ts:112-145 rebuilds the whole selection with the struck set. It reruns the
  site plan, the search and the couplings, then checks live again until nothing new is struck. The live check tests
  each part against the quantity that iteration's plan will buy. Struck sources accumulate across iterations, so
  the loop terminates.
- A refusal is kept apart from a shortage, and the code is written that way: live-check.ts:81-120 separates
  `failures` (no client, no sku, a refused lookup) from `struck` (delisted, unstated stock, short, status changed).
  Any failure writes nothing. The first refused lookup stops the run, which saves the site's rate limit.
- Writes are atomic in practice. bom.json, bom-set.json, BOM.md and the upload files are staged in memory
  (staged-fs.ts) and committed only after every rendering succeeds. A test pins this down
  (select-replan.test.ts:104).
- Pins work. A pin is its line's only candidate, and only while it still fits and qualifies. Otherwise the line
  refuses with the pin's own why. A pin naming a line that no longer exists refuses too (selection.ts:71-89,
  143-153).
- Unknown means no. A Mouser lifecycle string the code has never seen maps to `unknown`, and an absent status never
  qualifies. status-map.ts:1-43 records honestly what the live captures showed, including that Mouser states no
  stocking flag.
- Credentials are handled carefully. They are read only through credentials.ts's readers. `safeErrorMessage`
  redacts on the select verb's error path, and the fixtures-no-credentials test checks fixtures against the real
  keys without printing them.
- Supersede-means-delete holds. substitution.ts and its test are gone. `Specs.type` is gone. The old string form of
  a bom.json line is refused with a message that says what to do.
- The type rules hold: no `any`, no `as` casts, no ts-ignore in the reviewed code. Relative `.ts` imports are used
  throughout. Every tools/ file I measured is under 500 lines.


Issues

Critical

None.

Important

I1. `make select` run in a member directory of a set silently replaces the set's picks, and the set keeps an old
    live-check date. The tool's own output prompts this action.
    - Where: tools/cli/perfboard-select-verb.ts:70-74, tools/bom/select.ts:191-198, tools/bom/upload.ts:117-131.
    - What happens: nothing stops `selectBoard` from running on a board that is a member of a set. It rewrites the
      member's bom.json with picks chosen for that board alone, under the board's own purchasing.
      bom-set.json's `liveCheck` stays as it was. `setUploadGate` checks only that a `liveCheck` exists, and
      nothing binds that record to the picks it checked. The next `make bom` in the set directory then writes
      upload files for picks that were never checked at the set's quantities, under the old date's "last live
      check" line. That is a skipped check looking like a passing one, which the project forbids.
    - Why it is likely to happen: every member's `make bom` currently prints "no live check yet" and "cheaper
      qualifying parts now in the catalog: N lines (run make select)", with N of 13, 30, 2, 2 and 1 across five
      boards (measured). The member BOM.md also says the upload files are "Withheld until make select has run".
      The owner reads these files.
    - Fix, in two parts:
      - Make select refuse in a set member, and say to run it in the set directory. The set's select can stamp each
        member it writes, for example with `"selectedBy": "<set dir>"`, and `selectBoard` refuses when that stamp
        is present.
      - Bind `liveCheck` to what it checked: record a sha256 of the sorted (sourceKey, buy quantity) pairs, and
        have the upload gate refuse when the recorded order's pairs no longer hash to it. This also covers a hand
        edit of a `by: "rule"` pick.
      - Tests: a member select refuses, and a pick edited after the live check withholds the upload files.

I2. A member board's BOM.md states the search guarantee for an order the search never ran on, and the tool's own
    note on the same run contradicts it.
    - Where: tools/bom/render-selection.ts (the Search note and Order site sections), tools/bom/run.ts:111-136.
    - What happens: the six member BOM.md files each carry "No single line change and no consolidation lowers this
      order's cost." The picks behind them were chosen for the set order. Priced as one board's own order, those
      picks are not a local optimum. `make bom` in boards/h7-seed-stack-io says, in the same run, that 30 lines
      have cheaper qualifying parts. The member pages also print their own "If every line could go to either
      site" saving, which no one will act on.
    - Why it matters: the brief names this exact failure, BOM.md saying something the tool does not know. A
      non-engineer cannot tell which of the two statements to believe.
    - Fix: when a board's picks were written by a set's select (the stamp from I1), BOM.md should say "parts chosen
      for the set order <set>; see its BOM.md". It should then omit the guarantee, the split table and the
      cheaper-parts note, or state them as the set's. Test it from a fixture set.

I3. Right after a select, `make bom` reports "cheaper qualifying parts now in the catalog" because of a source the
    live check struck. Following that advice changes nothing.
    - Where: tools/bom/order-notes.ts:38-60, tools/bom/picked.ts:78-86, and the split figure in
      render-selection.ts:91-100.
    - What happens: the offline search runs "with nothing struck". On the committed set it re-admits
      ic-lm2940ct-12-nopb@Digi-Key at 2.52 USD. The live check struck that source (stock 0 < 2) and select replaced
      it with ic-lm2940t-12-0-nopb at 2.77. So `make bom` in boards/h7-seed-stack-set prints "cheaper qualifying
      parts now in the catalog: 1 lines (run make select)". The scratch diff confirms that this is the only
      differing line: offline one-site 188.17 against recorded 188.67. A second select would strike it again and
      reproduce the same picks, spending supplier calls for nothing. The 144.60 USD split figure includes the
      struck part as well.
    - Fix: record the struck keys, with reasons, in `liveCheck` (select already has `chosen.reasons`). Apply them
      in `offlineSitePlan` until the next select, and say so in the note ("N sources struck at the 2026-12-27 live
      check are excluded"). Test: after a strike, `make bom` reports no cheaper line.

I4. The coupling checks the regulator's minimum-ESR bound against the capacitor's stated maximum ESR, which cannot
    show that the bound is met.
    - Where: tools/bom/coupling.ts:72-75, tools/bom/requirement-fit.ts (the `esr` constraint's `minOhms`), and
      plan Task 1, where `esrOhms` is "the datasheet's stated maximum ESR".
    - What happens: `cout-esr-min-ohms <= esrOhms` passes any capacitor whose maximum ESR is above the minimum.
      The part's actual ESR may still be below it. On the power board the chosen c_va_out (C5, KEMET ESL 100 uF)
      records `esrOhms: 0.12`, the stated value at 100 kHz, against the LM2940 window's 0.1 ohm minimum. The tool
      reports the stability pair as met on a figure that bounds it from the wrong side.
    - Why it matters: the anti-goal is "accepting a part on supplier data the tool could not read". This is the one
      check in the plan that guards a regulator's stability, and the boards are in fabrication. I am not judging
      whether this capacitor is electrically adequate. I am judging that the tool does not know that it is.
    - Fix: do one of the following, and test it:
      - Carry a stated minimum or typical ESR (a new `esrMinOhms` spec, with evidence) and compare the minimum
        bound against that.
      - Fail the minimum bound when only a maximum is stated, naming what is missing. If that leaves the power
        board without a candidate, it becomes a plain-words owner or engineer question about the stability
        window, not a silent pass.

Minor

M1. tools/bom/site-plan.ts:77 (with :47-54). If one site's restricted search throws (for example, a coupling that
    cannot be met with that site's candidates), the whole `chooseSitePlan` aborts, even when the other site's plan
    would succeed. The refusal is loud, so the effect is a stall rather than a wrong order. Fix: record the site as
    failed with its reason, choose among the sites that succeed, and refuse only when every site fails.

M2. tools/bom/plan-cost.ts:63 and tools/bom/live-check.ts:49. Bought parts are keyed `${entryId}@${site}`, so an
    entry with two sources at one site (cut tape and reel, say) would merge in `sumItems` under one source, and the
    live check would look up only one sku. It is latent: a scan of parts/ found 0 of 221 entries with two sources
    at one site. Fix: key by source index too, or refuse such an entry at catalog load.

M3. tools/bom/requirement-fit.ts:107. An entry whose `device` equals the envelope's `named` passes without its
    listed parameters being checked. This matches the plan (tier 1 is device equality). The spec's tier 1, however,
    asks that a same-device part "meet or beat the named part on every parameter the envelope lists". The coupling
    catches the LM2940 window. A grade difference in another listed parameter would not be caught. Fix: check the
    listed parameters the entry states, or record this as a decided deviation.

M4. The set BOM.md (render-set.ts) has no Requirement column, and one board can appear twice under Covers with no
    reason given. For example, "h7-seed-stack-io (4): C80..." and "h7-seed-stack-io (3): C82..." are control and
    supply lines buying one part. The set page is the one the owner orders from. Fix: add the requirement label
    per Covers row.

M5. The Part column shows the internal key `<id>@Mouser`, and so do the Covers entries in the upload notes. It
    reads as a tool identifier, not a part name. Show the catalog id and the site separately.

M6. On the set's BOM.md, the verbatim guarantee sits directly above a table showing that moving lines to Digi-Key
    saves 44.07 USD. The guarantee holds only within the one-site plan. The sentence is mandated verbatim by the
    spec and the global constraints, so changing it is a spec amendment. Recommendation: ask the owner whether to
    add "within the one-site order".

M7. tools/suppliers/status-map.ts:31-34. Mouser's "normally stocked" is inferred from current stock, and the code
    discloses this. BOM.md does not, so a reader would take "regularly stocked" at face value for Mouser lines. Add
    one sentence to the Live check section.

M8. pt2399-core's `make bom` refusal says "Run make select". That select will itself refuse, pending owner
    questions 2 and 3, so the refusal should name the owner questions. Root `make check` stays red there; it was
    already failing before the plan, on Net-(U1-Pad5), per the Task 13 report. That is not a regression of
    pass/fail, but the message sends the reader the wrong way.

M9. circuits/h7-seed-stack/bom/io.ts:212-215. The model cites "CC1/CC2 5.1 kOhm 1 % to GND"
    (schematic-checklist.md:207), and io_r_cc1/2 take the control role at 5 % with no constraint. By the letter of
    spec §2, a role looser than a requirement the circuit cites is a review failure. The why discloses this ("1 %
    with no figure computed from it"), and the reviewer approved it.
    - Electrically I expect this to be harmless: from memory, the USB Type-C Rd is 5.1 kOhm with a wide tolerance.
      I have not verified that in this repository.
    - Fix at the next select: either carry the 1 % (about 0.003 USD a part) or cite the Type-C tolerance in the
      why. Either change alters the review sha, which means a re-review and a networked select. That is why I list
      it as Minor and not as a blocker.

M10. tools/bom/select.ts:171 stamps `selected: today` onto extras with a fixed part, which nothing selected by
     rule. It is cosmetic, but bom.json then says something untrue.

M11. tools/bom/live-check.ts:59 hard-codes "Mouser" and "Digi-Key" in tools/bom, while candidates.ts:16 says no
     supplier name is hard-coded. Use `SUPPORTED_SUPPLIERS` from clients.ts.

M12. Owner question 2 (owner-questions.md) offers him "accept ordinary small ceramics" as an option. That is close to
     the part choice the spec's anti-goal says he must never be handed. Question 1, asking how the board he built
     sounded, is the right form. Fold question 2 into question 1's answer.


Triage of deferred minors and ledger items

| Item | Status at HEAD | Ruling | Reason |
| --- | --- | --- | --- |
| T1 orphan param evidence accepted | fixed (f2c772a5 "param evidence with no parameter") | done | - |
| T1 untested param-name / negative ESR / catalog-level bad status | still untested | can stay | parser paths refuse loudly; add with the next catalog change |
| T2 live fixture prices, not invented | as before | can stay | captured responses are fixtures of shape; no test asserts a price from them; the deviation is recorded |
| T2 capture assumes JSON bodies | as before | can stay | a non-JSON body throws; capture is an operator tool |
| T2 refresh.ts "left untouched" comment | not found at HEAD | done | - |
| T3 isDielectric duplicated | fixed (shared from catalog.ts) | done | - |
| T3 unsatisfiable bounds accepted | fixed (f2c772a5) | done | - |
| T3 sha256 hand-rolled in test and code | test computes it independently with createHash | can stay | an independent computation in the test is a stronger check than importing the code's |
| T3 canonical key-order test weak | as before | can stay | the review-binding test (Review Focus 1) covers the behaviour that matters |
| T3 unit empty-string expression | requirements.ts:92 refuses empty strings | done | - |
| T3 shared PRECISION_CAPACITOR object | roles.ts:30, read-only `as const` lists | can stay | shared and never mutated |
| T4 unreachable `?? 0` in resistorMisfits | still at requirement-fit.ts:74 | can stay; fix when touched | unreachable, but it is a fallback in form; replace with a narrowed local |
| T4 no-part-footprint position accepted silently | still: needs.ts:318 skips the component, and a requirement keyed to it is not refused | can stay | it binds nothing and buys nothing; refuse it in the next requirements change |
| T4 role line carries partType from first input | as before | can stay | partType is dropped from the key for passives; descriptive only |
| T5 lifecycle exclusions untested | fixed (tests added) | done | - |
| T5 sort tie on same-supplier sources | sourceIndex in sort (candidates.ts:53) | done | - |
| T5 redundant array copy | `[...chosen]` still present | can stay | harmless |
| T6 throw-test prices lack "invented" comment | fixed | done | - |
| T7 tie-break tested only at start | as before | can stay | the tie-break is a total order; a mid-search tie test would be nice to have |
| T7 improvingMove recomputes current cost | still (search.ts:248) | can stay | performance only; runs are fast at this size |
| T7 describeCombination "?" placeholder | fixed (throws) | done | - |
| T7 combinations() uncapped | still (search.ts:128) | can stay | one coupling per board today; add a cap that refuses when a group's product exceeds a bound before a board with several couplings |
| T7 header word "corrects" | still (search.ts:11) | can stay | wording |
| T8 inSite drops cause | fixed (`{ cause }`) | done | - |
| T8 error propagation untested | tests added (site-plan.test.ts) | done | - |
| T8 split search error lacks context | site-plan.ts:84 still unwrapped | can stay | the underlying message names the line; wrap it with "the split search" when M1 is done |
| T8 equality case of splitCost untested | as before | can stay | the inequality test exists |
| T9a cite mechanical-and-controls.md:246 for the 0.635 mm Seed pin | reviewer suggestion | can stay | documentation |
| T10a pot device is a free-text sentence | as before | can stay | exact compare refuses rather than accepts |
| T10a LM2940 min-load from a test condition | disclosed | can stay | disclosed in evidence |
| T10a BOM.md listed obsolete U2 unflagged | superseded: U2 is now the active LM2940T-12.0 | done | - |
| T10a TDD order on device parse test | process | can stay | - |
| T10b evidence from supplier parameters only (TDK FG18, Panasonic, headers) | as before | can stay | supplier parametric data is evidence; datasheets would be better for dielectric/tolerance and should come before an SMD assembly order |
| T10b fitted K-series lack body-height-mm; height basis mixed (nominal vs max) | partly addressed by the height pass (5ec6ef80) | can stay | the bound has 13.6 mm headroom over the measured parts; record the basis per entry when re-researched |
| R-cc1/R-cc2 1 % vs control 5 % | as before | can stay (see M9) | disclosed; likely harmless; fix at the next select |
| Headers with 3.05 mm tails vs 2.54 | as before | can stay | leads are trimmed to LEAD_PROTRUSION under heights.ts; nothing mates below these boards; the BOM tool does not check below-board length, which should be said if it ever matters |
| DIP socket plus IC combined height not checked | as before | can stay | about 10.5 mm against 13.6 mm, measured; add a combined check before a tighter bound |
| T11a board.mk 522 lines | still 522 (was 510 at base) | can stay | a make file, already over at base; split when next touched |
| T11b select.ts extras `?? []` fallback | fixed (throws) | done | - |
| T11b physicalFor JSDoc misplaced | not verified | can stay | doc comment |
| T11b reportOnly / safeErrorMessage untested | still no test names safeErrorMessage | must-fix before merge | it is the second redaction guard on the select error path, a security property; add one test with an apiKey= and a Bearer token in an error |
| T11b brittle importModule-count assertion | not found by grep at HEAD | done, apparently | - |
| T12 render.ts / render-selection.ts import cycle | fixed (markdown-cell.ts) | done | - |
| T12 activeNow `?? false` | now `if (!offline.ok) return false` (render-selection.ts:173) | can stay | when the offline comparison did not run, the nrnd row omits "active now" without saying the check did not run; make it say "not checked: <reason>", as awayWhy does |
| T12 so_far naming; currency-guard comment | fixed | done | - |
| T12 final-review check: offline search honours pins | confirmed: selectionInputFromBom keeps pins, pinCandidates returns the single pinned candidate | done | - |
| Cleanup: tie-break term in candidates.ts restates stable sort | candidates.ts:53 sorts fully (id, site, index) | can stay | a deterministic total order, not redundant |
| T11d Digi-Key 429 not retried | as before | can stay | a 429 is a failure and nothing is written; the operator re-runs |
| T11d long test lines | as before | can stay | style |
| T13 price dates in savings | as before | can stay | comparison.md names the commits |
| T13 README "priced the same way" | README.md:24 | must-fix before merge (one sentence) | the old figure 217.40 was assembled by hand from two per-site files (comparison.md says so), not priced by the same procedure; a reader takes it literally |
| T13 untested main / Covers refusal / extras | as before | can stay | operator script; refusals are loud |
| T13 long comment | as before | can stay | style |


Declined to judge

- Whether each h7, staged-preamp and pt2399 role and envelope is electrically right. The project invariant gives
  that to the separate requirements reviewer, whose sha-bound verdicts exist. Re-judging them would make me a
  second criteria author.
- Whether each parts/*.json evidence quote matches its datasheet. I sampled two entries for form only.
- Whether the one-site rule should yield when the order already goes to two sites. The set ships to Digi-Key
  anyway (U2, C87), and the split would save 44.07 USD of 188.67. This is the owner's rule ("Prefer keeping the
  order at one site"); I raise it under Recommendations.
- Footprint choice before layout. This is G386, which the spec puts outside this plan.
- Shipping cost (a spec non-goal) and parts on hand (Settled 6).
- transistor-preamp-lab and -loop `make check` failures ("Layout state incomplete"). The plan's diff touches only
  staged-board.ts in that circuit; whether they failed before the plan is unverified, and I did not re-run it.
- Whether Mouser's stock-based inference of "normally stocked" is good enough to catch the part the owner saw. The
  API exposes no such flag, and that call was left to the builder; I flag only its disclosure (M7).
- How the search performs on much larger orders. At this size the runs are fast.
- The answers to the open owner questions.


Recommendations

1. Fix I1 to I4, add the safeErrorMessage test, and correct README.md:24. Then re-run `make select` in
   boards/h7-seed-stack-set. I1, I3 and the I4 data change need networked runs, and that is the operator's call.
2. Ask the owner, in plain words, one question: "The order already goes to Digi-Key for two parts. Moving about 50
   more lines there would save about 44 USD of 189. Keep everything you can at Mouser, or split when it saves
   money?" His answer is a directive and belongs in docs/known-gaps.md verbatim.
3. Before any SMD-assembly order, replace supplier-parameter-only evidence for dielectric and tolerance with
   datasheet quotes (T10b).


Assessment

Ready to merge: with fixes.

The selection core is sound and its tests can fail: the search, the one-site rule, couplings, pins, and
strike-and-recompute. Credentials are handled carefully. There are no Critical issues.

The four Important issues are what the person reading BOM.md would hit:
- a set member's page and its `make bom` output both tell him to run `make select` where doing so would silently
  invalidate the set's live check (I1, I2);
- the set's own `make bom` tells him cheaper parts exist when they do not (I3);
- the one stability check passes on a figure that bounds it from the wrong side (I4).

None of them can produce a wrong order unless someone acts on the tool's own prompt or reads the stability pass as
proof. That is why they are Important and not Critical. Each needs a small code change and a test.
