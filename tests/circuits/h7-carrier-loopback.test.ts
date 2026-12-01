/**
 * The carrier's codec blocks and loopback (h7 carrier loopback plan, Task 4): `codec_5v`, the pedal's
 * `codec_sup`, `codec` and `sai_iso` included unchanged, and `loopback`. Each claim has a control where
 * a control can fail it: a test-only copy of the carrier, changed in one place, that the check rejects.
 */
import { describe, expect, test } from "bun:test"
import { isPrefixedBy, localName, prefixedName } from "../../lib/model/index.ts"
import type { Component, Connection, Network } from "../../lib/model/index.ts"
import { CARRIER_POPULATION_NETS, DESIGNATORS, drawingPages, h7Carrier } from "../../circuits/h7-platform/carrier-board.ts"
import { CUT_ONE_PREFIX, cutOneBlock } from "../../circuits/h7-platform/carrier/cut-one.ts"
import { CODEC_5V_PREFIX } from "../../circuits/h7-platform/carrier/codec-5v.ts"
import { LOOPBACK_PREFIX, channelPartIds, legPadId, type Channel } from "../../circuits/h7-platform/carrier/loopback.ts"
import {
  CARRIER_BLOCKS, CARRIER_CODEC_SUPPLY, CARRIER_PF_TRIP_NET, LOOPBACK_ATTENUATOR, UNUSED_DAC_LEG,
} from "../../circuits/h7-platform/carrier-rulings.ts"
import { checkInterface } from "../../circuits/h7-platform/interface-check.ts"
import { RESISTOR } from "../../circuits/h7-platform/parts.ts"
import { codecBlock } from "../../circuits/h7-platform/pedal/codec.ts"
import { codecSupBlock } from "../../circuits/h7-platform/pedal/codec-sup.ts"
import { ldo5v } from "../../circuits/h7-platform/pedal/ldo-vmid.ts"
import { checkDefaultPopulation, PEDAL_POPULATION_NETS } from "../../circuits/h7-platform/pedal/population.ts"
import { TC_6610 } from "../../circuits/h7-platform/pedal-parts.ts"
import { saiIsoBlock } from "../../circuits/h7-platform/pedal/sai-iso.ts"
import { provenanceProblems } from "./h7-pedal-provenance.ts"

const CARRIER = h7Carrier()
/** The module sockets, by their ids in cut one, where checkInterface reads them (ruling 12). */
const SOCKETS = { J_MOD_A: "j_mod_a", J_MOD_B: "j_mod_b" }
const n = (net: string): Connection => ({ kind: "net", net })

/** Every pin of a component as `id.pin` with its net (multi-unit pins as `id.unit/pin`). */
function pinNets(c: Component): { readonly key: string; readonly net: string }[] {
  const out: { key: string; net: string }[] = []
  for (const [pin, conn] of Object.entries(c.pins)) if (conn.kind === "net") out.push({ key: `${c.id}.${pin}`, net: conn.net })
  for (const u of c.units) {
    for (const [pin, conn] of Object.entries(u.pins)) {
      if (conn.kind === "net") out.push({ key: c.units.length > 1 ? `${c.id}.${u.name}/${pin}` : `${c.id}.${pin}`, net: conn.net })
    }
  }
  return out
}

/** The sorted `id.pin` members of `net`. */
function members(network: Network, net: string): string[] {
  return network.components.flatMap(pinNets).filter((p) => p.net === net).map((p) => p.key).sort()
}

function component(network: Network, id: string): Component {
  const found = network.components.find((c) => c.id === id)
  if (found === undefined) throw new Error(`the carrier has no "${id}"`)
  return found
}

function withComponents(network: Network, components: readonly Component[]): Network {
  return { ...network, components: [...components] }
}

function testResistor(id: string, ohms: number, a: string, b: string): Component {
  return {
    id, kind: "resistor", parameters: { ohms }, part: RESISTOR, pins: {},
    units: [{ name: "MAIN", pins: { a: n(a), b: n(b) } }], provenance: { source: "test-only control" },
  }
}

/** Every net of a component renamed by `rename`. */
function renamed(c: Component, rename: (net: string) => string): Component {
  const pins = (ps: Readonly<Record<string, Connection>>): Record<string, Connection> =>
    Object.fromEntries(Object.entries(ps).map(([pin, conn]) => [pin, conn.kind === "net" ? n(rename(conn.net)) : conn]))
  return { ...c, pins: pins(c.pins), units: c.units.map((u) => ({ ...u, pins: pins(u.pins) })) }
}

