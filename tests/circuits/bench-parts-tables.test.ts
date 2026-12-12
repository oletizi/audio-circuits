/**
 * Pins the two hand-typed BENCH.md parts tables to the circuit models, in both directions.
 *
 * Table -> model: every table row must match the component its designator names. Model -> table:
 * every component must appear in the table. The second direction is the one that matters for a
 * printed parts list: deleting a whole row leaves every remaining designator and value valid, so
 * a one-directional check passes while the printed list is short a part.
 *
 * Comparison is NOT uniform across kinds, and the failure to avoid is a comparison that quietly
 * skips what it cannot handle. So every row is compared under exactly ONE named rule, chosen by
 * the component's kind; the number of rows under each rule is asserted; and a kind that no rule
 * covers refuses by name. Two things the model cannot say are left uncompared and are named in
 * `NOT_COMPARED` rather than passed over in silence.
 */
import { readFileSync } from "node:fs"
import { expect, test } from "bun:test"
import type { Component, Network } from "../../lib/model/types.ts"
import { parseValue } from "../../lib/model/units.ts"
import { parsePartsTable, type PartsRow } from "../../tools/bench-packet/parts-tables.ts"
import { DESIGNATORS as LFO_DESIGNATORS, cmosChaosLfo } from "../../circuits/cmos-chaos-lfo/cmos-chaos-lfo.ts"
import { DESIGNATORS as DRIVE_DESIGNATORS, vcoCurrentDrive } from "../../circuits/vco-current-drive/vco-current-drive.ts"

// ---- the parser ------------------------------------------------------------------------------

// Both grouped forms are in use in the committed files, in the same table.
test.each([
  ["| R1, R2, R3 | 10K |", [["R1", "10K"], ["R2", "10K"], ["R3", "10K"]]],
  ["| C1, C2, C3 | 10u, 100n, 10n |", [["C1", "10u"], ["C2", "100n"], ["C3", "10n"]]],
  ["| C4, C5 | 10u |", [["C4", "10u"], ["C5", "10u"]]],
  ["| C6, C7 | 10u, 100n |", [["C6", "10u"], ["C7", "100n"]]],
  ["| SW1, SW2 | SP3T, SPDT |", [["SW1", "SP3T"], ["SW2", "SPDT"]]],
  ["| R4, R12, R13 | 4M7 |", [["R4", "4M7"], ["R12", "4M7"], ["R13", "4M7"]]],
  ["| RV1, RV2, RV3 | 500K linear, wired as rheostats |",
   [["RV1", "500K linear, wired as rheostats"], ["RV2", "500K linear, wired as rheostats"],
    ["RV3", "500K linear, wired as rheostats"]]],
])("expands %s", (row, pairs) => {
  expect(parsePartsTable(row, "t.md", lfoConsistent).map((r) => [r.designator, r.value])).toEqual(pairs)
})

// The live case that broke the count rule: two designators against two comma-items, neither a
// list. Read against the drive model, the positional reading is rejected and the shared one stands.
test("expands | RV5, RV6 | 100K linear, wired as dividers | as one shared phrase", () => {
  expect(parsePartsTable("| RV5, RV6 | 100K linear, wired as dividers |", "t.md", driveConsistent))
    .toEqual([
      { designator: "RV5", value: "100K linear, wired as dividers" },
      { designator: "RV6", value: "100K linear, wired as dividers" },
    ])
})

// Three designators against two values: no positional reading, and the shared reading is not
// consistent with any resistor value in the model. Neither reading stands.
test("a row neither reading of which the model accepts refuses, naming the line", () => {
  expect(() => parsePartsTable("| R1, R2, R3 | 10K, 22K |", "t.md", lfoConsistent)).toThrow(/t\.md:1.*neither as a list.*nor as one shared/)
})

// Both readings stand and disagree. I could not build this from the real model: its rules accept
// a shared cell only when it is one value, so no real row is accepted both ways. The predicate
// here is SYNTHETIC (accepts everything), which exercises the parser's branch and nothing more.
test("a row both readings of which the predicate accepts refuses, naming the line", () => {
  expect(() => parsePartsTable("| R1, R2 | 10K, 22K |", "t.md", () => true)).toThrow(/t\.md:1.*AND as one shared value/)
})

test("a phrase with a mismatched comma count is shared when the predicate accepts it", () => {
  expect(parsePartsTable("| A1, A2, A3 | 500K linear, wired as rheostats |", "t.md", () => true))
    .toEqual([
      { designator: "A1", value: "500K linear, wired as rheostats" },
      { designator: "A2", value: "500K linear, wired as rheostats" },
      { designator: "A3", value: "500K linear, wired as rheostats" },
    ])
})

