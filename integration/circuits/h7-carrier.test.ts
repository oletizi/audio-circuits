/**
 * The h7 bring-up carrier model (H7 carrier plan, Task 5), its interface against the 40-pin
 * contract, its symbols and pin numbers against the KiCad libraries on disk, and its worst-case
 * draw on the two module rails in every supported state.
 *
 * This is also the board's `make check` test (`boards/h7-carrier`, kind "pcb"). The board declares
 * the root of the hierarchical project in `drafted/h7-platform/h7-carrier/` as its `"sch"` (loopback
 * plan Task 5), and the last block below binds it with `registerDraftedProjectTests`.
 *
 * Since the loopback plan's Task 3 the carrier is composed of `include()`d blocks, and cut one's parts
 * are the block `carrier` (`circuits/h7-platform/carrier/cut-one.ts`), so every id here carries the
 * `carrier_` prefix. The move is pinned against `tests/fixtures/h7-carrier-cut-one-components.json`,
 * the components as they stood before it.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { isPrefixedBy, localName, prefixedName } from "../../lib/model/index.ts"
import type { Component, Connection, Network } from "../../lib/model/index.ts"
import { everyPin, pinNumbersFromTable } from "../../lib/kicad/from-network.ts"
import { splitLibId } from "../../lib/kicad/symbol-library.ts"
import { installedSymbolNames } from "../../tests/kicad/symbol-library-disk.ts"
import { symbolProblems } from "../../tests/circuits/h7-module-checks.ts"
import { registerDraftedProjectTests, type ProjectModel } from "../../tests/circuits/drafted-project.ts"
import { checkInterface } from "../../circuits/h7-platform/interface-check.ts"
import {
  DESIGNATORS, PIN_NUMBERS, drawingPages, h7Carrier,
} from "../../circuits/h7-platform/carrier-board.ts"
import { CUT_ONE_PREFIX, cutOneBlock } from "../../circuits/h7-platform/carrier/cut-one.ts"
import { CARRIER_BLOCKS, CARRIER_DESIGNATORS } from "../../circuits/h7-platform/carrier-rulings.ts"
import { DATASHEET_PIN_NAMES, FUSE_HOLD_CURRENT_A, PROJECT_SYMBOL_LIBRARY } from "../../circuits/h7-platform/parts.ts"
import { DATASHEET_PIN_NAMES as PEDAL_DATASHEET_PIN_NAMES } from "../../circuits/h7-platform/pedal-parts.ts"
import { DESIGNATORS as PEDAL_DESIGNATORS } from "../../circuits/h7-platform/pedal-board.ts"
import { railDraw } from "../../circuits/h7-platform/rail-budget.ts"
import { vbusSenseAnalysis } from "../../circuits/h7-platform/vbus-sense.ts"
import type { CarrierState } from "../../circuits/h7-platform/rail-budget.ts"
import { ROOT_SHEET, SHARED_FLAG_HOME } from "../../drafted/h7-platform/h7-carrier/repair/tools/pwr-flag-homes.ts"

const PROJECT_NICKNAME = "h7-platform"



const STATES: readonly CarrierState[] = [false, true].flatMap((dummy3v3d) =>
  [false, true].flatMap((dummyVrefA) =>
    [false, true].map((usbEnabled) => ({ dummy3v3d, dummyVrefA, usbEnabled }))))

/** A cut-one id or net as the composed carrier names it. */
const id = (local: string): string => prefixedName(CUT_ONE_PREFIX, local)

/** A name with the cut-one block's prefix removed; a name without it (a port's net) is returned as is. */
function unprefixed(name: string): string {
  return isPrefixedBy(CUT_ONE_PREFIX, name) ? localName(CUT_ONE_PREFIX, name) : name
}

function unprefixedConnection(c: Connection): Connection {
  return c.kind === "net" ? { kind: "net", net: unprefixed(c.net) } : c
}

function unprefixedPins(pins: Readonly<Record<string, Connection>>): Record<string, Connection> {
  return Object.fromEntries(Object.entries(pins).map(([pin, c]) => [pin, unprefixedConnection(c)]))
}

/** The composed carrier's cut-one components with the block prefix stripped from ids and private nets. */
function cutOneAsComposed(): Component[] {
  const network = h7Carrier()
  const block = network.blocks.find((b) => b.prefix === CUT_ONE_PREFIX)
  if (block === undefined) throw new Error(`the carrier has no "${CUT_ONE_PREFIX}" block`)
  return network.components
    .filter((c) => block.componentIds.includes(c.id))
    .map((c) => ({ ...c, id: unprefixed(c.id), pins: unprefixedPins(c.pins), units: c.units.map((u) => ({ ...u, pins: unprefixedPins(u.pins) })) }))
}

