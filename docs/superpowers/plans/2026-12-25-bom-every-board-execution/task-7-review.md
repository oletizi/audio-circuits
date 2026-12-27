Task 7 review: the h7 Seed stack's choices, allowances, lead-span records (20cb22df..edafcef6)

Task-scoped gate. Read-only: nothing in the tree, index, HEAD or branches was changed. The only commands that
ran were reads, `bun test tests/kicad/lead-span-parts.test.ts`, a `loadCatalog('parts')` parse, the committed
measuring script under KiCad's Python (it only prints), and two scratch pcbnew probes kept in the session
scratchpad.

Input note: the brief path given, `task-7-brief.md`, does not exist in the sdd directory. I judged against
`task-7-research-brief.md`, `constraints.md`, the controller rulings in the dispatch, and the integration report.

## Spec compliance: ✅

- Lines chosen: power 12/12, seed 1/1, bypass 6/6, audio-out 14 plus the held 100R line (R35, R43), audio-in 16
  plus the open 47nF line (C10, C15), io 26 plus the held 10R line (R127). Checked by reading all six bom.json files
  and counting `| not chosen |` rows in each committed BOM.md: power 0, seed 0, bypass 0, audio-in 1 (C10, C15),
  audio-out 1 (R35, R43). io's BOM.md is still 8793e932's (27 rows unchosen) because io refuses on R127's bound.
  That is disclosed and the held ruling causes it.
- Exclusions: both ESQ bus-header lines stay in `excluded` on all six boards, with the owner's words verbatim. They
  are not in `lines`.
- Sockets: DIP-8 under power U3, io U17, audio-in U4/U5 (qty 2) and audio-out U6/U7 (qty 2); DIP-14 under io U18;
  DIP-6 under io U19. The seed board's 1x20 strip (801-43-020-10-012000) is chosen. Power's four 5001 test loops
  are chosen.
- Upload files exist only for power (both), seed (Mouser only, disclosed) and bypass (both). audio-in, audio-out
  and io have none, and no stale ones are left over in their directories.

## What I sampled

- Capacitors, all 9 new entries field by field against `tools/bom/fit.ts`: K102, C315, C320, C326, K221, S472,
  FG16, UPJ 100uF, UES 10uF. The 100nF/10uF/22uF entries that were reused were not re-read.
- Active parts, all 13: 1N4148-TAP, 1N5819RLG, BAT43-TAP, 1N5242B, H11L1M, LM2940CT-12/NOPB, R-78E3.3-0.5,
  SN74HC125N, LP0701N3-G, TN0702N3-G, MCP6002-I/P, TLC2272ACP, G6K-2P-Y-DC3.
- Sockets: the three TE 1-2199298 entries and the Mill-Max 801-43 strip. Also the three pin headers, the test loop
  and both trimmers.
- Resistors: MFR-25 10K and 2K49 (new), the 100k/15k/1k refresh diffs, ZOR-25 0R, and both VR25 parts (10M, 22M).
  The other 17 new MFR-25 files were not read. They are templated, and the lead-span test asserts their family.
- Allowances: read the script in full and re-ran it on the default board. All six rows reproduce exactly: C11 1.666,
  C16 0.219 to TP17, C12 1.715, C17 1.315 to R12, and C10/C15 0.255 courtyard with bodies TOUCH. The measured file's
  sha256 (4d0d7c38...) matches the kicad-pcb row in LAYOUT-APPROVAL.md.
- Lead-span: the full diff of tests/kicad/lead-span-parts.test.ts. The test passes (3 pass, 83 expects).
  lib/kicad/lead-span.ts is unchanged.
- Upload files: all five, line by line, against the price breaks in the catalog and tools/bom/quantity.ts +
  bulk.ts. The bypass BOM.md "Bulk buys" section was read too.

## Findings

### Critical

None.

### Important

