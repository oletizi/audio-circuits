/**
 * **THE ONLY PROOF THAT KICAD READS A COMMITTED `drafted/` PAGE THE WAY THE CIRCUIT MEANS IT,
 * RUNNING INSIDE `bun test`.**
 *
 * **"COMMITTED", NOT "APPROVED".** Nothing in this file behaves differently because a page has a
 * verdict - its subject is the sheet each board declares as its `"sch"`, whatever its status - and
 * a verdict is bound to the exact bytes reviewed (`EVALUATING-DRAWINGS.md` §5), with
 * `docs/schematic/verdicts.md` the only authority for one. A heading here claiming an approval
 * expresses a status this file cannot know and would go stale the next time a page is re-papered.
 *
 * `tests/circuits/kicad-round-trip.ts`'s `kicadRoundTrip` was this proof for `lib/kicad/schematic.ts`'s
 * stub writer: write the stub, export it with the real `kicad-cli`, and compare the export against
 * the circuit. The stub writer is deleted - its own module comment recorded what it emitted as a
 * known failure mode - and with the schematic generator gone too, it would have become
 * the repository's only model-to-schematic writer, carrying that proof for output nobody ships. This
 * file moves the proof onto the sheets this repository actually ships: the pages committed
 * under `drafted/` that a board declares as its `"sch"`.
 *
 * **WHY THIS IS NOT THE SAME CHECK `registerDraftedPageTests` ALREADY RUNS, in `./drafted-sheet.ts`.**
 * Those per-board guards compare the model against the COMMITTED `.net` FIXTURE, and
 * `./drafted-sheet.ts`'s module doc says why deliberately: `make netlist-agrees` re-exports and
 * reconciles that fixture by content on every `make check` run, outside `bun test`, so running
 * `kicad-cli` again inside those guards would check the same thing twice. The cost of that choice,
 * stated there too: run alone, `bun test` compares the model against whatever `.net` happens to be
 * checked in, so a stale fixture passes. **This file is where `bun test`, on its own, runs `kicad-cli`
 * on the committed sheet and proves the fixture is not stale** - it exports fresh, right now, and
 * asserts `compareSheetToModel` reports exactly the same six lists against that fresh export as it
 * does against the committed fixture.
 *
 * **IT DOES NOT ASSERT THE PER-BOARD DISAGREEMENT LISTS AGAIN.** Those are already asserted exactly,
 * per board, by `registerDraftedPageTests`'s "known disagreements with the model are exactly the
 * drawn-elsewhere ones" test (`tests/circuits/pultec-hi-boost.test.ts` and
 * its four siblings). Restating them here would duplicate what they already pin down and give a
 * second place for one fact to be wrong. What this file adds is the one thing they do not have: a
 * right-now `kicad-cli` run on the committed sheet, and the assertion that doing so changes nothing
 * about what `compareSheetToModel` reports.
 */
import { expect, test } from "bun:test"
import { compareSheetToModel } from "../../lib/kicad/sheet-agreement.ts"
import { modelForSheet } from "../../tests/circuits/sheet-model.ts"
import { committedNetlist, exportDraftedSheet, withOnePinMoved } from "../../tests/circuits/drafted-sheet.ts"
import path from "node:path"
import { moduleRepoRoot } from "../../tools/perfboard/repo-root.ts"
import { exportProjectRoot, type ProjectModel } from "../../tests/circuits/drafted-project.ts"
import { pinNumbersFromTable } from "../../lib/kicad/from-network.ts"
import { DESIGNATORS as TWO_BLOCK_DESIGNATORS, PIN_NUMBERS as TWO_BLOCK_PIN_NUMBERS, twoBlockBoard } from "../../tests/fixtures/two-block-board/two-block-board.ts"
import { DESIGNATORS as H7_MODULE_DESIGNATORS, PIN_NUMBERS as H7_MODULE_PIN_NUMBERS, h7Module } from "../../circuits/h7-platform/module-board.ts"
import { DESIGNATORS as H7_PEDAL_DESIGNATORS, PIN_NUMBERS as H7_PEDAL_PIN_NUMBERS, h7Pedal } from "../../circuits/h7-platform/pedal-board.ts"
import { DESIGNATORS as H7_CARRIER_DESIGNATORS, PIN_NUMBERS as H7_CARRIER_PIN_NUMBERS, h7Carrier } from "../../circuits/h7-platform/carrier-board.ts"
import { DESIGNATORS as H7_SEED_DESIGNATORS, PIN_NUMBERS as H7_SEED_PIN_NUMBERS, h7SeedPrototype } from "../../circuits/h7-seed-prototype/board.ts"
import { DESIGNATORS as H7_BENCH_DESIGNATORS, PIN_NUMBERS as H7_BENCH_PIN_NUMBERS, h7SeedBench } from "../../circuits/h7-seed-bench/board.ts"
import { STACK_DESIGNATORS } from "../../circuits/h7-seed-stack/drawing/designators.ts"
import { STACK_PIN_NUMBERS } from "../../circuits/h7-seed-stack/drawing/pin-numbers.ts"
import { h7SeedStackSeed } from "../../circuits/h7-seed-stack/drawing/seed.ts"
import { h7SeedStackAudioIn } from "../../circuits/h7-seed-stack/drawing/audio-in.ts"
import { h7SeedStackAudioOut } from "../../circuits/h7-seed-stack/drawing/audio-out.ts"
import { h7SeedStackPower } from "../../circuits/h7-seed-stack/drawing/power.ts"
import { h7SeedStackBypass } from "../../circuits/h7-seed-stack/drawing/bypass.ts"
import { h7SeedStackIo } from "../../circuits/h7-seed-stack/drawing/io.ts"
import { h7SeedStackControls } from "../../circuits/h7-seed-stack/drawing/controls.ts"
import type { Network } from "../../lib/model/index.ts"

