/**
 * The h7 Seed prototype board as a whole (h7 Seed prototype plan, Task 10): the board's `make check` test
 * (`boards/h7-seed-prototype`, kind "pcb"; make/board.mk runs tests/circuits/<board>.test.ts).
 *
 * Held here: the board composes every block once and validates; its Seed sockets meet the contract
 * (`checkInterface`, "prototype"); every component has one designator and a footprint; the population manifest
 * passes `populationFindings` for all 64 control-fit combinations in both configurations, with negative controls
 * that must fail it; the driver list is complete; the paths run through the energised relay contacts only; the
 * USB data links are off; VA_PROTO's op-amp count per configuration; nothing of the Seed default on pin 38; the
 * page notes; and the pages.
 */
import { describe, expect, test } from "bun:test"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import { checkInterface } from "../../circuits/h7-platform/interface-check.ts"
import {
  BOARD_SOCKETS, DESIGNATORS, NOTES, PAGE_GROUPS, PAGE_NOTES, PIN_NUMBERS, SOCKET_ONLY_NETS, drawingPages, h7SeedPrototype,
} from "../../circuits/h7-seed-prototype/board.ts"
import { RELAY_CONTACTS } from "../../circuits/h7-seed-prototype/blocks/bypass.ts"
import { USB_LINKS } from "../../circuits/h7-seed-prototype/blocks/io.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-prototype/footprint-library.ts"
import {
  AUDIO_PATHS, CODEC_PATH_IDS, CONTROL_FIT_COMBINATIONS, MANIFEST, SELECTORS, withControlFits,
} from "../../circuits/h7-seed-prototype/manifest.ts"
import { pin38Findings } from "../../circuits/h7-seed-prototype/pin38.ts"
import { fittedNetwork, populationFindings, type AudioPaths, type PopulationManifest } from "../../circuits/h7-seed-prototype/population.ts"
import { VA_ALLOCATION } from "../../circuits/h7-seed-prototype/supplies.ts"
import { drawingPagesFromNetwork } from "../../tools/draught/drawing-pages.ts"
import { loadDeclaration } from "../../tools/perfboard/declaration.ts"
import { importCircuitModule } from "../../tools/perfboard/load.ts"
import path from "node:path"

const DIR = defaultFootprintDir(defaultKicadCli())
const BOARD = h7SeedPrototype()
const ALL_POTS = withControlFits(MANIFEST, ["pot", "pot", "pot", "pot", "pot", "pot"])
const BLOCK_ORDER = ["power", "seed", "bypass", "audio_in", "audio_out", "codec", "codec_sup", "sai_iso", "adc_drv", "supply", "diff", "panel", "io"]

const findings = (m: PopulationManifest, network: Network = BOARD, paths: AudioPaths = AUDIO_PATHS): string[] =>
  populationFindings(network, m, DIR, paths, PROJECT_FOOTPRINT_LIBRARIES)

function only(network: Network, id: string): Component {
  const c = network.components.find((x) => x.id === id)
  if (c === undefined) throw new Error(`the board has no "${id}"`)
  return c
}

function pinNet(c: Component, pin: string, unit?: string): string | undefined {
  const units = unit === undefined ? c.units : c.units.filter((u) => u.name === unit)
  for (const u of units) {
    const conn = u.pins[pin]
    if (conn?.kind === "net") return conn.net
  }
  const conn = c.pins[pin]
  return conn?.kind === "net" ? conn.net : undefined
}

function members(network: Network, net: string): string[] {
  const out: string[] = []
  for (const c of network.components) {
    for (const [pin, conn] of Object.entries(c.pins)) if (conn.kind === "net" && conn.net === net) out.push(`${c.id}.${pin}`)
    for (const u of c.units) for (const [pin, conn] of Object.entries(u.pins)) if (conn.kind === "net" && conn.net === net) out.push(`${c.id}.${u.name}.${pin}`)
  }
  return out.sort()
}

