# Final whole-plan review: Parts lists for every board (10d1fad8..25f5b06a)

Reviewer: final whole-plan seat. Read-only; no subagents. I reviewed in passes: spec, plan and ledger first. Then
tools/bom, tools/cli/perfboard-bom-verb.ts, tools/perfboard/{load,declaration}.ts and make/ at HEAD. Then the stack's
conditions modules, a sample of the boards (power, io, audio-out, the set) and the catalog entries named in the
ledger. Generated BOM.md files were spot-read, not read in full.

What I ran (all read-only):
- `make -C boards/h7-seed-stack-set check`: current, exit 0.
- `bun tools/cli/perfboard.ts bom --check` on all six stack boards, pt2399-core and transistor-preamp-staged: every
  one exit 0.
- `bun test tests/bom tests/cli/perfboard-bom-verb.test.ts tests/kicad/lead-span-parts.test.ts
  tests/perfboard/declaration.test.ts`: 377 pass, 0 fail.
- `bun run typecheck`: clean.
- `gh api` on the two GitHub provenance links cited in tools/bom/upload.ts: both exist and are on the topic the
  comment says they are on.
- Scanned the plan's added lines for `as` (other than `as const`), `any`, `ts-ignore` and extensionless relative
  imports: none found. Every tools/bom file is under 500 lines; the largest is catalog.ts at 426.

## Strengths

- **The tool is general.** Footprints are keyed by name in any library (footprints.ts:100-104). `module` and
  `to92-by-type` are general classes, and needs.ts:107-128 has an exhaustive switch over the kinds. A board's
  conditions module is a general field on perfboard.json (declaration.ts `bomConditionsPath`), not a stack path.
  Outside comments, nothing in tools/bom names a board, project or part.
- **Refusals do what the project asks.** Each names what is missing, where to fix it and why it is not defaulted.
  Examples: rail-bound.ts:225-246, substitution.ts:22-49, set.ts:58-63 (a board listed twice) and
  run.ts:139-146 (conditions declared in two places).
- **The upload gate is designed well.** upload.ts:12-17, artifacts.ts and run-set.ts:99 write files only for a
  complete board or set, and remove stale ones. `check` reports any file a fresh rendering would not write.
- **The upload format's provenance is honest.** upload.ts:24-54 says plainly that neither supplier documents a
  header, and BOM.md tells the reader to check the mapping screen.
- **Per-part rail bounds keep the x2 rule.** assertBoundedFigureFits doubles before it compares. `rated` can only
  raise the claim, and a line's minWatts stays the doubled figure. For example, R127 needs 0.60031 W, so a 0.6 W
  part is refused and the 1 W PR01 fits.
- **Substitutions and exclusions are never silent.** Each needs a non-empty `why` at parse. A substitution is refused
  on a line that does not bind on type, on an excluded line, on an unknown line, and when the stand-in equals the
  model's part. Each is shown in its own BOM.md section, at board and set level.
- **Sets apply shrinkage once,** to the summed need. Mixed spares are folded with one rounding (set.ts:144-150), and
  run-mode `boards` must be 1 so a set's need is not multiplied twice.

## Issues

### Critical

None.

### Important

**I1. Nothing repo-wide runs a set's `check`, so a stale set order file goes unnoticed.**
- Where: make/bom-set.mk:34, make/aggregate.mk (`check` walks `perfboard.json` boards only; the set directory has
  none), Makefile:37.
- Failure scenario: a catalog price refresh, as Task 8 did, moves a part across the 0.15 USD bulk cap or changes a
  break.
  - Each member board's `pcb-bom` check fails, someone runs `make bom` in the members, and the root `make check`
    goes green.
  - `boards/h7-seed-stack-set/BOM.md` and its two CSVs are never compared again. The owner uploads a set CSV whose
    quantities are out of date, even though every check passed.
  - That is a skipped check that looks like a passing one. It is worse here because the set's files are the ones
    the owner was told to order from.
- Confirmed: `grep` finds no reference to `bom-set` or `checkBomSet` outside tools/bom, the CLI, make/bom-set.mk and
  unit tests.
- Fix: have the aggregate `check` also find `bom-set.json` directories and run `make -C <set> check`. The CLI's
  `boards` walk could list sets too.