/** Every net a network's pins name. */
function netsOf(network: Network): Set<string> {
  return new Set(network.components.flatMap((c) => [c.pins, ...c.units.map((u) => u.pins)])
    .flatMap((pins) => Object.values(pins)).flatMap((conn) => (conn.kind === "net" ? [conn.net] : [])))
}

/** `h7Carrier().components` as committed before the move (loopback plan Task 3, Step 1). */
function pinnedCutOne(): unknown {
  const file = path.join(import.meta.dir, "../../tests/fixtures/h7-carrier-cut-one-components.json")
  const parsed: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  return parsed
}

/** Cut one's designators as they stood before the move, by unprefixed id. */
const CUT_ONE_REFERENCES: Readonly<Record<string, string>> = {
  j_mod_a: "J1", j_mod_b: "J2", brk_a: "J3", brk_b: "J4",
  j_vin: "J5", j_usb: "J6", j_dummy_3v3d: "J7", j_dummy_vref_a: "J8",
  f_vin: "F1", u_usbsw: "U1", u_esd: "U2",
  r_usben: "R1", r_vbus_top: "R2", r_vbus_bot: "R3", r_cc1: "R4", r_cc2: "R5", r_shld: "R6",
  r_dummy_3v3d: "R7", r_dummy_vref_a: "R8",
  c_usbsw: "C1", c_shld: "C2", c_vbus: "C3", c_vbus_sense: "C4",
  tp_vin_mod: "TP1", tp_3v3d: "TP2", tp_vref_a: "TP3", tp_gnd: "TP4",
  tp_codec_dout: "TP5", tp_codec_din: "TP6", tp_codec_lrck: "TP7", tp_codec_bck: "TP8",
}

