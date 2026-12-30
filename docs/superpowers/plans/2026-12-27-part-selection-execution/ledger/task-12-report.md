Task 12 report: BOM.md says what was chosen and why. Commit 223b85fa (pushed). Step 4 (regenerating real boards) skipped per ruling.

TDD evidence
- Honest note: the sections and the signature change went in before the new test file, because every existing render call had to take the new required inputs. The new tests (tests/bom/render-selection.test.ts) were then written, and shown able to fail by mutation.
- RED (mutation): renaming the headings "## Search note" and "## Flags" in render-selection.ts made 3 of 9 tests fail (Search note, Flags, set sections). Restored: 9 pass.
- RED (existing tests): after the code change, 5 then 4 existing assertions failed on the new Requirement column, the bulk note and the upload note; each updated to the new text.
- GREEN: bun test tests/bom tests/suppliers tests/cli: 768 pass, 0 fail. bun run typecheck clean. Both freeze guards exit 0.

Files changed
- new: tools/bom/render-selection.ts, tests/bom/render-selection.test.ts
- tools/bom: render.ts, render-set.ts, run.ts, run-set.ts, order-notes.ts (offlineSitePlan split out of cheaperNote), needs.ts (isUpright exported), ordering.ts (sortLines generic), bulk-text.ts, upload.ts
- tests: render.test.ts, allowance.test.ts, report.test.ts, upload.test.ts (expectations and helpers)

Decisions
- Real names: bulk-buy note and upload "Picked at the other site" column no longer show id@site; they show the catalog id and the site. A later row of a shared part reads "bought with R1 (this line needs 3 of 4)".
- Height column: "; height <= N mm" on a bounded line; "; height bound not applied (laid down)" on any non-upright line when the board declares a bound (axial parts lie flat, so they say it too).
- Primary site is read off the recorded picks (most lines, ties by name); away-line reasons and the split saving come from the offline search with nothing struck (same as the cheaper-parts note). Saving is shown per currency as one-site, split, saving; not computed gives the reason.
- Nrnd flag text asserts "chosen only because no active part fits the line", which the candidate rule guarantees.

Rendered example BOM.md (from the fixture; prices and conditions invented)
# staged-board bill of materials

invented conditions

## On the board

