# Task 9 review — two drafted bench-experiment pages, the tool fixes, and the verdict record

Reviewer: task reviewer for Task 9. Range reviewed `937af9bd..ff24b2d5` on `feature/pt2399-core`.
Read before reviewing, in order: the brief, the implementer's report, the review package, then
`EVALUATING-DRAWINGS.md`, the relevant sections of `TOOLING.md`, `docs/schematic/verdicts.md` and
`CLAUDE.md`.

**The writer of this review did not produce either drawing and is not a qualified reviewer of
either. Nothing below is a judgement of a page** — only what was measured, what was verified
against the repository, and where a claim about a page does not hold.

---

## Verdict 1 — spec compliance: ✅

Every file the brief named exists, and the deviation it could not have anticipated is recorded in
five places with the refusal that forced it verified.

| brief step | state | how verified |
| --- | --- | --- |
| 1. confirm the pinned toolchain | ✅ in fact, ❌ unrecorded (M5) | I ran `make draught-doctor`: *"every tool pinned in draughting/tools.lock.json matches"* |
| 2. intent written and checked against the model | ✅ | `repair/draft.ts:112-120` writes both intents under `build/draw/`; `bun test tests/circuits/bench-drawing-inputs.test.ts` → 5 pass / 0 fail; `replay.sh:26-32` refuses unless the committed `intent.json` equals the freshly derived one |
| 3. draft more than one arrangement | ✅, as deviated | three variants per circuit, `repair/variants/make.sh` + `make_variants.py` committed; which was taken and why is in both `RECORD.md`. The deviation is real — see below |
| 4. re-paper to US Letter, render, look at it | ✅ | `draftRenderMeasure` is the repository's own (`tools/draught/draw-sheet.ts:42` calls `repaperToUSLetter`); `paper_fit.py` reports `fits: yes` on both; three render-driven revisions recorded, each found in a crop |
| 5. verification set before and after each repair | ✅ | `RECORD.md` carries the before/after for the ground-rail revision (80→76 wires, 1066.80→969.01 mm, 28→26 junctions) and states plainly that the other two moved no number |
| 6. commit repair and page together | ✅ | every `TOOLING.md` §5.5 item present: `01-place.json`, `02-wire.json`, every script, the intent, `REPLAY.md`, and a replay that reaches the sha256 |
| 7. hand the render over and stop | ✅ | implementer stopped at step 7; the controller showed and recorded. §4's ordering honoured per the record. One departure from `TOOLING.md` §6 — see I4 |
| 8. repeat for the second circuit | ✅ | both directories complete and symmetric except `symbol_pins.py`, which only the VCO needs |

**The brief's step 3 really is impossible as written, and the substitute really does restore the
net.** `draughting/copperhead/src/kicad/draft/ir.ts:334` adds a finding for `net.pins.length < 2`,
and `ir.ts:481` (`if (findings.length) return { ok: false, … }`) makes it fatal — both read.
The LFO's `CV_OUT` label is on the page (`label_survey.py`: *1 label on 1 net, `CV_OUT` local at
(243.84, 58.42)*) and the VCO's `CV_IN` likewise. **But the mechanism the records name as the proof
of that is not the one that works — see C1.**

**Every global constraint holds, checked rather than assumed:**

- `bun run typecheck` — clean. No `any` type, no `as Type` (only `as const` in `netcompare.ts:46`),
  no `@ts-ignore` in either new TS file.
- Imports: explicit relative with `.ts`; the only extensionless ones are `node:` builtins.
- No fallback and no mock data; every refusal names what is missing (`draft.ts:71-93`,
  `opgen.py` throughout).
- Longest authored file is `repair/opgen.py` at 425 lines, under 500.
- No `bomConditions`, no `railBoundResistorWatts` in either circuit directory.
- No change under `circuits/pt2399-core/`, no `boards/<name>/`, no `perfboard.json`, no SPICE deck —
  `git diff --name-only 937af9bd..ff24b2d5` has none.
