# Task 11a report: recorded picks, `bom select`, the live check, and the switch to the required path

Status: DONE_WITH_CONCERNS. Three commits, all pushed to `feature/digital-pedal-platform`. Nothing was run against a real board or the network. No layout, footprint, schematic or fab file was touched, and both freeze guards exited 0 before every commit.

| Commit | What |
| --- | --- |
| `c0a492d8` | bom.json picks form and parser, extras requirements, `liveCheck`; evaluate and the set path switched to the required path; zero-ohm exemption; height check; old path and substitutions deleted; real bom.json files migrated |
| `8b2cf3bf` | `tools/bom/live-check.ts`, `tools/bom/select.ts`, the `select` CLI verb, `make select` in board.mk and bom-set.mk, and a shared supplier-client builder |
| `eb1e60d6` | `Specs.type` deleted from the catalog parser and from 30 parts files; `to92-by-type` renamed `to92-no-pinout` |

The brief suggested four commits. Commits 1 and 2 were merged into `c0a492d8`. Changing `BoardBom.lines` to picks broke every part of the old path, so keeping it green on its own would have meant adapting the old path once, only to delete it in the next commit.

## What was built

**bom.json picks** (`tools/bom/board-bom-picks.ts`, `tools/bom/board-bom.ts`):
- A line is either `{ part, site, by: "rule", selected }` or `{ part, site, by: "pin", why }`.
- The old string form is refused, naming `make select`.
- An extra records `part`, `site` and `selected`, plus an optional `requirement: { kind, specs, why }` that is equality-matched on scalar `Specs` fields.
- An optional top-level `liveCheck: { date, sites }` is read.
- `parseBoardBomForSelect` reads a file in any state select can start from. It drops old-form lines and rule picks, keeps pins, and drops an extra's earlier pick when that extra has a requirement.
- Any unknown top-level key is now refused, so a retired `substitutions` key is never ignored silently.

**The required path** (`tools/bom/board-inputs.ts`, `run.ts`, `run-set.ts`, `report.ts`):
- `loadBoardInputs` reads `bomConditions` and `bomRequirements` from the same module.
- It checks the requirements against `boards/<board>/requirements-review.json` (repo-relative paths resolved against the repo root), then derives lines with `deriveRequiredNeeds`.
- `compareBom` judges each pick with `requiredMisfits` plus the status rule: the pick must be among `candidatesFor` at its site. An unmet pin carries its why into the report and into `make check`.
- Extras are judged by `requirementMismatches` plus status.

**One cost procedure** (`tools/bom/picked.ts`):
- The recorded picks are priced as one order by `assignmentCost`, the same procedure select searched with.
- BOM.md totals and the upload files are read off that one plan, each pick at its own site.
- On a board's BOM.md, a part that several lines share is bought once. Its first row carries the buy, and later rows say `bought with <designators>` (`tools/bom/render.ts`).

**Offline notes** (`tools/bom/order-notes.ts`):
- `make bom` and `make check` print `last live check: <date> (<sites>)` or `no live check yet`.
- They also print `cheaper qualifying parts now in the catalog: <n> lines (run make select)`. That count comes from an offline `chooseSitePlan` with nothing struck, compared against the recorded order's cost. It changes no file.
- When the comparison cannot run (the list is incomplete, a line has no candidate, or the search refuses), they say so rather than printing nothing.

**Upload gate** (`tools/bom/upload.ts`): no upload file is written without a `liveCheck` (in bom.json, or in bom-set.json for a set) and a complete list.

**Selection building blocks:**
- `tools/bom/selection.ts` builds `SelectionLine`s and couplings. A pin is its line's only candidate, and only while it still fits and qualifies. A line with no candidate is listed with its reason, for example `no qualifying part at Digi-Key or Mouser`, or that every source was struck, or that the pin no longer fits (with the pin's why).
- `tools/bom/extra-candidates.ts` holds the candidates for extras.
- `candidates.ts` gained `qualifyingSources`, so lines and extras share one status rule.

