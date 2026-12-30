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
 * one wire from the pin to the label. The label checks are `./h7-seed-stack-port-ends.ts`'s, shared with the io board
 * (plan 2 Task 7, which moved them there from this file unchanged).
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { PAGE_GROUPS as BENCH_PAGE_GROUPS } from "../../circuits/h7-seed-bench/board.ts"
import { h7SeedStackBypass } from "../../circuits/h7-seed-stack/drawing/bypass.ts"
import { STACK_DESIGNATORS } from "../../circuits/h7-seed-stack/drawing/designators.ts"
import { stackPageGroups } from "../../circuits/h7-seed-stack/drawing/networks.ts"
import { moduleRepoRoot } from "../../tools/perfboard/repo-root.ts"
import { registerStackBoardTests } from "../../tests/circuits/h7-seed-stack-drafted.ts"
import { mm, pinPoint, portEndProblem, references, type PortEnd } from "../../tests/circuits/h7-seed-stack-port-ends.ts"

registerStackBoardTests({ board: "h7-seed-stack-bypass", network: h7SeedStackBypass, benchPages: [] })

const dir = path.join(moduleRepoRoot(), "drafted", "h7-seed-stack", "h7-seed-stack-bypass")
const ours = path.join(dir, "bypass.kicad_sch")
const bench = path.join(moduleRepoRoot(), "drafted", "h7-seed-bench", "h7-seed-bench", "bypass.kicad_sch")
const JUNCTIONS = ["J23", "J24", "J25", "J26"]

// layout.py: X_IN_LABEL 200 mil west of K1's COM pins, X_OUT_LABEL 200 mil east of K2's; each wire from the pin itself.
const JACK_ENDS: readonly PortEnd[] = [
  { net: "bypass_IN_TIP_R", ref: "K1", pin: "6", dx: -200, wireFrom: 0 },
  { net: "bypass_IN_TIP_L", ref: "K1", pin: "3", dx: -200, wireFrom: 0 },
  { net: "bypass_OUT_JACK_R", ref: "K2", pin: "6", dx: 200, wireFrom: 0 },
  { net: "bypass_OUT_JACK_L", ref: "K2", pin: "3", dx: 200, wireFrom: 0 },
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
    expect(portEndProblem(fs.readFileSync(ours, "utf8"), dir, "bypass", end)).toBeNull()
  })
}

test("h7-seed-stack-bypass: a label moved off its place, or its wire gone, is caught - the controls for the check above", () => {
  const text = fs.readFileSync(ours, "utf8")
  const [end] = JACK_ENDS
  if (end === undefined) throw new Error("no jack end to try")
  const [px, py] = pinPoint(dir, "bypass", end.ref, end.pin)
  const label = `(hierarchical_label "${end.net}" (shape input) (at ${mm(px + end.dx)} ${mm(py)} `
  expect(text).toContain(label)
  const moved = text.replace(label, `(hierarchical_label "${end.net}" (shape input) (at ${mm(px + end.dx - 100)} ${mm(py)} `)
  expect(portEndProblem(moved, dir, "bypass", end)).toContain("label at")
  const wire = `(wire (pts (xy ${mm(px + end.dx)} ${mm(py)}) (xy ${mm(px)} ${mm(py)}))`
  expect(text).toContain(wire)
  expect(portEndProblem(text.replace(wire, "(wire (pts (xy 0 0) (xy 1 0))"), dir, "bypass", end)).toContain("no wire")
})
