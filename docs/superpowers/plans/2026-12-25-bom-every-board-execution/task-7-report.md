Task 7 integration report: the h7 Seed stack's choices, allowances, lead-span records

Status: DONE_WITH_CONCERNS. Commits e7630d10 and edafcef6, pushed to origin/feature/digital-pedal-platform.

1. How the lines were written

Scratch script .superpowers/sdd/2026-12-25-bom-every-board/task-7-fill-lines.ts (gitignored, kept for the record):
- It loads each board's circuit module and calls `deriveNeeds` itself to get the exact line keys, with a zero
  dissipation map. A key never depends on dissipation, so the keys are the real ones; the zero map exists only so
  io's refusing R127 bound does not stop key derivation.
- It maps each line's partType (the model's MPN) through the union of the five mapping files. Conflicting mappings
  throw; a line with no mapping throws. None did.
- Held keys skipped: `MFR-25FBF52-10R` (io R127) and `MFR-25FBF52-100R` (audio-out R35, R43). Excluded lines (the
  two bus headers) are left out of `lines`.
- `check` mode runs `compareBom` against the real catalog with that zero map, which floors every resistor's need at
  0.25 W. That is exactly the real need for every io resistor except R127 (task-6 report section 2), which is held.

2. Per board

| Board | Lines chosen | Not chosen | make bom | Upload files |
|---|---|---|---|---|
| power | 12 | none | exit 0, complete | digikey-upload.csv, mouser-upload.csv |
| seed | 1 | none | exit 0, complete | mouser-upload.csv only (the 801-43 socket strip has a Mouser source only) |
| io | 26 | R127 10 ohm (held) | not runnable: refuses on R127's bound (correct) | none; BOM.md is still 8793e932's |
| audio-in | 16 | .047uF FG16 (C10, C15), see section 3 | exit 1: 1 unchosen | withheld |
| audio-out | 14 | R35, R43 100 ohm (held) | exit 1: 1 unchosen (the held line) | withheld |
| bypass | 6 | none | exit 0, complete | digikey-upload.csv, mouser-upload.csv |

- io: written but UNVERIFIED by `make bom` until the owner rules on R127. The scratch check reports only R127 as
  unchosen and no unmet or unknown line.
- No board reports an unmet or unknown line. `bun tools/cli/perfboard.ts bom --check` reports "current" on power,
  seed, audio-in, audio-out and bypass.
- Stale prices are reported (not failures) on three reused entries: ceramic-100nf-50v-x7r-radial-2.5mm
  (2026-10-16), electrolytic-10uf-35v-radial-5x11mm (2026-09-30 / 2026-10-09) and the Mouser price of
  electrolytic-22uf-35v-radial-5x11mm (2026-09-30). The researchers reused them without refreshing.
- Set: `make -C boards/h7-seed-stack-set bom` fails on io's R127 bound, as expected. The set's BOM.md is unchanged.

3. audio-in allowances, measured

Script: docs/superpowers/plans/2026-12-25-bom-every-board-execution/allowances/measure-body-clearance.py (committed).
Run it with KiCad's Python (lib/kicad/install.ts `defaultKicadPython()`). Default board:
drafted/h7-seed-stack/h7-seed-stack-audio-in/runs/8/final/h7-seed-stack-audio-in.kicad_pcb.

Method:
- Each part's body is a rectangle: datasheet length along the lead axis by thickness across it.
- It is centred between the footprint's two pads and oriented on the pad-to-pad axis.
- It is measured against every other footprint's courtyard, read with pcbnew `GetCourtyard`, as DRC sees it.
- It is also measured against the other measured parts' real bodies, since two widened bodies can meet while
  each clears the other's courtyard, and against Edge.Cuts (for information).
- Overlap or touching exits 1.

Only three capacitors misfit, not four. C315C101G1G5TA (100pF) has a 3.81 mm body and fits; its 2.54 mm spacing is
covered by 20cb22df's tolerance.

| Desig. | Part | Body (mm) | Nearest courtyard | Next | Measured body |
|---|---|---|---|---|---|
| C11 | C320 110pF | 5.08 x 3.18 | C16 1.666 | TP16 1.712 | C16 1.796 |
| C16 | C320 110pF | 5.08 x 3.18 | TP17 0.219 | C20 0.886 | C11 1.796 |
| C12 | C326 160pF | 5.08 x 3.18 | C17 1.715 | U4 1.955 | C17 1.620 |
| C17 | C326 160pF | 5.08 x 3.18 | R12 1.315 | C12 1.715 | C12 1.620 |
| C10 | FG16 47nF | 5.50 x 3.50 | C15 0.255 | C14 1.255 | C15 0.000 (TOUCH) |
| C15 | FG16 47nF | 5.50 x 3.50 | C10 0.255 | C9 0.355 | C10 0.000 (TOUCH) |