test("a third column is ignored, including its commas", () => {
  expect(parsePartsTable("| R1, R2 | 10K | series stops, both |", "t.md", lfoConsistent))
    .toEqual([{ designator: "R1", value: "10K" }, { designator: "R2", value: "10K" }])
})

test("only the Designator table of a file is read, and a row names its own line", () => {
  const source = ["| Cap | Value |", "| --- | --- |", "| C1 | |", "", "| Designator | Part | Notes |", "| --- | --- | --- |", "| R1 | 10K | a |", "", "| Item | Reading |", "| X | y |"].join("\n")
  expect(parsePartsTable(source, "f.md", () => true)).toEqual([{ designator: "R1", value: "10K" }])
  expect(() => parsePartsTable(["| Designator | Part |", "| --- | --- |", "| R1 | |"].join("\n"), "f.md", () => true)).toThrow(/f\.md:3/)
})

// ---- the model comparison --------------------------------------------------------------------

interface Circuit {
  readonly name: string
  readonly path: string
  readonly bench: string
  readonly network: Network
  readonly designators: Readonly<Record<string, string>>
  readonly counts: Readonly<Record<RuleName, number>>
}

type RuleName = "passive-value" | "pot-ohms-and-taper" | "switch-poles-and-throws" | "part-identity"

const LFO_PATH = "docs/cmos-chaos-lfo/BENCH.md"
const DRIVE_PATH = "docs/vco-current-drive/BENCH.md"

const CIRCUITS: Circuit[] = [
  {
    name: "cmos-chaos-lfo", path: LFO_PATH, bench: readFileSync(LFO_PATH, "utf8"),
    network: cmosChaosLfo(), designators: LFO_DESIGNATORS,
    counts: { "passive-value": 14, "pot-ohms-and-taper": 4, "switch-poles-and-throws": 2, "part-identity": 1 },
  },
  {
    name: "vco-current-drive", path: DRIVE_PATH, bench: readFileSync(DRIVE_PATH, "utf8"),
    network: vcoCurrentDrive(), designators: DRIVE_DESIGNATORS,
    counts: { "passive-value": 11, "pot-ohms-and-taper": 3, "switch-poles-and-throws": 0, "part-identity": 5 },
  },
]

/**
 * What the model has no counterpart for, so the table's words cannot be checked against it.
 * Each is the TAIL of a cell whose head IS compared under its rule above; none is skipped row.
 *  - a pot's wiring ("wired as a rheostat / a divider"): the model holds ohms and taper only.
 *  - a capacitor's qualifier ("non-polarized"): the model holds farads only.
 */
const NOT_COMPARED = ["pot wiring phrase", "capacitor qualifier after the value"] as const
void NOT_COMPARED

function parseOrNaN(text: string): number {
  try {
    return parseValue(text)
  } catch {
    return Number.NaN
  }
}

type Rule = (row: PartsRow, component: Component) => string | undefined

const POT_CELL = /^(?<ohms>\S+) (?<taper>linear|log), wired as (?:a rheostat|rheostats|a divider|dividers)$/

