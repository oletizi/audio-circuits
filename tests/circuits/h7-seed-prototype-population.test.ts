/**
 * The population manifest and its check (h7 Seed prototype plan, Task 2), on a small fixture
 * built here rather than on the board, so each negative control breaks exactly one thing.
 *
 * The fixture: an input jack, a bleed resistor and a bypass link (standing for the relay's bypass
 * contact) on the jack net; a series resistor into a node with a shunt capacitor; the Seed-side
 * source, an op-amp with feedback, and the codec-side source, a surface-mount codec behind a
 * surface-mount resistor, meeting at one three-pin selector header; a common series resistor to
 * the output jack; a digital line from the codec to a socket pin; and two oscillators, one
 * alternative with two options. Every footprint name was checked on disk under the KiCad install.
 */
import { describe, expect, test } from "bun:test"
import { circuit } from "../../lib/model/index.ts"
import type { Component, Connection, Network } from "../../lib/model/index.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import {
  fittedNetwork,
  populationFindings,
} from "../../circuits/h7-seed-prototype/population.ts"
import type { AudioPaths, PopulationManifest } from "../../circuits/h7-seed-prototype/population.ts"

const DIR = defaultFootprintDir(defaultKicadCli())

const R_THT = "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P7.62mm_Horizontal"
const R_SMD = "Resistor_SMD:R_0603_1608Metric"
const C_THT = "Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P5.00mm"
const DIP8 = "Package_DIP:DIP-8_W7.62mm"
const H2 = "Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical"
const H3 = "Connector_PinHeader_2.54mm:PinHeader_1x03_P2.54mm_Vertical"
const TSSOP = "Package_SO:TSSOP-28_4.4x9.7mm_P0.65mm"
const OSC8 = "Oscillator:Oscillator_DIP-8"
const OSC14 = "Oscillator:Oscillator_DIP-14"

function board(): Network {
  return circuit()
    .connector("j_in", { tip: "IN_JACK", sleeve: "GND" }, { footprint: H2 })
    .connector("j_out", { tip: "OUT_JACK", sleeve: "GND" }, { footprint: H2 })
    .resistor("r_bypass", "100", { a: "IN_JACK", b: "OUT_JACK" }, { footprint: R_THT })
    .resistor("r_bleed", "1M", { a: "IN_JACK", b: "GND" }, { footprint: R_THT })
    .resistor("r_series", "1k", { a: "IN_JACK", b: "BUF_IN" }, { footprint: R_THT })
    .capacitor("c_shunt", "100pF", { a: "BUF_IN", b: "GND" }, { footprint: C_THT })
    .add({
      id: "u_seed_amp", kind: "opamp", parameters: {}, part: { footprint: DIP8 },
      pins: { "v+": { kind: "net", net: "VCC" }, "v-": { kind: "net", net: "GND" } },
      units: [{ name: "A", pins: { "in+": { kind: "net", net: "BUF_IN" }, "in-": { kind: "net", net: "SEED_FB" }, out: { kind: "net", net: "SEED_SIDE" } } }],
    })
    .resistor("r_fb", "10k", { a: "SEED_SIDE", b: "SEED_FB" }, { footprint: R_THT })
    .resistor("r_gain", "10k", { a: "SEED_FB", b: "GND" }, { footprint: R_THT })
    .resistor("r_codec_in", "1k", { a: "BUF_IN", b: "CODEC_VIN" }, { footprint: R_SMD })
    .ic("u_codec", { VIN: "CODEC_VIN", VOUT: "CODEC_SIDE", SDOUT: "CODEC_SDOUT", MCLK: "MCLK", VDD: "VCC", GND: "GND" }, { footprint: TSSOP })
    .connector("sel_out", { "1": "SEED_SIDE", "2": "CENTRE", "3": "CODEC_SIDE" }, { footprint: H3 })
    .resistor("r_out", "100", { a: "CENTRE", b: "OUT_JACK" }, { footprint: R_THT })
    .resistor("r_sai", "33", { a: "CODEC_SDOUT", b: "SAI_SD" }, { footprint: R_SMD })
    .connector("j_socket", { "32": "SAI_SD", "33": "GND" }, { footprint: H2 })
    .ic("x_osc_a", { OUT: "MCLK", VDD: "VCC", GND: "GND" }, { footprint: OSC8 })
    .ic("x_osc_b", { OUT: "MCLK", VDD: "VCC", GND: "GND" }, { footprint: OSC14 })
    .done()
}

