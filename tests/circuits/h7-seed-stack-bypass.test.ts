/**
 * The h7 Seed stack's bypass board, drawn (plan 2 Task 6): the board's `make check` test (`boards/h7-seed-stack-bypass`,
 * kind "pcb"; make/board.mk runs tests/circuits/<board>.test.ts). The checks are the stack's shared set
 * (`./h7-seed-stack-drafted.ts`): every sheet against `RECORD.md`, every part once on its block's sheet, the root's export
 * against the board's drawing network, every bus net on the bus page and the root's bus sheet, and the board's
 * pass-through allowances.
 *
 * The bypass page is the bench's bypass page less J23-J26 (not the bench's page with its title changed), so it has no
 * bench-page check; in its place, the one thing the task changed: the four junctions are not on the page, and each
 * jack-end net ends in its hierarchical label on its relay pin's row, the inputs west of K1 and the outputs east of K2,
 * one wire from the pin to the label.
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { PAGE_GROUPS as BENCH_PAGE_GROUPS } from "../../circuits/h7-seed-bench/board.ts"
import { h7SeedStackBypass } from "../../circuits/h7-seed-stack/drawing/bypass.ts"
import { STACK_DESIGNATORS } from "../../circuits/h7-seed-stack/drawing/designators.ts"
import { stackPageGroups } from "../../circuits/h7-seed-stack/drawing/networks.ts"
import { children, parseSexpr, type SNode } from "../../lib/kicad/sexpr.ts"
import { moduleRepoRoot } from "../../tools/perfboard/repo-root.ts"
import { registerStackBoardTests } from "./h7-seed-stack-drafted.ts"

registerStackBoardTests({ board: "h7-seed-stack-bypass", network: h7SeedStackBypass, benchPages: [] })

const dir = path.join(moduleRepoRoot(), "drafted", "h7-seed-stack", "h7-seed-stack-bypass")
const ours = path.join(dir, "bypass.kicad_sch")
const bench = path.join(moduleRepoRoot(), "drafted", "h7-seed-bench", "h7-seed-bench", "bypass.kicad_sch")
const JUNCTIONS = ["J23", "J24", "J25", "J26"]
const MIL = 0.0254

/** The placed symbols' references on a sheet. Throws on a symbol with none, rather than reading it as an empty reference. */
function references(sheet: string): string[] {
  return children(parseSexpr(fs.readFileSync(sheet, "utf8")), "symbol").map((s) => {
    const value = s.nodes.find((n) => n.name === "property" && n.atoms[0] === "Reference")?.atoms[1]
    if (value === undefined) throw new Error(`${sheet}: a placed symbol has no Reference property`)
    return value
  })
}

/** A node's `(at x y ...)` as [x, y] in mm. */
function at(node: SNode): [number, number] {
  const a = node.nodes.find((n) => n.name === "at")
  if (a === undefined) throw new Error(`a ${node.name} has no (at ...)`)
  return [Number(a.atoms[0]), Number(a.atoms[1])]
}

/** mils to mm, to the sheet's two decimals. */
function mm(mil: number): number {
  return Math.round(mil * MIL * 100) / 100
}

/** A pin's point in mils, from the repair's committed `pins.json` (`pins.py`'s reading of the sheet after op-list 01). */
function pinPoint(ref: string, pin: string): [number, number] {
  const pins: unknown = JSON.parse(fs.readFileSync(path.join(dir, "repair", "bypass", "pins.json"), "utf8"))
  const byRef: unknown = typeof pins === "object" && pins !== null && ref in pins ? Reflect.get(pins, ref) : undefined
  const point: unknown = typeof byRef === "object" && byRef !== null && pin in byRef ? Reflect.get(byRef, pin) : undefined
  if (!Array.isArray(point) || point.length !== 2 || typeof point[0] !== "number" || typeof point[1] !== "number") {
    throw new Error(`repair/bypass/pins.json holds no [x, y] for ${ref}.${pin}`)
  }
  return [point[0], point[1]]
}

/** The sheet's wires, each as its two end points in mm, sorted so a wire reads the same either way. */
function wires(text: string): string[] {
  return children(parseSexpr(text), "wire").map((w) => {
    const pts = w.nodes.find((n) => n.name === "pts")
    if (pts === undefined) throw new Error("a wire has no (pts ...)")
    const ends = children(pts, "xy").map((xy) => `${Number(xy.atoms[0])},${Number(xy.atoms[1])}`)
    if (ends.length !== 2) throw new Error(`a wire has ${ends.length} points, expected two`)
    return ends.sort().join(" ")
  })
}

