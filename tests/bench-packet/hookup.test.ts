import { test, expect } from "bun:test"
import type { Network } from "../../lib/model/index.ts"
import { rigPt2399Core } from "../../circuits/vco-current-drive/rig-pt2399-core.ts"
import {
  assertHookup, hookupRows, hookupRowsFrom, instructedEndpoints, renderHookup,
  type HookupEndpoint, type HookupRow,
} from "../../tools/bench-packet/hookup.ts"

// Measured from rigPt2399Core() on 2026-12-12: 64 components, 45 nets.
const EXPECTED = {
  CV: new Set(["lfo_shape_select:2", "drive_depth_pot:cw"]),
  VCO: new Set([
    "drive_fixed_delay_resistor:a", "drive_collector_blocking_diode:anode",
    "core_power_signal_header:3", "core_delay_ic:6",
  ]),
}

// What each RAIL row instructs. MY CALL, and the reason is the design's own
// non-goal: a rail row that named all 10 or all 34 pins would either restate
// the stage rows that already cover the pins inside each block - "a second copy
// of anything the BENCH.md files already carry" - or choose daisy chain, star
// or rail between them, which is placement and his. So a rail row instructs the
// SOURCE pin on J1 and names each block's own rail net as the destination,
// choosing no pin inside a block.
const RAIL_PLUS5V = new Set(["core_power_signal_header:1", "lfo:+5V", "drive:+5V"])
const RAIL_GND = new Set(["core_power_signal_header:2", "lfo:GND", "drive:GND"])

const key = (e: HookupEndpoint): string => `${e.ref}:${e.pin}`

function endpointKeys(rows: readonly HookupRow[], net: string): Set<string> {
  const row = rows.find((r) => r.net === net)
  if (row === undefined) throw new Error(`test helper: no row for net ${net}`)
  return new Set(row.endpoints.map(key))
}

/** The rendered table rows as [net, instruction cell, note cell, done cell]. */
function tableRows(text: string): string[][] {
  return text.split("\n")
    .filter((l) => l.startsWith("| ") && !l.startsWith("| ---") && !l.startsWith("| Net |"))
    .map((l) => l.split("|").slice(1, -1).map((c) => c.trim()))
}

/** What a row instructs, as data: the criterion is asserted here and not by scraping printed text. */
function instructedKeys(rows: readonly HookupRow[], net: string): Set<string> {
  const row = rows.find((r) => r.net === net)
  if (row === undefined) throw new Error(`test helper: no row for net ${net}`)
  return new Set(instructedEndpoints(row).map(key))
}

const render = (rows: readonly HookupRow[]): string => renderHookup(rows, rigPt2399Core())
/** The printed cell of net `net`, column `col`. */
function printed(text: string, net: string, col: number): string {
  const row = tableRows(text).find((r) => r[0] === net)
  if (row === undefined) throw new Error(`test helper: no rendered row for net ${net}`)
  return row[col] ?? ""
}

const instructionCells = (text: string): string[] => tableRows(text).map((r) => r[1] ?? "")
const noteCells = (text: string): string[] => tableRows(text).map((r) => r[2] ?? "")

/** Exchanges endpoint `ia` of row `a` with endpoint `ib` of row `b`. */
function swapAcrossRows(
  rows: readonly HookupRow[], a: string, b: string, ia = 0, ib = 0,
): readonly HookupRow[] {
  const rowA = rows.find((r) => r.net === a)
  const rowB = rows.find((r) => r.net === b)
  if (rowA === undefined || rowB === undefined) throw new Error(`test helper: no row ${a} or ${b}`)
  const epA = rowA.endpoints[ia]
  const epB = rowB.endpoints[ib]
  if (epA === undefined || epB === undefined) throw new Error("test helper: endpoint index out of range")
  return rows.map((r) => {
    if (r.net === a) return { ...r, endpoints: r.endpoints.map((e, i) => (i === ia ? epB : e)) }
    if (r.net === b) return { ...r, endpoints: r.endpoints.map((e, i) => (i === ib ? epA : e)) }
    return r
  })
}

function rigWithout(id: string): Network {
  const rig = rigPt2399Core()
  if (!rig.components.some((c) => c.id === id)) throw new Error(`test helper: rig has no ${id}`)
  return { ...rig, components: rig.components.filter((c) => c.id !== id) }
}

test("each rig net's endpoint group equals its measured pin set exactly", () => {
  const rows = hookupRows()
  for (const [net, pins] of Object.entries(EXPECTED)) {
    expect(endpointKeys(rows, net)).toEqual(pins)
  }
})