describe("the board", () => {
  test("composes every block once, in page order, and every component is in exactly one block", () => {
    expect(BOARD.blocks.map((b) => b.prefix)).toEqual(BLOCK_ORDER)
    const inBlocks = BOARD.blocks.flatMap((b) => b.componentIds)
    expect(new Set(inBlocks).size).toBe(inBlocks.length)
    expect([...inBlocks].sort()).toEqual(BOARD.components.map((c) => c.id).sort())
  })

  test("each port is bound to the root net of its own name, but the ADC drivers' inputs, which are the input selectors' codec side", () => {
    const rebound: string[] = []
    for (const b of BOARD.blocks) for (const [port, net] of Object.entries(b.ports)) if (port !== net) rebound.push(`${b.prefix}.${port}=${net}`)
    expect(rebound.sort()).toEqual(["adc_drv.IN_FOLLOW_L=CODEC_IN_L", "adc_drv.IN_FOLLOW_R=CODEC_IN_R"])
  })

  test("CR-SEED-PF-TRIP: Q_PFR's gate is on GND, and codec_sup has no PF_TRIP port", () => {
    expect(pinNet(only(BOARD, "codec_sup_q_pfr"), "1")).toBe("GND")
    expect(BOARD.blocks.find((b) => b.prefix === "codec_sup")?.ports.PF_TRIP).toBeUndefined()
    expect(members(BOARD, "PF_TRIP")).toEqual([])
  })

  test("checkInterface(prototype): every contract pin as the contract maps it, pins 16-19 on the Seed audio nets", () => {
    expect(checkInterface(BOARD, "prototype", BOARD_SOCKETS).mismatches).toEqual([])
  })

  test("the socket-only nets are root ports reached by one socket pad and nothing else", () => {
    for (const net of SOCKET_ONLY_NETS) {
      expect(BOARD.ports[net]).toBe(net)
      expect(members(BOARD, net)).toEqual([`${BOARD_SOCKETS.J_MOD_A}.MAIN.11`])
    }
  })

  test("every component has a footprint", () => {
    expect(BOARD.components.filter((c) => c.part?.footprint === undefined).map((c) => c.id)).toEqual([])
  })

  test("every component has exactly one designator, none repeats, and each letter matches its part", () => {
    const ids = BOARD.components.map((c) => c.id)
    expect(Object.keys(DESIGNATORS).sort()).toEqual([...ids].sort())
    const values = Object.values(DESIGNATORS)
    expect(new Set(values).size).toBe(values.length)
    const letter: Readonly<Record<string, string>> = { resistor: "R", capacitor: "C", potentiometer: "RV", diode: "D", opamp: "U", connector: "J" }
    for (const c of BOARD.components) {
      const ref = DESIGNATORS[c.id] ?? ""
      const prefix = ref.replace(/[0-9]+$/, "")
      const local = c.id.replace(/^(audio_in|audio_out|codec_sup|sai_iso|adc_drv|[a-z]+)_/, "")
      const want = letter[c.kind] ?? (local.startsWith("k_") ? "K" : local.startsWith("q_") ? "Q" : local.startsWith("u_") ? "U" : local.startsWith("sw_") ? "SW" : "J")
      expect(`${c.id} ${prefix}`).toBe(`${c.id} ${want}`)
    }
  })
})

