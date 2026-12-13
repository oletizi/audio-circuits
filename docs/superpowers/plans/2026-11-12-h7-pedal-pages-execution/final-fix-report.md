Final-review fix report: H7 pedal pages plan

Scope, as the controller ruled: I1, I3, M1, M2 (lib/kicad/symbol-library.ts only), M3, M4, M5, M6, M7.
Not touched: I2 (the execution record, the controller's) and M2's Python files (deferred).
No drawing is judged here. No committed .kicad_sch, .kicad_pro or .svg byte changed (see Checks).

Commits (e2d3c3b3..09147209, each pushed to origin/feature/digital-pedal-platform):
- 6409716f  I1, M4: RECORD.md ruling lists and stale "awaiting the controller"
- fe54e998  M6: one withMpn
- 61de0beb  M1, M3: no as const; decisions.md line citations held inside their entry
- a42af527  M2: symbol-strokes.ts split out of symbol-library.ts
- a65a2af8  M7: open-items.md DATASHEET-REVISIONS-RECHECK
- d472de43  M5: replay.sh keeps akcli's stdout
- 09147209  I3: midi_probe2.py and alt2_probe.py


ITEMS

I1. drafted/h7-platform/h7-pedal/RECORD.md, each page's "The rulings this page rests on". One linked
line per missing id, each naming the source line it rests on. I read every cited source line and the
decisions.md entry before writing.
- codec_sup: D20 (U_XO, the codec as clock master), D21 (U_CRST/R_CRST, the local reset), D22
  (U_CVDD); codec-sup.ts:4, :43; analog.md:387.
- in_fe: OWN-02 (R_RF and C_RF; in-fe.ts:48, analog.md:167), labelled as the controller ruling the
  source heads as an owner decision, as decisions.md and analog.md:167 say.
- jacks_byp: OWN-03 (jacks-byp.ts:12, :46; parts.md:107), R-13 (R_RELAY_EN, R_BPD; :76, :77;
  bypass-relay.md:242-243), R-37 (Q_PFG, the bypass failsafe; :79; bypass-relay.md:185).
- expr_ref: D19 (U_EXP on VREF_A; expr-ref.ts:76, analog.md:335), R-17 and R-19 (the blocking
  network and the -5 V ring clamp; :12, :53; analog.md:307-314), OWN-03 (d_esd_tip, d_esd_ring; :60).
- fsw_led: CR-PEDAL-SYMBOL-DIODES (WP7113ID on Device:LED; pedal-parts.ts:147).
Text only.

I3. Both probes rebuilt under drafted/h7-platform/h7-pedal/repair/tools/, in exclusion_key_probe.py's
pattern: a temp copy of the committed project, a .kicad_pro holding only the ST exclusion, kicad-cli
10.0.5, and a non-zero exit naming every result that differs from the ruling. Each file's docstring
says it is a reconstruction from the record, not the review's file. What each measured was taken from
task-11b-review.md (Diagnosis; finding 2), task-11b-report.md (M2) and decisions.md :2323, :2329.
- midi_probe2.py: midi_i2c as committed, with R90 and R91 removed, with R89 to R91 removed (a part is
  removed by deleting its placed symbol block). Measured on 2026-11-30: MIDI_PIN4 pins 4 / 2 / 1 (from
  the netlist export); root label label_dangling / label_dangling / isolated_pin_label; the
  hierarchical label isolated_pin_label in the one-pin case; MIDI_PIN5 isolated_pin_label. All as
  recorded; exit 0.
- alt2_probe.py: (a) root MIDI_PIN4 stub label deleted, wire kept: 0 errors, 1
  unconnected_wire_endpoint warning on "/", the net carrying R88 pin 2 exported as
  /midi_i2c/MIDI_PIN4; (b) label and wire deleted: 1 error, pin_not_connected on "Hierarchical Sheet
  Pin 'MIDI_PIN4'". Both as recorded; exit 0.
- One thing measured that no record says: kicad-cli files the hierarchical label's
  isolated_pin_label under sheet path "/", not "/midi_i2c/" (also true of MIDI_PIN5 in the committed
  project). The probe looks for it on any sheet and says why in a comment. The first run, which looked
  only on "/midi_i2c/", exited 1 with a DISAGREES line, so the drift check is shown to fail.
- Citations repointed: decisions.md:2323 and :2329, edited within their lines (the file is still 2376
  lines), each now naming the committed file, that it is a rebuild, and that it reproduced the result;
  the ruling's "Carried in" line lists both; RECORD.md's root section likewise. REPLAY.md's tools table
  gains a row for each, and erc-allowances.ts's header points at midi_probe2.py.

M1. Every `as const` in the plan's TypeScript is gone (a scan of the plan's changed .ts files finds
none). The 17 ruled constants in pedal-rulings.ts and pedal-population.ts end `satisfies
RuledConstant`, a new exported interface (ruling, sources, any further value), which checks the
shared shape without widening; the rulings test's private `Ruled` is superseded by it. The other sites
take an annotated typed array or tuple, as c6922f7d did: PEDAL_GROUPS from a PedalGroup union
(build.ts), CONTROL_BLOCK_POSITIONS (controls.ts), tsJack's contact list (jacks-byp.ts), the CODEC-10
strap loop (population.ts), TO_MODULE (sai-iso.ts), and the test loops in the jacks-byp, sai-iso,
population, fsw-led, rulings and text-edits-mirror-justify tests. Edits are line-neutral where a file
is cited by line (sai-iso.ts:61, jacks-byp.ts). Left alone: circuits/h7-platform/vbus-sense.ts:24
`PA1_LIMITS_V ... as const`, which this plan did not touch (pre-existing, module side).

