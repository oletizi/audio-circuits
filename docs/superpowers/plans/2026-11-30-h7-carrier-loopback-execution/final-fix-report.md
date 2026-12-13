Final fix wave report: h7 carrier loopback plan, after the final whole-branch review

Range: e88d7b01..61e04b26 (7 commits), all pushed to origin/feature/digital-pedal-platform. No AI attribution in any message (checked with git log over the range: 0 hits).

## Commits

- eb7da030 h7 carrier final fix wave: stale pointers and the CR-CARRIER-BLOCKS line (minors 1, 2, 3)
- 6bf7ae39 h7 carrier repair: layout.py reaches draughting/pages from the repo root (minor 4)
- 6219fceb h7: module-buck-startup without as const; carrier-rulings cycle comment (minors 5, 6)
- d1881c9b h7 carrier rulings test: VIN_IN, the contract minimum, gain error, input level, LDO dissipation (item-5 rulings-test minors, LDO dissipation, fixture path, DAC full-scale cross-check)
- b0dfbacf model: one exported prefix rule, prefixedName, used at every carrier site (item-5 T3 prefix rule)
- 38e95d75 h7 firmware requirements: point the PB15 and V9.1 claims at FB-AN2606 (item-5 T6)
- 61e04b26 h7 contract: blocker 10's derived nulls accepted by the final review (blocker 10)

## Findings

### Minor 1, TOOLING.md:1104: addressed
The sentence now names the transistor-preamp staged board's one-page draft, held to its sha256 by tests/draught/draw-pages.test.ts, matching tools/draught/draw-sheet.ts:8-10.

### Minor 2, pointers to deleted files: addressed
draughting/pages/erc_counts.py:4, render.sh:2 and verify.sh:8 each now say the carrier's copy was deleted at the loopback plan's Task 5 and is in git at 2edf28c8. Verified: the deleting commit is 89b08cf3 (Task 5a), whose parent is 2edf28c8, and all three files exist at 2edf28c8.

### Minor 3, CR-CARRIER-BLOCKS "Decides": addressed
Amended within the line: codec_5v also holds R_PFTPD (R43) and the PF_TRIP probe pad (TP10) since ruling 6, linking CR-CARRIER-PF-TRIP. R43 and TP10 were checked against carrier-board.ts:153 and codec-5v.ts:64-70.

### Minor 4, layout.py parents[4]: addressed
Both carrier files now use parents[5]. Verified:
- parents[4] resolved to drafted/ and parents[5] to the repository root;
- draughting/pages/page.py exists there;
- each layout.py imports standalone from /private/tmp.

repair/replay.sh was run into a new empty directory twice, after this commit and again at the end. Both runs printed "replay.sh: every sha256 reached", and every op-list was byte-identical.

The bug is in 16 pedal files, not the 3 the review named: adc_drv, codec, codec_sup, entry, expr_ref, fsw_led, in_fe, jacks_byp, ldo_vmid, midi_i2c, modsw, out, pf, prail, sai_iso and usb. None was changed. They are named in a new final section of drafted/h7-platform/h7-carrier/RECORD.md. The section went at the end of the file so that no existing RECORD.md line number cited elsewhere would move.

The 02-wire.py files use HERE.parents[4], and that path is correct.

### Minor 5, as const in module-buck-startup.ts: addressed
SLUSEA4D and MODULE_BUCK are now typed by the readonly interfaces Slusea4dFigures and ModuleBuckInputs. No `as` remains in the file.

### Minor 6, carrier-rulings.ts comment: addressed, with a correction to the review
The review said the cycle reasoning "still holds by a different path (carrier-rulings -> carrier-board -> pedal-board -> pedal-rulings)". That path is a chain, not a cycle. The actual imports are:
- pedal-rulings imports only cutOneBlock from carrier/cut-one.ts;
- cut-one.ts does not import carrier-rulings;
- carrier-rulings imports pedal-rulings for a type only.

So an import of the pedal board here would close no cycle. The real cycle is carrier-board.ts, carrier/codec-5v.ts and carrier/loopback.ts importing carrier-rulings. The comment now says exactly that, and records the old wording's correction.

### Rulings test (item-5): addressed, one part disputed
- The title now says VIN_IN, and the test states the claim as under the contract's VIN_MOD minimum.
- The hard-coded 7.93 is replaced by contractVinModMinV(). It reads rails[VIN_MOD].limits.minV from module-interface.json and throws on any other shape. The comparison stays against VIN_MOD's minimum because VIN_IN sits ahead of F1, so it is at least VIN_MOD.
- The swing-plus-offset check now includes (1 + DAC gain error), with a comment on why the ADC gain error does not enter.
- **SLAS533B 3 Vp-p: disputed as a "maximum", cited and asserted as a nominal.** The page was read from the PDF (scratchpad/task1-dl/pcm3060/pcm3060.pdf, footer "SLAS533B – MARCH 2007 – REVISED MARCH 2008") with pdftotext -bbox. In the p. 2 Recommended Operating Conditions row "Analog input level", the "3" has xMax 483.548, the same as VCC's nominal "5" (483.548) and NOM's header (483.564). MAX's header is at 519.276 and the 5.5 maximum at 519.320. So 3 Vpp is printed in the NOM column, and there is no MIN or MAX. The new constant recommendedInputLevel {nominalVpp: 3} says so in its cite and comment. The new test asserts that the bound with the DAC gain error, 2.25 Vp-p, is within it.

