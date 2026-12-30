Final-review fix wave: part selection - fixer's report

Branch feature/digital-pedal-platform. All commits pushed. Starting HEAD: df61ce5a. Commits, in order:

- 0da06273 Part selection: set page names site and requirement; compare-orders and record fixes
- 4fef816d Part selection: ESR is a stated maximum; a lower bound needs a typical or minimum
- 23b9e9cd Part selection: set members select with their set; struck sources stay struck offline
- 784f928e compare-orders: a cell with an escaped pipe is one cell
- ab90e39c Part selection: find a board's sets by the walk make check uses
- a269921c Regenerate BOM.md and upload files after the final-review fixes

Both freeze guards exited 0 before every commit (scratch commit.sh runs them before `git commit`). I staged
explicit paths only. The untracked fab folder was never staged. No network, no `make select`, no supplier call. No
credential file was read. No subagents and no memory files. No AI attribution.

How the red runs were made. In several places I wrote the code before the test. For each of those, I exported the
pre-change commit's tree with `git archive` into scratch, copied the new tests in, and ran them there. That runs the
new tests against the old code. Script: scratchpad/final-fix/red.sh. Outputs: red-wave1.txt (against df61ce5a with
the tests as committed in 0da06273), red-wave2.txt (against 0da06273), red-wave3.txt and red-set-member.txt
(against 4fef816d). Each list below is what failed there. All of them pass at HEAD.


Important

I1. `make select` in a set member refuses (23b9e9cd, ab90e39c)
- Fix: `selectBoard` calls `refuseSetMember` before any lookup. The refusal names the set directory, says the set's
  select chooses for all members together and records one live check for them, and says "Run make select in
  <set dir>. Nothing was written". Membership comes from tools/bom/membership.ts `setsListing`. It finds every
  bom-set.json with `discoverNamedFiles(repoRoot, "bom-set.json")`, the same sorted walk `make check` and
  `bom --set-paths` use, then parses each one and checks whether its `boards` lists this board. No board name
  appears in tools/. A `chosenFor` stamp in the board's bom.json also triggers the refusal.
- Deviation from my first version: I first listed the board's siblings through a new `BomFs.listDir`
  (readdirSync). That broke tests/stripboard/complete.test.ts. Its "TRANSITIVE closure names ... a listing" scan
  forbids readdirSync in the bom tool, which sits in that closure. ab90e39c replaced the listing with the existing
  walk, which also finds a set kept anywhere in the repository. I did not edit the scan.
- Red (red-set-member.txt): "I1: select in a board a set beside it lists refuses...", "I1: a board whose bom.json
  says a set chose its picks refuses alone too". "a set beside the board that does not list it does not stop the
  board's own select" passes both before and after. It is a regression guard.
- Real data: scratchpad/final-fix/member-refusal.ts calls selectBoard on boards/h7-seed-stack-power and -io with no
  clients. Both refuse, naming boards/h7-seed-stack-set, and write nothing (member-refusal.txt).

I2. A member's BOM.md defers to its set (23b9e9cd)
- Fix: the set's select writes `"chosenFor": "<set dir, repo-relative>"` into each member's bom.json. A board's own
  select removes it. Then:
  - The member's BOM.md Order site, Search note and Live check sections say "This board's parts were chosen for the
    order in <set>, at that set's quantities ...". They print no SEARCH_GUARANTEE and no split table.
  - Its `make bom` prints "parts chosen for the order in <set>: ..." in place of the live-check and cheaper-parts
    lines.
  - Its upload files are withheld: "Withheld until the order is placed from <set>". A new optional `instead` text on
    the upload gate carries this.
  - A `chosenFor` whose set is missing, or no longer lists the board, refuses.
- Red: three "I2: ..." tests in tests/bom/set-member.test.ts (red-set-member.txt), and the select.test.ts set test
  now expects `chosenFor` (red-wave3.txt).
- Not visible on disk yet: the committed member bom.json files have no `chosenFor`, because only the set's select
  writes it and I did not run select. Until the controller re-runs it, the member pages keep their own guarantee,
  and `make bom` in io/audio-in/audio-out/bypass still prints "cheaper qualifying parts ... (run make select)". If
  someone follows that advice, select now refuses and names the set.

I3. Offline comparison excludes struck sources (23b9e9cd)
- Fix: select records `liveCheck.struck: [{ entry, site, reason }]`, sorted, `[]` when nothing was struck.
  live-check.ts returns `struckSources` so that entry and site are separate values. `offlineSitePlan` excludes those
  source keys, so both the cheaper note and the split figure leave them out. The Live check section lists them in a
  Part | Site | Why table. A liveCheck without `struck` (written before this change) prints "which sources it struck
  is not recorded (run make select to record them)". In that case the comparison is not run, and the split figure
  says "not computed", giving the same reason. It is never read as an empty list.
