Final re-review: part-selection final-review fix wave (base df61ce5a, head a269921c, 6 commits)

Reviewer: re-reviewer, read-only. I read final-review.md, final-fix-wave.md (the binding rulings), final-fix-report.md,
and the whole diff file once: the tools/ and tests/ hunks in full, the BOM.md hunks in part. I also checked the
current state of the files on disk.

What I ran:
- A static scan of the added lines in tools/, tests/ and the migration. It looked for `as` casts, `any`, ts-ignore and
  board names in tools/, and counted file lengths. The one `as` hit is the string "could not parse as JSON". No board
  name appears in tools/. Every changed file is under 500 lines; the largest is catalog.ts at 490.
- `git grep esrOhms` at a269921c, `find` for bom-set.json on disk, and reads of discoverNamedFiles and SKIP_DIRECTORIES.
- One focused scratch test, outside the repository, on the stale-chosenFor path (N1 below):
  /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/rereview/stale-chosenfor.test.ts.
  It passed and printed both refusal messages.
- I did not re-run the suite, `make bom`, `make check` or `make select`. No network.

Overall verdict: Approved. Every ruled item is fixed. The fix introduces no Critical or Important defect. One new Minor
(N1) is a confirmed dead end in the I1/I2 refusals, and I recommend fixing it before the controller's networked
select. It takes two lines.


Verdicts

I1 - Fixed.
- select.ts:530-544 (diff 3529-3544): `refuseSetMember` runs in `selectBoard` before any lookup (diff 3659).
- The refusal names the set directory and says the set's select chooses for all members together. It ends with
  "Run make select in <set>" and NOTHING_WRITTEN.
- Membership comes from the set definitions. membership.ts:813-821 walks for bom-set.json with `discoverNamedFiles`,
  parses each file and checks `set.boards.includes(path.resolve(boardDir))`. set.ts resolves `boards` to absolute paths.
  No board name is used.
- Tests: set-member.test.ts covers a listed board refusing with no lookups and no writes, a stamped board refusing, and
  a set that does not list the board not blocking its select.
- Can the detection miss a set? Only in three cases:
  - The set is under a skipped directory: node_modules, .git, dist, a vendored checkout, or `*-backups`.
  - The set is reachable only through a symlinked directory. The walk refuses there loudly; it does not skip.
  - The set is outside the repository root.
  That is the same walk `make check` and `--set-paths` use, so the two cannot disagree. The only set on disk is
  boards/h7-seed-stack-set. The `chosenFor` stamp is a second trigger. See N1 and N4 for what this design costs.

I2 - Fixed in code. It is not yet visible on disk, and the fixer disclosed this.
- The set's select writes `chosenFor` (select.ts diff 3677-3678; pickedJson diff 3638-3640). board-bom.ts parses it as
  a known field.
- render-selection.ts `chosenForSections` (diff 3024-3041) replaces the Order site, Search note and Live check sections
  with "chosen for the order in <set>". It prints no SEARCH_GUARANTEE and no split table.
- run.ts `orderNotes` (diff 3417-3422) replaces the live-check and cheaper lines. upload.ts `boardUploadGate` withholds
  the member's own files (diff 3898-3906).
- membership.ts `chosenForSet` refuses a stale stamp (diff 2830-2844).
- Tests: the three "I2:" tests in set-member.test.ts. The member bom.json files on disk carry no `chosenFor` until the
  controller's select runs, as the ruling expects.

I3 - Fixed, and the unrecorded case is loud.
- Select records `liveCheck.struck` as `{entry, site, reason}`, accumulated across strike iterations and sorted. With
  nothing struck it records `[]` (select.ts diff 3586-3601).
- live-check.ts returns `struckSources` keyed by the same `sourceKey` as `struck`, so the entry is the catalog id
  (diff 2702 and 2772).
- `offlineSitePlan` excludes those keys (order-notes.ts diff 2919-2924), so both the cheaper note and the split figure
  leave them out.
