Task 5a review (h7 carrier loopback plan, Task 5 Steps 1-4), diff 2edf28c8..57b6fb78

Scope: the six block pages, their tables, RECORD.md, REPLAY.md, replay.sh, repair-record housekeeping. Steps 5-6 (root, PWR_FLAGs on root, registerDraftedProjectTests, the two test.todo entries, perfboard.json, fixture, full replay with the declaration as committed, flat sheet's fate) are 5b and are not findings here. No drawing is judged; every line below is a verdict, a finding, or a check run.

### Spec Compliance

- ✅ Spec compliant for Steps 1-4.
  - Step 1: codec_sup, codec, sai_iso are byte copies of the pedal's pages (checked below); repair/<block>/README.md per block; replay.sh `copy_pedal_page` (lines 194-206) re-checks intent and ports equality against the pedal's committed copies, copies, checks the sha256 and committed bytes. Matches ruling 2. No op-list duplicated.
  - Step 2: carrier page repaired from the flat page (replay reads it from git at 2edf28c8, sha256 checked, replay.sh:158-160); 40 hierarchical labels; RECORD.md says the sha256 changed and the 2026-11-12 verdict stays bound to `c9355a88...` (RECORD.md lines 30-33 and the carrier section); docs/schematic/verdicts.md untouched and still binds the verdict to the flat page's sha256 (verdicts.md:550-551).
  - Step 3: codec_5v and loopback drafted by `make draw` and repaired; op-lists, scripts, intent, pins, ports, strokes committed under repair/<block>/.
  - Step 4: verify.sh run (below); renders committed; RECORD.md sections each UNREVIEWED with rulings, including Task 1's (CR-CARRIER-LOOPBACK-FORM, -ATTENUATOR, -UNUSED-DAC-LEG, -CODEC-SUPPLY, -PF-TRIP as amended by ruling 6, -BLOCKS, -DESIGNATORS) and ledger rulings 3, 5, 7.
- ⚠️ Cannot verify from diff, and not run: that replay.sh reaches all six sha256. Step 0 refuses until 5b binds perfboard.json (documented loudly, REPLAY.md and replay.sh:88-93,106-107); the implementer's replays were run with the declaration stripped. Running it here would need a working-tree edit, which this review may not make. 5b must run it as committed.

Checks run:
- `shasum -a 256` on pedal vs carrier codec_sup, codec, sai_iso: identical pairs (9f988701..., 1c17ed16..., ffc83185...), equal to RECORD.md and replay.sh. `cmp` on the three .svg pairs: identical.
- sha256 of carrier, codec_5v, loopback on disk equal replay.sh PAGE_* and RECORD.md's table (3d9dae2c..., ad4f5107..., 488b4acd...).
- `git diff --stat 2edf28c8 57b6fb78 -- drafted/h7-platform/h7-pedal drafted/h7-platform/h7-module boards/ tests/`: empty. No pedal or module file changed; perfboard.json unchanged. Worktree clean before and after.
- `sh draughting/pages/verify.sh drafted/h7-platform/h7-carrier codec_5v .../codec_5v.kicad_sch`: exit 0; componentIdentity/netMembership/pinIdentity/values 0/0/0/0; 0 of 4 ports on the wrong net; `/codec_5v/` 0 errors 0 warnings; `/` 2 `label_dangling` (stubs); no allowance excused anything. Matches RECORD.md.
- Same for loopback: exit 0; 0/0/0/0; 0 of 8 wrong; `/loopback/` 0/0; tables read as 3 flag homes, 8 cross-page drivers, 0 allowances. Matches RECORD.md.
- Grep for the deleted board tools' paths (counts.py, depth.py, erc-control.sh, erc_counts.py, net_strokes.py, netcompare.ts, pins.py, render.sh, verify.sh under h7-carrier/repair/): no live code references them. Remaining hits are prose: draughting/pages/{erc_counts.py:4, render.sh:2, verify.sh:8} (provenance comments), a historical plan report, and the moved flat record (Minor 1 below). Each deleted tool has a draughting/pages/ equivalent on disk (counts.py, depth.py, erc_counts.py, net_strokes.py, pins.py, render.sh, verify.sh, block-netcompare.ts); erc-control.sh was a control of the deleted erc_counts.py.

### Strengths

- replay.sh fails loudly at every step: `set -eu` with pipefail, a non-empty work dir refused, each generated file `cmp`-checked, `akcli draw` required to print APPLIED, and step 0's expected refusal names its cause and REPLAY.md (replay.sh:106-107). No silent skip.
- `copy_pedal_page` re-proves the premise of the copy on every run (intent and ports equality) before copying, and names the README when it no longer holds; this is what keeps ruling 2's "cost if wrong" in view.
- The carrier replay reads the flat page from git by commit, so it survives 5b deleting the flat sheet.
- Tables are declared with the measurement behind each entry. The three passive-pin entries (PF_TRIP, VINL, VINR; cross-page-drivers.ts:21-26, 33-35) say explicitly that they certify connectivity not drive, why (passive Device:R pin; PF_TRIP has no active driver by ruling 6), and name root-drivers.ts as the later check against the real driver. The shared checker (draughting/pages/cross-page-drivers.ts:271-279) resolves each entry's pin type from the symbol and throws when it cannot, so a power_in net cannot be satisfied by a passive stand-in: only a `power_out` driver gets a PWR_FLAG. Nothing lets a missing real driver pass silently beyond the established convention, which root-drivers.ts checks at 5b.
- RECORD.md keeps the flat page's verdict bound to its own sha256, amends R7's line in place to state both values and why (RECORD.md:773 in the diff), and itemises the carrier page's measurement changes by cause.
- 01-strip.py refuses a sheet whose parts are not the flat page's 31; 02-wire.py and 05-text-edits.py refuse on every inconsistency they detect. No fallbacks.
- New TS (cross-page-drivers.ts 111 lines, erc-allowances.ts 17) uses relative .ts imports, no `any`, no casts.

### Issues

#### Critical (Must Fix)

None.

#### Important (Should Fix)

None.

#### Minor (Nice to Have)

1. drafted/h7-platform/h7-carrier/repair/carrier/flat/REPLAY.md:20-21, 47-50, 63-66 and carrier/flat/replay.sh:16, 61, 66, 79. Both files were moved byte for byte (blobs cbe14331 and 09727b04 are the base's repair/REPLAY.md and repair/replay.sh) and now point at things that are gone or different: REPLAY.md tells the reader to run `repair/replay.sh` (now the six-page replay) and `repair/verify.sh` / `repair/render.sh` (deleted), and lists net_strokes.py, pins.py, netcompare.ts, verify.sh, render.sh, depth.py, erc_counts.py, counts.py as files in its directory (deleted). flat/replay.sh's `root="$here/../../../.."` now resolves to drafted/h7-platform, so it stops at the akcli check, not at "its first step" as RECORD.md says; it also calls `$here/net_strokes.py` and `$here/pins.py`, which no longer exist. RECORD.md's flat-section preface explains the move and the deletions, but a reader who opens the flat directory first gets no warning. Fix: a short header in both files stating they are the flat page's record as of 2026-11-11, unrunnable since Task 3, with the paths that moved or were deleted; and correct RECORD.md's "stops at its first step" wording. (Whether to keep an unrunnable replay at all is the flat page's fate, 5b's decision.)
2. drafted/h7-platform/h7-carrier/RECORD.md:451 and :510. The codec and sai_iso sections each say the block is "the page after `codec_5v`'s in the ruled order"; that is true only of codec_sup (:392). Per CR-CARRIER-BLOCKS codec follows codec_sup and sai_iso follows codec. Copy error; fix the two lines.
3. drafted/h7-platform/h7-carrier/repair/loopback/layout.py:28 and repair/codec_5v/layout.py:36. `parents[4]` from a layout.py resolves to `drafted/`, so the inserted path `drafted/draughting/pages` does not exist; the import works only because every caller (place.py, 02-wire.py, text_edits.py) already has draughting/pages on sys.path. Inherited verbatim from every pedal layout.py, so not this task's to fix alone; `parents[5]` is the repository root. Note for a later sweep.
4. The three copied pages went in one commit (da3289cf) where Step 4 asks for one per page. Disclosed by the implementer; no effect on the record.

### Assessment

**Task quality:** Approved

**Reasoning:** Every new page has 0 model disagreements and 0 ERC errors under its one-block root (two re-run here, matching the record). The copies are byte-identical to the pedal's pages, and no pedal or module file changed. The replay, tables and record are explicit and refuse loudly. What remains is stale prose in the moved flat record and two copy errors in RECORD.md. The full replay reaching every sha256 with the declaration as committed is 5b's check to run.
