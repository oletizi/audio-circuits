/**
 * THE CHECKS EVERY h7 SEED STACK BOARD'S DRAWING CARRIES (plan 2, Tasks 4-8, step 1), registered by each board's own
 * `tests/circuits/h7-seed-stack-<board>.test.ts`:
 *
 * - `registerDraftedProjectTests` (`./drafted-project.ts`): every sheet's sha256 against `RECORD.md`, every model
 *   component drawn once on its own block's sheet and none on the root, and the root's fresh `kicad-cli` export against the
 *   board's drawing network. The pages carry the model's footprints (the repair's last step), so the footprint claim is
 *   `"all"`: every footprint compared and agreeing.
 * - Every bus net (`BUS_PINS`, `circuits/h7-seed-stack/bus.ts`) is a hierarchical label on the bus page and a pin of the
 *   root's bus sheet (the plan's Review Focus 1: a board that uses few bus nets still carries all of them).
 * - For a block page drawn from the bench's scripts with only the title changed (Task 4's seed, audio_in and audio_out),
 *   the sheet differs from the bench's committed sheet in its title line and nowhere else.
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { BUS_PINS } from "../../circuits/h7-seed-stack/bus.ts"
import { STACK_DESIGNATORS } from "../../circuits/h7-seed-stack/drawing/designators.ts"
import { STACK_PIN_NUMBERS } from "../../circuits/h7-seed-stack/drawing/pin-numbers.ts"
import { pinNumbersFromTable } from "../../lib/kicad/from-network.ts"
import { children, parseSexpr } from "../../lib/kicad/sexpr.ts"
import type { Network } from "../../lib/model/index.ts"
import { moduleRepoRoot } from "../../tools/perfboard/repo-root.ts"
import { registerDraftedProjectTests } from "./drafted-project.ts"
import { declaredPassThroughLabels, PASS_THROUGH_RULING, passThroughBusNets, passThroughProblems } from "./h7-seed-stack-allowances.ts"

export interface StackBoardUnderTest {
  /** The board's name, `h7-seed-stack-<board>` (its `boards/` and drafted directory). */
  readonly board: string
  readonly network: () => Network
  /** Block pages that are the bench's page of the same name with only the title changed. */
  readonly benchPages: readonly string[]
}

const BUS_NETS: readonly string[] = [...new Set(BUS_PINS.flatMap((p) => (p.net === null ? [] : [p.net])))].sort()

function drafted(board: string): string {
  return path.join(moduleRepoRoot(), "drafted", "h7-seed-stack", board)
}

/** The hierarchical labels' texts on a sheet, sorted and distinct. */
export function hierarchicalLabels(sheet: string): string[] {
  const root = parseSexpr(fs.readFileSync(sheet, "utf8"))
  return [...new Set(children(root, "hierarchical_label").map((n) => n.atoms[0] ?? ""))].sort()
}

/** The pin names of the root's sheet symbol named `name`, sorted. Throws when there is not exactly one such sheet. */
export function rootSheetPins(rootFile: string, name: string): string[] {
  const root = parseSexpr(fs.readFileSync(rootFile, "utf8"))
  const sheets = children(root, "sheet").filter((s) =>
    s.nodes.some((n) => n.name === "property" && n.atoms[0] === "Sheetname" && n.atoms[1] === name))
  if (sheets.length !== 1) throw new Error(`${rootFile}: ${sheets.length} sheet symbols named "${name}", expected exactly one`)
  const [sheet] = sheets
  if (sheet === undefined) throw new Error(`${rootFile}: no sheet named "${name}"`)
  return children(sheet, "pin").map((p) => p.atoms[0] ?? "").sort()
}

/** The lines of two texts that differ, position by position; a different line count is itself reported. */
export function differingLines(a: string, b: string): string[] {
  const left = a.split("\n")
  const right = b.split("\n")
  if (left.length !== right.length) return [`line counts ${left.length} and ${right.length}`]
  return left.flatMap((line, i) => (line === right[i] ? [] : [`${i + 1}: ${line.trim()} | ${right[i]?.trim() ?? ""}`]))
}