/** The block's components as the block function built them: ids and private nets without the prefix. */
function unprefixedBlock(network: Network, prefix: string): Component[] {
  const block = network.blocks.find((b) => b.prefix === prefix)
  if (block === undefined) throw new Error(`the carrier has no block "${prefix}"`)
  const portOf = new Map(Object.entries(block.ports).map(([port, parent]) => [parent, port]))
  const strip = (net: string): string => portOf.get(net) ?? (isPrefixedBy(prefix, net) ? localName(prefix, net) : net)
  return network.components
    .filter((c) => block.componentIds.includes(c.id))
    .map((c) => ({ ...renamed(c, strip), id: localName(prefix, c.id) }))
}

const INCLUDED: ReadonlyArray<readonly [string, () => Network]> = [
  ["codec_sup", codecSupBlock], ["codec", codecBlock], ["sai_iso", saiIsoBlock],
]

function includedMatchPedal(network: Network): boolean {
  return INCLUDED.every(([prefix, build]) => Bun.deepEquals(unprefixedBlock(network, prefix), build().components, true))
}

describe("the included codec blocks", () => {
  test("the included codec blocks are the pedal's", () => {
    for (const [prefix, build] of INCLUDED) expect<unknown>(unprefixedBlock(CARRIER, prefix)).toEqual(build().components)
    expect(includedMatchPedal(CARRIER)).toBe(true)
  })
  test("control: a test-only carrier with one codec resistor value changed fails it", () => {
    const changed = CARRIER.components.map((c): Component =>
      c.id === "codec_r_fmt" && c.kind === "resistor" ? { ...c, parameters: { ohms: 4.7e3 * 2 } } : c)
    expect(includedMatchPedal(withComponents(CARRIER, changed))).toBe(false)
  })

  test("VCOM carries only its decoupling", () => {
    expect(members(CARRIER, "codec_CODEC_VCOM")).toEqual(["codec_c_vcom_bulk.a", "codec_c_vcom_hf.a", "codec_u_codec.21"])
  })

  test("PF_TRIP is held off: Q_PFR's gate is pulled to GND through R_PFTPD alone, with a probe pad", () => {
    const pf = CARRIER_PF_TRIP_NET.net
    expect(pinNets(component(CARRIER, "codec_sup_q_pfr")).find((p) => p.key.endsWith(".1"))?.net).toBe(pf)
    expect(members(CARRIER, pf)).toEqual([`${prefixedName(CODEC_5V_PREFIX, "r_pftpd")}.a`, `${prefixedName(CODEC_5V_PREFIX, "tp_pf_trip")}.1`, "codec_sup_q_pfr.1"])
    const pull = component(CARRIER, prefixedName(CODEC_5V_PREFIX, "r_pftpd"))
    expect(pull.parameters).toEqual({ ohms: CARRIER_PF_TRIP_NET.pullDown.ohms })
    expect(pinNets(pull).map((p) => p.net).sort()).toEqual(["GND", pf])
    // The binding: codec_sup's PF_TRIP port is the carrier's PF_TRIP net, not GND.
    expect(CARRIER.blocks.find((b) => b.prefix === "codec_sup")?.ports.PF_TRIP).toBe(pf)
  })
})

describe("codec_5v", () => {
  test("is ldo5v from VIN_IN onto 5V_A_CODEC, each part's source extended by the ruling, with a pad on 5V_A_CODEC", () => {
    const s = CARRIER_CODEC_SUPPLY
    const built = unprefixedBlock(CARRIER, CODEC_5V_PREFIX)
    const pedal = ldo5v(s.inputNet, s.outputNet)
    for (const p of pedal) {
      const c = built.find((x) => x.id === p.id)
      expect<unknown>({ ...c, provenance: undefined }).toEqual({ ...p, provenance: undefined })
      expect(c?.provenance?.source).toStartWith(p.provenance?.source ?? "missing")
      expect(c?.provenance?.source).toContain(s.ruling)
    }
    expect(members(CARRIER, s.testPadNet)).toContain(`${prefixedName(CODEC_5V_PREFIX, "tp_5v_a_codec")}.1`)
    expect(members(CARRIER, s.inputNet)).toContain(`${prefixedName(CODEC_5V_PREFIX, "u_ldo")}.8`)
    expect(members(CARRIER, s.inputNet)).not.toContain(`${prefixedName(CUT_ONE_PREFIX, "f_vin")}.2`)
  })
})