1. **LM2940CT-12/NOPB showed 0 stock at BOTH suppliers on 2026-12-25, it is on a COMPLETE board's upload files, and
   the integration report does not say so.** parts/ic-lm2940ct-12-nopb-to220.json, `why` and the mpn evidence
   ("Stock 0 at the time"). boards/h7-seed-stack-power/digikey-upload.csv:7 and mouser-upload.csv:7 order 2 of it.
   The power board is the one the report calls "exit 0, complete", and research report A's table lists only its
   prices. Section 8 of task-7-report.md names five concerns and this is not one of them. The owner orders from
   these files, so the order backorders or fails on the board's regulator. Nothing in the tree needs to change. The
   controller must relay it to the owner with the other open items. Of lesser weight, also not in the concerns:
   S472M47Z5UP63K7R is 0 stock at Mouser (io, no upload file yet), and UPJ1V220MDD has no Digi-Key source
   (audio-out; research report C says so).

### Minor

1. **Committed `why` text states a misfit that no longer happens.** It is a stale cause, not a stale count.
   - parts/ceramic-100pf-100v-c0g-radial-2.54mm-c315.json:52 says "tools/bom/fit.ts reports leadSpacingMm 2.5
     needed / 2.54 found". Since 20cb22df's 0.05 mm tolerance it does not, and the report itself says C315 "fits".
   - The c320 and c326 files (line 52) say fit.ts "reports diameterMm and leadSpacingMm misfits". The spacing
     misfit is gone, and the diameter misfit is now covered by the audio-in allowance.
   - Fix: reword the three `why` fields to the current state.
2. **The VR25 series is described two ways.** resistor-10m-metal-glaze-0207-vr25 (id and why) calls VR25 "metal
   glaze". resistor-22m-metal-film-vr25-0207 calls the same series "metal film". The id word order also differs
   (`-0207-vr25` against `-vr25-0207`). The specs are unaffected. Pick one name for the series.
3. **The measuring script tests touch and overlap with exact float equality** (`gaps[0][0] == 0.0`,
   `body_gaps[0][0] == 0.0`, measure-body-clearance.py near the end of `main`). It has no minimum-clearance
   threshold, so any positive gap, however small, prints "clear" and exits 0. FG16 happened to compute exactly
   0.0 because its axis is axis-aligned. A touch with float noise would pass. The allowance rule asks for a
   measured clearance and does not set a floor, so this is not a rule breach. A small epsilon would make "TOUCH"
   robust.
4. **No check re-runs the measurement, and the `why` names the file by path, not by sha256.** If runs/8/final
   changed, the allowance prose would go stale silently. The script is committed as the ruling required. The
   layout-approval sha currently pins the same file, which mitigates this.
5. **lib/kicad/lead-span.ts:81-89 (the MBB0207 comment) still says the 0207 parts are "nine files" of Yageo
   MFR-25.** There are now three series, recorded in the test's DIVERGENT. The report discloses this.
6. **`stock` policy is uneven on expensive ceramics.** The brief says ceramics are `stock: true`. The S472 disc
   ($0.54, one per board) is `false`, while the KEMET C315/C320/C326 ($1.21 to $2.12) are `true`. The 0.15 USD cap
   makes the outcome identical, so the only effect is consistency.
7. **The Mill-Max strip's package/rows/pitch evidence comes from a Digi-Key "digikey-va" (Value-Add) listing** that
   is 0 stock and not a recorded source (socket-strip-1x20-mill-max-801-43-020.json). The facts are trivially true
   of the order code (801-43-020 = 20-position single row), so this does not affect the fit.
8. **ZOR-25's recorded diameter is the 2.3 nominal; its worst case is 2.6.** The resistor fit does not compare
   diameter, so this is harmless on an axial footprint. Disclosed as concern 3.

## Judgement on the allowances (question 3)

The script measures what each `why` claims:
- The body is the datasheet length x thickness rectangle, centred between the two pads on the pad axis.
- Its gap is taken to every other footprint's courtyard, read with pcbnew `GetCourtyard` on the footprint's own
  side, and to the other widened bodies.