describe("the population manifest", () => {
  test("names no control fit: the fit is per effect with no default, so the bare manifest throws naming pos1_fit", () => {
    expect(() => findings(MANIFEST)).toThrow(/pos1_fit/)
  })

  test("the Seed default leaves the whole codec path off, the board codec fits all of it, and no oscillator alternative exists", () => {
    const codecBlocks = ["codec", "codec_sup", "sai_iso", "adc_drv", "supply", "diff"]
    const want = BOARD.blocks.filter((b) => codecBlocks.includes(b.prefix)).flatMap((b) => b.componentIds).sort()
    expect([...CODEC_PATH_IDS].sort()).toEqual(want)
    expect(MANIFEST.notFitted["seed-default"]).toEqual(CODEC_PATH_IDS)
    expect(MANIFEST.notFitted["board-codec"]).toEqual([])
    expect(MANIFEST.alternatives.map((a) => a.id)).toEqual(["pos1_fit", "pos2_fit", "pos3_fit", "pos4_fit", "pos5_fit", "pos6_fit"])
  })

  test("every selector is on the Seed side in the Seed default and on the codec side in the board codec", () => {
    expect(MANIFEST.selectors["seed-default"]).toEqual(SELECTORS.map((header) => ({ header, side: "seed" })))
    expect(MANIFEST.selectors["board-codec"]).toEqual(SELECTORS.map((header) => ({ header, side: "codec" })))
  })

  test("Seed default leaves the USB data links off", () => {
    expect(MANIFEST.usbLinks["seed-default"]).toBe("off")
    expect(MANIFEST.usbLinks["board-codec"]).toBe("off")
    const links = only(fittedNetwork(BOARD, ALL_POTS, "seed-default"), `io_${USB_LINKS.id}`)
    const nets = [...USB_LINKS.dm, ...USB_LINKS.dp].map((pin) => pinNet(links, pin))
    expect(new Set(nets).size).toBe(4)
  })

  test("populationFindings is empty for every one of the 64 control-fit combinations, in both configurations", () => {
    expect(CONTROL_FIT_COMBINATIONS.length).toBe(64)
    expect(new Set(CONTROL_FIT_COMBINATIONS.map((f) => f.join())).size).toBe(64)
    const failing = CONTROL_FIT_COMBINATIONS.flatMap((fits) => findings(withControlFits(MANIFEST, fits)).map((f) => `${fits.join()}: ${f}`))
    expect(failing).toEqual([])
  }, 60_000)

  test("the through-hole check reads the project footprint library: without it, the RV16AF-41 and PJ-057AH refuse loudly", () => {
    expect(() => populationFindings(BOARD, ALL_POTS, DIR, AUDIO_PATHS)).toThrow(/h7_seed_prototype/)
  })
})

describe("negative controls: each must be reported", () => {
  test("pos1_fit set to pot with r_pu1 still fitted", () => {
    const alternatives = MANIFEST.alternatives.map((a) => a.id !== "pos1_fit" ? a : { ...a, options: { ...a.options, pot: [...(a.options.pot ?? []), "panel_r_pu1"] } })
    const out = findings({ ...ALL_POTS, alternatives })
    expect(out.some((f) => f.includes("pos1_fit") && f.includes("panel_r_pu1"))).toBe(true)
  })

  test("in the board codec, the SG-210STF marked not fitted breaks the clock path", () => {
    const m = { ...ALL_POTS, notFitted: { ...ALL_POTS.notFitted, "board-codec": ["codec_sup_u_xo"] } }
    const out = findings(m)
    expect(out.some((f) => f.includes("clock") && f.includes("codec_sup_u_xo") && f.includes("not fitted in board-codec"))).toBe(true)
  })

  test("the Seed default fitting a surface-mount codec-path part", () => {
    const m = { ...ALL_POTS, notFitted: { ...ALL_POTS.notFitted, "seed-default": CODEC_PATH_IDS.filter((id) => id !== "codec_r_dout") } }
    expect(findings(m).some((f) => f.includes("codec_r_dout") && f.includes("not through-hole"))).toBe(true)
  })

  test("a codec footprint wired to the wrong net (VINL moved off the ADC driver's output)", () => {
    const network: Network = {
      ...BOARD,
      components: BOARD.components.map((c) => c.id !== "codec_u_codec" ? c : { ...c, units: c.units.map((u) => ({ ...u, pins: { ...u.pins, "25": { kind: "net", net: "VINR" } } })) }),
    }
    expect(findings(ALL_POTS, network).some((f) => f.includes("codec in L") && f.includes("codec_u_codec.25"))).toBe(true)
  })

  test("an output selector joined to both sides at once", () => {
    const both = [...ALL_POTS.selectors["board-codec"], { header: "audio_out_sel_out_l", side: "seed" as const }]
    const out = findings({ ...ALL_POTS, selectors: { ...ALL_POTS.selectors, "board-codec": both } })
    expect(out.some((f) => f.includes("two outputs on one net") && f.includes("audio_out_u_olvl.A.out") && f.includes("diff_u_out.A.out"))).toBe(true)
  })
})

