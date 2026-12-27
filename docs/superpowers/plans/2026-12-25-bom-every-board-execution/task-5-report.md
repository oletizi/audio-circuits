Task 5 report: Digi-Key and Mouser upload files

Status: DONE_WITH_CONCERNS. Commit c7a8fc87, pushed to feature/digital-pedal-platform.

History: a first pass stopped with NEEDS_CONTEXT, because neither supplier documents a fixed upload header. The
controller ruled that the criterion is "a file the supplier's upload accepts and reads correctly". With column mapping
on upload, that is a plain CSV with one unambiguous column per field. This report covers the work done under that
ruling.

Documentation used for each format (all read 2026-12-25)

- Digi-Key, myLists (which replaced BOM Manager):
  - https://www.digikey.com/en/resources/bom-manager answered HTTP 404.
  - https://www.digikey.com/en/help-support/place-an-order/request-quote-online says only that you can "upload a
    parts list directly from the My Lists page, map the columns". It names no columns.
  - Field meanings come from Digi-Key's FastAdd guide, a Digi-Key staff post of 2025-10-17:
    https://forum.digikey.com/t/digikey-fastadd-bulk-add-parts-into-a-digikey-cart-via-third-party-tooling-and-urls/61356/1
    It defines part number, quantity and Customer Reference ("often used for ... PCB reference designators"). It covers
    a cart URL, not a file.
- Mouser, BOM Tool: https://www.mouser.com/create-bom/ and the .ca, .in and eu mirrors timed out. A direct curl got
  Mouser's automation block page. Search summaries of those pages say: XLS/XLSX/CSV under 4 MB, one part number and
  one quantity per line, Mouser or manufacturer part number, columns mapped after upload.
