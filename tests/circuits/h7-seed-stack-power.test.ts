/**
 * The h7 Seed stack's power board, drawn (plan 2 Task 5): the board's `make check` test (`boards/h7-seed-stack-power`, kind "pcb";
 * make/board.mk runs tests/circuits/<board>.test.ts). The checks are the stack's shared set (`./h7-seed-stack-drafted.ts`):
 * every sheet against `RECORD.md`, every part once on its block's sheet, the root's export against the board's drawing
 * network, every bus net on the bus page and the root's bus sheet, and the board's pass-through allowances.
 *
 * The power page is the bench's power page less J22 (not the bench's page with its title changed), so it has no
 * bench-page check; in its place, the one thing the task changed: J22 is not on the page, and `power_VIN_JACK` (D1.2,
 * D2.2) ends in its hierarchical label where J22 stood on the bench's page.
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { h7SeedStackPower } from "../../circuits/h7-seed-stack/drawing/power.ts"
import { children, parseSexpr, type SNode } from "../../lib/kicad/sexpr.ts"
import { moduleRepoRoot } from "../../tools/perfboard/repo-root.ts"
import { registerStackBoardTests } from "./h7-seed-stack-drafted.ts"

registerStackBoardTests({ board: "h7-seed-stack-power", network: h7SeedStackPower, benchPages: [] })

const ours = path.join(moduleRepoRoot(), "drafted", "h7-seed-stack", "h7-seed-stack-power", "power.kicad_sch")
const bench = path.join(moduleRepoRoot(), "drafted", "h7-seed-bench", "h7-seed-bench", "power.kicad_sch")

/** A node's `(at x y ...)` as [x, y] in mm. */
function at(node: SNode): [number, number] {
  const a = node.nodes.find((n) => n.name === "at")
  if (a === undefined) throw new Error(`a ${node.name} has no (at ...)`)
  return [Number(a.atoms[0]), Number(a.atoms[1])]
}

/** The placed symbols' references on a sheet. */
function references(sheet: string): string[] {
  return children(parseSexpr(fs.readFileSync(sheet, "utf8")), "symbol").map((s) => {
    const ref = s.nodes.find((n) => n.name === "property" && n.atoms[0] === "Reference")
    return ref?.atoms[1] ?? ""
  })
}

test("h7-seed-stack-power: the power page holds the bench's power page's parts less J22", () => {
  const benchRefs = references(bench)
  expect(benchRefs).toContain("J22")
  expect(references(ours).sort()).toEqual(benchRefs.filter((r) => r !== "J22").sort())
})

test("h7-seed-stack-power: power_VIN_JACK's hierarchical label stands where the bench's J22 +9V pad stood", () => {
  const labels = children(parseSexpr(fs.readFileSync(ours, "utf8")), "hierarchical_label").filter((n) => n.atoms[0] === "power_VIN_JACK")
  expect(labels.length).toBe(1)
  const [label] = labels
  if (label === undefined) throw new Error("no power_VIN_JACK label")
  // The bench's J22 sits at (1200, 2400) mil, mirrored left to right, its +9V pad 200 mil east of it
  // (drafted/h7-seed-bench/h7-seed-bench/repair/power/layout.py): (1400, 2400) mil is (35.56, 60.96) mm.
  const j22 = children(parseSexpr(fs.readFileSync(bench, "utf8")), "symbol").find((s) =>
    s.nodes.some((n) => n.name === "property" && n.atoms[0] === "Reference" && n.atoms[1] === "J22"))
  if (j22 === undefined) throw new Error("the bench's power page has no J22")
  expect(at(j22)).toEqual([30.48, 60.96])
  expect(at(label)).toEqual([35.56, 60.96])
})
