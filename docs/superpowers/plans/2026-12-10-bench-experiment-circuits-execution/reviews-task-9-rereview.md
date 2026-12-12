# Task 9 — scoped re-review of fix round 1 (`ff24b2d5..d33604f3`)

Re-reviewer for fix round 1. Scope: one verdict per listed finding, plus new Critical/Important
breakage introduced **by the fix diff itself**. Everything else is a deferred note at the end.

**Not a reviewer of either drawing.** No statement below is a judgement of a page; neither
`.kicad_sch` was opened for evaluation, and both carry the owner's recorded verdict.

Read first, in order: `task-9-review.md`, `task-9-report.md` (fix section), the fix diff,
`EVALUATING-DRAWINGS.md` §2–§5, `TOOLING.md` (verification set / step 5.5 / step 6),
`CLAUDE.md`.

**Artifact constraint held.** `git diff --name-only ff24b2d5..d33604f3` contains no `.kicad_sch`,
`.kicad_pro`, render or op-list. Both sheets still hash to the bytes the verdict is bound to:
`f04f6f23290be4fe0aff7bdd85f718f55ca610f5bdaf66780955587f14b2b808` and
`d6a7171a21e01b2bec57eed82b095d64b2068067f96657ad4980b6c06ac60b96`. Every falsification below was
run on a scratch copy under `/private/tmp/claude-501/s/033689413881/scratchpad/`, or perturbed and
restored from `HEAD` within one script. Final `git status --porcelain` is empty.

---

## Verdicts

| finding | verdict | checked at |
| --- | --- | --- |
| C1 (Critical) | **ADDRESSED** | all six sites, below |
| I1 | **ADDRESSED** | `draughting/pages/counts.py:29-41` |
| I2 | **ADDRESSED** (recorded, not closed — as required) | `drafted/cmos-chaos-lfo/cmos-chaos-lfo/RECORD.md:208-222`, `drafted/vco-current-drive/vco-current-drive/RECORD.md:223-237` |
| I3 | **ADDRESSED** | `symbol_pins.py:72-78`, `verify.sh:77-91`, `verify.sh:94-102`, `RECORD.md:75-87` |
| I4 | **ADDRESSED** (implementer did not touch `verdicts.md`) | `git show --name-only d33604f3` → 23 files, none under `docs/` |
| M1 | **ADDRESSED** | `opgen.py:14-26`, `tests/circuits/bench-repair-opgen-copies.test.ts` |
| M2 | **ADDRESSED** | `opgen.py:7-9`, `opgen.py:276-280` |
| M3 | **ADDRESSED** (folded into C1) | LFO `draft.ts:94-98`, VCO `draft.ts:95-99` |
| M4 | **ADDRESSED** | `draughting/pages/counts.py:39-41` |
| M6 | **ADDRESSED** at the five listed sites + three more | below |
| M5 | **NOT ADDRESSED** — expected; the controller's, deliberately deferred | no `tools.lock`/`draught-doctor` reference in either `replay.sh` or `verify.sh`; `grep -rn draught-doctor drafted/cmos-chaos-lfo drafted/vco-current-drive` → nothing |
| M7 | **ADDRESSED** by the controller in `8df8e1e7` | `docs/schematic/verdicts.md:31-61` |

### C1 — all six sites, each read

The false sentence is quoted and refuted in place rather than deleted, which is why
`grep "only thing putting"` still returns three hits — all inside a struck quotation.

| site | line | state |
| --- | --- | --- |
| `drafted/cmos-chaos-lfo/cmos-chaos-lfo/repair/draft.ts` | 38-57, 76-77 | corrected; "FOUR THINGS THAT CAN FAIL" with each guard's reach |
| `drafted/vco-current-drive/vco-current-drive/repair/draft.ts` | 38-57, 77-78 | same, plus the `CV_IN` vs `VCO_DRIVE` distinction |
| `drafted/cmos-chaos-lfo/cmos-chaos-lfo/repair/REPLAY.md` | 56-68 | corrected |
| `drafted/vco-current-drive/vco-current-drive/repair/REPLAY.md` | 60-72 | corrected |
| `drafted/cmos-chaos-lfo/cmos-chaos-lfo/RECORD.md` | 168-191 | corrected, with the three-row measurement table |
| `drafted/vco-current-drive/vco-current-drive/RECORD.md` | 182-206 | corrected |