export function registerStackBoardTests(spec: StackBoardUnderTest): void {
  const { board } = spec
  const dir = drafted(board)

  registerDraftedProjectTests({
    board,
    circuit: "h7-seed-stack",
    netlist: `tests/fixtures/${board}.net`,
    model: () => {
      const network = spec.network()
      return { network, designators: new Map(Object.entries(STACK_DESIGNATORS)), pinNumbers: pinNumbersFromTable(network, STACK_PIN_NUMBERS) }
    },
    pinDisagreements: [],
    valueDisagreements: [],
    footprintComparisons: "all",
    footprintlessParts: [],
  })

  test(`${board}: the bus net list is the bus's, so the two checks below have something to check`, () => {
    expect(BUS_NETS.length).toBeGreaterThan(0)
    expect(BUS_NETS).toContain("GND")
  })

  test(`${board}: every bus net is a hierarchical label on the bus page, and no other label is there`, () => {
    expect(hierarchicalLabels(path.join(dir, "bus.kicad_sch"))).toEqual([...BUS_NETS])
  })

  test(`${board}: every bus net is a pin of the root's bus sheet, and no other pin is`, () => {
    expect(rootSheetPins(path.join(dir, `${board}.kicad_sch`), "bus")).toEqual([...BUS_NETS])
  })

  test(`${board}: a bus sheet missing one pin is caught - the control for the equality above`, () => {
    const text = fs.readFileSync(path.join(dir, `${board}.kicad_sch`), "utf8")
    // The bus sheet symbol is one line of akcli's one-line form; its GND pin is taken out of that line only.
    const gone = text.split("\n").map((line) => !line.includes('(property "Sheetname" "bus"') ? line
      : line.replace(/ \(pin "GND" input .*?\(uuid "[^"]*"\)\)/, "")).join("\n")
    expect(gone).not.toBe(text)
    const stand = fs.mkdtempSync(path.join(os.tmpdir(), `${board}-bus-pin-`))
    try {
      const copy = path.join(stand, "root.kicad_sch")
      fs.writeFileSync(copy, gone)
      expect(rootSheetPins(copy, "bus")).not.toEqual([...BUS_NETS])
    } finally {
      fs.rmSync(stand, { recursive: true, force: true })
    }
  })

  for (const page of spec.benchPages) {
    test(`${board}: ${page}.kicad_sch is the bench's ${page} page with its title line changed and nothing else`, () => {
      const bench = fs.readFileSync(path.join(moduleRepoRoot(), "drafted", "h7-seed-bench", "h7-seed-bench", `${page}.kicad_sch`), "utf8")
      const ours = fs.readFileSync(path.join(dir, `${page}.kicad_sch`), "utf8")
      expect(differingLines(bench, ours)).toEqual([`8: (title "h7-seed-bench: ${page}") | (title "${board}: ${page}")`])
    })
  }

  const table = path.join(dir, "repair", "tools", "erc-allowances.ts")

  test(`${board}: the allowances under ${PASS_THROUGH_RULING} are exactly the board's pass-through bus nets`, async () => {
    const network = spec.network()
    const declared = await declaredPassThroughLabels(table)
    expect(passThroughProblems(network, declared)).toEqual([])
    expect(declared.map((a) => a.net).sort()).toEqual(passThroughBusNets(network))
  })

  test(`${board}: an allowance on a net outside that set, or a missing one, is refused - the controls for the equality above`, async () => {
    const network = spec.network()
    const declared = await declaredPassThroughLabels(table)
    const wanted = new Set(passThroughBusNets(network))
    const outside = Object.values(network.ports).find((net) => !wanted.has(net))
    if (outside === undefined) throw new Error(`${board}: every port is a pass-through bus net, so the control has no net to try`)
    const extra = { ruling: PASS_THROUGH_RULING, sheet: "/", type: "label_dangling", label: outside, net: outside }
    expect(passThroughProblems(network, [...declared, extra])).toEqual([`allowance on ${outside}: not a pass-through bus net of this board`])
    const [first, ...rest] = declared
    if (first === undefined) throw new Error(`${board}: no allowance under ${PASS_THROUGH_RULING} to remove`)
    expect(passThroughProblems(network, rest)).toEqual([`pass-through bus net ${first.net}: no allowance`])
  })
}