- Red (red-set-member.txt, red-wave3.txt): "I3: after a strike, make bom reports no cheaper line ..." (the old code
  printed the cheaper line); "I3: a live check that does not record its strikes ..."; "I3: the same, for a set's
  page"; "a struck source is reported with its catalog id and site apart"; and the select.test.ts strike test, which
  expects the record.

I4. ESR semantics (4fef816d)
- Fix: the catalog fields are now `esrMaxOhms`, `esrTypOhms` and `esrMinOhms`, each needing evidence. The old
  `esrOhms` is refused as an unknown spec field. tools/bom/esr.ts holds the rule:
  - An upper bound (a position's esr maxOhms; a coupling's cout-esr-max-ohms) is checked against `esrMaxOhms`.
  - A lower bound (minOhms; cout-esr-min-ohms) is checked against `esrMinOhms` if stated, else `esrTypOhms`.
  - With only a maximum, the check fails with "only a maximum ESR is stated (esrMaxOhms X), and a maximum cannot show
    the minimum is met". No figure is derived from another.
- Migration: docs/superpowers/plans/2026-12-27-part-selection-execution/migrations/esr-max-ohms.ts. It refuses on
  ambiguity and rewrites only files in JSON.stringify(_, null, 2) form. It changed one file,
  parts/electrolytic-100uf-50v-radial-8x11.5mm-3.5mm-esl-esr.json: the spec key and its evidence key, two lines.
- Red (red-wave2.txt): 14 tests across catalog, coupling, coupling-group and requirement-fit, including "a capacitor
  stating only its maximum ESR cannot meet the window's minimum" and "an esr minOhms bound is checked against a
  stated typical or minimum, never the maximum".
- Consequence per line (scratchpad/final-fix/empty-lines.ts over every board with a bom.json; output in
  empty-after-i4.txt):
  - h7-seed-stack-power `capacitor 100uF CP_Radial_D8.0mm_P3.50mm [supply esr>=0.1,<=1]` (C5, paired with U2) now
    has NO candidate. Before, its one candidate was the KEMET ESL 100 uF 50 V (ESL107M050AGM), whose datasheet
    states only "ESR (ohm), 100 kHz 20 C" = 0.120. The other two 100 uF entries (ESC 6.3x11, UPJ 8x11.5) state no
    ESR at all. The U2/C5 coupling fails for the same reason.
  - What would settle it: a datasheet that states a TYPICAL or MINIMUM ESR of at least 0.1 ohm (with a stated
    maximum of at most 1 ohm) for a 100 uF part that fits CP_Radial_D8.0mm_P3.50mm. That figure would be recorded as
    esrTypOhms or esrMinOhms with evidence. Otherwise the decision belongs to an owner or engineer: whether the
    LM2940's 100 mOhm floor (TI SNVS769J p. 15 section 8.1; circuits/h7-seed-stack/bom/power.ts:99) can be shown
    some other way.
  - Every other h7 line keeps its candidates. pt2399-core cannot be evaluated (old-form lines; M8). The staged
    preamp has no esr constraint.
  - I did not research a replacement.


Must-fix minors

- safeErrorMessage test (0da06273): tests/suppliers/safe-error-message.test.ts covers an apiKey= query parameter, a
  Bearer token in any letter case, both in one message, a non-Error throw, and a clean message. It tests existing
  code, so it passed when first run. There is no red run.
- README.md:24 (0da06273): it now says the 217.40 USD figure "was not priced by the tool's procedure: it was added
  up by hand from two figures in the old BOM.md". README and comparison.md both say the old prices were checked
  2026-12-25/26 and the new ones 2026-12-27, so a saving includes price movement. I counted the dates: 108 and 11
  `checked` links at 8aa13eb6, 64 in the new file.
- compare-orders (0da06273, 784f928e): `parseArgs` is exported and tested. New tests cover the Covers
  count-mismatch refusal, free-text extras matching (same words match; changed words show as removed plus added),
  the new Site-column format, and an escaped pipe inside a cell. The over-long comment is wrapped.
  - Red (red-wave1.txt): the file failed to load because `parseArgs` was missing. The escaped-pipe test failed
    before 784f928e.
  - Why 784f928e was needed: requirement labels such as `dielectric=C0G|film` contain a pipe, which BOM.md escapes,
    so the old splitter refused the regenerated set page. The comparison.md command now runs against the working
    tree again.
- Earlier deferred must-fix items in progress.md:
  - Task 11b safeErrorMessage: done (above).
  - extras `?? []`, importModule-count, render import cycle, so_far, currency comment: the triage table already
    marked these done.
  - physicalFor JSDoc: verified in place, above `physicalFor` in tools/bom/footprints.ts:231-236.
  - activeNow `?? false`: an nrnd flag now says "whether an active part now qualifies was not checked: <reason>"
    when the offline search did not run (23b9e9cd).