describe("the loopback", () => {
  /** VINx's members other than the codec's pin and the channel's own series and shunt resistors. */
  const attenuatorMembers = (network: Network, c: (typeof LOOPBACK_ATTENUATOR.channels)[number]): string[] => {
    const ids = channelPartIds(c.channel)
    const allowed = [`${prefixedName(LOOPBACK_PREFIX, ids.series)}.b`, `${prefixedName(LOOPBACK_PREFIX, ids.shunt)}.a`]
    return members(network, c.adcInput).filter((m) => !m.startsWith("codec_u_codec.") && !allowed.includes(m))
  }

  test("each VINx is reached only through its attenuator", () => {
    // U_CODEC's VINL is pin 25 and VINR pin 26 (pedal/codec.ts; schematic-checklist.md:110).
    const vinPins: ReadonlyArray<readonly [Channel, string]> = LOOPBACK_ATTENUATOR.channels.map((c): readonly [Channel, string] =>
      [c, c.channel === "L" ? "25" : "26"])
    expect(vinPins).toHaveLength(2)
    for (const [c, pin] of vinPins) {
      const ids = channelPartIds(c.channel)
      expect(members(CARRIER, c.adcInput))
        .toEqual([`codec_u_codec.${pin}`, `${prefixedName(LOOPBACK_PREFIX, ids.series)}.b`, `${prefixedName(LOOPBACK_PREFIX, ids.shunt)}.a`].sort())
      expect(attenuatorMembers(CARRIER, c)).toEqual([])
    }
  })
  test("control: a test-only copy with VOUTL+ wired straight to VINL fails it", () => {
    const wired = withComponents(CARRIER, [...CARRIER.components, testResistor("test_only_wire", 0, "VOUTL+", "VINL")])
    const left = LOOPBACK_ATTENUATOR.channels[0]
    expect(attenuatorMembers(wired, left)).toEqual(["test_only_wire.b"])
  })

  test("no DAC leg is shorted", () => {
    const codec = component(CARRIER, "codec_u_codec")
    const legs = ["17", "18", "19", "20"].map((pin) => pinNets(codec).find((p) => p.key === `codec_u_codec.${pin}`)?.net)
    expect(legs).toEqual(["VOUTR-", "VOUTR+", "VOUTL-", "VOUTL+"])
    expect(new Set(legs).size).toBe(4)
    expect(legs).not.toContain("GND")
  })

  test("each unused DAC leg reaches its pad and nothing else", () => {
    for (const leg of UNUSED_DAC_LEG.legs) {
      const pin = leg === "VOUTL-" ? "19" : "17"
      expect(members(CARRIER, leg)).toEqual([`codec_u_codec.${pin}`, `${prefixedName(LOOPBACK_PREFIX, legPadId(leg))}.1`].sort())
    }
  })

  test("the attenuator's values are the ruling's", () => {
    const a = LOOPBACK_ATTENUATOR
    for (const c of a.channels) {
      const ids = channelPartIds(c.channel)
      const at = (id: string): Component => component(CARRIER, prefixedName(LOOPBACK_PREFIX, id))
      const nets = (id: string): string[] => pinNets(at(id)).map((p) => p.net).sort()
      const bias = prefixedName(LOOPBACK_PREFIX, c.bias)
      expect(at(ids.series).parameters).toEqual({ ohms: a.seriesOhm })
      expect(nets(ids.series)).toEqual([c.adcInput, c.dacLeg].sort())
      expect(at(ids.shunt).parameters).toEqual({ ohms: a.shuntOhm })
      expect(nets(ids.shunt)).toEqual([c.adcInput, bias].sort())
      expect(at(ids.biasTop).parameters).toEqual({ ohms: a.bias.topOhm })
      expect(nets(ids.biasTop)).toEqual([a.bias.rail, bias].sort())
      expect(at(ids.biasBottom).parameters).toEqual({ ohms: a.bias.bottomOhm })
      expect(nets(ids.biasBottom)).toEqual(["GND", bias].sort())
      expect(at(ids.biasCap).parameters).toEqual({ farads: a.bias.farads })
      expect(nets(ids.biasCap)).toEqual(["GND", bias].sort())
      // VBIAS_x is the loopback's private node: its two dividers, its capacitor and its shunt, nothing else.
      expect(members(CARRIER, bias)).toHaveLength(4)
    }
  })
})