M2. lib/kicad/symbol-library.ts is 382 lines. The stroke geometry (SymbolSegment, xyOf, legsOf,
symbolStrokeSegments, COINCIDENT_EPSILON, pinBodyEnd, strokeEndpointsAt) moved verbatim, by script, to
the new lib/kicad/symbol-strokes.ts (128 lines). singleUnitSubSymbols is exported for it. No
re-export was left behind: tests/kicad/multi-unit.test.ts and tests/kicad/symbol-library-disk.ts import
from the new file, and the comments naming the old home (symbol-library.ts's header,
pultec-switch-geometry.test.ts, sheet-agreement-tables.test.ts, symbol-library-disk.ts, TOOLING.md
:1200) are repointed. Nothing above the cut moved, so TOOLING.md:1222's line citations into
symbol-library.ts still hold.

M3. The 11 source citations now read `docs/h7-platform/decisions.md:<n> (<ID>)`: PW-CHASSIS 652, D15
241, O-9 133, CR-MODULE-ID-STRAP-VALUES 1499, R-13 876, R-14 885, CR-CARRIER-USBSW-SELECT 1376,
CR-CARRIER-VBUS-SENSE-CAP 1366, R-26 1002, OWN-04 613 (twice); each was confirmed inside its entry by
script before writing. tests/circuits/h7-pedal-provenance.ts gains decisionsEntryAt and
decisionsCitationProblems: a decisions.md line must name its entry and fall inside `### <ID>`, and a
bare line fails naming the entry to write. provenanceProblems runs the same check over component
provenance. h7-pedal-rulings.test.ts runs it over every ruled constant's sources, and adds two
controls: each of the 11 citations shifted to the first line outside its entry fails with "but line
<n> is in"; and decisions.md:876 cited bare fails, naming "decisions.md:876 (R-13)".

M4. RECORD.md: the five stale places now say adopted, as decisions.md records:
CR-PEDAL-CROSS-PAGE-POWER-DRIVERS (adopted at the Task 7b review, recorded in its Task 7c amendment);
the two driver-check mechanisms of CR-PEDAL-CODEC-VIN-AWAITING-ERC-AMENDED (adopted 2026-11-13);
CR-PEDAL-ROOT-FLAG-EDGE-SLOT, CR-PEDAL-LM66100-ST-ERC with its ROOT-KEY, and CR-PEDAL-ROOT-MIDI-PIN4-ERC
(adopted 2026-11-13). Noticed, not changed: decisions.md's own Label line for
CR-PEDAL-CROSS-PAGE-POWER-DRIVERS still says "it is not adopted until then", with the adoption
recorded in the same entry's Amended clause. It was not in the ruling's list and is left for the
controller.

M5. In the pedal's and the module's repair/replay.sh, `apply()` writes akcli plan's and draw's stdout to
`<op>.err.plan.out` and `<op>.err.draw.out` beside their stderr files, and every failure names both.
Behaviour is otherwise unchanged (pipefail was already set). Run alone after the change: pedal exit 0,
"every sha256 reached", 21/21 byte-identical by cmp; module exit 0, its 13 sheets and .kicad_pro
byte-identical. The two replays ran one after the other, never alongside bun test.

M6. pf, entry, modsw, prail and ldo-vmid import withMpn from build.ts; the five private copies and the
now-unused PartSpec imports are deleted. The deletions moved two line citations, repointed:
cross-page-drivers.ts (ldo-vmid.ts:66 -> :64, pf.ts:63 -> :61, checked by reading the lines) and the
RECORD.md note on the 5V_A driver entry. The `source` field is not written into any sheet.

M7. docs/h7-platform/open-items.md DATASHEET-REVISIONS-RECHECK: "(3 citations, ...)" now reads "4
table citations on 3 lines: Tables 61 and 22 on line 55, "Rev 10 Table 60 note 6" on line 95, and
Table 21 on line 130", counted by script over interface-analysis-results.json; and "Table 9, pp. 64 to
86" reads "Table 9, from p. 64; the end page, 86, was not confirmed". No data sheet was fetched.


CHECKS (at 09147209 unless stated)

- bun run typecheck: clean.
- bun test, whole suite: 3410 tests across 325 files, 3409 pass, 1 fail. The failure is the known
  one: tests/stripboard/temp-scratch.test.ts flagging "schgen-trial/comparator-controls.test.ts: 1
  unnamed site(s)".
- Port verify (PEDALS_REPO=...): exit 0, 17 PASS, 0 FAIL.
- sh draughting/pages/verify-root.sh drafted/h7-platform/h7-pedal: exit 0, "every check passed"; 6
  PWR_FLAGs on 6 nets at their homes; 9 of 9 cross-page drivers.
- sh draughting/pages/verify-root.sh drafted/h7-platform/h7-module: exit 0, "every check passed"; 5
  flags; 25 of 25 drivers.
- Pedal replay, alone (at d472de43, after M5): exit 0, every sha256 reached, 21/21 byte-identical.
  Re-run alone at 09147209, after bun test had finished: exit 0, "every sha256 reached", 21/21
  byte-identical by cmp.
- Module replay, alone (at d472de43, after M5): exit 0, 13 sheets and the .kicad_pro byte-identical.
- Hashes of every .kicad_sch, .kicad_pro and .svg under drafted/h7-platform (71 files) compared with a
  baseline taken before any edit: unchanged. Carrier sheet sha256:
  c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8 (unchanged).
- midi_probe2.py and alt2_probe.py: both exit 0, all results as recorded.
- git status clean after the last commit. No AI attribution in any commit message.