Other minors

- M1 (23b9e9cd): a site whose restricted search throws is recorded in `SitePlan.failedSites` and passed over. The
  refusal comes only when every site fails, naming each site and its reason. The select summary prints any site it
  passed over. A failed split search now says it was the split search. Red: two site-plan tests (red-wave3.txt).
- M2 (4fef816d): catalog load refuses an entry with two sources at one site, naming both indices. catalog.ts now
  takes its field readers from bom-json-fields.ts and is 490 lines. Red: red-wave2.txt.
- M4, M5 (0da06273): the set Parts table has `Part | Site | Covers ...`, with the catalog id and site in separate
  columns. Each Covers row reads `<board> (<n>) [<requirement label>]: <designators>`, with `[extra]` for an extra.
  Red: five run-set tests (red-wave1.txt).
- M7 (23b9e9cd): every Live check section carries MOUSER_STOCKING: "... so this is inferred from current stock".
  Red: red-set-member.txt.
- M8 (23b9e9cd): when bom.json is still in the old form, `make bom` adds every line select would itself refuse, with
  its reason (tools/bom/select-preview.ts). It names no board and no file. For pt2399-core it now names the .1uF
  audio-precision line and the PT2399 envelope line. Red: run.test.ts M8 (red-wave3.txt).
- M10 (23b9e9cd): an extra that names its own part gets no `selected` date. The parser requires `selected` only on
  an extra with a requirement. Red: red-set-member.txt.
  - The committed staged-preamp bom.json still carries `selected` on its two fixed extras until the next select.
    It parses.
- M11 (23b9e9cd): live-check.ts takes its supplier names from SUPPORTED_SUPPLIERS. A new test covers a site no
  client covers (PedalPCB).
- Left for the controller, as ruled: M3 (I recorded nothing in the README), M6, M9, M12, and the owner questions.


make bom results (offline, a269921c; scratchpad/final-fix/make-bom-all.txt and make-bom-<board>.log)

| Board | Exit | Result |
| --- | --- | --- |
| h7-seed-stack-power | 1 | C5 no longer qualifies (I4); upload files withheld |
| h7-seed-stack-seed | 0 | no live check yet; withheld until select |
| h7-seed-stack-io | 0 | no live check yet; cheaper parts: 30 lines |
| h7-seed-stack-audio-in | 0 | no live check yet; cheaper parts: 2 lines |
| h7-seed-stack-audio-out | 0 | no live check yet; cheaper parts: 2 lines |
| h7-seed-stack-bypass | 0 | no live check yet; cheaper parts: 1 line |
| h7-seed-stack-set | 1 | power incomplete; struck sources not recorded (run make select); comparison not run; upload files removed |
| transistor-preamp-staged | 0 | struck sources not recorded; comparison and split figure not run; upload files kept |
| pt2399-core | 1 | old-form refusal, plus the two lines select would refuse |

Make reports exit 2 when the tool exits 1. Committed in a269921c: all nine BOM.md files that changed, and the
deletion of boards/h7-seed-stack-set/{digikey,mouser}-upload.csv.


Checks

- `bun test tests/bom tests/suppliers tests/cli`: 838 pass, 0 fail.
- `bun run typecheck`: clean.
- Full `bun run test`: 4945 pass, 2 fail. Both are known: bench-isolation (timed out) and the controls round-trip.
  On an earlier run print-pdf failed too. The completion-closure scan failed on the listDir version and passes
  after ab90e39c.
- Root `make check` at a269921c (log: scratchpad/final-fix/make-check.log): five targets fail.
  - Known: the controls round-trip (netlist-agrees), pt2399-core, transistor-preamp-lab and transistor-preamp-loop.
  - New, and expected after I4: the h7-seed-stack-power `pcb-bom` check. C5's pick "no longer fits or qualifies"
    for the esrMinOhms/esrTypOhms reason.
  - Every other h7 member's check and the set's check report "BOM.md and upload files are current".
  - I reverted make check's rewrites of nine tests/fixtures/*.net files with `git checkout`.


For the controller

- .claude/agents/part-researcher.md still names `esrOhms`. I did not edit it, because it is agent configuration. A
  researcher who writes `esrOhms` now gets a loud unknown-field refusal. It should teach `esrMaxOhms`, and
  `esrTypOhms`/`esrMinOhms` only where a datasheet states them.
- Two parts/*.json prose notes (the ESC and UPJ entries) still say "no esrOhms is recorded". That is prose in their
  why and evidence notes, not a key, so I left it.
- comparison.md's 144.60 USD split figure and "which BOM.md states" describe the order at ce9a7ea4. The set page no
  longer states a split figure until select records its strikes.
- After the re-review, the networked `make select` in boards/h7-seed-stack-set will refuse on power C5 until a
  capacitor that states a typical or minimum ESR is in the catalog.
