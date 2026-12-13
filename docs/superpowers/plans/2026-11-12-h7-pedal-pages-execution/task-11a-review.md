Task 11a review: the h7-pedal analog pages (jacks_byp, in_fe, adc_drv, out), 537aac7..e8c8f63

### Spec Compliance

- ✅ Spec compliant. Step 1 of task-11-brief.md, done with task-7-brief.md's procedure, in the order the brief gives: one commit per page (c0a6f39 jacks_byp, 5e0496d in_fe, f9e0df6 adc_drv, e8c8f63 out). Each commit holds the sheet, its SVG, repair/<block>/ (intent, layout.py, 02-wire.py and the generated op-lists), replay.sh's PAGE_ value and repair_block call, REPLAY.md's row, and RECORD.md's Sheets row, status row and section (RECORD.md diff lines 79-82, 104-107, 153-732; replay.sh diff lines 91855-end; REPLAY.md 77476-77549).
- Nothing extra: the diff stat touches only drafted/h7-platform/h7-pedal/ (51 files: RECORD.md, REPLAY.md, replay.sh, four sheets, four SVGs, repair/<block>/ for the four blocks). No change to draughting/, tools/, lib/, tests/, circuits/, docs/h7-platform/ or the board's tables (pwr-flag-homes.ts, cross-page-drivers.ts, erc-allowances.ts).
- Status lines: the controller's note supersedes the UNREVIEWED check. Commit c1097c0 (after the reviewed range; only docs/schematic/verdicts.md and RECORD.md change in it) sets the four pages to REVIEWED, 2026-11-13, with the owner's words. Each REVIEWED section line carries its page's committed sha256, and so does each verdicts.md entry: jacks_byp 2ad7be98...c489, in_fe 37049f7c...96d2, adc_drv 7b35259f...5079, out 3bd4e4a0...da0a. All four match the sha256 that verify.sh printed for the committed sheets (below).
- ⚠️ Cannot verify from this diff: the report's first-render PNGs in the implementer's scratchpad (outside the repository). I did not use them. The committed SVGs were checked instead (check 9).

### Checks run (all at HEAD e8c8f63 for the sheets; c1097c0 changes no sheet)

1. `draughting/pages/verify.sh drafted/h7-platform/h7-pedal <block> <sheet>` on all 19 pedal pages: exit 0 on each. The model comparison was 0/0/0/0 (componentIdentity, netMembership, pinIdentity, values; footprints 0) on every page, and no page had a port on the wrong net. Under each one-block root every `/<block>/` sheet showed 0 errors and 0 warnings, except expr_ref: 1 error, excused by CR-PEDAL-LM66100-ST-ERC, the board's one allowance. No allowance fired on any other page. The four new pages: jacks_byp 0 of 8 ports wrong, in_fe 0 of 8, adc_drv 0 of 6, out 0 of 10. Each had 0 crossings, 0 T-meetings, 0 orphan junctions, 0 tees without a dot and 0 collinear overlaps, and each fits US Letter. Logs: scratchpad t11a-review/verify/*.log.
2. The 12 owner-approved pages in docs/schematic/verdicts.md (lines 748-756 and 785-787): every sha256 matches the sha256 verify.sh printed for the committed sheet.
3. Pedal replay.sh into a new empty directory, the only pedal replay running: exit 0, "replay.sh: every sha256 reached", and 19 lines reading "byte-identical to the committed sheet".
4. Module replay.sh into a new empty directory: exit 0, root and .kicad_pro byte-identical, "every block sheet is unchanged by the root's assembly". `draughting/pages/verify-root.sh drafted/h7-platform/h7-module`: exit 0, "every check passed". Carrier sheet sha256 c9355a88...61d8f8, unchanged.
5. An independent re-measure from the committed sheets with my own parser (top-level wire segments; true crossings are horizontal-vertical interior intersections). All four pages, not two: jacks_byp 70 wires, 1266.19 mm, 0 crossings, 23 junctions; in_fe 68, 640.08 mm, 0, 28; adc_drv 74, 1280.16 mm, 0, 26; out 78, 889.00 mm, 0, 30. On the replay's fresh drafts (build/draw/h7-pedal) the same parser gives jacks_byp 64, 372.11 mm, 6 crossings; in_fe 79, 581.66 mm, 1; adc_drv 75, 580.39 mm, 0; out 98, 563.88 mm, 1. Every figure equals its RECORD.md cell.
6. The dual op-amps, from a kicad-cli export of each committed sheet. Each of U17, U18 and U19 is placed as three instances of `h7-platform:OPA1688xD`, units 1, 2 and 3. Unit A's pins are on the left channel's nets: U17 pin 3 is with R97/C64/R98/C65, pins 1 and 2 on /IN_FOLLOW_L; U18 pins 1-3 with R103-R107/C73/C74; U19 pins 1-3 with R113-R117/C84/C85. Unit B's pins are on the right channel's nets (U17 R101/R102, pins 6 and 7 on /IN_FOLLOW_R; U18 R108-R112; U19 R119-R123). Unit C has pin 8 on VIN_A, 5V_A or VIN_A, and pin 4 on GND. The model comparison's pinIdentity of 0 on in_fe, adc_drv and out covers every one of these pins.
7. The 1N4148W table on jacks_byp: line 645 of jacks_byp.kicad_sch embeds `Diode:1N4148W` with Value `1N4001`, Footprint `Diode_THT:D_DO-41_SOD81_P10.16mm_Horizontal`, Datasheet 1n4001.pdf and Description "50V 1A General Purpose Rectifier Diode, DO-41" (lines 667-699). The installed Diode.kicad_sym line 1235 is `1N4148W` with `(extends "1N4001")`, Footprint `Diode_SMD:D_SOD-123`, the 1n4148w.pdf data sheet and "75V 0.15A Fast Switching Diode, SOD-123". The parent is at line 495. D16's and D18's instance Values are `1N4148W-7-F`. Every RECORD.md cell matches.
8. Every decisions.md anchor that the four RECORD.md sections cite resolves to a heading: 18 anchors, 0 missing. Two were read for substance. CR-PEDAL-ANALOG-READINGS (decisions.md 2257-2271) covers the sleeves, J9's TN, the output ESD diodes on OUT_JACK_x, the private names and the test pads' pages. CR-PEDAL-CODEC-VIN-AWAITING-ERC-AMENDED (2277-2285) holds the R107/R112 pin 2 entries and the "connectivity, not drive" caveat that RECORD.md repeats.
9. Each of the four committed SVGs was re-rendered with draughting/pages/render.sh from the committed sheet. Each differs from the committed SVG only in its `<title>` timestamp line.
10. The out page's FX_OUT_R sheet-alone ERC omission, by running things. Sheet alone, nine hierarchical labels get `pin_not_connected` and FX_OUT_R's does not, although FX_OUT_R's label sits at its wire end (out.kicad_sch line 1906, wire ending at 175.26 111.76). The export puts C93.2, R124.1 and TP13.1 on /FX_OUT_R, the same shape as FX_OUT_L's C87.2, R118.1 and TP11.1. I made a tamper copy with FX_OUT_R's label moved 5.08 mm off its wire end. verify.sh then fails, "port labels: 1 of 10 ports on the wrong net", exit 1. Sheet-alone ERC on that copy reports FX_OUT_R as both `label_dangling` and `pin_not_connected`. So when this label is detached, ERC and the port-label check both catch it. The omission shows only when the label is attached, and it hides no fault. Its cause remains undiagnosed, as RECORD.md says. sai_iso shows the same pattern on CODEC_LRCK and CODEC_BCK.
11. `bun run typecheck`: exit 0. Port verify.sh (PEDALS_REPO=/Users/orion/work/pedals-work/digital-pedal-platform): exit 0, 17 PASS. `bun test`: 3359 pass, 1 fail. The failure is the known pre-existing one, "every mkdtemp site under tests/ either removes its own directory or registers it" (tests/stripboard/temp-scratch.test.ts).
12. CLAUDE.md drift: none bears on this review. I wrote no TypeScript.