**Live check** (`tools/bom/live-check.ts`):
- It looks up every chosen source by sku.
- It strikes a source when the sku is no longer listed, stock is unstated, stock is below the buy quantity, or the status no longer qualifies.
- A refused lookup (a throw: HTTP 429 or 403, the API's own error, no network) or a client that could not be built is a failure, never a strike.
- Clients are resolved before the first lookup, and the check stops at the first refused lookup.

**Select** (`tools/bom/select.ts`):
- It chooses, checks live, strikes and recomputes the whole plan until nothing new is struck.
- It then writes the picks to bom.json (`by: "rule"` with today's date; pins kept) with `liveCheck`, and regenerates BOM.md and the upload files through `runBom` / `runBomSet`.
- A set writes every member's picks, writes its own `liveCheck` into bom-set.json, and drops any `liveCheck` a member had.
- Any refusal says `Nothing was written: no picks and no upload files.`, and nothing is.

**CLI and make:**
- `bun tools/cli/perfboard.ts select -C <dir>` (`tools/cli/perfboard-select-verb.ts`).
- `make select` is in `make/board.mk` and `make/bom-set.mk`; `make/aggregate.mk`'s failure text now names make select.
- Supplier clients are built in the new `tools/suppliers/clients.ts`, which `tools/cli/parts.ts` now shares instead of keeping its own copy. Credentials are still read only through `credentials.ts`.

**Zero-ohm links:** `resistorMisfits` skips tolerance when `line.ohms === 0`. A tolerance constraint on a 0 ohm position is refused at derivation, naming the position.

**Height check:**
- `BoardRequirements.bodyHeightMaxMm` is optional, and the review hash is unchanged when it is absent.
- When it is declared, `deriveRequiredNeeds` sets `bodyHeightMaxMm` on every upright line.
- `requiredMisfits` then requires a numeric `parameters["body-height-mm"]` at or below the bound; unstated is a misfit.
- The comments state the maximum basis and the `heights.ts` `above` convention.

## TDD evidence

| Test | RED | GREEN |
| --- | --- | --- |
| `tests/bom/board-bom-picks.test.ts` (9 tests) | failed to load: `parseBoardBomForSelect` missing | 9 pass |
| zero-ohm and height (2 in `required-needs.test.ts`, 2 in `requirement-fit.test.ts`) | 4 fail | pass |
| `tests/bom/live-check.test.ts` (5) | failed to load: no module | 5 pass |
| `tests/bom/select.test.ts` (8) | written before `select.ts`; first run 6 pass, 2 fail (a pattern on "Nothing" casing) | 8 pass |
| `tests/cli/perfboard-select-verb.test.ts` (4) | 4 fail (unknown verb) | 4 pass |
| make select (bom-set-mk, pcb-bom-mk) | 2 fail | pass |

Not separately observed RED: the new tests in `run.test.ts` were written together with the switch in `c0a492d8`. These are Review Focus 3 under make bom, "make bom is offline and never writes bom.json", the old-form refusal, the status-unmet pick, and the cheaper-parts note. The existing tests that commit rewrote (report, render, allowance, set, upload, bulk, needs, fit) were ported, not written first.

What the brief and Review Focus asked for:
- "a stock shortfall recomputes the whole plan": `select.test.ts`. The upload CSV carries the new pick's sku and quantity, and BOM.md's total equals the buy (0.20 USD = 2 x 0.10, and `plan.cost.totalMicros` is 200000).
- **Review Focus 4**: covered in both `select.test.ts` (the client throws, or `missing-credentials`; `fs.writes` is empty and the message names the supplier) and `live-check.test.ts`. The brief's `{ ok: false }` clients are this repository's `missing-credentials` result.
- **Review Focus 3**: `run.test.ts` (make bom and check, with the pin's why) and `select.test.ts` (select refuses, with the pin's why).
- "make bom is offline": `run.test.ts`, which uses an fs spy plus a client that records any lookup.
- The old string form and the DIP-8 socket extra are covered in `run.test.ts`, `board-bom-picks.test.ts` and `select.test.ts`.

Final: `bun test tests/bom tests/suppliers tests/cli` gives 753 pass, 0 fail. `bun run typecheck` is clean.

## Files

**Created:**
- `tools/bom/`: `board-bom-picks.ts`, `bom-json-fields.ts`, `board-inputs.ts`, `selection.ts`, `extra-candidates.ts`, `picked.ts`, `order-notes.ts`, `live-check.ts`, `select.ts`
- `tools/cli/perfboard-select-verb.ts`, `tools/suppliers/clients.ts`
- `tests/bom/`: `board-bom-picks.test.ts`, `live-check.test.ts`, `select.test.ts`, `supplier-fakes.ts`
- `tests/cli/perfboard-select-verb.test.ts`
- `docs/superpowers/plans/2026-12-27-part-selection-execution/migrations/rekey-bom-json.ts`

**Changed:**
- `tools/bom/`: `board-bom.ts`, `bulk.ts`, `candidates.ts`, `catalog.ts`, `conditions.ts` (comment), `fit.ts`, `footprints.ts`, `line-input.ts` (comments), `needs.ts`, `needs-text.ts`, `plan-cost.ts` (`SelectionLine.label`), `rail-bound.ts` (comments), `ratings.ts` (comment), `render.ts`, `render-set.ts`, `report.ts`, `requirement-fit.ts`, `requirements.ts`, `run.ts`, `run-set.ts`, `set.ts`, `types.ts`, `upload.ts`
- `tools/perfboard/check.ts` (prints the order notes)
- `tools/cli/`: `perfboard.ts`, `perfboard-bom-verb.ts`, `perfboard-netlist-verb.ts`, `parts.ts`
- `make/board.mk`, `make/bom-set.mk`, `make/aggregate.mk`
- The eight `boards/*/bom.json`
- 30 `parts/*.json`
- `README.md`, `parts/README.md`, `docs/parts/sourcing-notes.md`
- Tests: allowance, board-bom, bulk, catalog, fit, footprints, needs, plan-cost, rail-bound (comment), render, report, required-needs, requirement-fit, run, run-fixture, run-set, selection-fixture, set-fixture, set, upload, bom-set-mk, pcb-bom-mk; `tests/cli/perfboard-bom-verb.test.ts`; `tests/perfboard/check.test.ts`; `tests/circuits/pt2399-core.test.ts` (comment)

**Deleted:**
- `tools/bom/substitution.ts` and `tests/bom/substitution.test.ts`
- The `Substitution` type and parameter, and every `substitutions` key (only `h7-seed-stack-power` had one)
- `deriveNeeds`, `checkType`, `typeBinds`, `misfitsExceptType`, `buyItems`, `lineItemId`, `extraItemId`, `sumSetParts`, and `boardUploadItems`'s last caller

**Splits to stay under 500 lines:**
- bom.json parsing went into `board-bom-picks.ts` and `bom-json-fields.ts`.
- `evaluate`'s board loading went into `board-inputs.ts`.
- The schematic-notice dispatch moved from `tools/cli/perfboard.ts` to `perfboard-netlist-verb.ts`, so `perfboard.ts` is now 491 lines.
- No touched file exceeds 491 lines.

## `Specs.type`

Deleted (`eb1e60d6`). Once the old type check was gone, nothing read it.
- The field and its parse were removed; the parser now refuses `type` as an unknown spec.
- `type` and its evidence entry were removed from 30 parts files. Every one already states `specs.device` with evidence.
- `to92-by-type` lines and `module` lines are matched by their envelope; the kind was renamed `to92-no-pinout` because "by type" was no longer true.

## Allowance migration: old key to new key

The script is `docs/superpowers/plans/2026-12-27-part-selection-execution/migrations/rekey-bom-json.ts`. It is idempotent and has a `--dry-run` mode. For each old key it finds the one new line holding all of that key's designators, and it refuses when there is none or more than one. Each re-keyed allowance was then passed through `checkAllowance` on its new line.

| Board | Kind | Old key | New key |
| --- | --- | --- | --- |
| h7-seed-stack-audio-in | allowance | `capacitor 110pF C320C111F3G5TA C_Disc_D5.0mm_W2.5mm_P2.50mm` | `capacitor 110pF C_Disc_D5.0mm_W2.5mm_P2.50mm [audio-precision tol<=2% dielectric=C0G]` |
| h7-seed-stack-audio-in | allowance | `capacitor 160pF C326C161FAG5TA C_Disc_D5.0mm_W2.5mm_P2.50mm` | `capacitor 160pF C_Disc_D5.0mm_W2.5mm_P2.50mm [audio-precision tol<=2% dielectric=C0G]` |
| all six stack boards | excluded | `connector ESQ-132-14-G-D PinSocket_2x32_P2.54mm_Vertical` | `connector ESQ-132-14-G-D PinSocket_2x32_P2.54mm_Vertical [envelope:ESQ-132-14-G-D]` |
| all six stack boards | excluded | `connector ESQ-114-14-G-D PinSocket_2x14_P2.54mm_Vertical` | `connector ESQ-114-14-G-D PinSocket_2x14_P2.54mm_Vertical [envelope:ESQ-114-14-G-D]` |
| h7-seed-stack-power | substitution deleted | `ic LM2940CT-12/NOPB TO-220-3_Horizontal_TabDown` | none; its owner decision is G382 in known-gaps |

The same script gave every socket extra a requirement: the DIP-6, DIP-8, DIP-14 and DIP-16 sockets, and the TO-92 socket. The `lines` stay in the old string form until 11c.

## Unit tier (`bun run test`)

4868 tests: 5 fail, 6 skip, the rest pass.
- Three of the failures are the known ones: print-pdf, bench isolation, and the controls round-trip.
- The other two are in `tests/kicad/lead-span-parts.test.ts`: "a part whose span geometry names a different manufacturer is a RECORDED divergence" and "the 0207 divergence is the one on record". **Both already fail at the base commit `a14f8ce4`, before any 11a change**; I captured a baseline run before editing. The error names `parts/resistor-100k-carbon-film-cf14-0207.json: Stackpole Electronics CF14JT100K`, an entry added in Task 10b that is missing from the span divergence table. 11a did not cause them, and they need a fix outside this task.
- One loaded run showed three more failures, each just over the tier's 1 s limit ("a sibling's incidental repair...", "a perfboard board's make check does not run pcb-bom", "records that need the hung boards' z..."). An immediate rerun was back to the five above, so I read them as load flakes.

## Concerns

1. **The extra requirement carries `kind`, which the brief's `{ specs, why }` does not.** Without it, a DIP-8 op-amp entry (kind ic, with the same pins, pitch and row spacing) or a 3-pin header would meet a socket's requirement. `package` is not listed on the sockets because no socket entry states it, and an unstated field would refuse every socket. The TO-92 socket's requirement (accessory, 3 pins, 2.54 mm pitch) is loose; a reviewer may want to tighten it.
2. **Fixed extras (with no requirement) now have their site chosen by select**, and they too record `site` and `selected`. `make bom` refuses an extra without them, naming make select. Every current extra source has a status, so none should fail to qualify, but a Tayda-only or Amazon-only extra would never qualify.
3. **The height check covers lines, not extras.** The stack's DIP sockets are extras, so 11b should decide whether a requirement extra needs a height bound too.
4. **`to92-no-pinout` is in the upright set, although the addendum's list names only `to92`.** It is a TO-92 body, so leaving it out would let a tall TO-92 MOSFET through on a bounded board.
5. **Rendering changes Task 12 may revisit:**
   - A set's Part column now reads `<id>@<site>`.
   - Bulk-note labels carry the board name.
   - The upload table's last column reads "Picked at the other site".
   - A board's shared-part row says `bought with <first line>`.
6. **Unstated stock at the live check is a strike, not a failure.** If Mouser often omits stock, 11c may see many strikes. It reads as "the part is short", not "the supplier refused".
7. **A set member loses its own `liveCheck` on a set select**, so its own BOM.md withholds upload files. The set's files are the order.
8. **Exclusions were re-keyed too, not only allowances.** They had the same old-key problem, and every exclusion was on an old key.
9. **select refuses an allowance or exclusion that names no line**, rather than writing it back. make bom still reports such a key as removed.
10. **The committed BOM.md and upload files on the eight real boards are stale.** One still lists a Substitutions section. Their `make check` refuses on the old-form lines until 11c runs select (addendum item 8).
11. **The overage tie-break key is now `<id>@<site>` for both select and make bom.** This keeps the two consistent, though it differs from the old per-line key.

## Fix round (coordinator's 11b code step): commit `732640e2`

1. **Height check for extras.** Under `bodyHeightMaxMm`, an upright requirement extra must state `parameters["body-height-mm"]` at or below the bound; unstated is a misfit. Upright means the requirement lists `pins` or `rowSpacingMm`. Only a part that holds pins (a DIP or TO-92 socket, a header) is specified by those fields, and such a part stands on the board's face. The decision is made from the requirement, not from the matched entries, so a socket that states no height is refused rather than skipped. Fixed extras (wire, knobs) are not bounded. The check is shared with lines through `heightBoundMisfit` (requirement-fit.ts) and applies in select, in make bom (`compareBom`'s `heightMaxMm` option) and in select's refusal text.
2. **Fallbacks removed.** Each of these now throws, naming the defect:
   - select's missing strike reason
   - a non-object extra in `pickedJson`
   - a sku-less lookup in live-check
   - `extraWhy`'s missing part, plus its `?? source.supplier`, a fifth of the same kind
   
   The nrnd text in selection.ts and report.ts now comes from `disqualification(entry, site, candidates)` in candidates.ts. It returns the source's own status problem, or "nrnd while active parts fit (ids)" computed from the candidates that qualify, and throws when neither applies.
3. **Write order.** select stages bom.json, bom-set.json, BOM.md and the upload files (and any removals) in `tools/bom/staged-fs.ts`, and commits only after runBom/runBomSet have rendered the new picks. In the test, the circuit module's second import refuses, so the live check has passed and only the rendering fails: `fs.writes` and `fs.removes` stay empty. That test was RED against the previous select.ts and is GREEN now.
4. **Tests.**
   - The offline make bom test spies on global `fetch` with a mock that throws, and asserts zero calls. A scratch test confirmed the spy intercepts a real `fetch` call.
   - `tests/bom/select-replan.test.ts` covers:
     - a Mouser stock strike moving the order to Digi-Key, with the Digi-Key upload file written and no Mouser file
     - a strike changing the coupled capacitor pick to the next part that meets the regulator's ESR window, skipping a cheaper part outside it
     - the write-order test
     - the socket height bound
   - The site-move and coupling tests passed on first run, because that behaviour already existed; they add coverage only.
   - The height test was RED before the change.
5. **Nits.** select's output drops runBom's "wrote" lines, so each written file is printed once. The verb's error path uses `safeErrorMessage`.

**Checks:**
- Typecheck clean.
- `bun test tests/bom tests/suppliers tests/cli`: 755 pass, 2 fail. Both failures are `board-requirements.test.ts` review records for h7-seed-stack-power and h7-seed-stack-io. They come from the concurrent 11b commits `63ff7cdd` and `fd9a8d6c`, whose reviewer recorded that those two boards need changes, not from this fix.
- Unit tier: the 3 known failures, the same 2 review records, and load-timing failures (a run took 116 s). Each timing failure sat just over the 1 s limit and passed when run alone or on rerun; that includes the control-byte scan.
- Both freeze guards exited 0.

**New concern, for 11b:** the reviewer's finding in `fd9a8d6c` is a defect in my `UPRIGHT_KINDS` rule (needs.ts). It decides by physical kind, so a laid-down footprint (TO-220 `Horizontal_TabDown`, `C_Disc_LaidDown`) is treated as upright and compared against a standing height. The rule needs to read the footprint's orientation, or a laid height, before power and io can pass review. I did not change it in this round because it was not in the brief.

## Fix round: laid-down footprints (commit `6fa994a9`)

Per the controller's ruling, a laid-down footprint is not an upright body.

**What changed:**
- The physical kinds did not carry orientation, so `disc-capacitor` and `to220` now have `mounting: "upright" | "laid-down"`. It is set in `tools/bom/footprints.ts`, where those names are already parsed, by turning the existing regex alternatives into capture groups rather than adding a separate string match:
  - TO-220: `Vertical` is upright, and `Horizontal_TabDown` / `Horizontal_TabUp` are laid down.
  - C_Disc: no variant is upright, and `_LaidDown` is laid down. Any other variant refuses rather than being guessed; `_LaidDown` is the only variant in the repo today.
- `needs.ts`'s `isUpright` reads `mounting` for those two kinds and the kind set for the rest.

**Tests:** these go through the real footprint names in `tests/bom/required-needs.test.ts`.
- The power board's U2 (`Package_TO_SOT_THT:TO-220-3_Horizontal_TabDown`) and the io board's C87 (`h7_seed_stack:C_Disc_D12.0mm_W4.5mm_P7.50mm_LaidDown`) are not height-checked. This test was RED before the change.
- An upright `TO-220-3_Vertical` and `C_Disc_D5.0mm_W2.5mm_P2.50mm` still are.
- `footprints.test.ts` covers the parse, including the refusal of an unknown disc variant.
- Existing physical literals in the tests now carry `mounting`.

**Results:**
- `bun test tests/bom tests/suppliers tests/cli`: 757 pass, 2 fail. The two failures are the power and io review records, left for the reviewer to re-record as instructed. No `boards/*/requirements-review.json` was touched.
- Typecheck is clean.
- Both freeze guards exited 0.