| Designators | Needs | Requirement | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C2 | .1uF, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | audio-precision tol<=1%; height bound not applied (laid down) | 1 | 1 | c_100n_laid description | Invented Maker C_100N_LAID-MPN | [Mouser (standard)](https://mouser.example/part) (checked 2026-12-01) | 0.10 USD | 0.10 USD |
| C1 | .1uF, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | audio-precision tol<=1%; height <= 11 mm | 1 | 1 | c_100n_upright description | Invented Maker C_100N_UPRIGHT-MPN | [Mouser (standard)](https://mouser.example/part) (checked 2026-12-01) | 0.10 USD | 0.10 USD |
| R1 | 1K, 0207 axial, 10.16 mm leads, min 0.25 W | audio-precision tol<=1%; height bound not applied (laid down) | 1 | 1 | r_1k_mouser description | Invented Maker R_1K_MOUSER-MPN | [Mouser (standard)](https://mouser.example/part) (checked 2026-12-01) | 1.00 USD | 1.00 USD |
| R2 | 2K, 0207 axial, 10.16 mm leads, min 0.25 W | audio-precision tol<=1%; height bound not applied (laid down) | 1 | 1 | r_2k_digikey description | Invented Maker R_2K_DIGIKEY-MPN | [Digi-Key (standard)](https://digi-key.example/part) (checked 2026-12-01) | 0.50 USD | 0.50 USD |

## Totals

| Supplier | Currency | Total |
| --- | --- | --- |
| Digi-Key | USD | 0.50 |
| Mouser | USD | 1.20 |

## Order site

Primary site: Mouser.

Lines sent to the other site:

| Line | Part | Site | Why |
| --- | --- | --- | --- |
| R2 | r_2k_digikey | Digi-Key | no qualifying part at Mouser |

Split-order saving (the same search with every line free to go to either site):

| Currency | One-site order | Split order | Saving |
| --- | --- | --- | --- |
| USD | 1.70 USD | 0.80 USD | 0.90 USD |

## Search note

No single line change and no consolidation lowers this order's cost. This is not a claim that it is the cheapest possible order among the catalog's candidates.

## Live check

last live check: 2026-12-21 (Digi-Key, Mouser)

## Flags

| Flag | Line | Part | Site | Why |
| --- | --- | --- | --- | --- |
| pin | R1 | r_1k_mouser | Mouser | matched to the unit that passed the bench listen |
| nrnd | C2 | c_100n_laid | Mouser | not recommended for new designs; chosen only because no active part fits the line |

## Operating conditions

Ambient range: -10 to 45 C.

invented fixture: a closed pedal enclosure, no airflow

## Upload files

Each file is the whole order at that supplier, at the buy quantities above. Neither site reads a fixed header: check the column mapping on the upload screen before you submit. A customer reference longer than 48 characters is cut and ends "... see BOM.md": the full designator list for every line is in this file.

| Supplier | File | Items | Order total | Picked at the other site |
| --- | --- | --- | --- | --- |
| Digi-Key | digikey-upload.csv | 1 | 0.50 USD | staged-board: C2 (c_100n_laid at Mouser)<br>staged-board: C1 (c_100n_upright at Mouser)<br>staged-board: R1 (r_1k_mouser at Mouser) |
| Mouser | mouser-upload.csv | 3 | 1.20 USD | staged-board: R2 (r_2k_digikey at Digi-Key) |


Fix section (review: Needs fixes), commit below

Changes, each with a test in tests/bom/render-selection.test.ts
1. nrnd flag says only "not recommended for new designs (NRND)", plus "; an active part now qualifies (run make select)" when the offline selection holds an active candidate for that line. A pinned nrnd part gets its pin row and its nrnd row (tested, with and without an active alternative).
2. Away-line reason from the actual pick: "pinned: <why>"; "no qualifying part at <site>"; "<other site> was cheaper for this order" (the line is re-priced at each primary-site candidate with assignmentCost and every alternative costs more, in a single-currency order); otherwise "a qualifying part at <site> is in the catalog; make select would reconsider it". One test per branch.
3. Height note: "(laid down)" only when physical carries mounting "laid-down"; "(axial, lies flat)" for axial parts; "height bound does not apply to this part" for every other non-upright kind (tested with a test loop and a module).
4. Primary site, away lines and the This order column come from the recorded picks (assignmentCost via pickedOrder); only the every-line-free column comes from the offline search. The section says which is which.
5. BuyItem and BulkDecision carry catalogId (set by plan-cost, summed through set.ts); the id@site stripping in bulk-text.ts and upload.ts is gone. A currency that one side does not buy in shows "nothing bought" and the saving "not comparable", rather than a defaulted zero; costByCurrency no longer uses ?? 0. escapeCell is reused from render.ts. The upload note's last column is now "Not in this file", each cell "<line> (<id>, picked at <site>)".

Verification: bun test tests/bom tests/suppliers tests/cli: 774 pass, 0 fail; typecheck clean; both freeze guards exit 0.

Rendered example after the fixes (the sections that changed; fixture prices invented)

## Order site

Primary site: Mouser, the site most of this order's recorded picks are at.

Lines of this order bought at the other site:

| Line | Part | Site | Why |
| --- | --- | --- | --- |
| R2 | r_2k_digikey | Digi-Key | no qualifying part at Mouser |

This order is priced from the recorded picks. The other column is the offline search run with every line free to go to either site:

| Currency | This order | If every line could go to either site | Saving |
| --- | --- | --- | --- |
| USD | 1.70 USD | 0.80 USD | 0.90 USD |

## Search note
## Flags

| Flag | Line | Part | Site | Why |
| --- | --- | --- | --- | --- |
| pin | R1 | r_1k_mouser | Mouser | matched to the unit that passed the bench listen |
| nrnd | C2 | c_100n_laid | Mouser | not recommended for new designs (NRND) |

## Operating conditions
## Upload files

Each file is the whole order at that supplier, at the buy quantities above. Neither site reads a fixed header: check the column mapping on the upload screen before you submit. A customer reference longer than 48 characters is cut and ends "... see BOM.md": the full designator list for every line is 

| Supplier | File | Items | Order total | Not in this file |
| --- | --- | --- | --- | --- |
| Digi-Key | digikey-upload.csv | 1 | 0.50 USD | staged-board: C2 (c_100n_laid, picked at Mouser)<br>staged-board: C1 (c_100n_upright, picked at Mouser)<br>staged-board: R1 (r_1k_mouser, picked at Mouser) |
| Mouser | mouser-upload.csv | 3 | 1.20 USD | staged-board: R2 (r_2k_digikey, picked at Digi-Key) |
END