function manifest(): PopulationManifest {
  return {
    notFitted: { "seed-default": ["u_codec", "r_codec_in", "r_sai"], "board-codec": [] },
    alternatives: [{ id: "osc_fit", options: { a: ["x_osc_a"], b: ["x_osc_b"] } }],
    choices: { "seed-default": { osc_fit: "a" }, "board-codec": { osc_fit: "b" } },
    selectors: {
      "seed-default": [{ header: "sel_out", side: "seed" }],
      "board-codec": [{ header: "sel_out", side: "codec" }],
    },
    usbLinks: { "seed-default": "off", "board-codec": "off" },
  }
}

const PATHS: AudioPaths = {
  seed: [{
    name: "seed in to out",
    waypoints: [
      { component: "j_in", pin: "tip" },
      { component: "r_series", pin: "a" }, { component: "r_series", pin: "b" },
      { component: "u_seed_amp", unit: "A", pin: "in+" }, { component: "u_seed_amp", unit: "A", pin: "out" },
      { component: "r_out", pin: "a" }, { component: "r_out", pin: "b" },
      { component: "j_out", pin: "tip" },
    ],
  }],
  codec: [
    {
      name: "codec in",
      waypoints: [
        { component: "j_in", pin: "tip" },
        { component: "r_series", pin: "a" }, { component: "r_series", pin: "b" },
        { component: "r_codec_in", pin: "a" }, { component: "r_codec_in", pin: "b" },
        { component: "u_codec", pin: "VIN" },
      ],
    },
    {
      name: "codec out",
      waypoints: [
        { component: "u_codec", pin: "VOUT" },
        { component: "r_out", pin: "a" }, { component: "r_out", pin: "b" },
        { component: "j_out", pin: "tip" },
      ],
    },
  ],
  digital: [
    {
      name: "sai sdout",
      waypoints: [
        { component: "u_codec", pin: "SDOUT" },
        { component: "r_sai", pin: "a" }, { component: "r_sai", pin: "b" },
        { component: "j_socket", pin: "32" },
      ],
    },
    { name: "mclk", waypoints: [{ component: "x_osc_b", pin: "OUT" }, { component: "u_codec", pin: "MCLK" }] },
  ],
  drivers: [
    { component: "u_seed_amp", unit: "A", pin: "out" },
    { component: "u_codec", pin: "VOUT" },
    { component: "x_osc_a", pin: "OUT" },
    { component: "x_osc_b", pin: "OUT" },
  ],
}

/** The network with the named components taken off the board entirely. */
function without(network: Network, ids: readonly string[]): Network {
  return { ...network, components: network.components.filter((c) => !ids.includes(c.id)) }
}

/** The network with one MAIN-unit pin moved to another net. */
function rewired(network: Network, id: string, pin: string, netName: string): Network {
  const moved: Connection = { kind: "net", net: netName }
  const components = network.components.map((c): Component => c.id !== id ? c : {
    ...c,
    units: c.units.map((u) => ({ ...u, pins: { ...u.pins, [pin]: moved } })),
  })
  return { ...network, components }
}

/** The network with one component given another footprint. */
function refooted(network: Network, id: string, footprint: string): Network {
  const components = network.components.map((c): Component => c.id !== id ? c : { ...c, part: { ...c.part, footprint } })
  return { ...network, components }
}

function netOf(network: Network, id: string, pin: string): string | undefined {
  const c = network.components.find((x) => x.id === id)
  const conn = c?.units.map((u) => u.pins[pin]).find((p) => p !== undefined)
  return conn?.kind === "net" ? conn.net : undefined
}

describe("fittedNetwork", () => {
  test("removes not-fitted and unchosen parts and joins the selector to the side it names", () => {
    const seed = fittedNetwork(board(), manifest(), "seed-default")
    const ids = seed.components.map((c) => c.id)
    expect(ids).not.toContain("u_codec")
    expect(ids).not.toContain("x_osc_b")
    expect(ids).toContain("x_osc_a")
    expect(netOf(seed, "r_out", "a")).toBe(netOf(seed, "u_seed_amp", "out"))
    const codec = fittedNetwork(board(), manifest(), "board-codec")
    expect(netOf(codec, "r_out", "a")).toBe(netOf(codec, "u_codec", "VOUT"))
    expect(netOf(codec, "r_out", "a")).not.toBe(netOf(codec, "u_seed_amp", "out"))
  })

  test("leaves the whole-board network as it was", () => {
    const whole = board()
    fittedNetwork(whole, manifest(), "seed-default")
    expect(whole.components.length).toBe(17)
    expect(netOf(whole, "r_out", "a")).toBe("CENTRE")
  })

  test("refuses USB data links set to fitted, which it has no header to join", () => {
    const m: PopulationManifest = { ...manifest(), usbLinks: { "seed-default": "fitted", "board-codec": "off" } }
    expect(() => fittedNetwork(board(), m, "seed-default")).toThrow(/usbLinks/)
  })
})

