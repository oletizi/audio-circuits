Final re-review, fix round e2d3c3b3..b3ff2418. I2 and M2's Python files not judged (controller's scope ruling).

Finding verdicts
- I1 (RECORD.md ruling lists, five pages): ADDRESSED. All 13 added lines read against their source lines. codec-sup.ts:4, :43 name D20/D21/D22; U_XO and U_CRST/R_CRST are at :11-14, :48-52 with R-29/R-31 cited; analog.md:387 names D22; in-fe.ts:48 and analog.md:167 give OWN-02, "a controller ruling the source heads as an owner decision"; jacks-byp.ts:12/:46 (OWN-03), :76/:77 with bypass-relay.md:242/:243 (R-13, 3.9k and 15.0k), :79 with bypass-relay.md:185 (R-37, Q_PFG); expr-ref.ts:12/:53 (R-17, R-19, analog.md:307-314), :60 (OWN-03, d_esd_tip), :76 (D19, analog.md:335); pedal-parts.ts:147 WP7113ID on Device:LED. Links resolve to existing headings.
- I3 (uncommitted probes): ADDRESSED. midi_probe2.py and alt2_probe.py are committed under repair/tools/, each compares against the recorded results and sys.exit(1) on any DISAGREES. I ran each once with no other replay or test running: both exit 0, all results as recorded (4/2/1 pins; label_dangling / label_dangling / isolated_pin_label; MIDI_PIN5 isolated_pin_label; alt (a) 0 errors, 1 unconnected_wire_endpoint, net /midi_i2c/MIDI_PIN4; (b) pin_not_connected on Hierarchical Sheet Pin). decisions.md :2323/:2329 and RECORD.md now cite the committed files and say they are rebuilds. Disclosed in the files and the fix report: they are reconstructions, not the review's originals, and the hierarchical-label case is looked up on any sheet path.
- M1 (as const): ADDRESSED. grep finds none in any .ts the round changed. vbus-sense.ts:24 is untouched and pre-existing.
- M2 (symbol-library.ts size, TS only): ADDRESSED. symbol-library.ts 382 lines, symbol-strokes.ts 128; typecheck clean.
- M3 (decisions.md line citations): ADDRESSED. decisionsCitationProblems/decisionsEntryAt in tests/circuits/h7-pedal-provenance.ts; h7-pedal-rulings.test.ts has a control that shifts each of the 11 citations to the first line outside its entry and requires "but line N is in", and a control that a bare decisions.md:876 fails naming "(R-13)". I ran that test file: 33 pass, 0 fail. provenanceProblems also runs the check.
- M4 (stale "awaiting the controller"): ADDRESSED. grep finds no "await(s/ing) the controller" or "not adopted until" in RECORD.md or decisions.md; the controller's b3ff2418 fixed the Label and Set-by lines of CR-PEDAL-CROSS-PAGE-POWER-DRIVERS.
- M5 (replay.sh stdout): ADDRESSED. Both replay.sh keep akcli's plan and draw stdout in files (.plan.out, .draw.out) and every failure names both files; the APPLIED check reads the file. Not re-run (the fixer reports pedal 21/21 and module byte-identical alone).
- M6 (withMpn copies): ADDRESSED. ldo-vmid.ts diff shows the private copy and PartSpec import removed in favour of build.ts's export; cited lines ldo-vmid.ts:64 and pf.ts:61 read as stated.
- M7 (open-items.md): ADDRESSED. "4 table citations on 3 lines ..." and "Table 9, from p. 64; the end page, 86, was not confirmed".

Other checks
- git diff --stat e2d3c3b3..b3ff2418 -- '*.kicad_sch' '*.kicad_pro' '*.svg': empty.
- bun run typecheck: clean.
- git status: only an untracked docs/superpowers/plans/2026-11-12-h7-pedal-pages-execution/README.md (the controller's I2 work, not judged).

New breakage in the fix diff
None.

Out-of-scope observations
None.

Verdict: all findings in scope addressed; no new Critical, Important or Minor findings.