const RULES: Readonly<Record<RuleName, Rule>> = {
  // The text up to the first comma is the value; what follows is a qualifier (see NOT_COMPARED).
  "passive-value": (row, c) => {
    const modelValue = c.kind === "resistor" ? (c.parameters as { ohms: number }).ohms : (c.parameters as { farads: number }).farads
    const [head, ...tail] = row.value.split(",").map((part) => part.trim())
    // A second value after the comma is not a qualifier ("10K, 22K" is two values, not one).
    if (tail.some((part) => !Number.isNaN(parseOrNaN(part)))) return `"${row.value}" carries a second component value after the first`
    let tableValue: number
    try {
      tableValue = parseValue(head)
    } catch {
      return `"${head}" is not a component value`
    }
    return tableValue === modelValue ? undefined : `table says ${head} (${tableValue}), model holds ${modelValue}`
  },
  "pot-ohms-and-taper": (row, c) => {
    const match = POT_CELL.exec(row.value)
    if (!match?.groups) return `cell "${row.value}" is not "<ohms> <taper>, wired as ..."`
    const p = c.parameters as { ohms: number; taper: { type: string } }
    const problems: string[] = []
    if (parseOrNaN(match.groups.ohms) !== p.ohms) problems.push(`table ohms ${match.groups.ohms}, model ${p.ohms}`)
    if (match.groups.taper !== p.taper.type) problems.push(`table taper ${match.groups.taper}, model ${p.taper.type}`)
    return problems.length === 0 ? undefined : problems.join("; ")
  },
  "switch-poles-and-throws": (row, c) => {
    const p = c.parameters as { positions: readonly string[]; contacts: Readonly<Record<string, readonly (readonly string[])[]>> }
    const commons = new Set(Object.values(p.contacts).flatMap((pairs) => pairs.map((pair) => pair[0])))
    const throws = p.positions.length
    const modelSays = `${commons.size === 1 ? "SP" : `${commons.size}P`}${throws === 2 ? "D" : String(throws)}T`
    return row.value === modelSays ? undefined : `table says ${row.value}, model is ${modelSays}`
  },
  // ICs, op-amps, transistors and diodes: the table names the part (and optionally its package).
  // The model identity is `mpn`, or `part.value` for an ic with no MPN chosen. Equal, or the
  // table names the family and the MPN adds a grade/package suffix: the table text ends in a digit
  // and the remainder is 1-4 capital letters ("TLC2272" for "TLC2272ACP"). What that wrongly
  // accepts: a different grade or package of the same family ("TLC2272AIP"), which is the intent.
  // What it rejects: "TLC2" and "T" (the remainder carries digits), and "TLC2272ACPX5".
  "part-identity": (row, c) => {
    const [head, pkg] = row.value.split(",").map((s) => s.trim())
    const identity = c.part?.mpn ?? c.part?.value
    if (identity === undefined) return "model carries neither an mpn nor a part value to compare"
    if (!sameOrFamilyOf(head, identity)) return `table says ${head}, model part is ${identity}`
    if (pkg !== undefined && !(c.part?.footprint ?? "").includes(`${pkg}_`)) return `table package ${pkg}, model footprint ${c.part?.footprint}`
    return undefined
  },
}

function sameOrFamilyOf(head: string, identity: string): boolean {
  if (head === identity) return true
  return identity.startsWith(head) && /\d$/.test(head) && /^[A-Z]{1,4}$/.test(identity.slice(head.length))
}

const RULE_FOR_KIND: Readonly<Record<string, RuleName>> = {
  resistor: "passive-value", capacitor: "passive-value",
  potentiometer: "pot-ohms-and-taper", switch: "switch-poles-and-throws",
  ic: "part-identity", opamp: "part-identity", bjt: "part-identity", diode: "part-identity",
}

function ruleFor(c: Component, designator: string): RuleName {
  const rule = RULE_FOR_KIND[c.kind]
  if (rule === undefined) {
    throw new Error(`${designator} (${c.id}) is a "${c.kind}", and no table-comparison rule covers that kind. Add a named rule in tests/circuits/bench-parts-tables.test.ts; the row is not skipped.`)
  }
  return rule
}

interface Comparison { readonly problems: readonly string[]; readonly counts: Record<RuleName, number> }

/** Table -> model. Every row goes through exactly one rule; the tally is returned for assertion. */
function compareTableToModel(c: Circuit, bench: string): Comparison {
  const byDesignator = new Map(c.network.components.map((comp) => [c.designators[comp.id], comp]))
  const counts: Record<RuleName, number> = { "passive-value": 0, "pot-ohms-and-taper": 0, "switch-poles-and-throws": 0, "part-identity": 0 }
  const problems: string[] = []
  for (const row of parsePartsTable(bench, c.path, (d, v) => consistentWith(c, d, v))) {
    const component = byDesignator.get(row.designator)
    if (component === undefined) {
      problems.push(`${row.designator}: in the table, on no model component`)
      continue
    }
    const rule = ruleFor(component, row.designator)
    counts[rule] += 1
    const problem = RULES[rule](row, component)
    if (problem !== undefined) problems.push(`${row.designator} [${rule}]: ${problem}`)
  }
  return { problems, counts }
}

/**
 * The parser's tie-break, built from the SAME rules that assert the comparison: a value is a
 * possible reading for a designator when its rule finds no problem. One definition of consistent.
 */
function consistentWith(c: Circuit, designator: string, value: string): boolean {
  const component = c.network.components.find((comp) => c.designators[comp.id] === designator)
  if (component === undefined) return false
  return RULES[ruleFor(component, designator)]({ designator, value }, component) === undefined
}

function lfoConsistent(designator: string, value: string): boolean {
  return consistentWith(CIRCUITS[0], designator, value)
}

function driveConsistent(designator: string, value: string): boolean {
  return consistentWith(CIRCUITS[1], designator, value)
}