- The "not recorded" case is NOT treated as an empty list:
  - `excludedSources` returns `{ok:false, reason}` when `struck` is absent (diff 2888-2897).
  - The comparison and the split figure are not run, and each says why.
  - `liveCheckNote` says "which sources it struck is not recorded (run make select to record them)".
  - `parseLiveCheck` keeps absent and `[]` distinct (board-bom-picks.ts diff 1981-1985).
  - Both regenerated pages show the unrecorded case: transistor-preamp-staged/BOM.md ("Saving ... not computed: the
    2026-12-27 live check did not record ...") and h7-seed-stack-set/BOM.md (Live check section).
- Tests: "I3: after a strike ...", "I3: a live check that does not record its strikes ...", and "I3: the same, for a
  set's page".

I4 - Fixed. Evidence keys are consistent, and no value changed meaning.
- catalog.ts declares and parses `esrMaxOhms`, `esrTypOhms` and `esrMinOhms` (diff 2181-2193, 2263-2265). The old
  `esrOhms` is refused as an unknown field (catalog.test.ts:268-272).
- esr.ts: an upper bound is checked against the maximum, and a lower bound against the minimum or else the typical.
  With only a maximum, `noLowerFigure` says that a maximum cannot show the minimum is met. Nothing is derived from
  another figure.
- coupling.ts (diff 2588-2606) and requirement-fit.ts (diff 3224-3235) both use esr.ts.
- The migration (migrations/esr-max-ohms.ts) renames the spec key and the one evidence entry's `spec` together, keeping
  the value, url and note. It refuses on zero or two evidence entries, on an existing `esrMaxOhms`, and on a file not in
  canonical form that holds "esrOhms".
- It changed exactly one file. In the parts diff, `"esrOhms": 0.12` became `"esrMaxOhms": 0.12`, and the evidence entry
  changed `"spec": "esrOhms"` to `"esrMaxOhms"`. The evidence note already called it the datasheet's ESR column.
- At a269921c, `git grep esrOhms` finds no code or data key outside the migration, tests and plan prose.
- Consequence, as the ruling expected: power C5 against U2 has no passing capacitor. The fixer reports it and did not
  research a replacement.

M1 - Fixed. site-plan.ts records `failedSites` and chooses among the sites that succeeded. `refuseEverySite` names
each site and its reason, with AggregateError as the cause. The split search failure is wrapped. The select summary
prints sites it passed over. Two new tests (site-plan.test.ts diff 1774-1785).

M2 - Fixed. catalog.ts `parseSources` (diff 2288-2301) refuses a second source at one site, naming both indices.
Test at catalog.test.ts:275-280.

M3, M6, M9, M12 - Left, per the ruling. Note: M3's ruling says it is to be recorded as a decided deviation in the
execution README, and nothing records it yet. The fixer correctly left it for the controller.

M4 - Fixed. render-set.ts `coverText` writes `<board> (<n>) [<requirement>]: <designators>`, or `[extra]` for an
extra. It throws when a cover has no matching line or extra. The regenerated set page shows labels such as
"h7-seed-stack-power (1) [supply esr>=0.1,<=1]: C5".

M5 - Fixed. The set Parts table has separate Part and Site columns. It throws unless the part is narrowed to exactly
one source. Board pages key rows by designator. Upload notes already wrote "label (catalogId, picked at site)". No
"@Mouser" or "@Digi-Key" remains in any BOM.md or the staged upload CSV.

M7 - Fixed. MOUSER_STOCKING is in every Live check section (render-selection.ts diff 3008-3021), with a test.

M8 - Fixed by the ruling's "name the line reasons" option. run.ts `readOrExplain` and select-preview.ts add every line
select would refuse, with its reason, only when bom.json still holds old-form lines. No board is named. Test at
run.test.ts M8.

M10 - Fixed. select.ts writes no `selected` on an extra without a requirement (diff 3633-3634). board-bom-picks.ts
requires `selected` only when there is a requirement. Tests: set-member.test.ts M10, and select.test.ts:107-118 for
the requirement case.

M11 - Fixed. live-check.ts `supplierNamed` uses SUPPORTED_SUPPLIERS (diff 2715-2717), with a test for an unsupported
site.

Must-fix: safeErrorMessage test - Fixed. tests/suppliers/safe-error-message.test.ts covers:
- `apiKey=` (redacted, the rest of the URL kept);
- a Bearer token in any letter case;
- both in one message;
- a non-Error throw;
- a clean message passing through.
It uses invented values. It tests existing code, so there is no red run, as the fixer says.

Must-fix: README.md:24 - Fixed. It now says the 217.40 figure "was not priced by the tool's procedure: it was added up
by hand from two figures in the old BOM.md". It adds the price-date caveat. comparison.md carries the same dates
paragraph.

Task 13 minors - Fixed. compare-orders `parseArgs` is exported and tested. New tests cover the Covers count-mismatch
refusal, free-text extras matching (same words, renamed words), the Site-column format and an escaped pipe. The long
comment is wrapped.

Earlier deferred must-fix items (progress.md:154 and :164) - Fixed, with one exception:
- Fixed: the activeNow `?? false`. It now says "whether an active part now qualifies was not checked: <reason>"
  (render-selection.ts diff 2976-2982).
- Verified in place: the physicalFor JSDoc (footprints.ts:231-236).
- Exception: progress.md:154 reads "reportOnly/safeErrorMessage untested". `reportOnly` (select.ts, which drops the
  "wrote " lines) still has no test that asserts it. The final review's triage row named only safeErrorMessage, so this
  is fixed as triaged. It is still Minor.


New problems introduced by the fix diff

Critical: none. Important: none.

N1 (Minor, confirmed by running it). A stale `chosenFor` leads to two refusals that contradict each other, and no tool
path gets out.
- Where:
  - select.ts `refuseSetMember` (diff 3530-3536) refuses on the stamp alone.
  - membership.ts `chosenForSet` (diff 2836-2842), for a set that no longer lists the board, says "Run make select ...
    in the board's directory if it is not."
- What happens: following that advice reaches `refuseSetMember`, which refuses with "demo is a member of the set in
  boards/demo-set ... Run make select in boards/demo-set". That is false: the set no longer lists the board. The set's
  own select no longer touches this board either.
- The scratch test printed both messages in sequence. The only way out is to hand-edit bom.json, which the tool says
  only select writes.
- The same dead end follows when the stamped set's directory is deleted.
- Reachable only when a board leaves a set, so it is unlikely now. But it is a refusal whose stated remedy the tool
  itself refuses.
- Fix: in `refuseSetMember`, count the stamp only when `chosenForSet` confirms that the set still lists the board.
  Otherwise let the board's select proceed; `pickedJson` already drops `chosenFor`. Add a test that selects a board
  whose stamped set no longer lists it.

N2 (Minor, disclosed by the fixer). Until the controller's select stamps the members, each member's `make bom` still
prints "cheaper qualifying parts now in the catalog: N lines (run make select)". That select now refuses and names the
set, so the advice is loud rather than harmful, but it still points the wrong way. `orderNotes` could use
`setsListing`, which run.ts already has access to, to say "run make select in <set>" whenever a set lists the board,
not only when a stamp is present. The networked select clears this state, so it is optional.

N3 (Minor). `setsListing` parses every bom-set.json the walk finds. One malformed set file anywhere in the repository
then blocks every board's select, including boards that belong to no set. The failure is loud and names the file. It
is the same exposure `make check` already has, so this is a note, not a defect.

N4 (Minor, cosmetic). The title of the M10 test in set-member.test.ts claims "one with a requirement gets one". The
test asserts only the fixed-part case; its last expect, on `resistorKey()`, is unrelated. select.test.ts:107-118
covers the requirement case, so behaviour is tested. The title overstates this test.

Nothing else. Specifically:
- No `any`, no non-const `as`, and no ts-ignore.
- Imports are relative `.ts`. The migration imports `../../../../../tools/perfboard/guards.ts`, which is correct
  depth from its directory.
- No fallback reads an absent record as empty: `struck` absent versus `[]`, and `selected` optional only where nobody
  selected.
- Refusals name what is missing and why.
- Supersede-means-delete holds. `inSite` is gone, catalog.ts's duplicated field readers moved to bom-json-fields.ts,
  and `esrOhms` is refused, not aliased.


Out-of-scope observations

- The set's BOM.md still prints the SEARCH_GUARANTEE sentence while its list is incomplete and its comparison was not
  run ("Saving ... not computed: the list is incomplete"). This is pre-existing: the guarantee was always printed. Now
  that power C5 no longer qualifies, the guarantee describes an order that holds a pick the tool rejects. Consider
  suppressing it, or qualifying it, when the list is incomplete.
- HEAD has moved past the fix head to 2dce2697 ("Part researcher: ESR is recorded by basis"). It addresses the fixer's
  note that .claude/agents/part-researcher.md named `esrOhms`. I did not review that commit.
- Two prose notes in parts/ still say "no esrOhms is recorded":
  - the `why` of electrolytic-100uf-35v-radial-6.3x11mm-2.5mm-esc.json;
  - an evidence note in electrolytic-100uf-35v-radial-8x11.5mm-3.5mm-upj.json.
  They are not keys and are harmless, but they name a field that no longer exists.
- comparison.md's 144.60 USD split figure "which BOM.md states" no longer matches the set page, which now says "not
  computed". The fixer disclosed this. Correct it after the controller's select.
- The plan file (docs/superpowers/plans/2026-12-27-part-selection.md:85-99, 260, 361-390) still specifies `esrOhms`
  and `cout-esr-min-ohms <= esrOhms`. That is the historical plan, but I4 records a deviation from Task 1 that the
  execution README does not yet state. The controller may want it recorded alongside M3.
