Task 11b fix round 1 re-review (e24f6aa..7d78778)

Scope: findings 1 (Important) and 2-6 (Minor); 7 is process and not re-raised. All experiments on scratch copies under .../scratchpad/t11b-rereview/ (detach.sh, arch/, pc/); `git status` clean at the end. I judge no drawing.

### Finding verdicts

1. **Root label allowance excuses a detached MIDI_PIN4 label** - ADDRESSED.
   Re-ran the original detach (label (203.2, 68.58) -> (198.12, 68.58)) on a scratch copy, three ways (t11b-rereview/detach.sh):
   - (a) regenerate with kicad-pro.ts: exit 1, "the root label "MIDI_PIN4" is at (198.12, 68.58) mm, not at its stub's end, (203.2, 68.58) mm" (kicad-pro.ts:198-203). Both points named.
   - (b) committed .kicad_pro kept: verify-root.sh exit 1, "these checks failed: erc kicad-pro" (the ERC error label_dangling at the moved label is unexcluded, and the regen check refuses).
   - (c) the review's own route (key moved to x 1981200 by hand, the way the old kicad-pro.ts regenerated it): verify-root.sh exit 1, "failed: kicad-pro" only. ERC passes there, so the new regen-equality check (verify-root.sh +13-20) is what catches it. This matches the implementer's statement "fails only on the kicad-pro check" for control 8 (which does case (c)); it is consistent with (a) refusing, since (a) is the tool declining to write the key and (c) is a hand-set key the tool would not write. No route I tried lets the detached case pass. The stub point comes from `rootSheetOps` (the same op-list assemble-root writes), not from the root under test, so it is not circular.
   root-control.sh: exit 0, all 8 controls; control 8 asserts the specific refusal text and the "kicad-pro" failure name. Unit control in kicad-pro-root-keys.test.ts passes.
   Optional /<net> export-name check not added; it was optional in the review and the regen-equality check covers the hole.
2. **"Not diagnosed" replaced by the pin-count diagnosis; alternative (2) measurements recorded** - ADDRESSED. Present in decisions.md (MIDI-PIN4 entry), RECORD.md, erc-allowances.ts header per the diff; the implementer's re-run values match the review's table.
3. **ST-ROOT-KEY lacked Why and Alternatives** - ADDRESSED. decisions.md carries `Why` and `Alternatives, not taken` (ERC-report-sourced uuid; homing GND's flag on expr_ref, a REVIEWED page).
4. **Key-form measurements not re-runnable** - ADDRESSED. drafted/h7-platform/h7-pedal/repair/tools/exclusion_key_probe.py: ran, exit 0, "all 31 variants came out as recorded". Can fail: in a scratch copy (pc/) flipping the ST "as committed" expectation True -> False gives exit 1, "DISAGREES - CR-PEDAL-LM66100-ST-ERC as committed: recorded not honoured, measured honoured". It also corrects the earlier claim: the label key is honoured in 7 of 27 (probe expectation `a == root and (b in ("", "/") or (b == root and c == "/"))` gives exactly 7), matching the corrected kicad-pro.ts comment and ruling.
5. **placedReferences defaults a missing unit to "1"** - ADDRESSED. drafted-project.ts now throws "<ref> is placed with no (unit ...)". Control without the fix (HEAD archive with e24f6aa's drafted-project.ts): the h7-pedal test fails ("U5 unit 1 is placed more than once" instead of the expected refusal). With the fix: passes.
6. **Rule-2 slot checks only an exact label point** - ADDRESSED for the function. `slotObstruction` (root-flags.ts) covers box edges, sheet pins and stub wires; its test passes, and fails with the function stubbed to return undefined (scratch archive). The pedal op-list is unchanged (root sha below). See Minor N1 on the call site.

### Rulings and decisions.md
- FLAG-EDGE-SLOT adopted as drafted (adds the slotObstruction sentence); MIDI-PIN4 and ST-ROOT-KEY adopted with the review's changes; Label and Set by lines updated. Diff has a single hunk starting at line 2301, after the highest line cited by tests (2269); entries' own lines only. tests/circuits/h7-pedal.test.ts, kicad-pro-root-keys.test.ts and root-flags-edge-slot.test.ts: 54 pass, 0 fail.

### Run checks
| check | result |
| --- | --- |
| root sha256 | d45839b414cc...1d37 unchanged |
| .kicad_pro sha256 | f2c88fa30a87...194b unchanged |
| carrier sha256 | c9355a88...d8f8 unchanged |
| verify-root.sh pedal / module | both exit 0, "every check passed" (including the new regen-identical step) |
| root-control.sh pedal | exit 0, 8 controls |
| pedal replay into a new empty dir (alone) | exit 0, "every sha256 reached", root and .kicad_pro byte-identical, every block sheet unchanged |
| bun run typecheck | exit 0 |
| benchmark.test.ts x3 | 10 pass, 0 fail each time (one run overlapped no other test; the pedal replay was running in the background during these three runs and they still passed) |
| git status | clean |

I did not re-run the module replay or verify.sh/full bun test; the module verify-root passes and no module or page file changed in the diff.

### New breakage
None Critical or Important.
- N1 (Minor): the refusal wiring at the rootFlagPlacements call site (root-flags.ts, `const through = slotObstruction(...)` then throw) has no test; neutralising the call site while keeping the function leaves every test green. The function's own test and the unchanged pedal op-list cover today's behaviour; the next board is where the throw would matter. Add a control that forces an obstructed slot through rootFlagPlacements.
- N2 (Minor): verify-root.sh's regen check makes every board's verify depend on kicad-pro.ts accepting that board's allowance table; module and pedal both pass, so nothing is broken, but a board with no allowances must still yield an identical .kicad_pro (module confirmed).

### Benchmark
tests/stripboard/benchmark.test.ts passed 3 of 3 runs alone; I could not reproduce the implementer's single failure. Nothing in the fix diff touches tests/stripboard, tools/stripboard or lib.

### Verdict
All six findings addressed (1 Important, 5 Minor); no new Critical/Important breakage; 2 new Minor notes.