- Header names (THE DEVIATION from the brief's "header text from each supplier's documentation", per controller
  ruling): the Digi-Key names "Digi-Key Part Number", "Manufacturer Part Number", "Quantity 1" and "Customer Reference"
  are the mapper choices that third parties report reading off the upload screen
  (https://github.com/gchen19/SilkRein/pull/672, https://github.com/noahdgrant/netsmith/issues/1498). The Mouser names
  are the matching plain names: "Mouser Part Number", "Manufacturer Part Number", "Quantity", "Customer Reference".
  upload.ts's module comment states all of this and makes no claim that either site documents these headers.

What I built

- tools/bom/upload.ts:
  - `UPLOAD_FORMATS`: Digi-Key -> digikey-upload.csv and Mouser -> mouser-upload.csv. The supplier spellings match
    parts/*.json exactly.
  - `uploadFiles(items, plan)` returns file name -> CSV, written only for a supplier that carries at least one item.
    Each row is sku, mpn, the plan's quantity for that source, and a customer reference (the item's label).
  - `boardUploadItems(boardName, items)` prefixes a board's labels with the board name. A set's labels already name
    each board (set.ts).
  - `renderUploadNote(items, plan)` writes BOM.md's "Upload files" section. Per supplier it gives the file, the item
    count, the order total and the items not carried there. For a supplier with no source the row reads "none: no item
    has a <supplier> source". The section opens by telling the reader to check the column mapping on the upload screen.
  - Refusals: a source with no sku (names the entry, its file and the source URL), and two sources at one supplier.
  - `csvField` quotes per RFC 4180.
- tools/bom/artifacts.ts: `writeArtifacts` writes BOM.md and the upload files, and removes a known upload file the
  order no longer produces. `staleArtifacts` reports a missing or out-of-date BOM.md or upload file, and a leftover
  upload file that should not exist.
- tools/bom/run.ts:
  - `evaluate` computes `uploads`.
  - `runBom` writes through `writeArtifacts` and prints a "wrote" line per file.
  - `checkBoardBom` uses `staleArtifacts`.
  - `BomFs` gains `remove`.
  - `bomMarkdownPath` was deleted (no longer used; supersede means delete).
- tools/bom/run-set.ts: a shared `evaluateSet`. `runBomSet` writes BOM.md and the upload files. New `checkBomSet`.
- tools/bom/render.ts and render-set.ts append the Upload files section.
- tools/cli/perfboard-bom-verb.ts: `bom --check` runs the set check in a set directory. On a board it refuses and
  names make check, because the board's make check already covers its BOM. Unknown flags are still refused.
- make/bom-set.mk: new `check` target (`bom --check -C dir`). Help and comment wording updated in make/board.mk and
  tools/cli/perfboard.ts (no line count change; perfboard.ts stays at 496).
- Regenerated and committed: boards/pt2399-core and boards/transistor-preamp-staged, each with a BOM.md and both
  upload files. Each file's order total equals that supplier's row in the existing Totals table. `checkBoardBom` is
  ok on both. pt2399-core's `make bom` exits 1 because of its 12 unchosen lines, which predate this task.

TDD evidence

- RED: `bun test ./tests/bom/upload.test.ts` failed with "Cannot find module '../../tools/bom/upload.ts'" (0 pass, 1
  fail).
- RED: `bun test ./tests/bom/bom-set-mk.test.ts ./tests/cli/perfboard-bom-verb.test.ts` gave 7 pass, 3 fail (the mk
  check target, the set `bom --check`, and the board `bom --check` refusal).
- GREEN: upload.test.ts 9 pass, 0 fail. `bun test ./tests/bom ./tests/cli/perfboard-bom-verb.test.ts` 313 pass,
  0 fail.
- The tests in upload.test.ts are the five named in the brief, plus three more:
  - named: plan quantity per supplier, including a minimum-break 10; Mouser-only item absent from the Digi-Key file and
    named in BOM.md; no sku refuses; customer reference names boards and designators, for a board and a set; check
    reports a stale upload file, including missing, leftover and removal by make bom;
  - added: a supplier with no source writes no file and BOM.md says so; two sources at one supplier refuse; CSV quoting
    (comma, quote, newline); the set check catches a stale BOM.md and a stale upload file.
- Existing expectations updated: the fixture resistor now has a Mouser `sku`, so a complete board or set also writes
  mouser-upload.csv (run.test.ts, run-set.test.ts, the CLI verb test). bom-set-mk.test.ts now asserts that `check`
  exists and runs `bom --check`.
- `bun run typecheck`: clean.
- Unit tier, `bun run test`: 4638 pass, 6 skip, 3 fail (baseline 4627/6/3 plus 11 new tests). The failures are the
  three known ones: the print-pdf converter, bench isolation, and the h7-seed-stack-controls round trip.
- Both freeze guards exited 0.

Files changed

tools/bom/upload.ts (new), tools/bom/artifacts.ts (new), tools/bom/run.ts, tools/bom/run-set.ts, tools/bom/render.ts,
tools/bom/render-set.ts, tools/cli/perfboard-bom-verb.ts, tools/cli/perfboard.ts, make/bom-set.mk, make/board.mk,
tests/bom/upload.test.ts (new), tests/bom/run-fixture.ts, tests/bom/run-set.test.ts, tests/bom/run.test.ts,
tests/bom/bom-set-mk.test.ts, tests/cli/perfboard-bom-verb.test.ts, and boards/{pt2399-core,
transistor-preamp-staged}/{BOM.md, digikey-upload.csv, mouser-upload.csv}.

Concerns

1. No file has been uploaded to either site. The header names are third-party reports, and Mouser's help could not be
   read from here. Only a person uploading one file to each site settles Review Focus 4.
2. Customer reference length: forum posts say about 48 characters print on Digi-Key's label. Many references are
   longer (set references like "board-a: R1, R2; board-b: R1", and extras whose label is their bom.json `why`).
   Nothing truncates them, because a cut would drop designators silently. Whether Digi-Key or Mouser reject or
   truncate long values is unmeasured.
3. Each file is the whole order as if bought only at that supplier, so an item carried by both sites appears in both
   files. That is the ruling (the owner orders from one site or splits). The not-carried column is what tells him what
   a single-site order lacks.
4. An entry with no `mpn` writes an empty Manufacturer Part Number cell. Its sku still identifies the part. No current
   entry with a Digi-Key or Mouser source lacks an mpn.
5. No repository-wide `make check` walks set directories. A set's check runs only via `make -C <set> check`. No
   bom-set.json exists yet; Task 6 creates the first.
6. `bom --check` on a board refuses rather than running the board's BOM check, to avoid a second way to check one thing.
   The controller may prefer it to run `checkBoardBom`.

Fix round 1 (commit 58fcf7fe, on top of c7a8fc87, pushed)

I1, per controller ruling: upload files only for a complete list.

- tools/bom/upload.ts adds:
  - `UploadGate`, `COMPLETE`;
  - `boardUploadGate(report)`, which is complete exactly when `isComplete` is. Otherwise its reason gives the counts
    of unchosen, removed, unmet and unknown lines;
  - `setUploadGate(incompleteMembers)`;
  - `gatedUploadFiles`, which writes no files while the gate is shut;
  - `withheldOutput`, the `make bom` line.
- `renderUploadNote` takes the gate. While it is shut, the section says "Withheld until <the list is complete | every
  member is complete>: <why>." in place of the supplier table.
- run.ts and run-set.ts compute the gate, pass it to the renderers, and print the withheld line.
  `writeArtifacts` already removes upload files a fresh rendering does not produce, so `make bom` deletes old ones.
  `staleArtifacts` reports a leftover one as "should not exist - a fresh rendering writes no such file (see BOM.md's
  Upload files section)".
- `renderBomMarkdown`'s input gains a required `uploadGate`. The 21 calls in tests/bom/render.test.ts pass `COMPLETE`.
- Regenerated: pt2399-core (12 unchosen lines). Its digikey-upload.csv and mouser-upload.csv are deleted, and its
  BOM.md says "Withheld until the list is complete: 12 line(s) with no part chosen." transistor-preamp-staged is
  complete and unchanged. `checkBoardBom` is ok on both.

I2: new test "each file carries its own supplier's quantity when the two sources' breaks differ". One entry has Digi-Key
breaks [1 @ 0.10] and Mouser breaks [10 @ 0.05], with need 1. The plan gives Digi-Key 2 and Mouser 10, and the test
asserts the Digi-Key row reads 2 and the Mouser row 10. The test pins existing behaviour, so it passed against the
existing code once it compiled. It would fail if both suppliers used `plan.buy(id, 0)`.

New tests for I1:
- "an incomplete board writes no upload file, removes old ones, and says why; a complete one writes them". It covers
  removal, the output line, the BOM.md line, `check` reporting a leftover file, and the files appearing once complete.
- "a set with an incomplete member writes no upload file and names the member".

Commands and output:
- RED: `bun test ./tests/bom/upload.test.ts` gave 0 pass, 1 fail, because the module did not export `COMPLETE`. That
  failure was a compile error, not a behaviour failure: the new gate tests were not observed failing on behaviour
  before the gate existed.
- GREEN: `bun test ./tests/bom ./tests/cli/perfboard-bom-verb.test.ts` gave 316 pass, 0 fail.
- `bun run typecheck`: clean.
- `bun run test`: 4641 pass, 6 skip, 3 fail. The failures are the known print-pdf, bench-isolation and controls
  round-trip tests.
- Both freeze guards exited 0.

Files: tools/bom/upload.ts (260 lines), artifacts.ts, render.ts, render-set.ts, run.ts, run-set.ts,
tests/bom/upload.test.ts, tests/bom/render.test.ts, boards/pt2399-core/BOM.md, and deleted
boards/pt2399-core/{digikey,mouser}-upload.csv.