describe("the drivers", () => {
  const listed = new Set(AUDIO_PATHS.drivers.map((d) => `${d.component}.${d.unit ?? ""}.${d.pin}`))
  const selectorNets = (id: string) => ({ seed: pinNet(only(BOARD, id), "1"), centre: pinNet(only(BOARD, id), "2"), codec: pinNet(only(BOARD, id), "3") })

  test("are complete: every op-amp output on any selector pin's net is listed", () => {
    for (const id of SELECTORS) {
      for (const net of Object.values(selectorNets(id))) {
        for (const m of members(BOARD, net ?? "")) {
          const [comp, unit, pin] = m.split(".")
          if (pin === "out" && only(BOARD, comp ?? "").kind === "opamp") expect(listed.has(`${comp}.${unit}.out`)).toBe(true)
        }
      }
    }
  })

  test("each output selector's pin 1 and pin 3 nets carry a listed driver, and each input selector's centre does", () => {
    const driverNets = new Set(AUDIO_PATHS.drivers.map((d) => pinNet(only(BOARD, d.component), d.pin, d.unit)))
    for (const id of SELECTORS) {
      const nets = selectorNets(id)
      if (id.startsWith("audio_out_")) {
        expect(driverNets.has(nets.seed)).toBe(true)
        expect(driverNets.has(nets.codec)).toBe(true)
      } else {
        expect(driverNets.has(nets.centre)).toBe(true)
      }
    }
  })

  test("control: with the difference amplifiers left off the list, the completeness check finds the gap", () => {
    const partial = AUDIO_PATHS.drivers.filter((d) => d.component !== "diff_u_out")
    const nets = new Set(partial.map((d) => pinNet(only(BOARD, d.component), d.pin, d.unit)))
    expect(nets.has(selectorNets("audio_out_sel_out_l").codec)).toBe(false)
  })
})

/** Consecutive waypoints on a relay that are not one of its energised COM-NO pairs. */
function offContacts(paths: AudioPaths): string[] {
  const on = RELAY_CONTACTS["coils on"].map(([a, b]) => [a, b].sort().join("-"))
  const out: string[] = []
  for (const p of [...paths.seed, ...paths.codec]) {
    for (let k = 0; k + 1 < p.waypoints.length; k += 1) {
      const here = p.waypoints[k]
      const next = p.waypoints[k + 1]
      if (here === undefined || next === undefined || here.component !== next.component || !here.component.startsWith("bypass_k_")) continue
      if (!on.includes([here.pin, next.pin].sort().join("-"))) out.push(`${p.name}: ${here.component} ${here.pin}-${next.pin}`)
    }
  }
  return out
}

describe("the audio paths", () => {
  test("run through the relays in the effect position only: every relay step is an energised COM-NO pair", () => {
    expect(offContacts(AUDIO_PATHS)).toEqual([])
    const relaySteps = [...AUDIO_PATHS.seed, ...AUDIO_PATHS.codec].map((p) => p.waypoints.filter((w) => w.component.startsWith("bypass_k_")).length)
    expect(relaySteps.every((n) => n === 2)).toBe(true)
  })

  test("control: a path through the bypass (COM to NC) is refused as an audio path", () => {
    const first = AUDIO_PATHS.seed[0]
    if (first === undefined) throw new Error("AUDIO_PATHS.seed is empty")
    const viaNc = { ...first, waypoints: first.waypoints.map((w) => w.component === "bypass_k_byp_in" && w.pin === "4" ? { ...w, pin: "2" } : w) }
    expect(offContacts({ ...AUDIO_PATHS, seed: [viaNc] })).toEqual([`${first.name}: bypass_k_byp_in 3-2`])
  })

  test("the Seed paths end at socket pins 16-19 and the SAI paths at 32-35", () => {
    const ends = AUDIO_PATHS.seed.map((p) => [p.waypoints[0], p.waypoints[p.waypoints.length - 1]].find((w) => w?.component === BOARD_SOCKETS.J_MOD_A)?.pin)
    expect(ends.sort()).toEqual(["16", "17", "18", "19"])
    const sai = AUDIO_PATHS.digital.flatMap((p) => p.waypoints.filter((w) => w.component === BOARD_SOCKETS.J_MOD_B).map((w) => Number(w.pin) + 20))
    expect(sai.sort()).toEqual([32, 33, 34, 35])
  })
})