- No AI attribution in any of the six commit messages (`git log --format='%h|%s|%b'` grepped for
  `co-authored`, `claude`, `generated with`, `session` — none).
- `tests/kicad/symbol-names.test.ts` — 10 pass / 0 fail.
- Working tree clean; no `.kicad_prl` committed.

**Every figure in both `RECORD.md` files reproduces.** I ran `sh repair/verify.sh` on each committed
page from the working tree. LFO: sha256 `f04f6f23…b2b808`, 76 wires / 969.01 mm, 13 corners,
26 junctions, 0 crossings, 0 T-meetings, 0 orphan dots, 0 pins on a wire interior, 0 collinear
overlaps, 20 wire groups / 0 with more than one stroke, 34 symbols (27, 5, 2), 68 pins (61 on
parts), ERC 0 errors / 8 warnings (7 `lib_symbol_issues`, 1 `isolated_pin_label`), `fits: yes`,
netcompare `binding differences 0`. VCO: sha256 `d6a7171a…6ac60b96`, 76 wires / 662.94 mm,
18 corners, 17 junctions, 35 symbols (21, 12, 2), 63 pins (49 on parts), 24 groups / 0, 2 labels on
2 nets, all three `PIN GEOMETRY IDENTICAL`, `fits: yes`, `binding differences 0`. **Not one figure
differed.**

**Every sha256 in `docs/schematic/verdicts.md` matches the bytes on disk** — both sheets, both
`.kicad_pro`, and both shown PNGs (`940e4bff…a49a`, `214d790c…7db09`). And the committed renders
are renders of the committed sheets: I re-exported both SVGs with the pinned `kicad-cli` and
diffed against the committed files with the export-time line masked — 0 differing lines on both.

**On the controller's three rulings.**

1. **Not using `make draw` — sound, and the mechanical pieces were called, not reimplemented.**
   `repair/draft.ts:117` calls `draftRenderMeasure`, which is `make draw`'s own per-sheet sequence
   (`tools/draught/draw-sheet.ts:33-73`), including `repaperToUSLetter` at line 42, the whole point
   of the check. The repair reuses `draughting/pages/pins.py`, `net_strokes.py`, `counts.py`,
   `depth.py`, `erc_counts.py` and `draughting/measure/*` including `selftest.py` first. Only
   `page.py`/`text_edits.py` are reimplemented, and the stated reason checks out (`page.place_ops`
   refuses a draft carrying power symbols; both pages carry 7 and 14). **The ruling has one
   unrecorded cost: I2.**
