Task 11b review: the h7-pedal root, its .kicad_pro, the binding, the round trip and the fixture (c1097c0..e24f6aa)

Reviewer note: I am not a qualified reviewer of a drawing and judge no layout. Every finding below is about code, rulings, checks or connectivity. Read in one pass over every non-.kicad_sch/.svg/.net/01-assemble.json hunk; the root sheet was read only around MIDI_PIN4/MIDI_PIN5/SPARE and the page attributes. All experiments ran on scratch copies under the review scratchpad (t11b-review/); `git status` at the end showed the tree clean.

### Spec Compliance

- ✅ Spec compliant. Every Step 2/3 item and every controller-added item has its hunk:
  - Root assembled by `assemble-root.ts` (replay.sh step 4, lines ~172-201), `.kicad_pro` written by `kicad-pro.ts`; all 20 sheets carry `(paper "USLetter")`; verify-root reports 19 of 19 sheet symbols on the paper.
  - PWR_FLAGs from the pedal's `pwr-flag-homes.ts`: verify-root `hierarchy-flags.ts: 6 PWR_FLAG(s), exactly one on each of 6 flagged net(s), each at its declared home`; `grep -c power:PWR_FLAG` finds 6 on the root and 0 on every page.
  - No stand-in drivers: 9 of 9 cross-page drivers by real pins; VINL by R107.2 and VINR by R112.2 (verify-root log); root-control control 6 cuts adc_drv's VINL stub and gets both the driver failure and `pin_not_driven` on U9 pin 25.
  - Root ERC 0 errors apart from two declared allowances, each excluded in the `.kicad_pro` and matched exactly once (`root_erc.py`).
  - `modelPinNets` keyed by `pinKey` (draughting/pages/hierarchy-flags.ts:44-51) with a failing-first test (confirmed below).
  - `kicad-pro.ts` reads the root GND flag's pin 1 uuid (`rootFlagPinUuid`, kicad-pro.ts:~119-146).
  - MIDI_PIN4/5 and the SPAREs: no connector, no stand-in; MIDI_PIN4 by a drafted ruling, the rest warnings only.
  - FX_OUT_R tamper control cited in RECORD.md's out section (RECORD.md +3191-3199).
  - Binding: `registerDraftedProjectTests` (tests/circuits/h7-pedal.test.ts:+367-376), round-trip PROJECTS entry (drafted-kicad-round-trip.test.ts:+132-140), `perfboard.json` `sch` + `netlist`, `tests/fixtures/h7-pedal.net`.
- ⚠️ Cannot verify from the diff alone: none outstanding; the run-checks below cover what the diff could not.

### Checks I ran (all at e24f6aa, sequential, one pedal replay only)