// THE RAILS ARE ASSERTED AS EXACT SETS, NOT COUNTS. Revision 1 of this plan
// checked only cardinality (10 and 34) plus the presence of J1.1 and J1.2, and
// the external review is right that exchanging two endpoints between +5V and
// GND preserves every one of those assertions.
test("each rendered rail row instructs exactly its expected endpoint set", () => {
  expect(instructedKeys(hookupRows(), "+5V")).toEqual(RAIL_PLUS5V)
  expect(instructedKeys(hookupRows(), "GND")).toEqual(RAIL_GND)
  // and what the page says for them, in board words
  const text = render(hookupRows())
  expect(printed(text, "+5V", 1)).toBe("J1 pin 1 on the core board; +5V on the lfo board; +5V on the drive board")
  expect(printed(text, "GND", 1)).toBe("J1 pin 2 on the core board; GND on the lfo board; GND on the drive board")
})

test("exchanging J1 pin 1 and J1 pin 2 between the two rail rows fails", () => {
  const swapped = swapAcrossRows(hookupRows(), "+5V", "GND")
  expect(() => assertHookup(swapped)).toThrow(/\+5V/)
  // The same exchange, printed, no longer matches what the rail rows must instruct.
  expect(instructedKeys(swapped, "+5V")).not.toEqual(RAIL_PLUS5V)
  expect(printed(render(swapped), "+5V", 1)).not.toBe(printed(render(hookupRows()), "+5V", 1))
})

// WHAT THE RIG CONTAINS AND WHAT THE PAPER INSTRUCTS ARE TWO SETS, and the
// review's sharpest point is that proving the first does not prove the second:
// the VCO rig net legitimately contains core_delay_ic:6, and the paper must
// never instruct it.
test("the external rows instruct J1 pins; U1 pin 6 appears only as a note", () => {
  const html = render(hookupRows())
  expect(instructedKeys(hookupRows(), "VCO")).toEqual(new Set(["core_power_signal_header:3"]))
  expect(instructionCells(html).join(" ")).not.toMatch(/U1 pin 6/)
  expect(html).toContain("J1 pin 3")
  expect(noteCells(html).join(" ")).toMatch(/U1 pin 6/)
})

test("the VCO row is deferred, printed last, and has no blank cell to tick", () => {
  const rows = hookupRows()
  const byNet = new Map(rows.map((r) => [r.net, r]))
  expect(byNet.get("VCO")?.deferred).toBe(true)
  expect(byNet.get("+5V")?.deferred).toBe(false)
  expect(rows[rows.length - 1]?.net).toBe("VCO")
  const printed = tableRows(render(rows))
  expect(printed[printed.length - 1]?.[0]).toBe("VCO")
  expect(printed[printed.length - 1]?.[3]).toMatch(/drive procedure/)
  for (const r of printed.slice(0, -1)) expect(r[3]).toBe("")
})

test("exchanging two endpoints across two rows fails", () => {
  const rows = hookupRows()
  // the two block-side rail endpoints, one in each rail row
  expect(() => assertHookup(swapAcrossRows(rows, "+5V", "GND", 1, 1))).toThrow(/is expected and is not in the row/)
  // one pin of CV with one pin of VCO
  expect(() => assertHookup(swapAcrossRows(rows, "CV", "VCO", 0, 1))).toThrow(/is expected and is not in the row/)
})

test("the unmutated rows pass assertHookup", () => {
  expect(() => assertHookup(hookupRows())).not.toThrow()
})

test("a dropped row and a dropped endpoint each fail, naming the net", () => {
  const rows = hookupRows()
  expect(() => assertHookup(rows.filter((r) => r.net !== "CV"))).toThrow(/net CV is in the rig and has no hookup row/)
  expect(() => assertHookup(rows.map((r) => (r.net === "GND" ? { ...r, endpoints: r.endpoints.slice(1) } : r))))
    .toThrow(/net GND: .* is expected and is not in the row/)
})

const BY_DESIGNATOR_REFUSAL = /the rig has no component with id core_power_signal_header/

/** The message of the thrown error, or a failure if nothing threw. */
function refusal(fn: () => unknown): string {
  try { fn() } catch (e) { return e instanceof Error ? e.message : String(e) }
  throw new Error("test helper: expected a refusal and nothing was thrown")
}