2. **Committing the pages as "unreviewed" before he saw them — sound.** `EVALUATING-DRAWINGS.md`
   §5 forbids an agent advancing a status, not committing bytes; §1 makes *unreviewed* a state
   rather than an absence; and `TOOLING.md`:495-499 (*"a scratch directory is never the only
   copy"*) binds in the other direction. The pages were committed with a status naming them
   unreviewed, and neither commit message nor record claimed more.
3. **`ff24b2d5` does not smuggle a state claim.** The word *approved* appears in the new entry
   only inside his own earlier quoted words (*"schematics approved"*), attributed — which §2
   permits. `verdicts.md:1112-1117` declines the inference explicitly and puts the question to him,
   which is what `verdicts.md:40-42` requires. Both `RECORD.md` status lines are his four words
   and nothing else. **One inference is present and is disclosed rather than hidden**:
   `verdicts.md:1110` reads *"looks good"* as covering both pages. The question put to him was
   *"Do you give a verdict on either page?"*, so the scope of a single unqualified answer is
   genuinely open; the entry says so, cites the precedent it is reasoning from, and leaves the
   resolution to him. That is the handling the file asks for, and it is the kind of thing worth his
   one-line confirmation.

---

## Verdict 2 — task quality: NOT APPROVED

1 Critical, 4 Important, 7 Minor. **No finding requires editing either `.kicad_sch`** — which
matters, because the verdict is bound to each sheet's sha256 and any edit would void it. Every
correction below lands in a comment, a record or a tool, and none of them changes a byte of either
sheet or of `intent.json`, so `replay.sh` still reaches both recorded hashes afterwards.

The work is of unusually high quality on everything the records can be checked against: every
measurement re-derives, the replays are byte-exact, the deviation is honestly flagged rather than
buried, and the implementer's own wrong fix is recorded as a wrong fix with its mechanism deleted.
The findings are concentrated in one place — **claims about what guards what.**

### Critical

**C1. The check named as the proof that the withheld port net came back cannot fail, and it is
named in six committed places.**

- `drafted/cmos-chaos-lfo/cmos-chaos-lfo/repair/draft.ts:47-48` — *"the repair's local label on
  `SW2.2` is the only thing putting `CV_OUT` on that export, and if the label were missing or on
  the wrong pin the comparison fails on net membership."*
- Same sentence at `drafted/vco-current-drive/vco-current-drive/repair/draft.ts:47-48`,
  `drafted/cmos-chaos-lfo/cmos-chaos-lfo/repair/REPLAY.md:55`,
  `drafted/vco-current-drive/vco-current-drive/repair/REPLAY.md:59`,
  `drafted/cmos-chaos-lfo/cmos-chaos-lfo/RECORD.md:166-167`,
  `drafted/vco-current-drive/vco-current-drive/RECORD.md:170`.

**Measured.** I copied the committed LFO sheet to a scratch directory, deleted the single line
`(label "CV_OUT" …)` (sheet line 2693), exported with the real `kicad-cli` and ran the page's own
`repair/netcompare.ts` against that export:

```
sheet: 20 nets, 61 pins, 21 components; … binding differences 0
exit=0
```

**Why it cannot fail.** `compareSheetToModel` compares net partitions as multisets of **member
sets** and ignores net **names** entirely (`lib/kicad/sheet-agreement.ts:223-225`, and
`:482-486` where the two partitions are differenced). Without the label, `kicad-cli` gives the
orphaned pin its own singleton net — I confirmed the export names it
`unconnected-(SW2-B-Pad2)` — and `sheet-agreement.ts:183-187` and `:422-425` document that
behaviour and deliberately fold such singletons into the model's partition. The model's `CV_OUT`
net is also a singleton `{SW2.2}`. The two partitions are therefore identical with the label
present or absent. The same reasoning makes it blind to the label being moved to another net's
wire, since a lone label changes no connectivity.

**This is the exact failure `draft.ts:39-41` sets out to avoid**, three lines above the false
claim: *"a check that cannot fail is worse than no check, so it is not written here."* It then
writes one as item 3 of three *"things that CAN fail."* Under `CLAUDE.md` — *"Evidence must be a
check that could have failed"* — this is a false green in the register's own sense, and it is the
load-bearing defence of the task's one deviation from the brief.

**The artifacts are not wrong; the claim about them is.** Three guards that genuinely do fail
exist and should be named in its place, all verified:

- `repair/opgen.py:208-216` — the label must sit on exactly one wire end, that wire must be drawn
  for that net, and the label set must equal `layout.LABEL_NETS` exactly, one each.
- `repair/replay.sh:46-52` — byte-identity with the committed sheet, which binds the committed page
  to that generator run. Controller re-ran both after `ff24b2d5`; I did not re-run them.
- ERC: stripping the label takes the page from **0 errors / 8 warnings** to **1 error
  (`pin_not_connected`) / 8 warnings (one now `unconnected_wire_endpoint`)** — measured. `verify.sh`
  prints the error count on every run, and `RECORD.md`'s recorded `ERC errors 0` is therefore a
  figure that moves if the label goes.

**What to do:** correct the sentence in all six places to name those three, and say plainly that
`netcompare.ts` is blind to a one-pin net's name because `compareSheetToModel` compares members and
not names. Do not change either sheet.

### Important

**I1. `counts.py`'s blast-radius claim is wrong in both of its particulars.**
`draughting/pages/counts.py:24-25` states *"the six committed Pultec pages, the staged preamp page
and the h7 carrier draft all carry `copperhead_power:` lib ids."* Measured:

- There are **five** drafted Pultec pages, not six (`find drafted/pultec -name '*.kicad_sch'`).
- **No** h7-carrier sheet carries a `copperhead_power` symbol instance.
  `drafted/h7-platform/h7-carrier/carrier.kicad_sch` has 0 occurrences of
  `lib_id "copperhead_power`, and counts **31 (31 parts, 0 power, 0 flags)** under both the old and
  the new predicate — the fix changes nothing about it. Its committed
  `RECORD.md:282` figure is unaffected.

Repeated at `drafted/cmos-chaos-lfo/cmos-chaos-lfo/RECORD.md:173-175` and
`drafted/cmos-chaos-lfo/cmos-chaos-lfo/repair/REPLAY.md:68-71`. This is the shape `CLAUDE.md` calls
out directly — *"a stale cause is worse than a stale count"* — in a committed code comment that
tells the next reader where else to look.

**The fix itself is correct, and I verified it on six sheets.** Old vs new predicate:
staged preamp 38 (38,0,0) → 38 (34,2,2); pultec-mid 44 (44,0,0) → 44 (39,4,1); pultec-hi-boost
32 (32,0,0) → 32 (27,4,1); h7-carrier unchanged; LFO 34 (34,0,0) → 34 (27,5,2); VCO 35 (35,0,0) →
35 (21,12,2). The LFO and VCO figures match their `RECORD.md` exactly. **Collateral is minimal:**
the Pultec records carry only total symbol counts, not the parts/power/flags split, and the staged
preamp's `RECORD.md:66` after-column already reads `38 (34 parts, 2 power, 2 flags)` — the
post-fix value.

**I2. Both new pages sit outside every automated gate, and nothing in the repository records it.**
This is the unpriced cost of ruling 1, and I agree with the ruling — but the cost belongs in the
record.

- `tests/circuits/drafted-kicad-round-trip.test.ts:59` keys its subjects by **board** (`BOARDS`,
  each with a declared `"sch"` and netlist fixture). `CLAUDE.md` names that test as the answer to
  *"whether a drafted page still says the circuit the model says."* Neither new page is in it and
  neither can be, because neither circuit is a board.
- `tests/circuits/drafted-render-binding.test.ts:29` (`PROJECTS`) likewise. Nothing ties either
  committed `.svg` to its sheet's bytes by a check. (Partly mitigated: `verdicts.md:1106-1108`
  records the shown **PNG** sha256s, which is a stronger binding than the SVG test gives, and I
  confirmed both renders match their sheets today.)