- Must fix before merge (this was deferred minor Task 5, "set check not run by any repo-wide check").

**I2. A potentiometer's rail-bound figure is never compared with the pot's own rating.**
- Where: rail-bound.ts:284-313 computes the figure and checks it only against the board's *resistor* claim. It
  then puts the figure in the dissipation map, where nothing reads it: line-input.ts:161-170 `potentiometerInput`
  derives no minWatts, and fit.ts has no watts check for a trimmer.
- Failure scenario: a later circuit has a trimmer bounded at 0.1 W. Doubled that is 0.2 W, under a 0.25 W board
  claim, so it passes. A typical RM-065 trimmer rated 0.1-0.15 W is then chosen and fits, so the parts list is
  green on an under-rated part.
- This is a "rating not checked against the circuit" (spec, Anti-goals). The stack's trimmers carry about 3 mW, so
  no current board is wrong.
- Fix: may stay for this merge, but only with a comment at rail-bound.ts:310-312 and in line-input.ts's rating rules
  saying a pot's figure is checked against the board's resistor claim only. Better, put `requiredResistorWatts(figure)`
  on the pot line as minWatts and give trimmer catalog entries `specs.watts`.

### Minor

**M1. footprints.ts:8 names a project footprint library in tools/.**
- The comment's example is `h7_seed_stack:C_Disc_..._LaidDown`. The owner's binding constraint says nothing in
  tools/ may name a project or footprint library.
- Fix: replace it with `<project_lib>:C_Disc_..._LaidDown`. Trivial; fix before merge (deferred Task 1 M2).
- rail-bound.ts:10 names `pt2399-core`, but that line was there before the plan (at 10d1fad8), so it is out of
  scope.

**M2. The spec's "relay: coil voltage against the rail that drives it" is not built, and the code does not say so.**
- Where: spec, The design, point 2. A relay is a `module` footprint matched on `specs.type` only (footprints.ts:64,
  fit.ts:195).
- The coil voltage is fixed by the order code, so the *model's* choice of coil is never compared with its drive
  rail. The plan had already narrowed this (plan line 69), but neither the line-input.ts module comment nor
  footprints.ts records the gap.
- Fix: add one line to line-input.ts's RATING RULES. May stay with that comment.

**M3. BOM.md understates a derived rating.**
- Where: needs-text.ts:66-68. Rounding to three significant figures prints R127's 0.60031 W need as "min 0.6 W"
  (boards/h7-seed-stack-io/BOM.md:20).
- Failure scenario: a person shopping from BOM.md buys a 0.6 W part, and make bom then refuses it. The failure is
  loud but confusing.
- Fix: round up, e.g. `Math.ceil(w * 1000) / 1000`. Should fix; may stay (deferred 7b).

**M4. A part's `rated` claim is not enforced on its line.**
- Where: rail-bound.ts:34-42, line-input.ts:118. R35/R43 claim `rated: 0.6 W` from G381's "bought rated at least
  0.6 W", but their line asks only min 0.5 W (audio-out BOM.md:17).
- Failure scenario: swapping the chosen MBB0207 (0.6 W) for a 0.5 W part passes every check. That would quietly
  break an owner decision, and the conditions module would still say the part is bought at 0.6 W.
- Fix: make the line's minWatts the larger of the doubled figure and `rated.watts`. May stay with a comment.

**M5. A customer reference for an extra carries the extra's whole `why`.**
- Where: set.ts:168/175, bulk.ts.
- In boards/h7-seed-stack-set/mouser-upload.csv one reference is 978 characters, with doubled quotes, for the DIP-8
  sockets. Digi-Key reportedly prints about 48. Neither site's field limit is confirmed.
- Failure scenario: the upload is rejected, or the reference is garbled. Either would be visible at upload time.
- Fix: label an extra by part and designator (e.g. "socket under U3") and keep the `why` in BOM.md. May stay if the
  owner is told to check this on first upload (ledger Task 5 says he will be).

**M6. Member boards each carry a complete "whole order" upload file, as well as the set's.**
- The spec chose this ("for a board or a set"), but a member's BOM.md does not say the board is in a set. Uploading
  the six board CSVs instead of the set's buys bulk quantities once per board, which is the failure sets exist to
  prevent.