describe("per configuration", () => {
  /** Op-amp packages supplied from VA_PROTO in a fitted network. */
  const vaPackages = (n: Network) => n.components.filter((c) => c.kind === "opamp" && c.pins["v+"]?.kind === "net" && c.pins["v+"].net === "VA_PROTO").map((c) => c.id).sort()

  test("VA_PROTO carries VA_ALLOCATION's five TLC2272s in the Seed default, and U_OUT as a sixth in the board codec", () => {
    const seed = vaPackages(fittedNetwork(BOARD, ALL_POTS, "seed-default"))
    expect(seed.length).toBe(VA_ALLOCATION.opampPackages.value)
    const codec = vaPackages(fittedNetwork(BOARD, ALL_POTS, "board-codec"))
    expect(codec.filter((id) => !seed.includes(id))).toEqual(["diff_u_out"])
  })

  test("nothing the Seed default fits is on Seed pin 38; the board codec adds only the module-side SAI buffer and its capacitor", () => {
    expect(pin38Findings(fittedNetwork(BOARD, ALL_POTS, "seed-default")).findings).toEqual([])
    const codec = pin38Findings(fittedNetwork(BOARD, ALL_POTS, "board-codec")).findings
    expect(codec.map((f) => f.split(".")[0]).sort()).toEqual(["sai_iso_c_iso_m", "sai_iso_u_iso_m"])
  })
})

describe("the pages", () => {
  test("one caption per block", () => {
    expect(Object.keys(PAGE_GROUPS)).toEqual(BLOCK_ORDER)
  })

  test("the page notes: the USB page carries the cross-shunt hazard and pin 11, the sockets' page pin 11; NOTES holds each once", () => {
    const io = PAGE_NOTES.io ?? []
    expect(io.some((n) => n.includes("across the rows") && n.includes("join D- to D+"))).toBe(true)
    expect(io.some((n) => n.includes("pin 11 USB_EN_N drives nothing"))).toBe(true)
    expect((PAGE_NOTES.seed ?? []).some((n) => n.includes("pin 11 USB_EN_N drives nothing"))).toBe(true)
    for (const block of Object.keys(PAGE_NOTES)) expect(BLOCK_ORDER).toContain(block)
    expect(new Set(NOTES).size).toBe(NOTES.length)
    expect(NOTES.length).toBe(io.length)
  })

  test("with a stand-in symbol on each part that has none (test data only: Device:R, an installed name, stands in for every one), every block lowers to its own page", () => {
    const dual = { A: { out: "1", "in-": "2", "in+": "3" }, B: { "in+": "5", "in-": "6", out: "7" }, package: { "v-": "4", "v+": "8" } }
    const stood: Network = {
      ...BOARD,
      components: BOARD.components.map((c) => c.part?.symbol !== undefined ? c : { ...c, part: { ...c.part, symbol: "Device:R", ...(c.units.length > 1 ? { symbolPins: dual } : {}) } }),
    }
    const pins = { ...PIN_NUMBERS, connector: { ...PIN_NUMBERS.connector, T: "1", R: "2", S: "3" } }
    const pages = drawingPagesFromNetwork(stood, DESIGNATORS, pins, PAGE_GROUPS)
    expect(pages.map((p) => p.block)).toEqual(BLOCK_ORDER)
  })

  test("boards/h7-seed-prototype declares this module, and `make draw` finds a multi-page board there: drawingPages, no drawingIntent", async () => {
    const declaration = loadDeclaration(path.join(import.meta.dir, "../../boards/h7-seed-prototype/perfboard.json"))
    expect(declaration.kind).toBe("pcb")
    expect(declaration.exportName).toBe("h7SeedPrototype")
    const module = await importCircuitModule(declaration)
    expect(typeof module.drawingPages).toBe("function")
    expect(typeof module.h7SeedPrototype).toBe("function")
    expect(module.drawingIntent).toBeUndefined()
    expect(typeof module.PROJECT_SYMBOL_LIBRARY).toBe("string")
  })

  // NOT DELIVERED (Task 10 report, NEEDS_CONTEXT): 190 of the board's parts carry no KiCad symbol (Task 4 left symbols to
  // "the block's work when it draws the part", circuits/h7-seed-prototype/parts.ts), the TLC2272 and MCP6002 duals no
  // symbolPins, and the 3.5 mm MIDI jacks' T/R/S no pin numbers. drawingPages() refuses at the first such part. This
  // test passes once those are assigned and checked against their data sheets; then drop `.failing`.
  test.failing("drawingPages() returns one page per block", () => {
    expect(drawingPages().map((p) => p.block)).toEqual(BLOCK_ORDER)
  })
})
