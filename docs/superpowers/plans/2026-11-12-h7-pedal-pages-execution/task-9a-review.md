Task 9a review: usb, midi_i2c, fsw_led (commits 2a09b8a..33b210c)

### Spec Compliance

- ✅ Spec compliant. All three pages exist under `drafted/h7-platform/h7-pedal/` with their op-lists, intent, layout, wiring and generated files under `repair/<block>/`. `replay.sh` was extended (replay.sh BLOCKS and the three `repair_block` calls, diff lines 45828-45935). `verify.sh` exits 0 on each page with 0 model disagreements, 0 ports on the wrong net and 0 ERC errors and 0 warnings on the block sheet. Each page is rendered, has a `RECORD.md` section with status UNREVIEWED, and is committed and pushed (HEAD = origin = 33b210c, no AI attribution in the four commits). The midi_i2c section lists every undrawn part with its open row (RECORD.md table "Each part left undrawn, and the open row that holds it"), as the brief requires.
- ⚠️ Cannot verify from the diff: Task 9's Step 2 (the controller sends each page). That is the controller's step; progress.md says the renders were sent.

Checks run by this reviewer (scripts and logs are in /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/t9a-review/):

- **verify.sh on all nine pedal pages.** Each exits 0. componentIdentity, netMembership, pinIdentity and values are 0, 0, 0, 0 on every page. Ports on the wrong net are 0 on every page (usb 0/6, midi_i2c 0/9, fsw_led 0/7, interface 0/35, entry 0/4, pf 0/5, modsw 0/5, prail 0/5, ldo_vmid 0/6). Each `/<block>/` sheet under its one-block root has 0 errors and 0 warnings. No allowance excused anything ("0 ERC allowance(s)"). Each sha256 printed matches RECORD.md. Interface's `/` reads 0 errors and 64 warnings, as the 9a tables section says.
- **Pedal replay into a new empty directory** (`replay-pedal/`): exit 0, "every sha256 reached". Every draft matches its recorded sha256, the fifteen included. All nine sheets are byte-identical to the committed ones, so the six earlier pages are unchanged.
- **Module replay into a new empty directory** (`replay-module/`): exit 0, with 14 byte-identical lines (every sheet, the root and the .kicad_pro). `draughting/pages/verify-root.sh drafted/h7-platform/h7-module` printed "every check passed". The pedal's `erc-control.sh` printed "every control came out as stated".
- **Carrier sha256**: c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8, unchanged. The diff touches nothing under h7-module, h7-carrier or circuits/.
- **Renders**: each committed SVG is identical to a fresh `render.sh` of the committed sheet except for the `<title>` timestamp line.
- **net_strokes.py, old against new** (the tool at 2a09b8a, run from a scratch tree): the output is identical on all 13 module sheets and all 9 pedal pages. On pultec-low-boost the old tool exits 1 and the new one exits 0. On the usb draft the old tool raises a TypeError.
- **3V3_D survey** (script over `h7Pedal()`, plus the pin types in `h7-platform.kicad_sym`): 3V3_D's members are J2 pin 18 (connector), passives, TP6, J8 pin 1, and the VCC pins of TS3USB221RSER, SN74LVC1G07DBV and SN74LVC3G34DCT. All three VCC pins are `power_in`, and no `power_out` pin is on the net. CR-PEDAL-CROSS-PAGE-POWER-DRIVERS covers only a net driven by a `power_out` pin on another page, so it does not apply. CR-MODULE-PWR-FLAGS homes a flag where nothing on the board drives the net with a power output, and that is the case here, so the ROOT home is justified.
- **Rulings**: every `decisions.md#` anchor in the three new sections resolves to a heading in `docs/h7-platform/decisions.md` (34 anchors, 0 missing). The open-items lines 62, 73, 128 and 129 and the checklist lines 183, 187, 207, 208, 213, 214 and 217 hold the rows cited.
- **MIDI**: no connector, no CA-033 ferrite and no MIDI IN receiver is drawn. MIDI_PIN4 and MIDI_PIN5 end in hierarchical labels. J8 (j_midi, Conn_01x04) is drawn. The sheet's note text (midi_i2c.kicad_sch line 1664) is the text RECORD.md quotes, word for word. It names CR-PEDAL-MIDI, CR-PEDAL-I2C-EXPANSION, CR-PEDAL-POPULATION class 2 and the open rows, which is what CR-PEDAL-MIDI ("The page says so") and CR-PEDAL-POPULATION ("drawn, with a note that it is not fitted") require. The model's midi-i2c.ts lines 75-86 match the RECORD's part and value list.
- **Sheet contents**: usb has 4 no-connects, midi_i2c 1 and fsw_led 0, as RECORD states. No page carries a power symbol. midi_i2c has two top-level texts (the caption and the note).
- **RECORD.md**: 0 NUL bytes and 0 CR bytes. None of the six forbidden words appears in any added non-SVG line.
- **Full checks**: `bun run typecheck` is clean. Port `verify.sh` gives 17 PASS. `bun test tests/draught/net-strokes-mirror.test.ts` passes (1 pass). Full `bun test`: 3314 pass, 1 fail. The one failure is the known `tests/stripboard/temp-scratch.test.ts:228`, flagging only "schgen-trial/comparator-controls.test.ts: 1 unnamed site(s)".