- `grep -rn "cmos-chaos-lfo\|vco-current-drive" tests/ Makefile make/` returns only
  `bench-drawing-inputs.test.ts` and the two analysis tests — nothing that touches a `.kicad_sch`.

So the **only** check on either page is a hand-run `repair/verify.sh` that nothing invokes, and no
`RECORD.md`, `REPLAY.md`, verdicts entry or report says so. `grep -rn "make check\|bun test"` over
both page directories and the verdicts entry returns nothing. Record it where a reader of the page
will see it, and say what would have to change for a future `make check` arm to cover a non-board
page.

**I3. `symbol_pins.py` reports and never gates, its normal state is SKIPPED, and `RECORD.md`
overstates it.** `drafted/vco-current-drive/vco-current-drive/RECORD.md:75` says *"it runs in
`verify.sh` on every pass"*.

- `drafted/vco-current-drive/vco-current-drive/repair/symbol_pins.py` prints
  `PIN GEOMETRY DIFFERS` and exits 0. `verify.sh:64-65` fails only if the `grep` matches nothing,
  so a real divergence prints a line and the script still exits 0. Which pin number sits where is
  the one part of a symbol carrying an electrical claim — the script's own docstring says so — so
  this is the one measure here that §3 would permit to gate.
- `verify.sh:63` guards on `build/draw/vco-current-drive/sym-lib-cache`, and `build/*` is
  gitignored (`.gitignore:6`). On a fresh checkout the check **always** skips until someone runs
  `draft.ts`. The skip message at `:67-68` is loud and correct — but `verify.sh:71` then prints
  `verify.sh: every step ran` in both the skip and the DIFFERS case, which is the sentence
  `CLAUDE.md` forbids (*"a skipped check must never look like a passing one"*).

