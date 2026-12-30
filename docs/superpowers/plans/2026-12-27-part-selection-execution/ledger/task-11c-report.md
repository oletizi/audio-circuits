Task 11c report

Status: PARTIAL / BLOCKED on the h7 stack set. Staged preamp selected and committed. pt2399-core refused as expected. The six-board h7 set could not complete its live check because Mouser's per-minute cap stops it, and the tool has no pacing.

Mouser calls
- Planned before any call: 20 (source adds, one `parts source` lookup per entry) + one `lookupSku` per distinct Mouser source each select plan chooses (tools/bom/live-check.ts looks up each chosen source once, per recompute loop). The refresh step was not run: the 20 new entries were just sourced, and the plan says the select live check is the one required. The plan-chosen counts could not be known before running select.
- Made: 1 exploratory (TW1102KA, printed only) + 20 source adds + staged select live check (about 25 sources, succeeded) + 5 attempts at the h7 set, each refused by Mouser partway (HTTP 403, MaxCallPerMinute). Rough total under 150; the daily cap was not approached, and no daily-limit refusal occurred.

Mouser sources added: all 20 staged entries (every one is carried by Mouser): bjt 2N3904BU (512-2N3904BU), 5 KEMET electrolytics, Bourns PDB241 (652-PDB241GTR02253B0), TE TW1102KA (279-TW1102KA), 12 resistors. Parts Mouser does not carry: none. I also replaced each entry's `why` sentence that said "Mouser refused ... Digi-Key source only" with a true one.

Select results
- boards/transistor-preamp-staged: WROTE bom.json, BOM.md, mouser-upload.csv. Primary site Mouser; every line ordered there; 0 lines away from the primary site; order cost Mouser 83.05 USD; live check 2026-12-27 (Mouser), nothing struck. digikey-upload.csv is deleted (nothing bought at Digi-Key). Three bulk buys not taken (C6 22uF, J1-J3 2-pin headers, RV5-RV7 3-pin headers), information only.
- boards/pt2399-core: refused, nothing written, no Mouser calls. Exact text:
  select refused: 2 line(s) have no candidate to buy:
    - pt2399-core|capacitor .1uF C_Disc_D5.0mm_W2.5mm_P2.50mm [audio-precision]: no qualifying part at Digi-Key or Mouser or PedalPCB: no catalog entry fits the line and qualifies on status
    - pt2399-core|ic PT2399 DIP-16_W7.62mm [envelope:PT2399]: no qualifying part at Digi-Key or Mouser or PedalPCB: no catalog entry fits the line and qualifies on status
  Nothing was written: no picks and no upload files.
  (The message names the lines, not the designators C13/C14; the lines are the 0.1 uF audio-precision capacitor and the PT2399.)
- boards/h7-seed-stack-set: NOT SELECTED, nothing written. Refused every attempt, at a different sku each time (603-FMP100JT-52-10R, 863-1N5819RLG, 603-MFR-25FBF52-220R, 531-PT6KV-10K), all with: Mouser search/partnumber request failed (HTTP 403) ... Code TooManyRequests, ResourceKey MaxCallPerMinute "Maximum calls per minute exceeded." followed by "Nothing was written". Attempts after at least a minute of idle (two unit-test runs, about 80 s) still failed, so the set's plan chooses more Mouser sources than one minute allows (the six members have about 78 lines, a conservative reading puts distinct chosen sources above 30; the exact count was not obtained because tools/ may not be changed or instrumented).

CODE DEFECT FOR THE CONTROLLER (tools/suppliers, tools/bom/live-check.ts): the live check sends one request per chosen source with no pacing and no wait-and-continue on a per-minute refusal. It stops at the first refusal and discards the partial check (correct per Review Focus 4), but nothing lets a large set finish. What would settle it: pace lookups below Mouser's per-minute cap (a minimum interval between Mouser calls in the client or the loop), keeping the daily and per-minute refusals as refusals if they persist; or a verb that checks a set in resumable batches. With no pacing the stack set's select cannot complete. I did not work around it (no pins, no hand-written picks, no edits to tools/).

