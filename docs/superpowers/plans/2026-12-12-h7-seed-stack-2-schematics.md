# h7 Seed stack, plan 2: one schematic per board - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A KiCad schematic for each of the seven stack boards, drawn from the stack model by this repository's drawing
loop, each checked against the model and shown to the owner for a verdict.

**Architecture:** Each board is its own model-authoritative KiCad project, drawn by design change C3 (`TOOLING.md`): a
root sheet joining block sheets, one of which is a **bus page** holding the two header parts with all 61 bus nets as
hierarchical labels. The bus page's intent is the same on every board, so it is laid out once and its repair scripts are
shared. The block pages come from the bench board's approved repair scripts, copied and edited where a board differs
from its bench block: audio_in, audio_out and seed have the bench's intents unchanged; power, bypass and io lose their
wire junctions; controls draws both fits at each control position, as the pedal and the box version do. The research
behind every choice here is `docs/research/2026-12-12-h7-seed-stack-schematic-survey.md` (the survey).

**Tech Stack:** TypeScript on bun, the model (`lib/model/`), copperhead 0.12.0 and akcli 0.22.0 under `draughting/`,
kicad-cli 10.0.5, python3, the shared page tools under `draughting/pages/` and `tools/draught/`.

**Spec:** `docs/superpowers/specs/2026-12-12-h7-seed-stack-design.md` (approved, G348). Plan 1:
`docs/superpowers/plans/2026-12-12-h7-seed-stack-1-model-and-bus.md` (complete). Bus pinout approved G349, kept G350.

**This is plan 2 of 5** (3 panel drawing and drilling template; 4 layouts and fab; 5 the rig). It ends when the owner
has given a verdict on every page of every board.

**Revised after the owner's review** (GitHub issue 41, "Stack plan 2 review - changes requested", against `33abc5dd`):
Task 2 now proves each drawing network against plan 1's board network (review item 1); the MB2011 is drawn as the
changeover switch it is, its rest terminal an unconnected pin (decision 11, Task 1; item 2); the seed board's
declaration tables are made before Task 3 verifies its bus page, and every other board's bus page is verified in its own
task once its tables exist (item 3). Each item was checked against the code before the plan was changed.

## Global Constraints