**I4. The reviewer was shown whole-page renders with no crops, against `TOOLING.md`:510.** That
line reads *"Send the page, the crops of every region you changed, and the question."*
`docs/schematic/verdicts.md:1104-1108` names only `cmos-chaos-lfo.png` and
`vco-current-drive.png`. Both pages' own records state the thing that makes this matter:
`drafted/cmos-chaos-lfo/cmos-chaos-lfo/RECORD.md:151` (*"Nothing in the verification set sees
this. It was found by looking at a crop"*) and
`drafted/vco-current-drive/vco-current-drive/RECORD.md:155` (*"Both were found in a crop and were
invisible at whole-page zoom"*) — which is why each page commits a `repair/crop.sh`. So the three
revisions driven by crops were never shown in the form that revealed them.
`EVALUATING-DRAWINGS.md` §4 is satisfied (renders first, a question and nothing else); `TOOLING.md`
§6 is not. **This bears on what the verdict covers**, and is worth raising with him in the same
breath as the scope question already put to him.

### Minor

**M5 is the only one I verified by running something; the rest are read off the files.**

- **M1.** `drafted/cmos-chaos-lfo/cmos-chaos-lfo/repair/opgen.py:13-14` justifies keeping two
  425-line copies with *"Two sightings are not yet a pattern (`TOOLING.md`: 'a class of repair
  earns automation once it has been seen on two boards')"*. `TOOLING.md:1256` says the opposite:
  two sightings **do** earn automation, and *"One sighting is not a pattern."* The quote is
  accurate and the inference from it is inverted. `cmp` confirms the two copies are byte-identical
  today and nothing in the repository would detect a divergence. There is a real counter-argument
  the file does not make — a shared module would put every committed page's byte-reproducibility
  behind one file — and that argument, not the misread one, is what should stand there.
- **M2.** The shared `opgen.py` carries LFO-specific prose that is false in the VCO copy: `:7-8`
  *"A one-page board draws power symbols and, here, exactly one label"* — the VCO page carries two
  (`CV_IN` and `VCO_DRIVE`, per `label_survey.py`); and `:216`'s refusal calls `label_nets` *"one
  per withheld net"* although `VCO_DRIVE` is a two-pin net that was never withheld. A concrete
  instance of M1's drift risk, already present on day one.
- **M3.** `drafted/cmos-chaos-lfo/cmos-chaos-lfo/repair/draft.ts:64` says the withheld nets are
  *"each named here and nowhere else, with the pin the repair puts their label on."*
  `drafted/cmos-chaos-lfo/cmos-chaos-lfo/repair/layout.py:142` (`EXTRA_PINS`, the entry
  `"SW2.2": "CV_OUT"`) and `:148` (`LABEL_NETS = ["CV_OUT"]`) name the same net and the same pin
  again, in a second language, with no cross-check between the two declarations. Same in the VCO
  copies.
- **M4.** `draughting/pages/counts.py:29` describes its own new mechanism wrongly — *"the test is
  now a suffix match on the library name"*. It is an exact membership test on the library name
  (`:31-35`); the suffix match is on `:PWR_FLAG` (`:38-39`). The conclusion it draws from it (a
  third drafter with a third prefix is still missed) is correct for the code as written.
- **M5.** Brief step 1 is not recorded anywhere — no `RECORD.md`, `REPLAY.md` or report mentions
  `make draught-doctor` — and neither `replay.sh` nor `verify.sh` checks the toolchain against
  `draughting/tools.lock.json`, although both `REPLAY.md`:9 cite it. **I ran it: every pinned tool
  matches**, so the expectation holds in fact. Contained rather than harmless: a replay under a
  different copperhead or akcli fails loudly on the byte comparison rather than silently.
- **M6.** `EVALUATING-DRAWINGS.md` §2's banned vocabulary appears in agent voice in four committed
  places, each in a non-verdict sense: `repair/crop.sh:5` and `repair/REPLAY.md:32` (LFO) / `:34`
  (VCO) — *"A whole-page render at a readable width is not a readable page"*; `repair/render.sh:22`
  — *"a skipped render must not look like a clean one"*; `repair/variants/make.sh:12` — *"it does
  not say one variant was better than another"*. None is a quality claim about either page and the
  last is a disclaimer, but §2 is explicit that *"the ban is on the vocabulary rather than the
  intent"*, and each of these is easy to rephrase. (`layout.py`'s *"clear of the pot wipers"* is the
  spatial sense and I do not count it. The report's `task-9-report.md:206` *"Checked clean
  afterwards on four sheets"* is the same class, in a gitignored file.)
- **M7.** `docs/schematic/verdicts.md:32` — *"So all four of the pages below that carry a positive
  verdict are approved"* — is a figure in prose that this change makes staler. It was already
  stale before Task 9 (the file carries *"schematics approved"* over fourteen h7-seed-bench sheets
  at `:1111`), so this is pre-existing and not Task 9's defect, but the task added a positive
  verdict without noticing it. `CLAUDE.md`: a figure in prose is a transcription with a date on it.

### Things I checked and found nothing wrong with

- **The superseded `--prefer-lib` mechanism is deleted, not stubbed.** `grep -rn "prefer.lib"`
  over the whole repository returns three hits, all prose describing the deleted flag
  (`draughting/pages/pins.py:16`, `:24`, `vco-current-drive/RECORD.md:178`) and no code.
  `draughting/pages/pins.py:50-52` now reads each instance's own `(mirror …)` node; the mirror
  algebra is right (`mirror y` → `-dx`, `mirror x` → `-dy`) and is cross-checked per instance
  against akcli, refusing on disagreement with a message that names the instance's transform and
  tells the reader to check the mirror node first (`:65-71`). *Supersede means delete* — satisfied.
- **The `draftIntentOf` guard is adequate.** `draft.ts:71-93` refuses if the withheld net is gone,
  renamed or has grown a second pin, and refuses if **any other** kept net has fewer than two
  pins — so a new one-endpoint net cannot be dropped silently. It runs on the replay path
  (`replay.sh:23` passes one argument, so `argv[3]` is undefined and the derivation runs).
- **The duplicate-label survey is no longer truncated.** `verify.sh` runs `label_survey.py` whole,
  with the comment naming the `tail -4` that cut `CV_IN` off a two-label page. Confirmed by
  running it: the VCO prints both labels.
- `prefer`, `TODO`, dead imports and unused exports: nothing beyond M3's duplicated declaration and
  `opgen.unmirror_units`, which the LFO page does not call (the price of the deliberate byte-identity;
  folded into M1/M2 rather than counted separately).

---

## What I could not verify

- **⚠️ Cannot verify the message that carried the renders.** `verdicts.md:1104-1105` claims both
  renders went in one message *"carrying only the question 'Do you give a verdict on either page?'",
  with no summary and no measurements ahead of them"*, and `:1109` that no sheet changed between
  showing and verdict. The sha256s all check out and the working tree is clean, but the message
  itself is outside the repository. I would need the session transcript. I4 is a finding about what
  the **record** says was sent, which is checkable and is what will be read later.
- **⚠️ Did not re-run either `replay.sh`.** The controller re-ran both after `ff24b2d5` and reports
  byte-for-byte matches at the recorded sha256s. No finding of mine turns on it. The replay is also
  the one piece of the committed chain a reviewer cannot confirm from the artifacts alone, so if
  the C1 correction touches `repair/draft.ts`, re-run both afterwards and confirm the hashes are
  unchanged — a comment edit should not move them, and it would be a finding if it did.
- **⚠️ Did not attempt a page-level judgement of either drawing**, and may not: both have a
  verdict from the only qualified reviewer, recorded verbatim, bound to the exact bytes on disk.