### Strengths

- The four pages carry no electrical fault. Every one agrees with the model pin by pin, puts every port label on its own net, and clears ERC under its one-block root with no allowance. The board's tables were met by entries that already existed: PF_TRIP from pf U2 1Y, 5V_A from ldo_vmid U4, and the root-homed flags on VIN_A and GND.
- Every RECORD.md figure I re-measured equals what the sheets and drafts give, including the draft columns.
- The repair scripts hold themselves to their layout. Each 02-wire.py checks every pin it routes onto a row against that row with `on_row` and refuses loudly, naming the pin, when a placement drifts (e.g. repair/out/02-wire.py, the `on_row` loops in the BANDS body). The "why" for each undrawn net's stroke and each turned part is in layout.py beside the value it explains.
- The 1N4148W `extends` trap is recorded with line-numbered evidence on both sides, and named as a trap for a later output rather than written off.
- The report's concerns are honest. It discloses its own `#`-in-heredoc breach and leaves the FX_OUT_R ERC observation marked undiagnosed rather than explaining it away.

### Issues

#### Critical (Must Fix)

None.

#### Important (Should Fix)

None.

#### Minor (Nice to Have)

1. drafted/h7-platform/h7-pedal/repair/{jacks_byp,in_fe,adc_drv,out}/02-wire.py: each defines its own identical `on_row` helper. The same function is presumably in the earlier pages' scripts too, since the pattern was copied from Task 9c. It is a five-line check and the copies cannot drift in a way that hides a fault (each raises), so it is minor. It belongs in draughting/pages/page.py's `Wiring` the next time that shared tool is legitimately edited, not in this task, whose brief forbids shared-tool changes.
2. RECORD.md out section, the "Observation, undiagnosed" paragraph (diff lines 696-702): it says the omission "hides no fault" on the strength of the export and the port-label check, which is correct. It could also name a control showing that the port-label check fires on a detached FX_OUT_R label. This review ran that control (check 10: verify.sh exits 1, 1 of 10 ports wrong). Recording that measurement beside the observation would make the "hides no fault" claim a check that could have failed, as CLAUDE.md asks of evidence.
3. Process, self-reported (report concern 4): one Bash call ran a Python heredoc containing `#`, against the standing constraint. No repository file was affected, and later edits used Write. It is recorded here so the controller can count it. It needs no change to the work.

### Assessment

**Task quality:** Approved

**Reasoning:** All four pages agree with the model on every pin, label every port on its own net, clear ERC under their one-block roots with no allowance, and replay byte for byte, with the earlier pages, the module and the carrier unchanged. The re-measured RECORD.md figures, the dual op-amp unit mapping, the 1N4148W table and the FX_OUT_R tamper control all hold. What remains is minor.