- The circuit is the bench board's circuit (spec goal 1): the stack network stays canonically equal to the bench rig less
  its junctions for all 64 fits (plan 1's test), with only the differences this plan names and tests (Task 1).
- Nothing functional of the final pedal is removed (spec decision 4). The bus is `circuits/h7-seed-stack/bus.ts` as
  approved (G349, G350): no pin moves.
- `EVALUATING-DRAWINGS.md` binds every page. No agent judges a drawing; the words better, best, good, clean, readable and
  legible are never used about one. A page is withheld only for an electrical fault (connectivity against the model, or
  ERC). The render goes to the owner first, in a message holding only the question. A page's status changes only by the
  owner's verdict recorded against its sha256 in `docs/schematic/verdicts.md`.
- `TOOLING.md` and `.claude/skills/drawing-a-schematic/SKILL.md` are the procedure: `make draught-doctor` first; every
  op-list dry-run with `akcli plan`, applied with `akcli draw --apply`; the repair committed under
  `drafted/h7-seed-stack/<board>/repair/` with a `replay.sh` that reaches every committed sha256 from a fresh `make draw`
  (step 5.5); replay before commit.
- No change to `circuits/h7-seed-bench/`, `drafted/h7-seed-bench/`, the box version, or any approved criteria file. Guard
  before each commit (must exit 0):
  `git diff --quiet 1d87b315 HEAD -- circuits/h7-seed-bench drafted/h7-seed-bench circuits/h7-seed-prototype drafted/h7-seed-prototype`
- A change to a shared tool (`draughting/`, `tools/draught/`, `tests/circuits/drafted-project.ts`) must leave every other
  board's drafted pages and tests unchanged: run `bun test tests/circuits/drafted-kicad-round-trip.test.ts` before and after.
- Repository rules: TypeScript with no `any`, no `as` casts (`as const` allowed), no `@ts-ignore`; relative imports with
  `.ts`; files under 500 lines; no fallbacks. Footprint and symbol names checked against the libraries on disk. A figure
  belongs in a test assertion, not in prose or a test name. Owner decisions only in `docs/known-gaps.md`; drawing
  verdicts in `docs/schematic/verdicts.md`; everything else in `docs/h7-seed-stack/decisions.md`.

## Decisions this plan makes (the owner may reverse any)

1. **Shape: a bus page per board** (the survey's shape (a)), not the header on each block page (shape (b)). Why: the
   audio_in, audio_out and seed intents are then the bench's (measured), and the bus page is one drawing for all seven
   boards; shape (b) changes every page's intent and adds 43-51 one-pin labels to each. A one-sheet board is not possible
   without a tool change: copperhead refuses a net with one pin, and most bus nets reach one header pin on any board.
2. **Fresh `make draw` per page, repaired by the bench's scripts copied and edited**, not editing the bench's committed
   sheet bytes. The bench's own pages were made the same way from the box version's scripts. `TOOLING.md`'s "skip the
   draft for a repair of an existing page" is read as applying to the same board's page; a stack page is a new board's
   page.
3. **Controls draws both fits at each control position** (pot and button), with the note that exactly one is fitted, as
   the pedal's controls pages and the box version's panel page do (CR-PEDAL-POPULATION). Its network is the union of
   plan 1's `boardNetwork(fits, "controls")` over `CONTROL_FIT_COMBINATIONS`.
4. **Controls has three pages:** `panel` (the six positions, footswitches, LEDs and their conditioning), `connectors` (the
   nine panel jacks and sockets moved from power, bypass and io), and `bus`.
5. **Designators:** the stack takes the bench's map, gives the moved panel parts back the box version's numbers (J3, J4-J7,
   RV5-RV10, SW1-SW8, J16-J18; the bench retired them for its own board only), and numbers the header parts J38 (2 x 20)
   and J39 (2 x 19) on every board. One numbering across the stack, so a part keeps its designator on every page it
   appears.
6. **Header symbols:** `Connector_Generic:Conn_02x20_Odd_Even` and `Conn_02x19_Odd_Even` (on disk, pins numbered as the
   model numbers the header).
7. **The jack sleeve-normal pin (SN) is dropped from the ACJS-MV-5:** the part has no such contact (plan 1, decisions.md),
   the pin is on no net in every fit, and the symbol has no SN pin, so copperhead refuses the page with it. The stack's
   equivalence test names this as one of the two representation changes (with decision 11's added pin) and asserts each
   is unconnected.
8. **Pad names follow the symbol:** each stack footprint's pad carries the symbol's pin number (as the bench's SJ1-3523N
   does), so a board made from a page's netlist finds every pad. The ACJS-MV-5 and ACJS-MV35-3 footprints are renamed to
   their symbols' pin numbers and their `pads` maps become identity. The MB2011 footprint is not renamed: its pads already
   carry NKK's terminal numbers, which are `Switch:SW_SPDT`'s pin numbers (decision 11). A substitution's `pads` map is
   then model pin to symbol pin number, which is also the footprint pad, and a test holds every symbol pin to a footprint
   pad and every electrical footprint pad to a model pin.
9. **Port names are the full net names** the model uses (`bypass_IN_TIP_L`, not `IN_TIP_L`), as the survey's trials used.
10. **An explicitly empty project symbol library list is accepted.** No stack part uses one; the page tools refuse a
    module that exports none, which is a demand with no reason for this board. The tool learns to accept an explicit
    empty `PROJECT_SYMBOL_LIBRARIES = []` while still refusing a module that exports neither name.
11. **The MB2011 is drawn as a changeover switch, `Switch:SW_SPDT`, with its rest terminal an unconnected pin.** The
    button has three electrical terminals (NKK C75: 2 common, 2-3 at rest, 2-1 pressed) and its footprint has three pads.
    `SW_Push` has two pins, so pad 3 would be reached by no model pin, which `tools/pcb/model-board.ts` (lines 152-158)
    refuses, rightly: the rest terminal is a real contact, not a mounting lug, and it is not listed in `MECHANICAL_PADS`.
    `SW_SPDT` (on disk: A pin 1, B pin 2 alone on one side, C pin 3) numbers its pins as NKK numbers the terminals. The
    substituted part gains a model pin `3`, NC in every fit; model pin 1 (common) maps to `2`, pin 2 (pressed) to `1`.
    This applies to both MB2011 substitutions (control buttons and footswitches).

## Review Focus

1. **A pass-through bus net with no label on a board's root** (a board that uses few bus nets still carries all 61):
   each board's test asserts every bus net is on its bus page and reaches the root's bus sheet (Tasks 4-8, step 1).
2. **A port drawn with a name that differs from the header's label** opens the connection on the page while every count
   still passes: the round-trip test compares each board's `kicad-cli` export with its model network (every task that
   draws a board).
3. **A symbol pin number with no matching footprint pad, or an electrical pad no pin reaches,** builds a board that
   cannot be populated or carries an unchecked lead: Task 1's test holds every stack part's symbol pin numbers to its
   footprint's pad names, and every electrical pad to a model pin.
4. **A rail driven only from another board** fails ERC on a board alone: every board's root must show zero ERC errors
   with its declared PWR_FLAG homes (every board task), and the tables say why each flag is there.
5. **A control position drawn with one fit only**: the controls test asserts both `panel_rv_pos<n>` and
   `panel_sw_btn<n>` are on the panel page for every n, and the page note is present (Task 8).

---

### Task 1: The stack's parts ready to draw

**Files:**
- Modify: `circuits/h7-seed-stack/panel-parts.ts` (SN dropped from the ACJS-MV-5 substitution's part; jack `pads`
  identity; MB2011 symbol `Switch:SW_SPDT`, pin `3` added NC, `pads` `{ "1": "2", "2": "1", "3": "3" }`; the module
  comment's "form only" sentence names the two representation changes)
- Modify: `circuits/h7-seed-stack/footprints.pretty/Jack_6.35mm_Amphenol_ACJS-MV-5_Vertical.kicad_mod`,
  `Jack_3.5mm_Amphenol_ACJS-MV35-3_Vertical.kicad_mod` (pad names only; the MB2011 footprint is unchanged)
- Modify: `tests/circuits/h7-seed-stack.test.ts` (the named representation changes)
- Create: `tests/circuits/h7-seed-stack-symbol-pads.test.ts`
- Modify: `docs/h7-seed-stack/decisions.md`

**Interfaces:**
- Produces: `STACK_REPRESENTATION_CHANGES: readonly { componentMpn: string; pin: string; change: "dropped" | "added" }[]`
  exported from `panel-parts.ts`: ACJS-MV-5 `SN` dropped; MB2011SS1G03 `3` added. Both are NC-only: the pin is
  unconnected before (dropped) or after (added) in every fit.
- Produces: the rule that a substituted part's symbol pin number for a model pin is its substitution's `pads[pin]`; any
  other part's comes from the bench's `PIN_NUMBERS`. Task 2's `STACK_PIN_NUMBERS` follows it.

- [ ] **Step 1: Write the failing tests.** In `h7-seed-stack-symbol-pads.test.ts`, for every component of
  `h7SeedStack(fits)` over both extreme fits (`CONTROL_FIT_COMBINATIONS[0]` and `[63]`) whose footprint is in
  `h7_seed_stack:`:
  - every symbol pin number the page will carry (by the rule above) is a pad name in the footprint file (read with
    `lib/kicad/footprint-pads.ts`);
  - every symbol pin of the part's `part.symbol` (read from the KiCad library on disk) maps to a model pin;
  - every numbered footprint pad not listed in `MECHANICAL_PADS` is reached by a model pin (NC counts), the rule
    `tools/pcb/model-board.ts` applies at lines 152-158; for every stack board and both extreme fits, that adapter itself
    accepts every `h7_seed_stack:` component.

  Negative controls: an ACJS-MV-5 footprint text with pad `3` where `T` is expected is reported; an MB2011 part given
  `Switch:SW_Push` with pins `1` and `2` only is reported for pad `3`. In `h7-seed-stack.test.ts`: the canonical
  comparison against `canonicalNetwork(benchRig(fits))` removes exactly the dropped pins and ignores exactly the added
  pins in `STACK_REPRESENTATION_CHANGES`, and asserts each was (dropped) or is (added) `NC` for every fit. Negative
  control: a copy of the stack network with one MB2011's pin `3` put on its common net fails the comparison.
- [ ] **Step 2: Run, expect FAIL** (`bun test tests/circuits/h7-seed-stack-symbol-pads.test.ts tests/circuits/h7-seed-stack.test.ts`).
- [ ] **Step 3: Implement.** Rename the two jack footprints' pads to the symbol's pin numbers (ACJS-MV-5: S, TN, T, R, RN;
  ACJS-MV35-3: S, T, R) and set their `pads` to identity; give both MB2011 substitutions decision 11's symbol, pin and
  `pads`; drop `SN` from the substituted jack parts and add pin `3` (NC) to the substituted buttons in
  `applySubstitutions`. Read `SW_SPDT`'s pin numbers from `Switch.kicad_sym` on disk in the test rather than restating
  them. Record decisions 7, 8 and 11 in `decisions.md`, replacing the "Open: the symbol has no SN pin" line.
- [ ] **Step 4: Run, expect PASS**; then the plan 1 stack tests (`bun test tests/circuits/h7-seed-stack tests/stack`).
- [ ] **Step 5: Commit and push** (guard first).

### Task 2: Drawing networks and the seven board declarations

**Files:**
- Create: `circuits/h7-seed-stack/drawing/networks.ts` (the networks as drawn), `drawing/designators.ts`,
  `drawing/pin-numbers.ts`
- Create: `circuits/h7-seed-stack/drawing/<board>.ts` for each board (thin modules)
- Create: `boards/h7-seed-stack-<board>/perfboard.json` and `Makefile` for each board (`controls`, `power`, `bypass`,
  `audio-in`, `audio-out`, `io`, `seed`)
- Modify: `circuits/h7-seed-stack/boards.ts` (`headerPart` gains its symbol)
- Modify: `draughting/pages/board.ts` (decision 10)
- Create: `tests/circuits/h7-seed-stack-drawing.test.ts`

**Interfaces:**
- Consumes: `boardNetwork(fits, board)`, `BUS_PINS`, `STACK_BOARDS`, `CONTROL_FIT_COMBINATIONS`.
- Produces: `drawnBoardNetwork(board: StackBoard): Network` (controls: the union over all fits; every component in a
  block; the header in block `bus`; controls' moved connectors in block `connectors`; each block's ports = the nets it
  shares with another block on that board or with the bus, full net names); `STACK_DESIGNATORS`,
  `STACK_PIN_NUMBERS` (Task 1's rule); `STACK_PAGE_GROUPS` (one caption per block, the bench's captions where the block is the bench's,
  plus `bus` and `connectors`). Each `drawing/<board>.ts` exports the zero-argument builder named in its
  `perfboard.json`, `drawingPages()`, `DESIGNATORS`, `PIN_NUMBERS`, `PROJECT_SYMBOL_LIBRARIES = []`, `PAGE_NOTES` (seed:
  the bench's pin 11 note; io: the bench's USB notes; controls `panel`: the one-fit note, worded as the pedal's).
  Board directory name `h7-seed-stack-<board>` with `_` as `-`; drafted directory
  `drafted/h7-seed-stack/h7-seed-stack-<board>/`.

- [ ] **Step 1: Write the failing tests:** for every board, `validateNetwork(drawnBoardNetwork(b))` passes;
  `drawingPagesFromNetwork` accepts it with `STACK_DESIGNATORS`/`STACK_PIN_NUMBERS`/`STACK_PAGE_GROUPS`; `arrangeRoot`
  fits US Letter; every bus net is a port of the `bus` block; every component has a designator and no two components on
  one board share one; the header parts are J38 and J39 on every board; the moved parts carry the box version's
  designators (compare with `circuits/h7-seed-prototype/designators.ts`); the controls network holds all six
  `panel_rv_pos<n>` and all six `panel_sw_btn<n>`; for each one-block board other than controls, the bus page's intent is
  byte-identical across boards; the audio_in, audio_out and seed block intents equal the bench's committed
  `drafted/h7-seed-bench/h7-seed-bench/repair/<block>/intent.json` byte for byte. For decision 10: a module exporting
  `PROJECT_SYMBOL_LIBRARIES = []` is accepted and one exporting neither name is still refused (a test beside the tool's
  existing tests).

  **The drawing network says plan 1's circuit** (separate from the model-to-sheet checks, which compare a sheet with
  this same drawing network and so cannot catch an error made here). For every fit in `CONTROL_FIT_COMBINATIONS` and every
  board, compare `drawnBoardNetwork(b)` with `boardNetwork(fits, b)`: the same components (id, kind, MPN, value,
  functional parameters such as taper and contacts) and the same connections (the partition of component pins into nets,
  `NC` included, and every bus net by name). Block membership, block ports, port names and designators are not compared;
  nothing else is excused. For controls, project the union onto each fit first (keep the components that fit's
  `boardNetwork` holds, and their pins), and separately assert the union's component ids are exactly the union of the 64
  fits' ids. Negative controls, on a transformed board (power): a drawing network with one component removed, and one
  with one pin moved to another net, each fail the comparison.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement** the files above. The controls union takes each component id once and refuses a component
  whose definition differs between fits (none does, measured in the survey).
- [ ] **Step 4: Run, expect PASS;** `bun run typecheck`; the round-trip test unchanged.
- [ ] **Step 5: `make draught-doctor`, then `make -C boards/h7-seed-stack-seed draw`** (and the other six). Record each
  draft's sha256 in the task report. Expected: the `NO INDEPENDENT NETLIST:` block on each (no page is committed yet);
  audio_in, audio_out and seed block drafts equal the bench's `draft_sha` values in
  `drafted/h7-seed-bench/h7-seed-bench/repair/replay.sh`. A difference is reported, not worked round.
- [ ] **Step 6: Commit and push.**

### Task 3: The bus page, drawn once

**Files:**
- Create: `drafted/h7-seed-stack/bus-page/layout.py`, `02-wire.py`, `README.md` (the shared repair; each board's replay
  runs it)
- Create: the seed board's declaration tables, `drafted/h7-seed-stack/h7-seed-stack-seed/repair/tools/pwr-flag-homes.ts`,
  `cross-page-drivers.ts`, `erc-allowances.ts` (copied from the bench's and edited for the seed board)

`verify.sh` reads the board's three declaration tables first (`draughting/pages/tables.ts`) and refuses a board without
them; that refusal stays. So this task makes the seed board's tables before verifying its bus page, and every other
board's bus page is verified in that board's own task, after its tables exist (Tasks 4-8, step 2).

- [ ] **Step 0:** Write the seed board's three tables. Each entry says in a comment why this board needs it; a table with
  no entries says why it has none. An empty table is a declaration, not a default.
- [ ] **Step 1:** From the seed board's `bus` draft (Task 2, step 5), write `layout.py` (the two header parts and their
  labels; reserved pins with no-connects) and `02-wire.py` through `draughting/pages/page.py`, following the bench seed
  page's socket arrangement (`drafted/h7-seed-bench/h7-seed-bench/repair/seed/layout.py`), two label columns per part.
- [ ] **Step 2:** Apply on every board's bus draft with the bench's block steps (`repair/replay.sh` step 3's order); the
  resulting sheets differ only in their title (compared as text with the title line removed).
  `sh draughting/pages/verify.sh <seed dir> bus <sheet>` passes on the seed board's.
- [ ] **Step 3:** Render the bus page (`kicad-cli`); the measurement set from the skill before and after, in the report.
- [ ] **Step 4: Commit and push.** The page goes to the owner with its board (Tasks 4-8).

### Tasks 4-8: one board each

Each board task does the same steps; the per-board differences are listed after them.

**Files (per board `<b>`):** `drafted/h7-seed-stack/h7-seed-stack-<b>/` (the sheets, `.svg` renders, `RECORD.md`,
`repair/` with `replay.sh`, `REPLAY.md`, one directory per block and `root/`, and `repair/tools/` with
`pwr-flag-homes.ts`, `cross-page-drivers.ts`, `erc-allowances.ts`, `title_block.py`, `sym-lib-table.sh`,
`fp-lib-table.sh`, `write-footprints.ts`, copied from the bench's and edited); `boards/h7-seed-stack-<b>/perfboard.json`
gains `sch` and `netlist`; `tests/fixtures/h7-seed-stack-<b>.net`; `tests/circuits/h7-seed-stack-<b>.test.ts`; a
`PROJECTS` entry in `tests/circuits/drafted-kicad-round-trip.test.ts`.

- [ ] **Step 1: Write the failing test** `tests/circuits/h7-seed-stack-<b>.test.ts` calling `registerDraftedProjectTests`
  (every sheet's sha256 against `RECORD.md`, every model component drawn once on its own block's sheet, none on the
  root), plus: every bus net is a label on the bus page and a pin of the root's bus sheet. The `RECORD.md` sheet table
  uses the three-column form `drafted-project.ts:72` parses; status lives in a separate table.
- [ ] **Step 2: Write the board's three declaration tables first** (as Task 3, step 0; the seed board's already exist),
  then **repair each block page** from its draft with the bench's scripts copied into `repair/<block>/` and edited as
  listed below, the bus page by Task 3's shared scripts; `verify.sh` passes on each page, the bus page included.
- [ ] **Step 3: The root:** `assemble-root.ts blank` and `ops`, `root-flags.ts` with the board's `pwr-flag-homes.ts`,
  `root_flag_refs.py`, `root_pin_justify.py`; `verify-root.sh` passes; `root_erc.py` reports no ERC error. Each PWR_FLAG
  home and each ERC allowance says in a comment why the net needs it on this board alone.
- [ ] **Step 4: Replay** into a new directory; every sha256 reached. Export the root's netlist to
  `tests/fixtures/h7-seed-stack-<b>.net`; add `sch`/`netlist` to `perfboard.json`; add the `PROJECTS` entry.
- [ ] **Step 5: Run** the board's test, the round-trip test and `bun run typecheck`; expect PASS. Commit and push.
- [ ] **Step 6 (controller): the owner's verdict.** Render every page of the board; send each render first, then a message
  holding only: *"What is your verdict on this page of the h7 Seed stack's <board> board?"* Record each answer verbatim
  in `docs/schematic/verdicts.md` against the sheet's sha256 (the bench's entry is the pattern), and the status in the
  board's `RECORD.md`. A change the owner asks for goes back to step 2 for that page.

Per board:

- **Task 4: seed, audio_in, audio_out.** Block pages: the bench's `layout.py` and `02-wire.py` with the title changed and
  nothing else (seed keeps its note). These three are one task because their block pages are the bench's.
- **Task 5: power.** The bench's power scripts less J22; `power_VIN_JACK` (D1.2, D2.2) ends in a port label where J22
  stood.
- **Task 6: bypass.** The bench's scripts less J23-J26; the four jack-end nets end in port labels at K1 and K2.
- **Task 7: io.** The bench's scripts less J35, J36, J37 and J19; the thirteen EXP, MIDI and USB nets end in port labels,
  and the regions they ran through are rewired.
- **Task 8: controls.** `panel`: the box version's panel scripts (`drafted/h7-seed-prototype/h7-seed-prototype/repair/panel/`,
  which draw both fits at RV5-RV10 and SW1-SW8) less its footswitch headers J12-J15, with the one-fit note. Those scripts
  place `SW_Push`; the stack's buttons are `SW_SPDT` (decision 11), so each switch's placement and wiring is redone for
  that symbol, its pin 3 carrying a no-connect marker; `connectors`:
  laid out fresh from its draft (J3, J4-J7, J16-J18, J19). The `fp-lib-table` names `h7_seed_stack`.

### Task 9: Close the plan

- [x] **Step 1:** `docs/h7-seed-stack/decisions.md` gains a "Schematics" section: decisions 1-11 above as ruled, each
  board's page set, and what any owner verdict changed. (Drafted in `7f9396f0`; reviewed 2026-12-16 against the files
  and `docs/schematic/verdicts.md`, with the relay rename and the restated freeze added.)
- [x] **Step 2:** The full suite (`bun test --timeout 60000`, detached) passes with the baseline skip count; the guard
  exits 0. (Done as both tiers, since G352 split the suite: `bun run test` and `bun run test:integration`. The guard is
  restated as `2026-12-12-h7-seed-stack-2-schematics-execution/freeze-check.sh`, because the relay rename (G351) and
  the test split (G352) both touched the frozen paths; decisions.md "Plan 2's freeze, restated" says why.)
- [x] **Step 3: Commit and push.**