The cited mechanism is accurate as cited: `lib/kicad/sheet-agreement.ts:223-225` is `partitionOf`,
which maps each net to a sorted **member** string, and `:484` is
`model.join("\n") !== schematic.join("\n")` over those strings. Net names never enter the comparison.

### I1 — verified independently rather than accepted

- `git ls-files '*.kicad_sch' | grep drafted/pultec` → **5**.
- `drafted/h7-platform/h7-carrier/carrier.kicad_sch`: 6 textual `copperhead_power:` matches, all
  inside `lib_symbols` (lines 1688, 1707, 1726, 1744, 1763, 1782); `grep -c 'lib_id "copperhead_power'`
  → **0**. `counts.py` reports `symbols 31 (31 parts, 0 power, 0 flags)` — unchanged, as the new
  comment says.
- The comment's re-derivation command actually runs: I executed `counts.py` over every
  `git ls-files '*.kicad_sch'` — 30 sheets, no refusal, and the Pultec/preamp/LFO/VCO splits match
  the original review's table. The criterion is a measure a tool re-runs, which is what
  `CLAUDE.md` asks for in place of a list in prose.

### M6 — the nine remaining hits, each site checked against §2

§2's list (`EVALUATING-DRAWINGS.md:361-362`) is *better · best · worse · good · bad · clean ·
readable · legible · clear · tidy · wins · ugly*, banned **about a drawing this project produced**,
with quoted verdicts permitted if attributed (`:366-367`). My own sweep over both page directories,
`counts.py`, the new test and both circuit directories:

| site | word | judgement |
| --- | --- | --- |
| LFO `RECORD.md:5`, VCO `RECORD.md:5` | *"looks good"* | the reviewer's own verdict, attributed — §2 permits |
| LFO/VCO `draft.ts:34` and `:43` (4 hits) | *worse* | about a check, not a drawing; it is the sentence C1 turns on |
| VCO `repair/layout.py:133` (2 hits) | *clear of* | spatial |
| `circuits/cmos-chaos-lfo/oscillation.ts:13` | *clear* | a voltage margin |

The judgement is sound at each of the nine. The **count is understated by four**: LFO
`repair/layout.py:115` and `:133` (*"clear of the pot wipers"*, *"kept clear of the stub"* — the
spatial sense the first review also declined to count) and the two new
`repair/replay.sh:15` *"`git status` stays clean"* lines this round introduced. All four are
non-drawing senses, so nothing needs changing; the sentence *"a sweep … leaves nine hits"* is a
figure in prose and it is already wrong by four. Minor, noted rather than raised.

---

## The five load-bearing claims, independently verified

I made **five gates fail**, not two.

**1. A renamed withheld label was caught by nothing — CONFIRMED, measured on a scratch copy of the
committed LFO sheet.**

```
verify.sh on an unaltered copy          → exit 0, binding differences 0, errors 0, warnings 8
verify.sh with (label "CV_OUT" …) gone  → exit 1, binding differences 0, errors 1, warnings 8
verify.sh with it renamed WRONG_NAME    → exit 0, binding differences 0, errors 0, warnings 8
```