describe("the carrier as a whole", () => {
  test("the default population holds on the carrier", () => {
    expect(checkDefaultPopulation(CARRIER, CARRIER_POPULATION_NETS)).toEqual([])
  })
  test("control: the pedal's three not-fitted positions, applied to the carrier, each return a finding", () => {
    const controls: readonly Component[] = [
      testResistor("test_only_mode_link", 0, "codec_CODEC_MODE", "GND"),
      testResistor("test_only_demp_pullup", 4.7e3, "codec_CODEC_DEMP", "3V3_CODEC"),
      // The carrier's real expansion bus: EXP_I2C_SCL is private to cut one since ruling 12, so include()
      // names it carrier_EXP_I2C_SCL. include() does not restrict which parent net a port binds to, so a
      // codec part (or a port bound to this name) can reach it; the check must see that net.
      testResistor("test_only_scl_link", 0, "codec_CODEC_FMT", "carrier_EXP_I2C_SCL"),
    ]
    for (const extra of controls) {
      const findings = checkDefaultPopulation(withComponents(CARRIER, [...CARRIER.components, extra]), CARRIER_POPULATION_NETS)
      expect(findings).toEqual([expect.stringContaining(extra.id)])
    }
  })
  test("control: a control node pulled up to the carrier's VREF_A (carrier_VREF_A) is a finding", () => {
    // The carrier has no control position, so this rule has nothing of its own to read; the control shows
    // it reads the carrier's real VREF_A net when a node is there.
    const button: Component = {
      id: "test_only_button", kind: "switch", parameters: { positions: ["released", "pressed"], contacts: { released: [], pressed: [["1", "2"]] } },
      part: TC_6610, pins: {}, units: [{ name: "MAIN", pins: { "1": n("TEST_ONLY_NODE"), "2": n("GND") } }], provenance: { source: "test-only control" },
    }
    const pullUp = testResistor("test_only_vref_pullup", 10e3, "carrier_VREF_A", "TEST_ONLY_NODE")
    const findings = checkDefaultPopulation(withComponents(CARRIER, [...CARRIER.components, button, pullUp]), CARRIER_POPULATION_NETS)
    expect(findings).toEqual([expect.stringContaining("test_only_vref_pullup")])
  })
  test("control: the pedal's net names, which the carrier does not hold since ruling 12, are refused by name", () => {
    expect(() => checkDefaultPopulation(CARRIER, PEDAL_POPULATION_NETS)).toThrow(/EXP_I2C_SCL, EXP_I2C_SDA, VREF_A/)
  })

  /**
   * checkInterface reads only the sockets' pads, and since the loopback plan's controller ruling 12 it
   * reads them on cut one, the block that holds them, whose own nets carry the contract names: a
   * contract net no other block binds is private to cut one and reads `carrier_<NET>` on the composed
   * carrier. So the pad half reads cut one AS `network` HOLDS IT (`unprefixedBlock`: ids and private
   * nets without the prefix, port nets by their port names), not a fresh `cutOneBlock()`. A swap behind
   * the pads is invisible to it, so the SAI crossings - the four contract nets cut one shares, as ports -
   * are read on the composed carrier, on the sai_iso side: each carries the sai_iso pin
   * architecture.md:255-256 puts on it.
   */
  function padMismatches(network: Network): string[] {
    return [...checkInterface(withComponents(cutOneBlock(), unprefixedBlock(network, CUT_ONE_PREFIX)), "carrier", SOCKETS).mismatches]
  }
  function interfaceMismatches(network: Network): string[] {
    const crossings: ReadonlyArray<readonly [string, string]> = [
      ["CODEC_DOUT", "sai_iso_r_iso_dout.b"], ["CODEC_LRCK", "sai_iso_r_iso_lrck.b"],
      ["CODEC_BCK", "sai_iso_r_iso_bck.b"], ["CODEC_DIN", "sai_iso_u_iso_c.2"],
    ]
    const sai = crossings.filter(([net, pin]) => !members(network, net).includes(pin)).map(([net, pin]) => `${net} does not carry ${pin}`)
    return [...padMismatches(network), ...sai]
  }
  test("the interface holds", () => {
    expect(interfaceMismatches(CARRIER)).toEqual([])
  })
  test("control: CODEC_DIN and CODEC_DOUT swapped at the sai_iso binding fails it", () => {
    const sai = new Set(CARRIER.blocks.find((b) => b.prefix === "sai_iso")?.componentIds ?? [])
    const swap = (net: string): string => (net === "CODEC_DIN" ? "CODEC_DOUT" : net === "CODEC_DOUT" ? "CODEC_DIN" : net)
    const swapped = withComponents(CARRIER, CARRIER.components.map((c) => (sai.has(c.id) ? renamed(c, swap) : c)))
    // The swap is behind the pads: the pad check, reading cut one as `swapped` holds it, reports nothing;
    // the sai_iso side reports both moved pins.
    expect(padMismatches(swapped)).toEqual([])
    expect(interfaceMismatches(swapped)).toEqual([
      "CODEC_DOUT does not carry sai_iso_r_iso_dout.b",
      "CODEC_DIN does not carry sai_iso_u_iso_c.2",
    ])
  })

  test("control: a pad moved in the composed carrier fails the pad half - it reads the network it is given", () => {
    const pad = prefixedName(CUT_ONE_PREFIX, "j_mod_a")
    const moved = withComponents(CARRIER, CARRIER.components.map((c) => (c.id === pad
      ? { ...c, units: c.units.map((u) => ({ ...u, pins: { ...u.pins, "16": n("GND") } })) }
      : c)))
    expect(padMismatches(moved)).toEqual([expect.stringContaining("16")])
    expect(interfaceMismatches(moved)).toEqual([expect.stringContaining("16")])
  })

  test("every block is included once, in CR-CARRIER-BLOCKS' order, and every component cites a source", () => {
    expect(CARRIER.blocks.map((b) => b.prefix)).toEqual([...CARRIER_BLOCKS.blocks])
    const ids = CARRIER.blocks.flatMap((b) => b.componentIds)
    expect(new Set(ids).size).toBe(ids.length)
    expect([...ids].sort()).toEqual(CARRIER.components.map((c) => c.id).sort())
    expect(Object.keys(DESIGNATORS).sort()).toEqual([...ids].sort())
    // Every component, cut one included: its carrier_c_usbsw cites a data sheet by number and page.
    expect(CARRIER.components.flatMap(provenanceProblems)).toEqual([])
  })
  test("every document number the h7 sources cite with a page counts as a source", () => {
    // The survey behind DATASHEET_PAGE (h7-pedal-provenance.ts): every TI and DS-numbered document cited with a page.
    const cited = [
      "SBOS724A", "SBVS050N", "SBVS121E", "SBVS386E", "SCDS220M", "SCDS255G", "SCES200O", "SCES296AG", "SCES366L",
      "SCES519O", "SLAS533B", "SLVSES2J", "SLVSEZ8A", "DS20001733L", "DS12110", "DS120",
    ]
    for (const doc of cited) {
      expect([doc, provenanceProblems({ ...testResistor("test_only_probe", 1e3, "A", "B"), provenance: { source: `${doc} p. 4` } })])
        .toEqual([doc, []])
    }
  })
  test("a data-sheet citation by document number and page counts as a source", () => {
    expect(provenanceProblems({ ...testResistor("test_only_probe", 1e3, "A", "B"), provenance: { source: "TI SCDS220M p. 15 section 8.3" } }))
      .toEqual([])
    expect(provenanceProblems({ ...testResistor("test_only_probe", 1e3, "A", "B"), provenance: { source: "TI SLAS533B (rev. March 2008) p. 24" } }))
      .toEqual([])
  })
  test("control: a source citing no document, page, file:line or ruling still fails", () => {
    for (const source of [
      "100 nF per the plan's Task 5", "TI SCDS220M", "p. 15 section 8.3", "see the data sheet, page 15",
      // A part number before a page is not a document number (fix round 1).
      "TL072 p. 3", "LM317 p. 2", "USB3 p. 2", "from memory, like the TL072 p. 1 app note",
    ]) {
      expect(provenanceProblems({ ...testResistor("test_only_probe", 1e3, "A", "B"), provenance: { source } }))
        .toEqual([`test_only_probe: provenance ${JSON.stringify(source)} cites no file:line, no ruling id and no data-sheet page`])
    }
  })
  test("control: a component with an empty provenance fails", () => {
    expect(provenanceProblems({ ...testResistor("test_only_probe", 1e3, "A", "B"), provenance: { source: "" } }))
      .toEqual(['test_only_probe: provenance "" cites no file:line, no ruling id and no data-sheet page'])
  })

  test("the pages lower, one per block: PF_TRIP and GND are two parent nets of codec_sup", () => {
    const pages = drawingPages()
    expect(pages.map((p) => p.block)).toEqual([...CARRIER_BLOCKS.blocks])
    const sup = pages.find((p) => p.block === "codec_sup")
    expect(sup?.ports.map((p) => `${p.name}=${p.net}`)).toContain(`PF_TRIP=${CARRIER_PF_TRIP_NET.net}`)
  })
})