test("a deleted header refuses by the by-designator path, not by a pin count", () => {
  const message = refusal(() => hookupRowsFrom(rigWithout("core_power_signal_header")))
  expect(message).toMatch(BY_DESIGNATOR_REFUSAL)
  expect(message).not.toMatch(/pins on net/)
})

// A RENAME THAT KEEPS THE PINS: the realistic failure. A pin-walking or fallback implementation
// still finds a connector with the right pins and produces a row; selection by id must not.
test("a header renamed with its pin map intact still refuses by the by-designator path", () => {
  const rig = rigPt2399Core()
  const header = rig.components.find((c) => c.id === "core_power_signal_header")
  if (header === undefined) throw new Error("test helper: rig has no header")
  const renamed: Network = {
    ...rig,
    components: rig.components.map((c) => (c === header ? { ...header, id: "core_j1_renamed" } : c)),
  }
  const message = refusal(() => hookupRowsFrom(renamed))
  expect(message).toMatch(BY_DESIGNATOR_REFUSAL)
  expect(message).not.toMatch(/pins on net/)
})

// THE DECOY: with the header gone, core_delay_ic still carries VCO pin 6. Taking a pin off the net
// would yield a row instructing U1 pin 6; the refusal must come first.
test("with the header deleted and the delay IC present, nothing instructs U1 pin 6", () => {
  const rig = rigWithout("core_power_signal_header")
  expect(rig.components.some((c) => c.id === "core_delay_ic")).toBe(true)
  const message = refusal(() => hookupRowsFrom(rig))
  expect(message).toMatch(BY_DESIGNATOR_REFUSAL)
  expect(message).not.toMatch(/pins on net/)
})

test("non-header endpoints print board designators and pin numbers, never rig ids", () => {
  const text = render(hookupRows())
  expect(text).toContain("SW2 pin 2 on the lfo board")
  expect(text).toContain("RV5 pin 3 (cw) on the drive board")
  expect(text).toContain("R10 pin 1 (a) on the drive board")
  expect(text).toContain("D2 pin 2 (anode) on the drive board")
  // no rig component id anywhere on the page, taken from the rig itself so none is omitted
  for (const c of rigPt2399Core().components) expect(text).not.toContain(c.id)
  expect(text).not.toContain("`")
})

test("a component id with no designator refuses, naming the id, rather than printing it raw", () => {
  const rows = hookupRows().map((r) =>
    r.net === "CV" ? { ...r, endpoints: [{ ref: "lfo_unlisted_part", pin: "1" }, ...r.endpoints.slice(1)] } : r)
  expect(() => render(rows)).toThrow(/lfo_unlisted_part resolves to no reference designator/)
})

test("a rig where the block has no pin on the rail refuses, naming the block", () => {
  const rig = rigPt2399Core()
  const lfoless = { ...rig, components: rig.components.filter((c) => !c.id.startsWith("lfo_")) }
  expect(() => hookupRowsFrom(lfoless)).toThrow(/no component of block lfo \(id starting lfo_\) has a pin on net \+5V/)
})

// THE THREE BOARDS SHARE DESIGNATORS (C1..., R1..., U1), so a bare one on a row is ambiguous.
test("every designator printed anywhere on the page is qualified with its board", () => {
  const text = render(hookupRows())
  const found = [...text.matchAll(/\b(?:SW|RV|[CRUDJQ])\d+ pin/g)]
  expect(found.length).toBeGreaterThanOrEqual(6)
  for (const m of found) {
    const after = text.slice((m.index ?? 0) + m[0].length)
    expect(after).toMatch(/^ \S+(?: \([^)]*\))? on the (lfo|drive|core) board/)
  }
  expect(text).toContain("U1 pin 6 on the core board")
  expect(text).toContain("J1 pin 3 on the core board")
})

test("a pin that resolves to no number refuses, naming the component and the pin", () => {
  const withEnd = (ref: string, pin: string): readonly HookupRow[] =>
    hookupRows().map((r) => (r.net === "CV" ? { ...r, endpoints: [{ ref, pin }, ...r.endpoints.slice(1)] } : r))
  expect(() => render(withEnd("drive_depth_pot", "bogus"))).toThrow(/drive_depth_pot.*"bogus"/)
  expect(() => render(withEnd("lfo_shape_select", "wiper"))).toThrow(/lfo_shape_select.*"wiper"/)
})

test("render describes the rig it is handed, not the committed one", () => {
  const rig = rigWithout("lfo_shape_select")
  expect(() => renderHookup(hookupRows(), rig)).toThrow(/lfo_shape_select resolves to no reference designator/)
})
