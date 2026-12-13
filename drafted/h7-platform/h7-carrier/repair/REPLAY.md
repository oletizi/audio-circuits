# Replaying the h7-carrier's pages

**What this is.** The record of how each block page under `drafted/h7-platform/h7-carrier/` was
made (`TOOLING.md` step 5.5; design change C3), and the one command that makes them again and
checks every byte, then of the root sheet and its `.kicad_pro` (Task 5 Steps 5-6 of the h7 carrier
loopback plan, the Task 5b dispatch).

```
bash drafted/h7-platform/h7-carrier/repair/replay.sh <new-or-empty-work-dir>
```

It refuses a non-empty directory, stops non-zero naming the step when any step cannot run or any
file differs, and ends `replay.sh: every sha256 reached`.

**Step 0 runs `make draw` as committed.** Since Task 5b `boards/h7-carrier/perfboard.json` names the
root as `sch` and its `kicad-cli` export, `tests/fixtures/h7-carrier.net`, as `netlist`, so `make draw`
checks every block's partition against it before drafting and prints no `NO INDEPENDENT NETLIST:`
block (`replay.sh` fails if it does). Until then the declaration named the flat page and its export,
which held none of the five newer blocks' parts, and `make draw` refused them; the Task 5a replays
were run with the declaration's `sch` and `netlist` removed for the run and restored after it, which is
how the drafts were made (`../RECORD.md`, "The drafts"). The drafts are the same bytes either way.

## The pages, and how each is made

| page | how | start | end sha256 |
| --- | --- | --- | --- |
| `codec_5v.kicad_sch` | drafted by `make draw`, repaired by the shared tools | the draft, sha256 `93a947cbddfc88414fc998fb194590554fd1f1f8a6f9817dd451a1deecfd2284` | `ad4f5107e1448f25e1a1826a1361c322a28b6bc9b3e00532b0ee39bfe3c58642` |
| `codec_sup.kicad_sch` | the pedal's page, copied (`codec_sup/README.md`) | `../../h7-pedal/codec_sup.kicad_sch` | `9f98870190e4b1207c005494b73ec8fb75f2f48857df9723e612a96902ce3147` |
| `codec.kicad_sch` | the pedal's page, copied (`codec/README.md`) | `../../h7-pedal/codec.kicad_sch` | `1c17ed164ce98f749cb2db3a88f815e59d10ed82d92b5ca5a924952f4c414588` |
| `sai_iso.kicad_sch` | the pedal's page, copied (`sai_iso/README.md`) | `../../h7-pedal/sai_iso.kicad_sch` | `ffc831855bd99856e6c84610169623a34f99ca50e15a834fccb0b23251cff9c8` |
| `loopback.kicad_sch` | drafted by `make draw`, repaired by the shared tools | the draft, sha256 `52acc13f6edd64a3bcef47f9c5871d31f28b6c895bce6653a589c9843700dcab` | `488b4acd2fe35ed5b42ce9db40aa222de6dfe62d058d0a557fec5dc8a4661de3` |
| `h7-carrier.kicad_sch`, the root | assembled by `assemble-root.ts` and the root tools (step 5 below) | `assemble-root.ts blank h7-carrier`, sha256 `89f82f895c288614ee47b7fab6ed4493922c381d447cc770947890f5d43485ee` | `2363b45b044eaaebac19ad9e5d079dfa95dc4d6d078b5d5b005fe02a253980fd` |
| `h7-carrier.kicad_pro` | written by `draughting/pages/kicad-pro.ts` (no exclusion) | | `f8455b60df6f63e4dbe2ee678979d13da30b9198c36dc3239546eb4e2b626aae` |
| `carrier.kicad_sch` | repaired from the flat page (an existing page with a verdict) | the flat page, `git show 2edf28c8:drafted/h7-platform/h7-carrier/h7-carrier.generated-do-not-edit.kicad_sch`, sha256 `c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8` | `ad8e151c0b34fa818802fea7285e2f92dfbe72a21f66033dbcfb4c296b4af695` |

### 0. The drafts

