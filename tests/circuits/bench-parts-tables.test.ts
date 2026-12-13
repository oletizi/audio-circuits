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
import type { CapacitorComponent, Component, Network, PotentiometerComponent, ResistorComponent, SwitchComponent } from "../../lib/model/types.ts"
import { parseValue } from "../../lib/model/units.ts"
import { parsePartsTable, type PartsModel, type PartsRow } from "../../tools/bench-packet/parts-tables.ts"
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
  expect(parsePartsTable(row, "t.md", LFO_MODEL).map((r) => [r.designator, r.value])).toEqual(pairs)
})

// The live case that broke the count rule: two designators against two comma-items, neither a
// list. Read against the drive model, the positional reading is rejected and the shared one stands.
test("expands | RV5, RV6 | 100K linear, wired as dividers | as one shared phrase", () => {
  expect(parsePartsTable("| RV5, RV6 | 100K linear, wired as dividers |", "t.md", DRIVE_MODEL))
    .toEqual([
      { designator: "RV5", value: "100K linear, wired as dividers" },
      { designator: "RV6", value: "100K linear, wired as dividers" },
    ])
})

// Three designators against two values: no positional reading, and the shared reading is not
// consistent with any resistor value in the model. Neither reading stands.
test("a row neither reading of which the model accepts refuses, naming the line", () => {
  expect(() => parsePartsTable("| R1, R2, R3 | 10K, 22K |", "t.md", LFO_MODEL)).toThrow(/t\.md:1.*neither as a list.*nor as one shared/)
})

// Both readings stand and disagree. I could not build this from the real model: its rules accept
// a shared cell only when it is one value, so no real row is accepted both ways. The predicate
// here is SYNTHETIC (accepts everything), which exercises the parser's branch and nothing more.
test("a row both readings of which the predicate accepts refuses, naming the line", () => {
  expect(() => parsePartsTable("| R1, R2 | 10K, 22K |", "t.md", ACCEPT_ALL)).toThrow(/t\.md:1.*AND as one shared value/)
})

test("a phrase with a mismatched comma count is shared when the predicate accepts it", () => {
  expect(parsePartsTable("| A1, A2, A3 | 500K linear, wired as rheostats |", "t.md", ACCEPT_ALL))
    .toEqual([
      { designator: "A1", value: "500K linear, wired as rheostats" },
      { designator: "A2", value: "500K linear, wired as rheostats" },
      { designator: "A3", value: "500K linear, wired as rheostats" },
    ])
})

test("a third column is ignored, including its commas", () => {
  expect(parsePartsTable("| R1, R2 | 10K | series stops, both |", "t.md", LFO_MODEL))
    .toEqual([{ designator: "R1", value: "10K" }, { designator: "R2", value: "10K" }])
})