- It runs on the file the `why` names, and that file is the sha-bound approved layout.

Every recorded figure is what the script prints.

**0.219 mm is not an artefact in any way that matters.**
- TP17 is `TestPoint_THTPad_D2.0mm_Drill1.0mm`, and its courtyard is a 1.5 mm circle. pcbnew hands it back as a
  39-vertex polygon inscribed at radius 1.4950 to 1.4976 mm.
- So the polygon is about 0.002 mm generous. The gap to the nominal circle is 17.417 - (15.7 + 1.5) = 0.217 mm,
  and the polygon gives 0.2194.
- The larger real-world variable is hand placement. C320's leads are 2.54 +-0.78 mm into 2.50 mm holes, so the
  body can sit a few tenths off-centre, which is the same order as the margin.
- But the neighbour is a bare plated pad with nothing above the board. The 0.219 mm is courtyard to body, not body
  to body, so the worst outcome is a cramped probe point, not a collision.
- The C10/C15 refusal is sound: pads 3.5 mm apart against a 3.5 mm thick body.

## Judgement on lead-span (question 4)

- **Unrecorded maker still fails by name.** A 0207 part from an unrecorded maker, or a fourth series from a known
  maker, fails test 2 by file name: `divergenceFor` keys on exact manufacturer plus mpn prefix. It also fails test 3
  by file name, because every 0207 part must match a record.
- **Orphan direction tightened.** The check now requires that a record matches a part in parts/, not just its
  package.
- **No lead length invented.** No `leadLengthMm` was added anywhere. The ZOR "52.4mm tape" is the tape-pack width
  from the catalog entry, not a lead length. The absence of `leadlength` is now asserted across every 0207 part file
  rather than one. The 28 mm ceiling basis is untouched, and the test says the ceiling is unverified for ZOR-25 and
  VR25.

## Judgement on the upload files (question 5)

- **Right SKU per file.** Every Digi-Key row carries a `-ND` number and every Mouser row a numeric-prefixed one. No
  SKU appears in the other supplier's file.
- **Quantities follow the cover and bulk rules.**
  - Non-stock parts are bought at cover = ceil(need x 1.1): TLC2272 2, LM2940 2, R-78E 2, 1N5819 3, the Mill-Max
    strip 3 for J1/J2, G6K 3, DIP socket 2.
  - Stock resistors under the cap are bought at 100: ZOR, 2K2, 10K, 100K, 3K9, 15K.
  - Stock parts over 0.15 USD at 100 are bought at cover: K104 at Digi-Key 0.1065 against cover 4, and 5001 at
    0.179.
  - 1N4148 and 1N5242B are under the unit cap but stay at 3. BOM.md records that the 50% overage cap set them
    aside, which is the tool's documented rule.

## ⚠️ Cannot verify

- That any supplier SKU or price is live. No supplier call was made, as instructed. These SKUs look odd but
  plausible:
  - `H11L1-MQT-ND` (Digi-Key, onsemi H11L1M);
  - `594-VR2522M5%` (Mouser, contains `%`);
  - `80-C315C101G1G` (Mouser, truncated, unlike its siblings);
  - `575-80143020100120` (Mouser, Mill-Max with the hyphens dropped).
- K102's evidence cites Vishay document 45171 "Rev. 11-Dec-2026", fourteen days before the fetch. The sibling
  K104 entry cites "Rev. 05-Sep-2025" for the same document. A new revision is possible, but I could not confirm it.
- FG16's body (5.50 x 3.50) is a supplier figure. TDK's datasheet was unreachable (open item, not mine).
- io's choices are unverified by the real `make bom` until R127 is ruled. The scratch check is the only fit
  evidence for io.

## Verdict: Approved

No change to the tree is required for this task gate. Important 1 is an omission from the report that the
controller must relay to the owner. The Minor items can ride the next fix round. Minor 1 is the one worth doing:
stale causes in committed prose.