Allowances written to boards/h7-seed-stack-audio-in/bom.json, both `diameterMm` 5.08:
- 110pF line: smallest gap 0.219 mm (C16 to TP17).
- 160pF line: smallest gap 1.315 mm (C17 to R12).
Each `why` names the file measured and the script. BOM.md shows both in its "Body allowances" table.

NOT written, reported here: the FG16 47nF line (C10, C15).
- C10's pads are at y 28.5 and C15's at y 25.0, both at 0 degrees. That puts them 3.5 mm apart across a body that
  Digi-Key states as 3.50 mm thick, so the two real bodies meet with zero clearance.
- Each body still clears the other's courtyard (0.255 mm), because a 3.5 mm body reaches past the footprint's own
  courtyard across its width.
- I first left the line chosen, which made it a misfit, but then audio-in's `bom --check` (part of the pcb board's
  `make check`) failed. So the line is now UNCHOSEN. Its catalog entry is committed and unreferenced.
- Settling it needs a decision:
  - TDK's own datasheet T dimension (it was unreachable, and the 3.50 is a supplier figure that may be a maximum);
  - or a different 47nF C0G part within 3.5 mm across, or 5.0 mm long;
  - or an owner ruling that touching bodies are acceptable.
- The controller's earlier rough figures (2.5 mm / 3.5 mm) are replaced. "0.97 mm from C16 to C20" measures
  0.886 mm.

4. Lead-span records (tests/kicad/lead-span-parts.test.ts)

- DIVERGENT is now `Map<package, RecordedDivergence[]>`. Each record pins the catalogue manufacturer, a `series`
  (an mpn prefix) and the recorded geometry ("Vishay MBB/SMA 0207"), so a second series from a known maker cannot
  be absorbed. A shared `divergenceFor` is used by tests 2 and 3.
- The orphan check now asks that each record matches a part in parts/, not merely that the package exists.
- Test 3 now:
  - asserts every 0207 part matches a record, with at least 9 MFR-25 files;
  - asserts the geometry names Vishay MBB/SMA and not Yageo or VR25;
  - checks that no 0207 part file records a lead length (previously only the 100k file was checked).
- New records:
  - Yageo ZOR-25: ZOR datasheet (April 1, 2024 V.2), L 6.3 +- 0.5, dia 2.3 +- 0.3. Worst-case body 6.8 mm gives
    5 holes, so the floor is unchanged. Worst-case diameter 2.6 mm is 0.1 mm over MBB/SMA's. The part is taped
    and its lead length is recorded nowhere.
  - Vishay / BC Components VR25: doc 28907 Rev. 03-Jun-2025, L1 max 6.5, D max 2.5, DIN 0207, the same as MBB/SMA,
    so the floor is unchanged. It is A1 ammo tape, which MBB0207's own leadLengthBasis excludes, so the ceiling is
    unverified.
- No lead length was invented. The file's header sentence about "the one recorded mismatch" was updated to match.
  lib/kicad/lead-span.ts was not edited; its MBB0207 comment still speaks of nine Yageo files.

5. Refreshed entries and other boards

- boards/transistor-preamp-staged: `make bom` regenerated BOM.md (committed). Its upload files came out
  byte-identical. `bom --check` reports current.
- boards/pt2399-core: `bom --check` reports current, with nothing to regenerate.

6. Verification

- `bun run typecheck`: passes.
- `bun run test`: 4662 pass, 6 skip, 3 fail. The baseline was 4659 / 6 / 6; the three lead-span failures are
  fixed. The remaining three are the known ones: print-pdf, bench-isolation, and the controls round-trip.
- Both freeze guards exit 0 before each commit.
- Files were staged by explicit path. The owner's drafted/h7-seed-stack/h7-seed-stack-seed/fab/ folder is
  untouched and untracked.

7. Commits

- e7630d10: 53 new parts/*.json and 4 refreshed ones, docs/parts/sourcing-notes.md, the lead-span test, and
  transistor-preamp-staged/BOM.md.
- edafcef6: six bom.json files; BOM.md for power, seed, audio-in, audio-out and bypass; upload files for power,
  seed and bypass; the measuring script.

8. Concerns

1. The FG16 47nF line on audio-in is unchosen (section 3). Until it is settled, audio-in and the set cannot
   complete.
2. io is unverified by the real tool until the owner rules on R127. Its BOM.md is stale relative to its bom.json,
   and its `make check` already refuses on the bound.
3. ZOR-25's worst-case diameter is 2.6 mm, but its catalog entry records 2.3 nominal. The resistor fit compares
   package, so it does not flag this. The jumper sits on a 2.5 mm DIN0207 footprint; it is physically trivial, but
   the record is nominal, not maximum.
4. Stale prices on three reused entries (section 2) will print on every run until someone refreshes them.
5. The seed board's order is Mouser-only (one upload file).