test("only the Designator table of a file is read, and a row names its own line", () => {
  const source = ["| Cap | Value |", "| --- | --- |", "| C1 | |", "", "| Designator | Part | Notes |", "| --- | --- | --- |", "| R1 | 10K | a |", "", "| Item | Reading |", "| X | y |"].join("\n")
  expect(parsePartsTable(source, "f.md", ACCEPT_ALL)).toEqual([{ designator: "R1", value: "10K" }])
  expect(() => parsePartsTable(["| Designator | Part |", "| --- | --- |", "| R1 | |"].join("\n"), "f.md", ACCEPT_ALL)).toThrow(/f\.md:3/)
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
 * What the model has no counterpart for, so the table's words cannot be checked against it. Each
 * entry is the TAIL of a cell whose head IS compared. The claim "this tail is not compared" is
 * pinned by a test that drives off this list: the committed cell and a cell with a DIFFERENT tail
 * must both pass, and a cell with a different HEAD must still fail.
 *  - a pot's wiring: only that the phrase is one of the four known wiring phrases is checked, not
 *    which one; the model holds ohms and taper only.
 *  - a capacitor's qualifier: the model holds farads only.
 */
interface UncomparedTail {
  readonly what: string
  readonly circuit: string
  readonly designator: string
  readonly committed: string
  readonly differentTail: string
  readonly differentHead: string
}

const NOT_COMPARED: UncomparedTail[] = [
  { what: "pot wiring phrase", circuit: "cmos-chaos-lfo", designator: "RV1",
    committed: "500K linear, wired as rheostats", differentTail: "500K linear, wired as a divider", differentHead: "250K linear, wired as a divider" },
  { what: "capacitor qualifier after the value", circuit: "vco-current-drive", designator: "C11",
    committed: "2.2u, non-polarized", differentTail: "2.2u, ceramic", differentHead: "3.3u, ceramic" },
]

function parseOrNaN(text: string): number {
  try {
    return parseValue(text)
  } catch {
    return Number.NaN
  }
}

function isResistor(c: Component): c is ResistorComponent { return c.kind === "resistor" }
function isCapacitor(c: Component): c is CapacitorComponent { return c.kind === "capacitor" }
function isPotentiometer(c: Component): c is PotentiometerComponent { return c.kind === "potentiometer" }
function isSwitch(c: Component): c is SwitchComponent { return c.kind === "switch" }

function wrongKind(rule: RuleName, c: Component): Error {
  return new Error(`rule ${rule} was handed ${c.id}, a "${c.kind}". The kind-to-rule table and the rule disagree.`)
}

type Rule = (row: PartsRow, component: Component) => string | undefined

const POT_CELL = /^(?<ohms>\S+) (?<taper>linear|log), wired as (?:a rheostat|rheostats|a divider|dividers)$/

const RULES: Readonly<Record<RuleName, Rule>> = {
  // The text up to the first comma is the value; what follows is a qualifier (see NOT_COMPARED).
  "passive-value": (row, c) => {
    if (!isResistor(c) && !isCapacitor(c)) throw wrongKind("passive-value", c)
    const modelValue = isResistor(c) ? c.parameters.ohms : c.parameters.farads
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
    if (!isPotentiometer(c)) throw wrongKind("pot-ohms-and-taper", c)
    const p = c.parameters
    const problems: string[] = []
    if (parseOrNaN(match.groups.ohms) !== p.ohms) problems.push(`table ohms ${match.groups.ohms}, model ${p.ohms}`)
    if (match.groups.taper !== p.taper.type) problems.push(`table taper ${match.groups.taper}, model ${p.taper.type}`)
    return problems.length === 0 ? undefined : problems.join("; ")
  },
  "switch-poles-and-throws": (row, c) => {
    if (!isSwitch(c)) throw wrongKind("switch-poles-and-throws", c)
    const p = c.parameters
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
  const byDesignator = componentsByDesignator(c)
  const counts: Record<RuleName, number> = { "passive-value": 0, "pot-ohms-and-taper": 0, "switch-poles-and-throws": 0, "part-identity": 0 }
  const problems: string[] = []
  for (const row of parsePartsTable(bench, c.path, modelOf(c))) {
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
function circuitNamed(name: string): Circuit {
  const found = CIRCUITS.find((c) => c.name === name)
  if (found === undefined) throw new Error(`no circuit named "${name}" in CIRCUITS`)
  return found
}

function componentNamed(c: Circuit, id: string): Component {
  const found = c.network.components.find((comp) => comp.id === id)
  if (found === undefined) throw new Error(`${c.name} has no component "${id}"`)
  return found
}

/** The ONE designator-to-component lookup. Both halves of a PartsModel resolve through it. */
function componentsByDesignator(c: Circuit): ReadonlyMap<string, Component> {
  const map = new Map<string, Component>()
  for (const comp of c.network.components) {
    const designator = c.designators[comp.id]
    if (designator !== undefined) map.set(designator, comp)
  }
  return map
}

/** The parser's view of one circuit, built from the same rules that assert the comparison. */
function modelOf(c: Circuit): PartsModel {
  const byDesignator = componentsByDesignator(c)
  return {
    hasDesignator: (designator) => byDesignator.has(designator),
    isConsistent: (designator, value) => {
      const component = byDesignator.get(designator)
      if (component === undefined) {
        throw new Error(`${designator} is on no model component of ${c.name}. Fix the designator in ${c.path}, or add the part to the model; it is not read as an inconsistent value.`)
      }
      return RULES[ruleFor(component, designator)]({ designator, value }, component) === undefined
    },
  }
}

const LFO_MODEL = modelOf(circuitNamed("cmos-chaos-lfo"))
const DRIVE_MODEL = modelOf(circuitNamed("vco-current-drive"))

/** Synthetic: a predicate that accepts everything, for exercising the parser alone. */
const ACCEPT_ALL: PartsModel = { hasDesignator: () => true, isConsistent: () => true }

/** Model -> table: the designators the model has and the table does not. */
function missingFromTable(c: Circuit, bench: string): readonly string[] {
  const inTable = new Set(parsePartsTable(bench, c.path, modelOf(c)).map((r) => r.designator))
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
  const inTable = new Set(parsePartsTable(c.bench, c.path, modelOf(c)).map((r) => r.designator))
  const onModel = new Set(Object.values(c.designators))
  expect({
    onModelAndNotInTable: missingFromTable(c, c.bench),
    inTableAndNotOnModel: [...inTable].filter((d) => !onModel.has(d)).sort(),
  }).toEqual({ onModelAndNotInTable: [], inTableAndNotOnModel: [] })
})

test.each(CIRCUITS)("$name: no designator appears twice", (c) => {
  const seen = parsePartsTable(c.bench, c.path, modelOf(c)).map((r) => r.designator)
  expect(seen.filter((d, i) => seen.indexOf(d) !== i)).toEqual([])
})

test("the part-identity rule takes an exact or family-with-suffix match and nothing looser", () => {
  const u2 = componentNamed(circuitNamed("vco-current-drive"), "control_opamp")
  // Checked, not inferred: the rule's accepted cells depend on exactly these two facts.
  expect(u2.part?.mpn).toBe("TLC2272ACP")
  expect(u2.part?.footprint).toBe("Package_DIP:DIP-8_W7.62mm")
  const rule = RULES["part-identity"]
  const says = (value: string) => rule({ designator: "U2", value }, u2)
  expect(says("TLC2272, DIP-8")).toBeUndefined()
  expect(says("TLC2272ACP")).toBeUndefined()
  for (const wrong of ["TLC2", "T", "TLC227", "TLC2272ACPX5"]) expect(says(wrong), wrong).toBeDefined()
})

test("a kind no rule covers refuses by name", () => {
  const stray: Component = { ...componentNamed(circuitNamed("cmos-chaos-lfo"), "hex_schmitt"), kind: "connector" }
  expect(() => ruleFor(stray, "J1")).toThrow(/J1.*connector.*no table-comparison rule/)
})

test("an unknown designator in a grouped row is refused as that, not as an ambiguity", () => {
  const refusal = () => parsePartsTable("| R1, R99 | 10K, 22K |", "t.md", LFO_MODEL)
  expect(refusal).toThrow(/t\.md:1.*R99 is on no model component/)
  expect(refusal).not.toThrow(/neither as a list/)
})

// R1 is on the model and its value is inconsistent; R99 is on no model component. The unknown
// designator is settled first, so the value never gets the chance to shadow it.
test("an unknown designator behind an inconsistent one is still refused as unknown", () => {
  expect(() => parsePartsTable("| R1, R99 | 22K, 33K |", "t.md", LFO_MODEL)).toThrow(/t\.md:1.*R99 is on no model component/)
})

test("two unknown designators are refused in the plural, and one in the singular", () => {
  expect(() => parsePartsTable("| R98, R99 | 10K, 22K |", "t.md", LFO_MODEL)).toThrow(/t\.md:1: R98, R99 are on no model component/)
  expect(() => parsePartsTable("| R1, R99 | 10K, 22K |", "t.md", LFO_MODEL)).toThrow(/t\.md:1: R99 is on no model component/)
})

// DESIGNATORS names a part the network does not have. Both members of the model must give the
// same answer for it, and the refusal must name that cause.
test("a DESIGNATORS entry with no component is unknown to both halves of the model", () => {
  const lfo = circuitNamed("cmos-chaos-lfo")
  const model = modelOf({ ...lfo, designators: { ...lfo.designators, ghost_part: "R99" } })
  expect(model.hasDesignator("R99")).toBe(false)
  expect(() => model.isConsistent("R99", "10K")).toThrow(/R99 is on no model component of cmos-chaos-lfo/)
  expect(() => parsePartsTable("| R1, R99 | 10K, 22K |", "t.md", model)).toThrow(/t\.md:1: R99 is on no model component/)
})

test.each(NOT_COMPARED)("not compared: $what", (entry) => {
  const c = circuitNamed(entry.circuit)
  const component = componentNamed(c, Object.entries(c.designators).find(([, d]) => d === entry.designator)?.[0] ?? "")
  const rule = RULES[ruleFor(component, entry.designator)]
  const says = (value: string) => rule({ designator: entry.designator, value }, component)
  expect(says(entry.committed)).toBeUndefined()
  expect(says(entry.differentTail)).toBeUndefined()
  // The control: the head is still compared, so the two passes above are not "everything passes".
  expect(says(entry.differentHead)).toBeDefined()
})

// The passive tail rule, in both directions, on single-designator cells.
test("a passive tail that is a qualifier is accepted and one that is a second value is rejected", () => {
  const lfo = circuitNamed("cmos-chaos-lfo")
  const r5 = RULES["passive-value"]
  const resistor = componentNamed(lfo, "shape_smoothing_resistor")
  const cap = componentNamed(circuitNamed("vco-current-drive"), "startup_hold_cap")
  expect(r5({ designator: "C11", value: "2.2u, non-polarized" }, cap)).toBeUndefined()
  expect(r5({ designator: "R5", value: "10K, 22K" }, resistor)).toMatch(/second component value/)
  // Pinned, not endorsed: a bare-number tail parses as a value, so it is read as a second value.
  // Considered and judged implausible in a bench table; no handling is added for it.
  expect(r5({ designator: "R5", value: "10K, 5" }, resistor)).toMatch(/second component value/)
})

// ---- controls: each must be seen to fail ------------------------------------------------------

test("a doctored value fails", () => {
  const lfo = circuitNamed("cmos-chaos-lfo")
  const doctored = lfo.bench.replace("| R5 | 10K |", "| R5 | 12K |")
  expect(doctored).not.toBe(lfo.bench)
  const { problems } = compareTableToModel(lfo, doctored)
  expect(problems.length).toBe(1)
  expect(problems[0]).toMatch(/R5 \[passive-value\].*12K.*10000/)
})

test("a doctored pot taper, switch throw count and part name each fail", () => {
  const lfo = circuitNamed("cmos-chaos-lfo")
  expect(compareTableToModel(lfo, lfo.bench.replace("| RV4 | 100K linear,", "| RV4 | 100K log,")).problems.join()).toMatch(/RV4 .*taper/)
  // The doctored row is refused at parse, because neither reading of it is consistent with the model.
  expect(() => compareTableToModel(lfo, lfo.bench.replace("SP3T, SPDT", "SPDT, SPDT"))).toThrow(/cmos-chaos-lfo\/BENCH\.md:27.*SW1, SW2.*neither as a list/)
  expect(compareTableToModel(lfo, lfo.bench.replace("CD40106B, DIP-14", "CD4093B, DIP-14")).problems.join()).toMatch(/U1 .*CD4093B/)
})

test("a deleted grouped row fails, naming the designators that went with it", () => {
  // Revision 2's one-directional check passed on exactly this.
  const lfo = circuitNamed("cmos-chaos-lfo")
  const trimmed = lfo.bench.replace(/^\| R1, R2, R3 \| 10K \| series stops \|\n/m, "")
  expect(trimmed).not.toBe(lfo.bench)
  expect(compareTableToModel(lfo, trimmed).problems).toEqual([])
  const missing = missingFromTable(lfo, trimmed)
  expect(missing).toEqual(["R1", "R2", "R3"])
  expect(`parts on the model and not in the table: ${missing.join(", ")}`).toMatch(/R1, R2, R3/)
})