describe("the carrier as blocks (loopback plan Task 3)", () => {
  test("cut one's components are unchanged by the move", () => {
    // ONE VALUE CHANGED SINCE THE MOVE, in the fixture too: carrier_r_dummy_3v3d is 162 ohm, not 147, with its
    // source saying so. The loopback plan's Task 4 put U_ISO_M (2.15 mA, power.md:402) on 3V3_D, and
    // CR-CARRIER-DUMMY-LOADS' own rule (smallest E96 keeping every state within 25 mA) then gives 162 ohm.
    // Everything else in the fixture is cut one as it stood before the move.
    const pinned = pinnedCutOne()
    // The block itself, before include(): the move took the parts across verbatim.
    expect<unknown>(cutOneBlock().components).toEqual(pinned)
    // And as the carrier holds them: only the prefix include() adds differs.
    expect<unknown>(cutOneAsComposed()).toEqual(pinned)
  })

  test("every component has one designator, and the references are cut one's", () => {
    const ids = h7Carrier().components.map((c) => c.id).sort()
    expect(Object.keys(DESIGNATORS).sort()).toEqual(ids)
    const refs = Object.values(DESIGNATORS)
    expect(new Set(refs).size).toBe(refs.length)
    const cutOne = Object.entries(DESIGNATORS).filter(([k]) => isPrefixedBy(CUT_ONE_PREFIX, k))
    expect(Object.fromEntries(cutOne.map(([k, ref]) => [unprefixed(k), ref]))).toEqual({ ...CUT_ONE_REFERENCES })
  })

  test("the included pedal blocks keep the pedal's designators, and every new part takes CR-CARRIER-DESIGNATORS' next free numbers", () => {
    // By block membership, not by id prefix: "codec_5v_u_ldo" starts with "codec_" but is not in codec.
    const keptBlocks = new Set<string>(CARRIER_DESIGNATORS.keepPedalDesignators)
    const keptIds = new Set(h7Carrier().blocks.filter((b) => keptBlocks.has(b.prefix)).flatMap((b) => b.componentIds))
    const isKept = (k: string): boolean => keptIds.has(k)
    for (const [k, ref] of Object.entries(DESIGNATORS).filter(([k]) => isKept(k))) expect([k, ref]).toEqual([k, PEDAL_DESIGNATORS[k]])
    expect(Object.keys(DESIGNATORS).filter(isKept).sort()).toEqual([...keptIds].sort())
    expect(keptIds.size).toBe(35)
    // The rest, outside cut one and the kept blocks: per prefix, exactly the run from the ruled next free number.
    const fresh = Object.entries(DESIGNATORS).filter(([k]) => !isKept(k) && !isPrefixedBy(CUT_ONE_PREFIX, k))
    const byPrefix = new Map<string, number[]>()
    for (const [, ref] of fresh) {
      const m = /^([A-Z]+)(\d+)$/.exec(ref)
      if (m === null || m[1] === undefined || m[2] === undefined) throw new Error(`"${ref}" is not prefix+number`)
      byPrefix.set(m[1], [...(byPrefix.get(m[1]) ?? []), Number(m[2])])
    }
    const nextFree: Readonly<Record<string, number>> = CARRIER_DESIGNATORS.nextFree
    for (const [prefix, numbers] of byPrefix) {
      const start = nextFree[prefix]
      if (start === undefined) throw new Error(`CR-CARRIER-DESIGNATORS gives prefix ${prefix} no next free number`)
      expect([prefix, [...numbers].sort((a, b) => a - b)]).toEqual([prefix, numbers.map((_, i) => start + i)])
    }
  })

  test("the blocks are included in CR-CARRIER-BLOCKS' order, and every part came in through one", () => {
    const network = h7Carrier()
    const prefixes = network.blocks.map((b) => b.prefix)
    expect(prefixes).toEqual(CARRIER_BLOCKS.blocks.slice(0, prefixes.length))
    expect(prefixes[0]).toBe(CUT_ONE_PREFIX)
    const inBlock = network.blocks.flatMap((b) => b.componentIds).sort()
    expect(inBlock).toEqual(network.components.map((c) => c.id).sort())
  })

  test("cut one's ports are exactly the nets another block or a root PWR_FLAG home binds, each bound to the root net of its name (ruling 12)", () => {
    const network = h7Carrier()
    const block = network.blocks.find((b) => b.prefix === CUT_ONE_PREFIX)
    if (block === undefined) throw new Error(`the carrier has no "${CUT_ONE_PREFIX}" block`)
    expect(Object.keys(block.ports).sort()).toEqual(["3V3_D", "CODEC_BCK", "CODEC_DIN", "CODEC_DOUT", "CODEC_LRCK", "GND", "VIN_IN"])
    for (const [port, net] of Object.entries(block.ports)) expect(net).toBe(port)
    // Each port is bound by another block, or is a root PWR_FLAG home; every net another block shares with cut one is a port.
    const others = new Set(network.blocks.filter((b) => b.prefix !== CUT_ONE_PREFIX).flatMap((b) => Object.values(b.ports)))
    const rootFlagged = new Set(Object.entries(SHARED_FLAG_HOME).filter(([, home]) => home === ROOT_SHEET).map(([net]) => net))
    for (const port of Object.keys(block.ports)) expect([port, others.has(port) || rootFlagged.has(port)]).toEqual([port, true])
    const own = netsOf(cutOneBlock())
    for (const net of others) if (own.has(net)) expect([net, block.ports[net]]).toEqual([net, net])
  })

  test("a contract net no other block binds stays inside cut one, named carrier_<NET> on the carrier (ruling 12)", () => {
    const nets = netsOf(h7Carrier())
    for (const net of ["FSW1", "VIN_MOD", "VREF_A", "USB_VBUS_SENSE", "RESERVED_16"]) {
      expect([net, nets.has(net), nets.has(id(net))]).toEqual([net, false, true])
    }
  })
})