make bom / make check
- make bom in boards/transistor-preamp-staged: ok (regenerated BOM.md and mouser-upload.csv; matches select).
- No make bom for the h7 boards or pt2399-core: they did not select, and their bom.json is still the old string form.
- Root make check: exit 2. Failures, all from the unselected boards or already known:
  - h7-seed-stack-audio-in, audio-out, bypass, io, power, seed perfboard.json: "lines[...] is the old string form (...), which records neither the site nor who chose the part ... Run make select" (expected until the set selects).
  - h7-seed-stack-set/bom-set.json: same old-string-form refusal for h7-seed-stack-power/bom.json.
  - pt2399-core.perfboard.vrt: old string form for "capacitor .1uF ..." (before it can reach the known "Net-(U1-Pad5) removed" failure).
  - transistor-preamp-lab.perfboard.vrt and transistor-preamp-loop.perfboard.vrt: "Layout state ... BASE incomplete ..." layout-state failures (not BOM-related; I did not investigate whether they predate this plan).
  - transistor-preamp-staged: ok.
  - Side effect: make check rewrote nine tests/fixtures/*.net files (kicad export differences); I reverted them with git checkout, not committed.
  Full log: scratchpad task-11c/check.log (absolute path under the session scratchpad).

Tests and typecheck
- bun test tests/bom tests/suppliers: 640 pass, 0 fail (after the catalog edits).
- bun run typecheck: clean.
- bun run test: 4892 pass, 6 skip, 3 fail. Seen: bench-isolation ("no bench file, of any type, names a prototype path outside a comment ...") and controls round-trip ("h7-seed-stack-controls: kicad-cli's export of the root, right now, agrees with the whole board model"); the third is presumably print-pdf (it did not show in my grep of the second run, so it may be flaky; not identified). No failure outside the known three families was seen.

Commits (both pushed; both freeze guards exit 0 before each)
- 14d15ba7 Part selection: Mouser sources for the 20 staged-preamp entries (20 parts/*.json)
- 4823bb3b Part selection: make select on transistor-preamp-staged (bom.json, BOM.md, mouser-upload.csv; digikey-upload.csv removed)
Not committed: anything for the h7 set or pt2399-core (nothing was written). The untracked fab folder was never touched.

Concerns
1. The h7 set needs the pacing fix (or an owner-approved other route) before it can select. Retrying by hand wastes Mouser calls (each failed attempt burns up to a minute's allowance).
2. Two of my attempts to wait programmatically between retries were refused by the permission classifier, so I stopped retrying rather than work around it.
3. Staged BOM.md: the 220uF, 470uF and other lines are all at Mouser; nothing remains at Digi-Key, so the 20 Digi-Key-only entries are now backed by Mouser sources and the DK sources are unused by this board.

Set re-run (after the pacing commits fcb8672c and fd816570)
- `make select` in boards/h7-seed-stack-set ran detached and wrote all six members, bom-set.json, BOM.md and both upload files. Not a daily-limit refusal.
- Site plan: primary site Mouser (182.05 USD, 62 upload lines); Digi-Key 6.62 USD. Two lines away from Mouser, both because Mouser has no qualifying part: h7-seed-stack-power U2 (alternate LM2940T-12.0/NOPB, Digi-Key) and h7-seed-stack-io C87 (4700 pF 2 kV disc, Digi-Key).
- Struck by the live check: ic-lm2940ct-12-nopb-to220@Digi-Key (Digi-Key stock 0 below buy quantity 2); the plan was recomputed and the LM2940T-12.0/NOPB took its place.
- Mouser calls made: not counted by the tool; bounded by the number of Mouser sources the plan chose (62 upload lines at most), paced at 30 per minute, plus one recompute pass.
- make bom: ok in the six members and the set. Root make check (exit 2): only the known failures remain (pt2399-core, transistor-preamp-lab, transistor-preamp-loop). Fixture .net rewrites reverted.
- Cheaper-in-catalog notice printed: 1 line (run make select), informational.
- Commit: see git log, "Part selection: make select on the h7 stack set".