- Fix: the hand-off should say "order from boards/h7-seed-stack-set". Fine as is in code; do not leave it unsaid.

**M7. Unreachable `?? ""` fallbacks remain, against the no-fallbacks rule.**
- Where: render.ts:244, render-set.ts:78 and upload.ts:196. In upload.ts, an entry with no `mpn` would write an
  empty MPN cell.
- Fix: throw with a named cause instead. Trivial; may stay (deferred Task 3 and Task 5).

## Triage of every ledger item

"Must fix" = before merge. "Comment" = may stay with a code comment beside the code. "Fine" = fine as is.

| Ledger item | Triage |
| --- | --- |
| Ruling: a diode's reverse voltage is the rail itself, unrounded | Fine |
| Ruling: TO-92 of kind ic takes PIN_NUMBERS[ic] (pre-flight) | Fine; superseded by the Task 1 ruling below, and the code follows the later one |
| Ruling: Task 5 adds `check` to bom-set.mk | Fine |
| Ruling: TO-92 non-bjt matched on specs.type, no pinout | Fine (the order code fixes the pinout; the type must equal the model's mpn) |
| Ruling: a D_Zener symbol has no rail reverse-voltage rule | Fine |
| Ruling: a test-loop key drops the net label | Fine |
| Parked: jack under the switch rule | Fine (a Jack_ footprint is a type-bound `module`) |
| Parked: relay coil voltage not derived | Comment (M2) |
| T1 M1 Jack_ pattern beyond brief | Fine |
| T1 M2 footprints.ts comment names a project library | **Must fix** (M1; owner constraint, trivial) |
| T1 M3 to92PinOrder `const kind = "bjt"` indirection | Fine |
| T1 M4 minVolts taken from the first grouped input (zener and plain diode with the same mpn) | Comment, or take the max of the line's inputs; the case is rare |
| T1 M5 module comment overstates "one manufacturer's own body" | Fine |
| T1 M6 named zener symbols (1N47xx, BZX84) keep the rail rule | Comment (the failure mode is a loud unmet) |
| T1 Vishay evidence revision-date mismatch | Fine (catalog nit; fix when the entry is next refreshed) |
| T1 an ic with only part.value now refuses | Fine (intended by I2) |
| T2 a dual-gang pot gets one bound | Comment |
| T2 pot figure not carried to the pot's line | Comment at minimum (I2) |
| T2 divider-pot rule assumes negligible wiper current | Comment in the rail-bound module doc |
| T2 no test for a pot bound exceeding ratedWatts | Fine (the shared assertBoundedFigureFits is tested on resistors) |
| T2 a bound with an unknown extra key is accepted | Fine (the modules are typed TypeScript; excess-property checks catch literal typos) |
| T2 refusals name only the conditions module | Fine |
| T2 one over-long comment line | Fine |
| T2 pot with both ends on one net and the wiper elsewhere not detected as a rheostat | Comment, or refuse in rheostatWiring. A volts bound there understates (wiper-to-tied-ends reaches 0 ohms); the wiring is rare |
| T3 dead `?.why ?? ""` fallback in render.ts | Comment or throw (M7) |
| T3 stale excluded key skipped silently in render | Fine (the report lists it as removed, exit is 1, and uploads are withheld) |
| T3 parseBoardBom long doc line | Fine |
| T3 render test does not assert an excluded line is absent from Totals | Fine (set.test.ts covers "an excluded line is not bought") |
| Ruling: shrinkage applies once to a set's summed need | Fine |
| Ruling: a set's BOM.md lists members' excluded and nothing-to-buy designators | Fine |
| T4 a member extra naming an unknown catalog id appears nowhere in the set's BOM.md | Fine (the member is named incomplete and uploads are withheld) |
| T4 a complete set prints no stale-price warnings | Comment (each member's own make bom prints them) |
| T4 CLI checks perfboard.json on the real fs, bom-set.json on the injected one | Fine |
| T4 members with the same directory name share a sheet name | Fine (rare; the references would be ambiguous, not wrong) |
| T4 run test does not check the exit code | Fine |
| Ruling: two sources at one supplier refuse in the upload | Fine |
| Ruling: a supplier file only when an item has a source there | Fine |
| Ruling: upload headers are the third-party-reported mapper names | Fine (both cited links verified to exist) |
| Ruling: upload files only for a complete board or set | Fine |
| T5 empty mpn cell (`mpn ?? ""`) | Comment or refuse (M7) |
| T5 set check not run by any repo-wide check | **Must fix** (I1) |
| T5 items and buy plan computed twice | Fine |
| T5 stale comment in render.ts | Fine |
| T5 blank line printed on a failed set check | Fine |
| T5 unclear unknown-flag message | Fine |
| T5 two cosmetic minors in the fix diff | Fine |
| Ruling: every T6 bound shows its arithmetic, worst case, over 1/4 W goes to the owner | Fine |
| Ruling: DIP socket extra ids | Fine |
| Ruling: a pcb board's make check runs the BOM check | Fine (pcb-bom-mk.test.ts) |
| T6 VBUS 5.5 V vs the platform's 5.555 V | Fine (io_VBUS is declared but used by no bound; the bounding rail is 12.6 V) |
| T6 the 16 V capacitor rule understates jack-side stress | Comment in circuits/h7-seed-stack/bom/conditions.ts. A ±12 V external signal against a 6.3 V node can exceed 16 V; that is a design question for the owner, not a tool defect |
| T6 raBound returns an inline type, not PartBound | Fine |
| T6 the 130R figure uses nominal R while link currents use -1% | Fine |
| T6 long comment in make/perfboard.mk; duplicate check on perfboard boards | Fine |
| Ruling: research in parallel batches, one integrator | Fine |
| Ruling: lead spacing within 0.05 mm is equal | Fine (tested, general) |
| Ruling: a body over D only through a measured per-line allowance | Fine |
| T7 ZOR-25 nominal 2.3 mm vs worst case 2.6 mm (footprint 2.5 mm) | Fine (an axial fit checks the body class only; the layout is approved) |
| T7 stale prices to refresh before hand-off | Fine (refreshed in eb25f69f; all checks current) |
| T7 C315/C320/C326 why text | Fine (fixed in Task 8; the text now says the spacing is accepted) |
| T7 VR25 glaze vs film; script float equality; allowance names its file by path not sha; lead-span comment; uneven stock flag; Mill-Max evidence from a Value-Add listing; ZOR nominal diameter | Fine. The path-not-sha point deserves a sentence in each allowance's `why` if the layout is ever revised |
| Ruling: keep the TDK FG16 catalog entry | Fine |
| 7b min 0.6 W display hides 0.60031 | Should fix (M3); may stay |
| 7b `rated` already covered by the board accepted silently | Fine |
| 7b `rated` on pots untested | Comment |
| 7c M2 substitution on an unchosen line not refused | Fine (still shown in BOM.md's Substitutions section) |
| 7c M3 no test for the no-mpn substitution refusal | Fine (the refusal exists at substitution.ts:37-42) |
| 7c M4 report count | Fine |
| T8 six DRC-parity failures | Fine; the controller showed they were there before the plan, at 10d1fad8 |

## Declined to judge

- Whether the supplier research is correct (prices, stock, the datasheet facts in each parts/*.json): sampled only.
  Task 7's reviewer re-ran the allowance measurement.
- Whether Digi-Key's and Mouser's upload screens accept the generated CSVs. Only a real upload can settle it; the
  owner is to be told.
- The engineering judgement inside the 23 per-part bounds beyond the two I read (audio-in, audio-out). Task 6's
  reviewer audited them.
- tools/suppliers/ credential handling (spec point 5). The plan's diff does not touch it.
- Every generated BOM.md beyond the sampled boards. `check` passing on all eight boards and the set stands for them.
- `pt2399-core` named in rail-bound.ts:10, and the stock `Potentiometer_Runtron_RM-065_Vertical` footprint in the
  table. Both were there before the plan.

## Assessment

**Ready to merge: with fixes.** Fix I1 (wire set checks into the repo-wide `make check`) and M1 (the library name in
the footprints.ts comment). Also add the I2 comment. Everything else may stay as triaged.

**Reasoning:** the tool is general and refuses loudly, its gates and substitutions are visible, and it is proven on
six PCB boards and a set with every check current. The one real hole is a check that never runs on the set files the
owner orders from.