The renamed case is indistinguishable from the correct page on both netcompare and ERC, exactly as
the report says. (`label_survey.py` does *print* `WRONG_NAME (1 label)` in the renamed run, so the
wrong name is visible in verify.sh's output — but nothing gates on it, which is the finding.)

**`opgen.Wiring._check_withheld` closes it, and is not vacuous.** I imported the committed
`opgen.py` and constructed `Wiring` against the committed `pins.json` / `intent.json` with
perturbed `layout` declarations (script kept at
`/private/tmp/claude-501/s/033689413881/scratchpad/fals2.py`; nothing under `drafted/` touched):

| perturbation | result |
| --- | --- |
| committed `EXTRA_PINS`/`LABEL_NETS` unaltered | **ACCEPTED** — so the guard is not refusing everything |
| withheld net renamed `WRONG_NAME` in both declarations | REFUSED: *"label_nets names WRONG_NAME, and the circuit has no such net … no netlist comparison reports it"* |
| label moved to `SW2.1` (another net's pin) | REFUSED: *"SW2.1 is on OSC_A_OUT in the intent and also given as CV_OUT"* |
| full intent file absent | REFUSED, naming the file and how to write it |
| label moved to `#PWR11.1`, a pin the model does not put it on | REFUSED: *"The model reaches ['SW2.2']; EXTRA_PINS labels ['#PWR11.1']"* |

**2. Every new gate falsified — CONFIRMED for all five of the report's rows, by me.** The three not
in the table above:

- **ERC gate**: `verify.sh` exit 1 on the label-deleted copy, message *"ERC reports at least one
  ERROR"* (LFO `repair/verify.sh:61-66`).
- **Symbol cache absent**: I moved `build/draw/vco-current-drive/sym-lib-cache` aside and ran the
  committed VCO `verify.sh` → **exit 2**, *"verify.sh: INCOMPLETE - every step ran EXCEPT: vendored
  vs installed symbol pins"*. Cache restored in the same script and re-confirmed passing.
- **`opgen.py` copy perturbed**: see claim 4.

I also falsified a gate the report only asserts: `symbol_pins.py` with a **real pin position
changed** in a scratch copy of the cache (`(at -3.81 0 0)` → `(at -7.62 0 0)` on `1N4148` pin 1) →
`PIN GEOMETRY DIFFERS`, **exit 1**. Dropping that perturbed cache into the real path makes the
committed `verify.sh` exit **1** with *"symbol_pins.py refused"* — so the discarded-exit-status
defect is genuinely gone, not merely rewritten in a comment. (First attempt at this perturbation hit
a property's `(at …)` rather than a pin's and correctly reported IDENTICAL — worth recording, since
it is the shape of a falsification that would have looked like a passing gate.)

**3. `verify.sh` gates on the ERC error count and the grep pipeline is gone — CONFIRMED by reading
and by running.** `drafted/vco-current-drive/vco-current-drive/repair/verify.sh:58-66` writes
`erc_counts.py` to a file, checks its status, prints it, and `case "$(head -1 …)"` fails anything
that is not `errors 0,`. `:80-86` runs `symbol_pins.py` to a file, captures its status in
`sympins_failed`, greps the file afterwards, then gates. `:94-102` exits 2 when `skipped` is set.
Same ERC block at LFO `verify.sh:52-66`; the LFO script has no skippable step, so its unconditional
`every step ran` at `:76` is correct.

**4. `bench-repair-opgen-copies.test.ts` fails when one copy is perturbed — CONFIRMED.** Baseline 2
pass / 0 fail. I appended one comment line to
`drafted/cmos-chaos-lfo/cmos-chaos-lfo/repair/opgen.py`, re-ran: **1 pass / 1 fail**, with both
paths, byte counts and sha256s named. Restored with `git checkout --`; the file is back to
`72e26ca95deae11ac429a0d11bf77a22490496a117b5c9aa8348e9c5c92e9870`, byte-identical to the VCO copy
and to my pre-perturbation backup. The test runs under `bun run check` (`package.json`:
`"check": "bun run typecheck && bun test"`); it is **not** in the `make check` target at
`Makefile:37`.

**5. `replay.sh:10`'s old claim was false, both headers name the trap, and the restore was complete
— CONFIRMED.** `repair.py` is invoked by `replay.sh:57` on the scratch sheet but writes
`01-place.json`, `02-wire.json`, `02-wire.nets.json` and `pins.json` into `$here` — the committed
directory. Every committed op-list carries `"target_file"` holding the sheet's file **name**
(`01-place.json`, `02-wire.json` on both pages), so the trap is real as described. The restore is
complete: `git diff HEAD -- drafted/` is empty and both `target_file` fields read the committed
sheet names, with no trace of `case.kicad_sch`.

I ran the LFO replay into a scratch output directory:

```
sh drafted/cmos-chaos-lfo/cmos-chaos-lfo/repair/replay.sh \
   /private/tmp/claude-501/s/033689413881/scratchpad/replay-lfo
→ "the replay reproduces the committed sheet byte for byte"
→ f04f6f23290be4fe0aff7bdd85f718f55ca610f5bdaf66780955587f14b2b808
```

and `git status --porcelain` was empty afterwards, which also re-proves that the op-lists this run
rewrote in the committed directory came back identical.

Other global checks: `bun run typecheck` clean. Both registry citations the new `RECORD.md`
sections make are accurate — `tests/circuits/drafted-kicad-round-trip.test.ts:59` is `const BOARDS`
and `tests/circuits/drafted-render-binding.test.ts:29` is `const PROJECTS`. `.gitignore:6` is
`build/*`, as `RECORD.md:79-80` cites.

---

## New breakage introduced by the fix diff

**NEW-1 (Important). The new test's anti-vacuity guard cannot fail in the case its own comment names.**
`tests/circuits/bench-repair-opgen-copies.test.ts:44-48`:

```ts
test("is committed in more than one place, which is what makes the identity check necessary", () => {
  // If this ever drops to one copy the file was promoted or a page was removed; the identity
  // assertion below would then pass vacuously, so say so here rather than letting it go quiet.
  expect(copies.length).toBeGreaterThan(0)
})
```

With exactly one copy on disk, `1 > 0` passes and the identity assertion passes vacuously (a
`Set` of one digest has size 1) — so both tests go green in precisely the situation this test was
written to announce. The title says *more than one place*; the assertion says *more than zero*.
`toBeGreaterThan(1)` is the whole fix. This is the round's own subject — a check named by what it
is for rather than by what it compares — in the file added to close that class, so it is worth the
one-character change rather than a note.

Nothing else in the diff rises to Critical or Important. Two smaller in-scope observations:

- `repair.py` (LFO `:80-83`, VCO `:86-89`) binds the new guard to
  `build/draw/<board>.intent.json`, a gitignored artifact. On the replay path `draft.ts` writes it
  in the same run, and absence refuses loudly — but a **stale** file there is not detected, so a
  hand-run `repair.py` could bind to a full intent from an earlier revision. `replay.sh:48-52`
  compares the committed `intent.json` against the freshly derived *draft* intent, not against the
  full one.
- The reach the fix claims for the new guard is honest and worth restating: `_check_withheld` runs at
  **generation** time. A hand-renamed label on the already-committed sheet is still caught by nothing
  that runs on its own — `verify.sh` passes it (measured above), and only `replay.sh`'s byte
  comparison would, which nothing invokes. LFO `draft.ts:66-71` says exactly this, so the claim is
  scoped correctly; the residual gap belongs with I2.

---

## Deferred, out of scope (ledger, not this loop)

- M5 stands open: brief step 1 (`make draught-doctor`) is recorded nowhere, and neither
  `replay.sh` nor `verify.sh` checks `draughting/tools.lock.json`, although both `REPLAY.md:9` cite
  the pinned toolchain.
- I2's proposal (a `{sheet, model}` pair list in `drafted-kicad-round-trip.test.ts`) remains
  unimplemented by design; nothing automated touches either page's `.kicad_sch`.
- `drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_sch` counts
  `6 (0 parts, 0 power, 6 flags)` under the new predicate — a sheet whose figures moved and which no
  record in this task mentions; outside the fix diff.
- The implementer's *"leaves nine hits"* figure is understated by four (all permitted senses); a
  count in prose, and this repository's own rule says it is a transcription with a date on it.
- `docs/schematic/verdicts.md:31-61` (the controller's `8df8e1e7`) replaces one prose figure with a
  date-scoped instruction to read the entries; the word *worse* on the added line is about a
  ruling's scope, not a drawing.

## Final state

`git status --porcelain` → empty. Both sheet sha256s unmoved; no file under `drafted/` differs from
`HEAD`; `build/draw/vco-current-drive/sym-lib-cache` restored in place.