/** Model -> table: the designators the model has and the table does not. */
function missingFromTable(c: Circuit, bench: string): readonly string[] {
  const inTable = new Set(parsePartsTable(bench, c.path, (d, v) => consistentWith(c, d, v)).map((r) => r.designator))
  return Object.values(c.designators).filter((d) => !inTable.has(d)).sort()
}

test.each(CIRCUITS)("$name: every table value equals the model's", (c) => {
  const { problems, counts } = compareTableToModel(c, c.bench)
  expect(problems).toEqual([])
  expect(counts).toEqual(c.counts)
})

test.each(CIRCUITS)("$name: every model component is compared under a rule, none unclaimed", (c) => {
  expect(Object.values(c.counts).reduce((a, b) => a + b, 0)).toBe(c.network.components.length)
})

test.each(CIRCUITS)("$name: every DESIGNATORS entry appears in the table", (c) => {
  const inTable = new Set(parsePartsTable(c.bench, c.path, (d, v) => consistentWith(c, d, v)).map((r) => r.designator))
  const onModel = new Set(Object.values(c.designators))
  expect({
    onModelAndNotInTable: missingFromTable(c, c.bench),
    inTableAndNotOnModel: [...inTable].filter((d) => !onModel.has(d)).sort(),
  }).toEqual({ onModelAndNotInTable: [], inTableAndNotOnModel: [] })
})

test.each(CIRCUITS)("$name: no designator appears twice", (c) => {
  const seen = parsePartsTable(c.bench, c.path, (d, v) => consistentWith(c, d, v)).map((r) => r.designator)
  expect(seen.filter((d, i) => seen.indexOf(d) !== i)).toEqual([])
})

test("the part-identity rule takes an exact or family-with-suffix match and nothing looser", () => {
  const u2 = CIRCUITS[1].network.components.find((comp) => comp.id === "control_opamp")!
  const rule = RULES["part-identity"]
  const says = (value: string) => rule({ designator: "U2", value }, u2)
  expect(says("TLC2272, DIP-8")).toBeUndefined()
  expect(says("TLC2272ACP")).toBeUndefined()
  for (const wrong of ["TLC2", "T", "TLC227", "TLC2272ACPX5"]) expect(says(wrong), wrong).toBeDefined()
})

test("a kind no rule covers refuses by name", () => {
  const stray = { ...CIRCUITS[0].network.components[0], kind: "connector" } as Component
  expect(() => ruleFor(stray, "J1")).toThrow(/J1.*connector.*no table-comparison rule/)
})

// ---- controls: each must be seen to fail ------------------------------------------------------

test("a doctored value fails", () => {
  const lfo = CIRCUITS[0]
  const doctored = lfo.bench.replace("| R5 | 10K |", "| R5 | 12K |")
  expect(doctored).not.toBe(lfo.bench)
  const { problems } = compareTableToModel(lfo, doctored)
  expect(problems.length).toBe(1)
  expect(problems[0]).toMatch(/R5 \[passive-value\].*12K.*10000/)
})

test("a doctored pot taper, switch throw count and part name each fail", () => {
  const lfo = CIRCUITS[0]
  expect(compareTableToModel(lfo, lfo.bench.replace("| RV4 | 100K linear,", "| RV4 | 100K log,")).problems.join()).toMatch(/RV4 .*taper/)
  // The doctored row is refused at parse, because neither reading of it is consistent with the model.
  expect(() => compareTableToModel(lfo, lfo.bench.replace("SP3T, SPDT", "SPDT, SPDT"))).toThrow(/cmos-chaos-lfo\/BENCH\.md:27.*SW1, SW2.*neither as a list/)
  expect(compareTableToModel(lfo, lfo.bench.replace("CD40106B, DIP-14", "CD4093B, DIP-14")).problems.join()).toMatch(/U1 .*CD4093B/)
})

test("a deleted grouped row fails, naming the designators that went with it", () => {
  // Revision 2's one-directional check passed on exactly this.
  const lfo = CIRCUITS[0]
  const trimmed = lfo.bench.replace(/^\| R1, R2, R3 \| 10K \| series stops \|\n/m, "")
  expect(trimmed).not.toBe(lfo.bench)
  expect(compareTableToModel(lfo, trimmed).problems).toEqual([])
  const missing = missingFromTable(lfo, trimmed)
  expect(missing).toEqual(["R1", "R2", "R3"])
  expect(`parts on the model and not in the table: ${missing.join(", ")}`).toMatch(/R1, R2, R3/)
})