| check | result |
| --- | --- |
| `sh draughting/pages/verify-root.sh drafted/h7-platform/h7-pedal` | exit 0; componentIdentity 0; 6 flags, one per net; 9/9 drivers; `/` 0 errors, excluded 1 (MIDI_PIN4); `/expr_ref/` excluded 1 (U12 pin 5 / #FLG03) |
| pedal `repair/tools/root-control.sh` | exit 0; all 7 controls came out as stated |
| pedal `repair/tools/erc-control.sh` | exit 0 |
| fresh `kicad-cli sch export netlist` of the root vs `tests/fixtures/h7-pedal.net` | byte-identical with `(date`/`(source`/`(tool` lines masked; no annotation warning |
| `tests/draught/hierarchy-flags-multi-unit.test.ts` on a `git archive` of HEAD with `hierarchy-flags.ts` from c1097c0 | 1 pass, 3 fail (`component "ldo_vmid_u_vmid" has no pin "in+"`); with HEAD's file, 4 pass. Failing-first confirmed |
| `tests/circuits/h7-pedal.test.ts` on the same archive with `drafted-project.ts` from c1097c0 | fails: "every model component is drawn exactly once" sees U5 three times; the new control also fails. So the placedReferences change is load-bearing and its control bites |
| module `repair/replay.sh` into a new empty dir | exit 0; module root and `.kicad_pro` byte-identical (so root-flags.ts' rule 2 leaves the module's flag op-list and root unchanged) |
| module `verify-root.sh` | exit 0 |
| pedal `repair/replay.sh` into a new empty dir (alone) | exit 0; "every sha256 reached"; root d45839b4..., `.kicad_pro` f2c88fa3...; "every block sheet is unchanged by the root's assembly" |
| carrier sha256 | c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8, unchanged |
| `bun run typecheck` | exit 0 |
| port `verify.sh` | exit 0, 17 PASS |
| `bun test` | 3404 pass, 1 fail: tests/stripboard/temp-scratch.test.ts flagging `schgen-trial/comparator-controls.test.ts` only (the known failure; no new test file named) |
| `git diff --stat c1097c0..e24f6aa` on page sheets/SVGs and on drafted/h7-platform/h7-module | only `h7-pedal.kicad_sch` and `h7-pedal.svg` added; no page sheet or module byte changed |
| RECORD.md page status lines | root UNREVIEWED; 16 REVIEWED; codec_sup, sai_iso, codec UNREVIEWED; no removed line in the diff carries a status |

**Root page numbers 1, 2, 11, 22 ... 276: harmless, not an assembly defect.** Each is the add_sheet op's index in `01-assemble.json` plus one (entry 2, then +9 = 1 sheet op + 4 pins x 2 ops, and so on). The module's approved root carries the same pattern (`1, 2, 183, 194 ... 351`). The page attribute is a free-text label: kicad-cli's export numbers the sheets 1 to 20 in order (`(sheet (number "1") (name "/") ...)`, `(number "2") (name "/entry/")` ... in the fixture), the title block reads `Id: 1/20`, and the values are unique (no duplicate `(page ...)` on the root). Recording it as observed is right; nothing to fix here.

### Diagnosis: why MIDI_PIN4 is an error and MIDI_PIN5 a warning (measured)

The two stubs are structurally identical on the root (sheet pin, 5.08 mm wire, local label at the wire end; root lines 394-397). The difference is the pin count of the net on the page. Experiment (`t11b-review/midi_probe2.py`, scratch copies, the MIDI exclusion removed from the `.kicad_pro`):

| midi_i2c page | MIDI_PIN4's net pins | root label MIDI_PIN4 |
| --- | --- | --- |
| committed | R88-R91 pin 2 (4) | `label_dangling`, error |
| R90, R91 removed | 2 | `label_dangling`, error |
| R89, R90, R91 removed | 1 | `isolated_pin_label`, warning (and the hierarchical label's too), exactly as MIDI_PIN5 |

So KiCad 10.0.5 reports a root local label whose name appears once on the root, whose root subgraph holds no symbol pin (only a sheet pin), as `label_dangling` when its net has two or more pins and as the weaker `isolated_pin_label` when it has exactly one. MIDI_PIN5 (R92 alone) and the five SPAREs are one-pin nets; MIDI_PIN4 (four RA resistors in parallel) is not. This is structural, not specific to MIDI: ANY board port bound to exactly one block, with two or more pins, will draw this error on any C3 root assembled by `assemble-root.ts`. The allowance's model check (board port, exactly one block) states the right condition; the ruling's "not diagnosed" should be replaced with this.

### Strengths

- The hierarchy-flags fix is small and exact (`pinKey` for unit pins only, package pins unchanged), and its test genuinely failed before it (3 of 4) and covers the dual's own pin table, a single-unit pin and the module.
- `rootFlagPlacements` separates the placement decision from the op-list, so `kicad-pro.ts` keys the ST exclusion from the same function that places the flag rather than from a second copy of the rule; the module op-list byte-identity is tested (`root-flags-edge-slot.test.ts`) and confirmed by the module replay.
- The deleted `kicad-pro-refusals.test.ts` is superseded by `kicad-pro-root-keys.test.ts`, which holds every key part to the committed sheets and keeps the two remaining refusals (partner first, flag homed on a page); supersede-means-delete followed.
- `root-control.sh` edits only scratch copies (`mktemp -d` with trap), every negative control asserts the specific failure text, not just a non-zero exit.
- The replay now requires the NO INDEPENDENT NETLIST block to be absent, so the partition check against the new fixture is actually exercised on every replay.
- The `placedReferences` change throws on a unit placed twice with a real control on a committed sheet.

### Issues

#### Critical (Must Fix)

None.

#### Important (Should Fix)

1. **The root label allowance cannot tell the cause it states from a genuinely detached stub label; it excuses both.** draughting/pages/kicad-pro.ts:~199-207 (`labelExclusionKey`) reads the label's point and uuid from the root wherever the label is; draughting/pages/erc_match.py:55-59 matches on the label text alone; draughting/pages/erc-allowances.ts:~177-192 (`rootLabelProblems`) checks only the model. Measured (`t11b-review/detach.sh`): a scratch copy with MIDI_PIN4's root label moved 5.08 mm west, off its stub wire's end (`(at 203.2 68.58 180)` to `(at 198.12 68.58 180)`), `.kicad_pro` regenerated by `bun draughting/pages/kicad-pro.ts drafted/h7-platform/h7-pedal <copy>` (key x 2032000 -> 1981200), then `sh draughting/pages/verify-root.sh drafted/h7-platform/h7-pedal <copy>`: **exit 0, "every check passed"**. The `label_dangling` is excluded under CR-PEDAL-ROOT-MIDI-PIN4-ERC, root-netcompare passes (the net reaches one sheet, so its membership is unchanged; the export now names it `/midi_i2c/MIDI_PIN4`, not `/MIDI_PIN4`, and names are not compared), and the only trace is an `unconnected_wire_endpoint` warning, which `root_erc.py` never fails on. So the answer to "can it excuse anything but MIDI_PIN4's label_dangling?" is yes: it excuses a genuinely dangling MIDI_PIN4 label, a wiring fault the drawing would then carry silently. Control 5 (x one unit off) proves only that the committed key is position-sensitive, not that the excused violation is the stated one. The committed project is not affected (the committed key is at the stub point; the replay would also catch a changed root by sha), but the shared tool is meant to regenerate the key from whatever root it reads, and that is exactly where the hole is. Fix: in `labelExclusionKey` (or `rootLabelProblems`, given the root), require the label's point to equal the stub-label point `rootSheetOps(network, board)` writes for that block's sheet pin of the net (the same op-list `root-flags.ts` already checks against), and refuse otherwise, naming it; optionally also have verify-root require a board-port net to export under its root name `/<net>`. Add a control: the detached-label copy above must fail.

#### Minor (Nice to Have)

2. **CR-PEDAL-ROOT-MIDI-PIN4-ERC records the cause as "not diagnosed"; it is diagnosable and is now diagnosed** (section above). docs/h7-platform/decisions.md (the ruling's "What was measured"), RECORD.md root section ("Why MIDI_PIN4 ... is not diagnosed"), and drafted/h7-platform/h7-pedal/repair/tools/erc-allowances.ts header. Replace with the pin-count measurement, and note that the condition is structural (any one-block board port with two or more pins), which is what the model check already encodes. Also add to Alternative (2) what it measures to: on a scratch copy with the MIDI exclusion removed, no label but the stub wire kept gives 0 errors but an `unconnected_wire_endpoint` warning and the net exported as `/midi_i2c/MIDI_PIN4`; no label and no stub wire gives `pin_not_connected` (error) on "Hierarchical Sheet Pin 'MIDI_PIN4'" (`t11b-review/alt2_probe.py`). Alternative (2) therefore does not remove the need for a ruling; it trades the excluded error for a new error or for a dangling wire and a renamed net.

3. **CR-PEDAL-LM66100-ST-ERC-ROOT-KEY has no Why and no Alternatives** (decisions.md, the third appended entry: Label, Date, Decides, Costs if wrong, Set by, Carried in only). The other two drafted entries have both. Add Why (it carries out CR-PEDAL-LM66100-ST-ERC's own clause; every key value from a committed file, never an ERC run) and Alternatives (e.g. reading the uuid from an ERC report, which `kicad-pro.ts`'s "never from an ERC run" rule forbids; homing GND's flag on expr_ref, which changes a REVIEWED page's bytes).

4. **The key-form measurements are not re-runnable from the repository.** kicad-pro.ts (module comment, the PWR_FLAG partner and ROOT LABEL paragraphs) and both rulings state negative results: the 54 path combinations for the label key, and the aux path "/" or equal to the main's for the ST key. The probes that produced them (`label_probe.py`, `exclusion_probe.py`) are only in the implementer's scratchpad. The positive key IS measured on every run (root_erc.py requires each allowance matched exactly once and no unexcluded error), and controls 3 and 5 re-measure the nil-uuid and x-off negatives, so the honoured form is a measured, re-checked fact for kicad-cli 10.0.5, not a guess; but the "only this path combination" claim is a transcription with no tool behind it. CLAUDE.md: "The work that made an artifact is committed with it." Commit the probe under the pedal's `repair/tools/` (or add the aux-path and sheet-path variants as root-control controls).

5. **`placedReferences` defaults a missing `(unit ...)` to "1"** (tests/circuits/drafted-project.ts:+1094, `child(node, "unit")?.atoms[0] ?? "1"`). kicad-cli always writes `(unit N)` on a placed symbol, so this is a silent default the project's rules ask to be a refusal; throw naming the reference instead.

6. **Rule 2's slot check tests only an exact label point** (draughting/pages/root-flags.ts:~1010-1013): a stub wire, sheet pin or another sheet's box edge passing through the slot point would not refuse there. On the pedal the export and the flag probe prove the two rule-2 flags join only their own nets, so this is robustness for the next board, not a fault here.

7. **Process (self-reported, report concern 5):** several Bash calls ran Python heredocs containing `#`, against the standing rule. No repository harm (the replay and tests re-checked every touched file).

### Per-ruling recommendations

- **CR-PEDAL-ROOT-FLAG-EDGE-SLOT: adopt.** Supported (measured: 6 flags, one per net, on the root; no overlapping body-text pairs; module op-list and module root byte-identical, confirmed by the module replay). Why and four Alternatives stated, each with its cost. Narrow: applies only where rule 1 finds no stub, refuses when no slot is free (tested).
- **CR-PEDAL-ROOT-MIDI-PIN4-ERC: adopt with change.** The allowance is the right instrument (alternative (2) measured above does not remove the need for one), and its model check states the real condition. Changes: (a) bind the excused label to the stub point the arrangement writes for midi_i2c's MIDI_PIN4 sheet pin, with a detached-label control (Important 1); (b) replace "not diagnosed" with the pin-count diagnosis and record that the condition is structural (Minor 2); (c) record the alternative (2) measurements (Minor 2); (d) commit the key-form probe (Minor 4). The exclusion key itself is a measured fact, re-checked by every verify-root run, and controls 4 and 5 hold; the one-item form in the shared tools is limited to type `label_dangling`, sheet `/`, label = net, a board port bound to exactly one block, and one item `Label '<label>'`; the gap is only the one in Important 1.
- **CR-PEDAL-LM66100-ST-ERC-ROOT-KEY: adopt with change.** Supported and narrow (root-control controls 2 and 3; kicad-pro-root-keys.test.ts holds the key's parts to the committed root and refuses a partner named first or a flag homed on a page). Change: add Why and Alternatives (Minor 3); optionally commit the aux-path probe (Minor 4).

### Assessment

**Spec compliance:** ✅ Spec compliant.

**Task quality:** Needs fixes.

**Reasoning:** Everything the brief asked for is present and every named check passes when re-run (both replays, verify-root, all controls, fixture equal to a fresh export, failing-first tests confirmed, 17 PASS, only the known test failure). One Important gap: the new root label allowance, regenerated from a root whose MIDI_PIN4 label has been detached from its stub, lets verify-root pass, so it excuses more than the violation its ruling names.

Counts: Critical 0, Important 1, Minor 6.