/** Where `net`'s one hierarchical label stands on `text`, or why it does not stand 200 mil from its pin with a wire between. */
function jackEndProblem(text: string, end: JackEnd): string | null {
  const labels = children(parseSexpr(text), "hierarchical_label").filter((n) => n.atoms[0] === end.net)
  if (labels.length !== 1) return `${end.net}: ${labels.length} hierarchical labels, expected one`
  const [label] = labels
  if (label === undefined) return `${end.net}: no hierarchical label`
  const [px, py] = pinPoint(end.ref, end.pin)
  const pin = [mm(px), mm(py)]
  const want = [mm(px + end.dx), mm(py)]
  const got = at(label)
  if (got[0] !== want[0] || got[1] !== want[1]) return `${end.net}: label at ${got.join(",")}, expected ${want.join(",")}`
  const wire = [`${pin[0]},${pin[1]}`, `${want[0]},${want[1]}`].sort().join(" ")
  if (!wires(text).includes(wire)) return `${end.net}: no wire from ${end.ref}.${end.pin} at ${pin.join(",")} to the label`
  return null
}

interface JackEnd {
  readonly net: string
  readonly ref: string
  readonly pin: string
  /** The label's offset along the pin's row, in mils: west of K1, east of K2. */
  readonly dx: number
}

// layout.py: X_IN_LABEL 200 mil west of K1's COM pins, X_OUT_LABEL 200 mil east of K2's.
const JACK_ENDS: readonly JackEnd[] = [
  { net: "bypass_IN_TIP_R", ref: "K1", pin: "6", dx: -200 },
  { net: "bypass_IN_TIP_L", ref: "K1", pin: "3", dx: -200 },
  { net: "bypass_OUT_JACK_R", ref: "K2", pin: "6", dx: 200 },
  { net: "bypass_OUT_JACK_L", ref: "K2", pin: "3", dx: 200 },
]

// The plan 2 controller's ruling (Task 6 follow-up): the bench's caption "Jacks and bypass relays" names the four audio
// junctions J23-J26, which on the stack are on the controls board, so a caption naming them would misstate the page.
test("h7-seed-stack-bypass: the bypass block's caption is \"Bypass relays\", naming no jack, and the page carries it", () => {
  const network = h7SeedStackBypass()
  const block = network.blocks.find((b) => b.prefix === "bypass")
  if (block === undefined) throw new Error("the bypass board's network has no bypass block")
  const designators: Readonly<Record<string, string>> = STACK_DESIGNATORS
  const refs = block.componentIds.map((id) => {
    const ref = designators[id]
    if (ref === undefined) throw new Error(`no designator for ${id}`)
    return ref
  })
  for (const j of JUNCTIONS) expect(refs).not.toContain(j)
  expect(stackPageGroups(network)["bypass"]).toBe("Bypass relays")
  expect(BENCH_PAGE_GROUPS["bypass"]).toBe("Jacks and bypass relays")
  const text = fs.readFileSync(ours, "utf8")
  expect(text).toContain('(text "Bypass relays"')
  expect(text).not.toContain("Jacks and bypass relays")
})

test("h7-seed-stack-bypass: the bypass page holds the bench's bypass page's parts less J23-J26", () => {
  const benchRefs = references(bench)
  for (const j of JUNCTIONS) expect(benchRefs).toContain(j)
  expect(references(ours).sort()).toEqual(benchRefs.filter((r) => !JUNCTIONS.includes(r)).sort())
})

for (const end of JACK_ENDS) {
  test(`h7-seed-stack-bypass: ${end.net}'s hierarchical label stands on ${end.ref} pin ${end.pin}'s row, 200 mil from it, one wire between`, () => {
    expect(jackEndProblem(fs.readFileSync(ours, "utf8"), end)).toBeNull()
  })
}

test("h7-seed-stack-bypass: a label moved off its place, or its wire gone, is caught - the controls for the check above", () => {
  const text = fs.readFileSync(ours, "utf8")
  const [end] = JACK_ENDS
  if (end === undefined) throw new Error("no jack end to try")
  const [px, py] = pinPoint(end.ref, end.pin)
  const label = `(hierarchical_label "${end.net}" (shape input) (at ${mm(px + end.dx)} ${mm(py)} `
  expect(text).toContain(label)
  const moved = text.replace(label, `(hierarchical_label "${end.net}" (shape input) (at ${mm(px + end.dx - 100)} ${mm(py)} `)
  expect(jackEndProblem(moved, end)).toContain("label at")
  const wire = `(wire (pts (xy ${mm(px + end.dx)} ${mm(py)}) (xy ${mm(px)} ${mm(py)}))`
  expect(text).toContain(wire)
  expect(jackEndProblem(text.replace(wire, "(wire (pts (xy 0 0) (xy 1 0))"), end)).toContain("no wire")
})