### LDO dissipation: addressed
The CARRIER_CODEC_SUPPLY besideF1Ma comment cites power.md:477-482, and power.md:482 is added to sources. A new test asserts four things:
- power.md:476 says 60.75 mA;
- power.md:477 gives the P formula;
- power.md:482 gives the 18 V 0.803 W row;
- the carrier's output load, 56.98 mA less the 0.8 mA IGND allowance, so 56.18 mA, is below 60.75 mA.

power.md:478 was tried as a source first; it is blank, and the sources test refused it.

### h7-pedal-ldo-shared.test.ts:11: addressed
The fixture path now goes through import.meta.dir. Verified by running the test from /private/tmp: 2 pass.

### carrier_ prefix rule: addressed
lib/model/include.ts exports three functions:
- prefixedName(prefix, local), which include() itself now names every id and net through;
- isPrefixedBy;
- localName, the inverse.

Each throws on an empty prefix or an empty local name, and localName throws on a name outside the block. A new carrierBlockPrefix(block) in carrier-rulings.ts refuses any block that CR-CARRIER-BLOCKS does not rule. It replaces the bare "sai_iso_" literal in rail-budget.ts.

Sites converted:
- rail-budget.ts: cutOne and saiIso;
- vbus-sense.ts;
- carrier-board.ts: CARRIER_POPULATION_NETS and the keptPedalDesignators filter;
- h7-carrier.test.ts: id, unprefixed and two filters;
- h7-carrier-loopback.test.ts: every template site and unprefixedBlock;
- h7-carrier-rulings.test.ts: two filters;
- tools/draught/drawing-pages.ts, pageText;
- draughting/pages/block-netcompare.ts.

New tests in tests/model/include.test.ts tie the helpers to include()'s output and check their refusals.

One copy is left unchanged: circuits/h7-platform/pedal/population.ts:117 and :213. It is a pedal file, and pedal files are out of scope here; the commit message names it. The other `${x}_` hits in the repository (circuits/transistor-preamp/parts.ts) are net-name suffixes, not this rule.

### firmware-facing-requirements.md:146: addressed
Amended within the line. It now says that neither "PB15 must not be held low at boot" nor the V9.1 cross-driving is in AN2606 Rev 71 Table 145, which gives PB15 only as USART1_RX in input pull-up mode, and that neither was looked for elsewhere in Rev 71. It points at open-items.md line 20, FB-AN2606. The file's pinned links are untouched. The port verifier printed 17 PASS, and its full output is byte-identical to the run before the edit.

### Blocker 10: addressed
The CONTRACT-FREEZE row, open-items.md:39, was amended within the line. The file stays at 146 lines, and it contains no control bytes (counted). The row now says:
- the 21 derived nulls were accepted by the final whole-branch review on 2026-11-30, with final-review.md in that plan's execution record;
- blocker 10 stays open only for the 19 missing nulls;
- the reviewer's caveat: pins 20, 21 and 40's port fields are missing under split spec line 475's literal reading, while 38 and 39's are derived, and the freeze decision may want to treat all five alike.

The summary clause "10 needs ..." now says that only a ruling on the missing nulls remains.

The classifier was also changed. Pins 38 and 39's derived port-field bases (moduleMcuPin, function and resetState) now also cite power.md line 31 or 55 and architecture.md line 191, and both lines were checked against their quoted text. resetState was included because it rests on the same NO_PORT step. The header records the acceptance.

The test changed only in comments and in the derived list's title. Both pinned lists are unchanged, and the classifier still prints 21 derived and 19 missing.

Not done: the review's optional suggestion that the resetState bases for pins 16-19 cite SPLIT 764 directly. The controller did not ask for it, and NO_PORT already names line 764.

### DAC full scale: addressed
analog.md:73 states "DAC full scale (differential) 1.6 × 5.024 = **8.038 Vp-p**". The full-scales test now checks that line's exact text for both the DAC and the ADC, and asserts that perVcc × vcc matches 8.038 and 3.014.

## Gates

- `bun run typecheck`: clean.
- Citing tests (tests/circuits/h7-*, two-block-project and tests/draught), before and after each doc edit: 602 pass before the wave, 604 pass after it, 0 fail.
- Model tests: 68 pass.
- `make -C boards/h7-carrier check`, `make -C boards/h7-pedal check` and `make -C boards/h7-module check`: all exit 0.
- Port verifier: 17 PASS.
- Carrier replay: every sha256 reached, both after minor 4 and at the end.
- No .kicad_sch, .svg or module-interface.json changes.
- The only changed files whose names contain "pedal" or "module" are:
  - circuits/h7-platform/module-buck-startup.ts (minor 5, ordered; a Task 6 file);
  - tests/circuits/h7-pedal-ldo-shared.test.ts (ordered).
- Full `bun test`: see the hand-back.

- Full `bun test`: 3484 pass, 1 fail (the known one: tests/stripboard/temp-scratch.test.ts flagging schgen-trial/comparator-controls.test.ts), 3485 tests across 330 files.
