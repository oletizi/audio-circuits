Task 5 review: Digi-Key and Mouser upload files (30237b83..c7a8fc87)

Spec compliance: ✅ (with one gap in what BOM.md claims, Important 1)

Against the brief as amended by the controller rulings:
- `uploadFiles(items, plan)` returns file name -> CSV for `digikey-upload.csv` / `mouser-upload.csv`, written beside BOM.md, only for a supplier with at least one source (upload.ts:325-336). Matches.
- Headers are the ruled names; upload.ts:199-229 states the provenance with URLs and read dates, and says plainly that neither supplier documents these headers. BOM.md tells the reader to check the mapping (upload.ts:380-381). Matches the ruling.
- Quantity is `plan.buy(item.id, index)` where `index` is that supplier's source position (upload.ts:301-302), so the quantity is that source's suggestion. The SKU comes from the same source (upload.ts:307-317), never the other site's. Correct.
- Refusals: no sku (names entry, file and the source URL) and two sources at one supplier. Both present and tested.
- BOM.md "Upload files" section gives the file, item count, order total and the items not carried, or "none: no item has a <supplier> source". Matches.
- CSV quoting is RFC 4180 (comma, quote, CR, LF -> quoted, quotes doubled). Correct.
- Board `check` (`checkBoardBom` via `staleArtifacts`) and set `check` (make/bom-set.mk `check` -> `bom --check` -> `checkBomSet`) report a missing, out-of-date or leftover upload file, and `make bom` removes a leftover one. Matches.
- pt2399-core and transistor-preamp-staged were regenerated and committed with both files.

Focused checks I ran outside the diff (read-only):
- A script over all 35 `parts/*.json`: no entry has two Digi-Key or two Mouser sources, none of those sources lacks a `sku`, and none lacks an `mpn`. So neither refusal and no empty MPN cell fires on today's catalog. (`SourceUse` includes "bulk" alongside "standard", so two sources at one supplier is a shape the catalog can hold, which is why that refusal matters.)
- `git ls-files`: only pt2399-core and transistor-preamp-staged have a bom.json, so no other board's `make check` started refusing because of this change.
- boards/pt2399-core/BOM.md: 12 lines read "not chosen" (see Important 1).

Important

1. boards/pt2399-core/BOM.md:50 and tools/bom/upload.ts:380. The section says "Each file is the whole order at that supplier", but the files are built from `buyItems`, which leaves out unchosen lines (bulk.ts:78-80). pt2399-core has 12 unchosen lines, and its committed digikey-upload.csv / mouser-upload.csv each hold 2 items. Nothing in the upload section, the "Not carried there" column or the files says they are incomplete. Someone who uploads that file gets a 2-line order for a board that needs 14+ parts. That is Review Focus 1 (a line silently missing from the order) showing up in the artifact most likely to be acted on without reading the rest of BOM.md. Fix: when any line is unchosen or unknown, have the upload section say so per file (for example "incomplete: N lines not chosen, see Not chosen"), or don't write upload files for an incomplete list and say why in BOM.md. Add a test for each. Either way, the "whole order" sentence must not render when it is false.

2. tests/bom/upload.test.ts:456-473. No test can tell one supplier's per-source quantity from another's. In the first test, item "a" gets 4 at both Digi-Key (source 0) and Mouser (source 1). Mouser-only items sit at index 0. So an implementation that called `plan.buy(item.id, 0)` for every supplier would pass every unit test. The committed files would not catch it either: `check` compares against a fresh rendering made by the same code. The committed transistor-preamp-staged files do show the case (R11/R12: 2 at Digi-Key, 100 at Mouser), but no test asserts it. This is the core of Review Focus 4 (a quantity below a minimum break, or the wrong source's quantity). Fix: add a test where one item has different first breaks, or a bulk buy taken, at the two suppliers, and assert each file's quantity equals `plan.buy(id, thatSourceIndex)`, with the two quantities different.

Minor

3. tools/bom/upload.ts:331, `line.item.entry.mpn ?? ""`. `mpn` is optional in the catalog (catalog.ts:119), so the empty cell is not inventing a value. The SKU still identifies the part, and no current Digi-Key or Mouser entry lacks an mpn. But it is an unannounced default that the constraints frown on, and it has no comment or test. Either refuse, or keep it and say beside the code why an empty MPN cell is a true statement and not a hidden gap (the SKU is the order key; the mpn column is advisory), with a test. I don't count this as a forbidden fallback, because the fact is absent from the source, not hidden.

4. Set staleness is caught only by `make -C <set> check`. No repository-wide `make check` or CI walks set directories (report concern 5). That follows the ruling, which asked only for the target, and no bom-set.json exists yet. But Review Focus 5 is not covered for sets until something runs it. Task 6, which creates the first set, should wire it in or record the decision not to.

5. tools/bom/run.ts:1101-1102 and render.ts:824-825; run-set.ts:925-929 and render-set.ts:104. `buyItems`/`sumSetParts` + `planBuys` are computed twice per evaluation, once inside the renderer and once for the uploads. They are deterministic, so the results agree, but there are two places to keep in step. Consider computing items and the plan once and passing both to the renderer and to `uploadFiles`.

6. tools/bom/render.ts module comment ("Rendering never dies on a part that cannot (yet) be bought"). `renderUploadNote` can now throw (two sources at one supplier), and `evaluate` throws on a missing sku, so `make bom` writes no BOM.md for such a board. Refusing is the right behaviour, but the comment should say this exception exists.

7. tools/cli/perfboard-bom-verb.ts:1440. A failed `setCheck` returns `output: ""`, and `reported` logs that as one blank line. Harmless, but untidy.

8. tools/cli/perfboard-bom-verb.ts:1456. The unknown-flag message reads "It takes only --check (in a set's directory); run it from the board's directory." The two halves point at different directories. Suggest: "It takes only --check, which checks a set; run it from the board's or the set's directory."

⚠️ Cannot verify from the diff
- Whether Digi-Key's mapper and Mouser's BOM Tool accept these headers, and whether they reject or truncate long Customer Reference values (extras use their bom.json `why`, which runs well past the reported ~48-character label). Only a real upload to each site settles this (report concerns 1-2).
- That `planBuys` never suggests a quantity below a source's first break across every path (bulk dropped, overage cap). The unit test pins the minimum-10 case. I did not audit quantity.ts.

Tests: none of the new tests looked vacuous apart from the quantity gap in Important 2. The stale/missing/leftover checks assert the specific messages, and the `applies && ...` form fails loudly if `applies` is false.

Verdict: Changes requested (Important 1 and 2).