`make -C boards/h7-carrier draw`; each block's draft is checked against the sha256 `replay.sh`'s
`draft_sha` records (the same as `../RECORD.md`'s "The drafts"), and each repaired block's generated
intent against its committed `<block>/intent.json`.

### The drafted pages (codec_5v, loopback)

`replay.sh`'s `repair_block`, copied from the pedal's (`../../h7-pedal/repair/replay.sh`): from the
draft, `draughting/pages/ports.ts`, `net_strokes.py`, `place.py` (op-list 01, from `<block>/layout.py`),
`pins.py`, `<block>/02-wire.py` (op-list 02), `tools/draught/hierarchical-labels.ts ops` (op-list 04)
and its `check`, and `draughting/pages/text_edits.py`; every generated file checked against the
committed copy, every op-list dry-run and then applied, and the sheet's sha256 and bytes checked.

### The copied pages (codec_sup, codec, sai_iso)

`replay.sh`'s `copy_pedal_page`: re-check the equality the copy rests on (the carrier's generated
intent for the block byte-identical to the pedal's committed `repair/<block>/intent.json`, and the
carrier's `ports.ts` output to the pedal's committed `repair/<block>/ports.json`), stopping and naming
`<block>/README.md` if either differs; copy the pedal's committed sheet; check its sha256 and that it is
byte-identical to the committed copy here. No op-list is duplicated.

### carrier (cut one)

`replay.sh`'s `replay_carrier`, in order, each generated file checked byte for byte against the
committed copy in `carrier/`, each op-list dry-run with `akcli plan` and then applied with `akcli
draw --apply`, which must report `APPLIED`:

1. `git show` the flat page into the work directory; check its sha256.
2. `python3 carrier/01-strip.py` -> `carrier/01-strip.json`: delete every wire, label, junction and
   no-connect (by uuid), every power symbol and PWR_FLAG, and set R7's Value to the model's 162R.
3. `python3 draughting/pages/pins.py` -> `carrier/pins.json`; `bun draughting/pages/ports.ts` ->
   `carrier/ports.json`.
4. `python3 carrier/02-wire.py` -> `carrier/02-wire.json` and its sidecar `carrier/02-wire.nets.json`:
   every wire, junction, no-connect, one local label per band row and VIN_IN (40), and the title block
   (from `tools/title_block.py`).
5. `bun tools/draught/hierarchical-labels.ts ops` -> `carrier/04-hierarchical-labels.json`: each of the 7
   ports' labels made hierarchical (the loopback plan's controller ruling 12; the other 33 name private
   nets and stay local); then its `check`, the post-condition (one hierarchical label per port, no
   global label).
6. `python3 carrier/05-text-edits.py`: wire strokes (from `carrier/flat/net_strokes.json`), the group
   rectangle and the caption.
7. Check the sha256 and that the sheet is byte-identical to the committed page.

`carrier/intent.json` is the intent `make -C boards/h7-carrier draw` generated for the block on
2026-11-30 (`build/draw/h7-carrier/carrier.intent.json`); the page was not drafted from it, and
`02-wire.py` reads it for each pin's net. `carrier/flat/` is the flat page's own repair record,
moved here (its `REPLAY.md` says how the flat page was made; it and its `replay.sh` are that page's
historical record and are not runnable as they stand, as the header of each says).

### 5. The root

`replay.sh` step 5, as the pedal's replay step 4: `assemble-root.ts blank` (its sha256 checked),
`assemble-root.ts ops` (`root/01-assemble.json`), `draughting/pages/root-flags.ts` (`root/02-pwr-flags.json`:
three flags, GND's on a label of its own, CR-PEDAL-ROOT-FLAG-EDGE-SLOT), `draughting/pages/root_flag_refs.py`
(3), `draughting/repair/root_pin_justify.py`; each op-list checked against the committed copy and applied
as above, then the root's sha256 and bytes checked. Then `draughting/pages/kicad-pro.ts` writes the
`.kicad_pro`, checked by sha256 and against the committed one, and every block sheet must be unchanged by
the root's assembly.

## The rest

The committed `sym-lib-table` is made and compared, as the pedal's replay does: it names
`circuits/h7-platform/h7-platform.kicad_sym` in place in the repository.

Toolchain: akcli 0.22.0 under `draughting/` (`make draught-doctor` matched every pinned tool),
kicad-cli 10.0.5, python3, bun. Replayed 2026-11-30 into a new directory and reached every sha256
above.