describe("h7 bring-up carrier", () => {
  test("the carrier validates", () => {
    expect(() => h7Carrier()).not.toThrow()
  })

  test("the carrier's interface matches the contract", () => {
    // On cut one, the block that holds the sockets: its own nets carry the contract names (ruling 12).
    const report = checkInterface(cutOneBlock(), "carrier", { J_MOD_A: "j_mod_a", J_MOD_B: "j_mod_b" })
    expect(report.mismatches).toEqual([])
  })

  test("control: one socket pad moved on cut one is a contract mismatch", () => {
    const block = cutOneBlock()
    const moved: Network = {
      ...block,
      components: block.components.map((c) => (c.id === "j_mod_a"
        ? { ...c, units: c.units.map((u) => ({ ...u, pins: { ...u.pins, "16": { kind: "net", net: "GND" } } })) }
        : c)),
    }
    const { mismatches } = checkInterface(moved, "carrier", { J_MOD_A: "j_mod_a", J_MOD_B: "j_mod_b" })
    expect(mismatches).toHaveLength(1)
    expect(mismatches[0]).toContain("RESERVED_16")
  })

  test("every part names a symbol that exists in the installed KiCad libraries", () => {
    for (const c of h7Carrier().components) {
      const symbol = c.part?.symbol
      if (symbol === undefined) throw new Error(`component "${c.id}" has no part.symbol`)
      const { library, name } = splitLibId(symbol)
      if (library === PROJECT_NICKNAME) {
        // Spec C4: the project symbol, shown drawable by integration/circuits/h7-project-symbol.test.ts.
        expect(fs.readFileSync(PROJECT_SYMBOL_LIBRARY, "utf8")).toContain(`(symbol "${name}"`)
        continue
      }
      expect(installedSymbolNames(symbol).has(name)).toBe(true)
    }
  })

  test("every pin number names the symbol pin it claims", () => {
    // The pedal's check (h7-module-checks.ts symbolProblems): every model pin on a symbol pin and every symbol pin
    // listed, multi-unit parts unit by unit, and each ic pin's symbol name the data sheet's (KiCad markup rendered).
    // The carrier's own names and the pedal's, for the parts its included blocks bring; a symbol in both must agree.
    for (const [symbol, table] of Object.entries(DATASHEET_PIN_NAMES)) {
      const pedal = PEDAL_DATASHEET_PIN_NAMES[symbol]
      if (pedal !== undefined) expect([symbol, pedal]).toEqual([symbol, table])
    }
    const names = { ...PEDAL_DATASHEET_PIN_NAMES, ...DATASHEET_PIN_NAMES }
    const network = h7Carrier()
    expect(network.components.flatMap((c) => symbolProblems(c, PIN_NUMBERS, names))).toEqual([])
    expect(network.components.flatMap((c) => everyPin(c)).length).toBeGreaterThan(80)
  })

  test("every supported state keeps each rail within its limit", () => {
    expect(STATES).toHaveLength(8)
    const network = h7Carrier()
    for (const s of STATES) {
      expect(railDraw(network, "3V3_D", s)).toBeLessThanOrEqual(0.025)
      expect(railDraw(network, "VREF_A", s)).toBeLessThanOrEqual(0.010)
    }
  })

  test("dummy fitted with USB enabled is within the 3V3_D limit", () => {
    const network = h7Carrier()
    const worst = railDraw(network, "3V3_D", { dummy3v3d: true, dummyVrefA: true, usbEnabled: true })
    const usbOff = railDraw(network, "3V3_D", { dummy3v3d: true, dummyVrefA: true, usbEnabled: false })
    expect(worst).toBeLessThanOrEqual(0.025)
    expect(worst).toBeGreaterThan(usbOff)
    // CR-CARRIER-DUMMY-LOADS, re-applied: 162 ohm 21.904 mA + R_USBEN 0.355 mA + TS3USB221 0.071 mA + U_ISO_M 2.15 mA.
    expect(worst * 1e3).toBeCloseTo(24.480, 3)
  })

  test("the 3V3_D dummy is the smallest E96 value that keeps the worst state within 25 mA: 158 ohm exceeds it, 162 ohm does not", () => {
    const network = h7Carrier()
    const worstState: CarrierState = { dummy3v3d: true, dummyVrefA: true, usbEnabled: true }
    const withDummy = (ohms: number): Network => ({
      ...network,
      components: network.components.map((c) =>
        c.id === id("r_dummy_3v3d") && c.kind === "resistor" ? { ...c, parameters: { ohms } } : c),
    })
    expect(railDraw(withDummy(158), "3V3_D", worstState) * 1e3).toBeCloseTo(25.035, 3)
    expect(railDraw(withDummy(158), "3V3_D", worstState)).toBeGreaterThan(0.025)
    expect(railDraw(withDummy(162), "3V3_D", worstState)).toBeLessThanOrEqual(0.025)
    const fitted = network.components.find((c) => c.id === id("r_dummy_3v3d"))
    expect(fitted?.parameters).toEqual({ ohms: 162 })
  })

  test("a dummy load is read from the network, not a constant", () => {
    const network = h7Carrier()
    const s: CarrierState = { dummy3v3d: true, dummyVrefA: true, usbEnabled: false }
    const halved: Network = {
      ...network,
      components: network.components.map((c) =>
        c.id === id("r_dummy_vref_a") && c.kind === "resistor" ? { ...c, parameters: { ohms: 714 } } : c),
    }
    expect(railDraw(halved, "VREF_A", s)).toBeLessThan(railDraw(network, "VREF_A", s) * 0.6)
  })

  test("a rail with nothing on its net refuses rather than summing to 0", () => {
    // VREF_A is carrier_VREF_A since ruling 12 (RAIL_NETS); remove every part on it and the sum would be 0 A.
    const network = h7Carrier()
    const bare: Network = {
      ...network,
      components: network.components.filter((c) => ![c.pins, ...c.units.map((u) => u.pins)]
        .some((pins) => Object.values(pins).some((conn) => conn.kind === "net" && conn.net === id("VREF_A")))),
    }
    expect(() => railDraw(bare, "VREF_A", { dummy3v3d: false, dummyVrefA: false, usbEnabled: false }))
      .toThrow(/no component of the network is on carrier_VREF_A/)
  })

  test("a rail load with no stated current refuses", () => {
    const network = h7Carrier()
    const extended: Network = {
      ...network,
      components: [...network.components, {
        id: "unbudgeted_load", kind: "resistor", parameters: { ohms: 1000 }, pins: {},
        units: [{ name: "MAIN", pins: { a: { kind: "net", net: "3V3_D" }, b: { kind: "net", net: "GND" } } }],
      }],
    }
    expect(() => railDraw(extended, "3V3_D", { dummy3v3d: false, dummyVrefA: false, usbEnabled: false }))
      .toThrow(/unbudgeted_load/)
  })

  test("the fuse's hold rating is its value on the drawing", () => {
    const fuseRef = DESIGNATORS[id("f_vin")]
    const fuse = drawingPages().flatMap((page) => page.intent.parts).find((p) => p.ref === fuseRef)
    if (fuse === undefined) throw new Error(`the intent has no part ${fuseRef} for f_vin`)
    expect(fuse.libId).toBe("Device:Fuse")
    expect(fuse.value).toContain(`${FUSE_HOLD_CURRENT_A}A`)
  })

  test("the USBLC6-2SC6 pin names agree with schematic-checklist.md USB-04", () => {
    const checklist = fs.readFileSync(path.join(import.meta.dir, "../../docs/h7-platform/schematic-checklist.md"), "utf8")
    const usb04 = checklist.split("\n").find((line) => line.includes("**USB-04**"))
    if (usb04 === undefined) throw new Error("schematic-checklist.md has no USB-04 line")
    const names = DATASHEET_PIN_NAMES["Power_Protection:USBLC6-2SC6"] ?? {}
    // USB-04: "D+ and D- through I/O1 (pins 1<->6) and I/O2 (pins 3<->4); pin 2 GND ...; pin 5 to VBUS".
    expect(usb04).toContain("I/O1 (pins 1\u21946)")
    expect(usb04).toContain("I/O2 (pins 3\u21944)")
    expect(usb04).toContain("pin 2 GND")
    expect(usb04).toContain("pin 5 to VBUS")
    expect(names).toEqual({ "1": "I/O1", "2": "GND", "3": "I/O2", "4": "I/O2", "5": "VBUS", "6": "I/O1" })
  })

  test("R-57's sense capacitor sits on USB_VBUS_SENSE, apart from the ESD part's VBUS bypass", () => {
    const network = h7Carrier()
    const netsOfPart = (local: string): string[] => {
      const c = network.components.find((x) => x.id === id(local))
      if (c === undefined) throw new Error(`the carrier has no "${id(local)}"`)
      return Object.values(c.units[0]?.pins ?? {}).map((p) => (p.kind === "net" ? p.net : "NC")).sort()
    }
    // Issue 30: the two capacitors two documents both call C_VBUS. Only the first is R-57's option.
    expect(netsOfPart("c_vbus_sense")).toEqual(["GND", id("USB_VBUS_SENSE")])
    expect(netsOfPart("c_vbus")).toEqual(["GND", id("VBUS")])
  })

  test("the sense capacitor's plug-in windows, on FIG-VBUS-HOTPLUG's basis, not derated twice", () => {
    const a = vbusSenseAnalysis(h7Carrier())
    // 100 nF x 0.9 x 0.85 x 0.5, the 38.25 nF FIG-VBUS-HOTPLUG already uses.
    expect(a.cLeastF).toBeCloseTo(38.25e-9, 12)
    // The carrier's own divider at 1 %: 20.2 / 32.08, and 11.88 k || 19.8 k for the fastest rise.
    expect(a.ratioMax).toBeCloseTo(20.2 / 32.08, 6)
    expect(a.tauMinS * 1e6).toBeCloseTo(284.0, 0)
    expect(a.steadyMaxV).toBeCloseTo(3.498, 3)
    const at = (limitV: number) => a.windows.find((w) => w.limitV === limitV)
    // From the steady level, the shorter window: FIG-VBUS-HOTPLUG's 8.4 us and 44 us.
    expect((at(3.6)?.fromSteadyS ?? 0) * 1e6).toBeCloseTo(8.4, 1)
    expect((at(4.0)?.fromSteadyS ?? 0) * 1e6).toBeCloseTo(44, 0)
    // From VBUS = 0 V at plug-in.
    expect((at(3.6)?.fromZeroS ?? 0) * 1e6).toBeCloseTo(205, 0)
    expect((at(4.0)?.fromZeroS ?? 0) * 1e6).toBeCloseTo(241, 0)
  })

  test("a minimum VBUS still reads high through the sense capacitor, and the delay is stated", () => {
    const a = vbusSenseAnalysis(h7Carrier())
    // The DC divider is unchanged: 4.35 V x 19.8 / 31.92 = 2.698 V, over VIH 2.52 V.
    expect(a.steadyMinV).toBeCloseTo(2.698, 3)
    expect(a.steadyMinV).toBeGreaterThan(2.52)
    // The capacitor only delays it: 7.575 k x 100 nF x 1.1 (tolerance) x 1.15 (X7R over
    // temperature, which can raise it) = 0.958 ms, and ln(2.698 / 0.178) = 2.72 time constants
    // to VIH, 2.60 ms.
    expect(a.tauMaxS * 1e3).toBeCloseTo(0.958, 3)
    expect(a.detectS * 1e3).toBeCloseTo(2.60, 2)
  })

  test("the pages lower, one per block, every part on exactly one", () => {
    const pages = drawingPages()
    expect(pages.map((p) => p.block)).toEqual(h7Carrier().blocks.map((b) => b.prefix))
    expect(pages.flatMap((p) => p.intent.parts)).toHaveLength(h7Carrier().components.length)
    for (const page of pages) {
      const claimed = [...page.intent.nets.flatMap((n) => n.pins), ...page.intent.noConnect]
      expect(new Set(claimed).size).toBe(claimed.length)
    }
  })

  test("the project symbol library path is the committed one", () => {
    expect(path.basename(PROJECT_SYMBOL_LIBRARY)).toBe("h7-platform.kicad_sym")
    expect(fs.existsSync(PROJECT_SYMBOL_LIBRARY)).toBe(true)
  })
})