/**
 * The boards with a page committed under `drafted/`, and the committed netlist fixture each
 * board's own `tests/circuits/<board>.test.ts` declares. Written down again rather than imported
 * from those files: each is a `registerDraftedPageTests` CALL, not an exported table,
 * and the pair (board, netlist path) is the one fact of theirs this file needs.
 */
const BOARDS: ReadonlyArray<{ readonly board: string; readonly circuit: string; readonly netlist: string }> = [
  { board: "pultec-hi-boost", circuit: "pultec", netlist: "tests/fixtures/pultec-hi-boost.net" },
  { board: "pultec-hi-cut", circuit: "pultec", netlist: "tests/fixtures/pultec-hi-cut.net" },
  { board: "pultec-low-boost", circuit: "pultec", netlist: "tests/fixtures/pultec-low-boost.net" },
  { board: "pultec-low-cut", circuit: "pultec", netlist: "tests/fixtures/pultec-low-cut.net" },
  { board: "pultec-mid", circuit: "pultec", netlist: "tests/fixtures/pultec-mid.net" },
]

for (const { board, circuit, netlist } of BOARDS) {
  test(`${board}: kicad-cli's export of the drafted sheet, right now, agrees with the model exactly as the committed fixture does`, () => {
    const model = modelForSheet(board)
    const fresh = exportDraftedSheet(circuit, board)
    const fromFresh = compareSheetToModel(model.network, model.designators, model.pinNumbers, fresh)
    const fromFixture = compareSheetToModel(
      model.network,
      model.designators,
      model.pinNumbers,
      committedNetlist(netlist),
    )
    // The whole claim: exporting this sheet with kicad-cli right now reports the same six lists -
    // componentIdentity, netMembership, pinIdentity, values, footprints, footprintsUndeclared - as
    // comparing against the committed fixture does. The fixture's own exact lists are already
    // asserted by registerDraftedPageTests; this is what proves the fixture is not stale.
    expect(fromFresh).toEqual(fromFixture)
    // Equality with the fixture alone would pass a page and fixture that are wrong together, so the
    // fresh export is also asserted clean on the two lists that say the page IS the circuit.
    expect(fromFresh.componentIdentity).toEqual([])
    expect(fromFresh.netMembership).toEqual([])
  })

  test(`${board}: moving one pin in the fresh export is reported - the control for the equality above`, () => {
    const model = modelForSheet(board)
    const fresh = exportDraftedSheet(circuit, board)
    const mutated = withOnePinMoved(fresh)
    const problems = compareSheetToModel(model.network, model.designators, model.pinNumbers, mutated)
    // An equality assertion between two comparisons is the same shape whether they agreed or
    // whether neither one looked. Moving one pin in the freshly exported netlist must make
    // netMembership non-empty; if it does not, the equality above means nothing.
    expect(problems.netMembership).not.toEqual([])
  })
}

/**
 * The MULTI-PAGE projects (design change C3): a root sheet and one sheet per block. The same claim
 * as above, made of the ROOT's export - the only export that says how the pages connect. Each
 * project's own test (`registerDraftedProjectTests`, `./drafted-project.ts`) asserts the fresh
 * export against the model; this asserts the committed fixture says the same.
 *
 * The two-block board is the C3 test fixture, kept under tests/fixtures/ rather than drafted/: its
 * pages are test data and never sent for review. The h7 module is the first board drawn this way,
 * the h7 pedal the second (Task 11b of its pages plan), the h7 carrier the third (the loopback
 * plan's Task 5; until then the carrier was cut one's flat page, a one-page board, and from that plan's
 * Task 4 a named todo here, since that page no longer drew the whole model).
 * The h7 Seed prototype is a later multi-page board (its plan's Task 11), and the h7 Seed bench board, its
 * lab-test fork, has its own entry (CR-BENCH-REGISTRIES; the bench plan's Task 5).
 * The h7 Seed stack's boards follow, one entry each as it is drawn (stack plan 2, Tasks 4-8), all through
 * `stackProject`: one drawing network per board, and the stack's one designator and pin-number table.
 *
 * Known limitation (H7 module plan, Task 5 review): each entry's `model` rebuilds the ProjectModel here
 * (designators and pin numbers from the board's tables) rather than taking it from the board's own
 * export, so a board that builds its model differently elsewhere would be checked against this copy.
 */