describe("populationFindings", () => {
  test("the fixture passes in both configurations", () => {
    expect(populationFindings(board(), manifest(), DIR, PATHS)).toEqual([])
  })

  test("negative control: an SMD resistor fitted on the seed path is reported by id", () => {
    const findings = populationFindings(refooted(board(), "r_series", R_SMD), manifest(), DIR, PATHS)
    expect(findings.some((f) => f.includes("r_series") && f.includes("through-hole"))).toBe(true)
  })

  test("negative control: a manifest naming a not-fitted id the board lacks throws", () => {
    const m = { ...manifest(), notFitted: { "seed-default": ["u_codec", "ghost_part"], "board-codec": [] } }
    expect(() => populationFindings(board(), m, DIR, PATHS)).toThrow(/ghost_part/)
  })

  test("negative control: a codec-path footprint on the wrong net breaks the codec path, by name", () => {
    const findings = populationFindings(rewired(board(), "r_codec_in", "b", "WRONG"), manifest(), DIR, PATHS)
    expect(findings.some((f) => f.includes("codec in") && f.includes("board-codec"))).toBe(true)
    expect(findings.some((f) => f.includes("seed in to out"))).toBe(false)
  })

  test("negative control: both selector sides joined at once is two outputs on one net", () => {
    const m: PopulationManifest = {
      ...manifest(),
      selectors: {
        "seed-default": [{ header: "sel_out", side: "seed" }],
        "board-codec": [{ header: "sel_out", side: "seed" }, { header: "sel_out", side: "codec" }],
      },
    }
    const findings = populationFindings(board(), m, DIR, PATHS)
    expect(findings.some((f) => f.includes("two outputs on one net") && f.includes("u_seed_amp") && f.includes("u_codec"))).toBe(true)
  })

  test("negative control: two oscillator outputs fitted together is two outputs on one net", () => {
    const m = { ...manifest(), alternatives: [], choices: { "seed-default": {}, "board-codec": {} } }
    const findings = populationFindings(board(), m, DIR, PATHS)
    expect(findings.some((f) => f.includes("two outputs on one net") && f.includes("x_osc_a") && f.includes("x_osc_b"))).toBe(true)
  })

  test("negative control: the series resistor removed, shunt, bleed and feedback kept, names the waypoint", () => {
    const findings = populationFindings(without(board(), ["r_series"]), manifest(), DIR, PATHS)
    expect(findings.some((f) => f.includes("seed in to out") && f.includes("r_series"))).toBe(true)
    const m = { ...manifest(), notFitted: { "seed-default": ["u_codec", "r_codec_in", "r_sai", "r_series"], "board-codec": [] } }
    const unfitted = populationFindings(board(), m, DIR, PATHS)
    expect(unfitted.some((f) => f.includes("seed in to out") && f.includes("r_series") && f.includes("not fitted in seed-default"))).toBe(true)
  })

  test("negative control: only the bypass link left between the jacks is a broken path", () => {
    const findings = populationFindings(without(board(), ["r_series", "r_out"]), manifest(), DIR, PATHS)
    expect(findings.some((f) => f.includes("seed in to out"))).toBe(true)
  })

  test("negative control: a cut digital path is reported by name", () => {
    const findings = populationFindings(rewired(board(), "r_sai", "b", "SAI_CUT"), manifest(), DIR, PATHS)
    expect(findings.some((f) => f.includes("sai sdout"))).toBe(true)
  })

  test("negative control: an alternative with both options fitted is reported by its id", () => {
    const m = { ...manifest(), alternatives: [{ id: "osc_fit", options: { a: ["x_osc_a"], b: ["x_osc_b", "x_osc_a"] } }] }
    const findings = populationFindings(board(), m, DIR, PATHS)
    expect(findings.some((f) => f.includes("osc_fit") && f.includes("both"))).toBe(true)
  })

  test("negative control: a configuration with no choice for an alternative throws", () => {
    const m = { ...manifest(), choices: { "seed-default": { osc_fit: "a" }, "board-codec": {} } }
    expect(() => populationFindings(board(), m, DIR, PATHS)).toThrow(/osc_fit/)
  })

  test("a path may not pass through a connector, whose pins only a shunt or cable joins", () => {
    const paths: AudioPaths = {
      ...PATHS,
      seed: [{ name: "through the header", waypoints: [{ component: "sel_out", pin: "1" }, { component: "sel_out", pin: "3" }] }],
    }
    const findings = populationFindings(board(), manifest(), DIR, paths)
    expect(findings.some((f) => f.includes("through the header") && f.includes("connector"))).toBe(true)
  })
})