/**
 * THE DRAWN PROJECT (loopback plan Task 5): the root `drafted/h7-platform/h7-carrier/h7-carrier.kicad_sch`
 * and its six block sheets, bound by `registerDraftedProjectTests` - kicad-cli's export of the root
 * against the whole model, every component drawn exactly once on its block's sheet, every sheet's
 * sha256 against RECORD.md, and the committed fixture `tests/fixtures/h7-carrier.net`, the root's
 * export (`make netlist-agrees`). Every list below is asserted exactly:
 *
 * - `pinDisagreements: []` - every pin is numbered as its symbol numbers it.
 * - `valueDisagreements: []` - every Value field is the model's value for its part.
 * - `footprintComparisons: "none"` - the carrier's model declares no footprint (a schematic needs none,
 *   CLAUDE.md G245), so every component is footprintless, listed by model id in sorted order.
 *
 * Until Task 5 this was cut one's flat page under `registerDraftedPageTests`; that page is deleted
 * (the loopback plan's controller ruling 11) and its record kept in RECORD.md.
 */
function projectModel(): ProjectModel {
  const network = h7Carrier()
  return { network, designators: new Map(Object.entries(DESIGNATORS)), pinNumbers: pinNumbersFromTable(network, PIN_NUMBERS) }
}

registerDraftedProjectTests({
  board: "h7-carrier",
  circuit: "h7-platform",
  netlist: "tests/fixtures/h7-carrier.net",
  model: projectModel,
  pinDisagreements: [],
  valueDisagreements: [],
  footprintComparisons: "none",
  footprintlessParts: h7Carrier().components.map((c) => c.id).sort(),
})