/** A drawn h7 Seed stack board's entry: `drafted/h7-seed-stack/<board>/`, `tests/fixtures/<board>.net`. */
function stackProject(board: string, network: () => Network): { readonly board: string; readonly dir: string; readonly netlist: string; readonly model: () => ProjectModel } {
  return {
    board,
    dir: path.join(moduleRepoRoot(), "drafted", "h7-seed-stack", board),
    netlist: `tests/fixtures/${board}.net`,
    model: () => {
      const n = network()
      return { network: n, designators: new Map(Object.entries(STACK_DESIGNATORS)), pinNumbers: pinNumbersFromTable(n, STACK_PIN_NUMBERS) }
    },
  }
}

const PROJECTS: ReadonlyArray<{ readonly board: string; readonly dir: string; readonly netlist: string; readonly model: () => ProjectModel }> = [
  {
    board: "two-block-board",
    dir: path.join(moduleRepoRoot(), "tests", "fixtures", "two-block-board", "drafted"),
    netlist: "tests/fixtures/two-block-board/two-block-board.net",
    model: () => {
      const network = twoBlockBoard()
      return { network, designators: new Map(Object.entries(TWO_BLOCK_DESIGNATORS)), pinNumbers: pinNumbersFromTable(network, TWO_BLOCK_PIN_NUMBERS) }
    },
  },
  {
    board: "h7-module",
    dir: path.join(moduleRepoRoot(), "drafted", "h7-platform", "h7-module"),
    netlist: "tests/fixtures/h7-module.net",
    model: () => {
      const network = h7Module()
      return { network, designators: new Map(Object.entries(H7_MODULE_DESIGNATORS)), pinNumbers: pinNumbersFromTable(network, H7_MODULE_PIN_NUMBERS) }
    },
  },
  {
    board: "h7-pedal",
    dir: path.join(moduleRepoRoot(), "drafted", "h7-platform", "h7-pedal"),
    netlist: "tests/fixtures/h7-pedal.net",
    model: () => {
      const network = h7Pedal()
      return { network, designators: new Map(Object.entries(H7_PEDAL_DESIGNATORS)), pinNumbers: pinNumbersFromTable(network, H7_PEDAL_PIN_NUMBERS) }
    },
  },
  {
    board: "h7-carrier",
    dir: path.join(moduleRepoRoot(), "drafted", "h7-platform", "h7-carrier"),
    netlist: "tests/fixtures/h7-carrier.net",
    model: () => {
      const network = h7Carrier()
      return { network, designators: new Map(Object.entries(H7_CARRIER_DESIGNATORS)), pinNumbers: pinNumbersFromTable(network, H7_CARRIER_PIN_NUMBERS) }
    },
  },
  {
    board: "h7-seed-prototype",
    dir: path.join(moduleRepoRoot(), "drafted", "h7-seed-prototype", "h7-seed-prototype"),
    netlist: "tests/fixtures/h7-seed-prototype.net",
    model: () => {
      const network = h7SeedPrototype()
      return { network, designators: new Map(Object.entries(H7_SEED_DESIGNATORS)), pinNumbers: pinNumbersFromTable(network, H7_SEED_PIN_NUMBERS) }
    },
  },
  {
    board: "h7-seed-bench",
    dir: path.join(moduleRepoRoot(), "drafted", "h7-seed-bench", "h7-seed-bench"),
    netlist: "tests/fixtures/h7-seed-bench.net",
    model: () => {
      const network = h7SeedBench()
      return { network, designators: new Map(Object.entries(H7_BENCH_DESIGNATORS)), pinNumbers: pinNumbersFromTable(network, H7_BENCH_PIN_NUMBERS) }
    },
  },
  stackProject("h7-seed-stack-seed", h7SeedStackSeed),
  stackProject("h7-seed-stack-audio-in", h7SeedStackAudioIn),
  stackProject("h7-seed-stack-audio-out", h7SeedStackAudioOut),
  stackProject("h7-seed-stack-power", h7SeedStackPower),
  stackProject("h7-seed-stack-bypass", h7SeedStackBypass),
  stackProject("h7-seed-stack-io", h7SeedStackIo),
  stackProject("h7-seed-stack-controls", h7SeedStackControls),
]

for (const { board, dir, netlist, model } of PROJECTS) {
  test(`${board}: kicad-cli's export of the project root, right now, agrees with the model exactly as the committed fixture does`, () => {
    const { network, designators, pinNumbers } = model()
    const fromFresh = compareSheetToModel(network, designators, pinNumbers, exportProjectRoot(dir, board))
    expect(fromFresh).toEqual(compareSheetToModel(network, designators, pinNumbers, committedNetlist(netlist)))
    expect(fromFresh.componentIdentity).toEqual([])
    expect(fromFresh.netMembership).toEqual([])
  })

  test(`${board}: moving one pin in the fresh root export is reported - the control for the equality above`, () => {
    const { network, designators, pinNumbers } = model()
    const mutated = withOnePinMoved(exportProjectRoot(dir, board))
    expect(compareSheetToModel(network, designators, pinNumbers, mutated).netMembership).not.toEqual([])
  })
}
