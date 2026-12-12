Task 9c fix round 1 re-review (c1445c6 against d3e0e95)

Finding Verdicts

- M1, "awaiting the controller" left on CR-PEDAL-CODEC-VIN-AWAITING-ERC: ADDRESSED. grep for "awaiting the controller" (case-insensitive, outside .superpowers/sdd) finds nothing tied to this ruling; the only hit is an unrelated sentence in docs/superpowers/specs/2026-10-26-schematic-development-method-design.md:5. RECORD.md (two places), REPLAY.md, both erc-allowances.ts and the one-item test now read "adopted by the controller as temporary, 2026-11-13 (d3e0e95); Task 10 removes it". The ruling heading is at docs/h7-platform/decisions.md:2240.
- M3, guard control not reproducible: ADDRESSED. I ran my own copy-and-restore script (scratchpad/t9c-rereview/guard.sh) taking VINL out of AWAITING_NETS and into UNDRAWN_CONNECTOR_NETS in circuits/h7-platform/pedal-board.ts. Result: 3 pass, 1 fail; the failing case is "every CR-PEDAL-CODEC-VIN-AWAITING-ERC allowance names a net still awaiting its driving block", with "VINL is no longer in AWAITING_NETS ... its driving block is built". The model still built. cmp confirmed the file restored, and git status is clean afterwards. RECORD.md's new text matches this and states why the first record could not tell a working guard from a missing one.
- M4, kicad-pro.ts refusals unreachable by test: ADDRESSED. The two refusals now come before any file is read (draughting/pages/kicad-pro.ts:88-107, with the sheetPath read moved after them). tests/draught/kicad-pro-refusals.test.ts calls exclusionKey with a one-item entry and a PWR_FLAG-partner entry, each expecting the named message; its control (two-pin allowance) is asserted to reach "h7-pedal.kicad_sch" and to contain neither refusal text, so the control reaches past both refusals. The refusals tests and erc-allowances-one-item.test.ts: 7 pass, 0 fail. I did not mutate kicad-pro.ts to watch each refusal fail; the control's assertions and the absent project directory are what show each refusal can fail.
- M6, ldo_vmid `/` count in RECORD.md: ADDRESSED. verify.sh on the committed ldo_vmid sheet (exit 0) reports "sheet /: errors 3, warnings 4" (label_dangling 3, lib_symbol_issues 4); RECORD.md:1024 area reads 3 errors, 4 warnings. The diff to RECORD.md touches no status line and no sha256 (grep of the added or removed lines for sha256, status, REVIEWED, APPROVED: 0). Note: the argument form in the instructions, `ldo_vmid ldo_vmid`, fails ("ldo_vmid does not exist"); the third argument is a sheet path, so I used drafted/h7-platform/h7-pedal/ldo_vmid.kicad_sch.

Other checks
- Pedal replay.sh into a new empty scratch dir: exit 0, "every sha256 reached", codec.kicad_sch byte-identical, sym-lib-table matches.
- bun run typecheck: clean.
- Fix diff touches 7 files: RECORD.md, REPLAY.md, two erc-allowances.ts, kicad-pro.ts, the one-item test, the new test. No sheet moved.
- git status clean after all runs; HEAD c1445c6.
- Not run: the implementer's concern 1 (the closing run on the fix commit); I did not re-run the full suite.

New Breakage in the Fix Diff

None.

Out-of-Scope Observations

- The ldo_vmid verify.sh run prints "verify.sh: no ERC error excused by a declared allowance" and lists the codec allowance twice in the allowances line (the ruling name appears for both VINL and VINR); expected from two one-item entries, noted only.

Verdict

Fix round: All findings addressed (M1, M3, M4, M6), no new Critical/Important breakage.