### Strengths

- The three shared-tool changes are narrow and fail loudly:
  - net_strokes.py refuses an unknown mirror atom.
  - `Wiring.note` refuses multi-line, empty or quoted strings.
  - text_edits.py refuses a note count that differs from `layout.NOTES`.
  - The caption regex is tightened so a note cannot be taken for the caption.
- The claim that no approved sheet changes holds. It was checked by replay (module 14/14, pedal 9/9 byte-identical) and by the old-against-new tool comparison above.
- The midi_i2c section handles the omissions the brief set:
  - It measures MIDI_PIN4 and MIDI_PIN5 under ERC instead of assuming an allowance is needed.
  - It records that the assembled root (Task 11) will probably need one.
  - It does not add an allowance this page does not need.
- Each `lib_symbol_mismatch` (U14, Q9, Q7/Q8) is explained with a measured field table against the installed child and parent symbols. Each names the trap it sets for a later footprint or BOM output, for example SOT-666 against SOT-23-6 on U14, and TP0610T's ratings against AO3401A's on Q9.

### Issues

#### Critical (Must Fix)

None.

#### Important (Should Fix)

None.

#### Minor (Nice to Have)

1. **The test's docstring states a false cause.** `tests/draught/net-strokes-mirror.test.ts:9-11` says: *"Measured: the tool before the change exits 1 on it with that TypeError"*, where "it" is pultec-low-boost. Measured here, the old tool on pultec-low-boost exits 1 with `net_strokes: net GND carries [... (color 130 50 170 1) ..., ... (color 70 70 70 1) ...] on the draft - not choosing`. That is the two-stroke refusal, not a TypeError. The TypeError is real on the usb draft (also measured), so the docstring has mixed up the two sheets. The test's assertions are unaffected: the old tool still fails the test. The fix is to say what the old tool does on this sheet, since the mirrored pot's pin lands on another net's wire and GND gets two strokes. CLAUDE.md ("a stale cause is worse than a stale count") is why this is worth correcting. The RECORD wording, "five the former tool stopped on", is accurate.
2. **A figure in the usb section does not match a re-run.** RECORD.md, the usb table, row "wires, total length", reads "71, 1115.06 mm". `verify.sh` on the committed usb sheet reports "wires 71; total length 1120.14 mm", which is 5.08 mm more. Wires, corners (19) and junctions (24) match. The figure was probably taken before a last wire change. The midi_i2c figure (706.12) and the fsw_led figure (546.10) match. The fix is to correct the figure; the sheet does not change.
3. **text_edits.py does not account for a mirrored part's field justification.** It compensates for rotation and not for mirror. usb's U15 works around this by writing `"right"` to get left-justified text (`repair/usb/layout.py`, the FIELDS comment and the U15 entry). The implementer recorded it (report concern 5; RECORD "A mirrored part"). Every later mirrored part's layout author must know this trap. Either flip the justification in the tool for a left-to-right mirror (and re-run the module replay), or make text_edits.py refuse a justified field on a part mirrored left to right unless the layout declares it was written pre-flipped. This is a tooling matter and not a drawing judgement.
4. **The mirror test is narrow.** `tests/draught/net-strokes-mirror.test.ts:30-33` checks only the set of net names. On this fixture that is enough to catch the regression, because a dropped reflection makes the tool refuse. It does not check that the mirrored pot's nets get the draft's stroke. A larger test could check one pin of the pot, or check J7 on a small committed mirrored fixture, against its expected stroke.
5. **The AO3400A symbol ruling does not list the fsw_led positions.** CR-PEDAL-SYMBOL-AO3400A (decisions.md line 1866), cited for Q7 and Q8 on fsw_led, has a "Costs if wrong" that lists Q_PFG, Q_PFR, Q_VDIS, Q_MSWD, Q_BYP and Q_MIDI, but not Q_LED1 or Q_LED2. Its Decides clause covers the part in general, so the citation holds. Only the cost list is incomplete. That text is from Task 2, not from this diff, so the controller should amend it (as an appended Amended entry, per the progress.md ruling on line-number citations).
6. **Process slip (self-reported, report concern 7).** Two Bash heredocs contained `#`, against the standing instruction. No file was affected, and RECORD.md was checked for NUL and CR bytes (0 and 0).
7. **Carried, not this task's.** The pedal pages are still not registered in `tests/circuits/drafted-render-binding.test.ts` (7a concern; the file lists only h7-module at line 29). There is also no `bun test` coverage of the pedal pages until the root exists. Both stay with the controller.

### Assessment

**Spec compliance:** ✅ Spec compliant.

**Task quality:** Approved

**Reasoning:** All three pages pass the electrical gate: the model comparison is 0/0/0/0, 0 ports are on the wrong net, and the block sheets have 0 ERC errors and 0 warnings. The replays reach every committed sha256, with the module, the carrier and the six earlier pedal pages byte-identical. The shared-tool changes were checked old against new. The 3V3_D root home and the MIDI omissions are justified by the rulings and by measurement. What remains is a false cause in a test docstring, one wrong figure in the record, and tooling hardening, none of which touches a sheet.
