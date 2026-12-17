/**
 * The h7 Seed stack's drawing networks and their board declarations (plan 2 Task 2; decisions 1, 3, 4, 5, 6, 9 and 10).
 *
 * Each of the seven boards is drawn as a C3 project: its own block page(s) and a `bus` page holding the two header parts
 * (decision 1); controls draws both fits of each position on `panel`, and its moved jacks and sockets on `connectors`
 * (decisions 3 and 4). These tests hold the drawing network to what the page tools accept, the designators to decision 5,
 * and the reused pages' intents to the bench's committed bytes. `./h7-seed-stack-drawing-circuit.test.ts` holds the same
 * networks to plan 1's circuit.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { DESIGNATORS as BENCH_DESIGNATORS } from "../../circuits/h7-seed-bench/designators.ts"
import { BUS_PINS } from "../../circuits/h7-seed-stack/bus.ts"
import { STACK_DESIGNATORS } from "../../circuits/h7-seed-stack/drawing/designators.ts"
import { BUS_BLOCK, CONNECTORS_BLOCK, drawnBoardNetwork, drawnPages, stackPageGroups } from "../../circuits/h7-seed-stack/drawing/networks.ts"
import { STACK_PIN_NUMBERS } from "../../circuits/h7-seed-stack/drawing/pin-numbers.ts"
import { STACK_BOARDS, type StackBoard } from "../../circuits/h7-seed-stack/ownership.ts"
import { DESIGNATORS as BOX_DESIGNATORS } from "../../circuits/h7-seed-prototype/designators.ts"
import { validateNetwork } from "../../lib/model/index.ts"
import { drawingPagesFromNetwork } from "../../tools/draught/drawing-pages.ts"
import { arrangeRoot } from "../../tools/draught/root-arrangement.ts"
import { loadDeclaration } from "../../tools/perfboard/declaration.ts"
import { importCircuitModule } from "../../tools/perfboard/load.ts"
import { moduleRepoRoot } from "../../tools/perfboard/repo-root.ts"
import { installedSymbolPinNumbers } from "../../tests/kicad/symbol-library-disk.ts"
import { PROJECT_SYMBOL_LIBRARY } from "../../circuits/h7-platform/parts.ts"

const ROOT = moduleRepoRoot()
const BUS_NETS: readonly string[] = [...new Set(BUS_PINS.flatMap((p) => (p.net === null ? [] : [p.net])))]
const boardDir = (b: StackBoard): string => `h7-seed-stack-${b.replaceAll("_", "-")}`
const intentBytes = (b: StackBoard, block: string): string => {
  const page = drawnPages(b).find((p) => p.block === block)
  if (page === undefined) throw new Error(`${b} has no ${block} page`)
  return JSON.stringify(page.intent, null, 2) + "\n"
}

describe("every stack board's drawing network is accepted by the page tools", () => {
  for (const b of STACK_BOARDS) {
    test(`${b}: validates, lowers to pages with the stack's tables, and its root fits US Letter`, () => {
      const n = drawnBoardNetwork(b)
      expect(() => validateNetwork(n)).not.toThrow()
      const pages = drawingPagesFromNetwork(n, STACK_DESIGNATORS, STACK_PIN_NUMBERS, stackPageGroups(n))
      expect(pages.map((p) => p.block)).toEqual(n.blocks.map((k) => k.prefix))
      expect(() => arrangeRoot(n, boardDir(b))).not.toThrow()
    })

    test(`${b}: every component is in a block, the header in ${BUS_BLOCK}, and every bus net a port of ${BUS_BLOCK}`, () => {
      const n = drawnBoardNetwork(b)
      const inBlock = n.blocks.flatMap((k) => k.componentIds)
      expect([...inBlock].sort()).toEqual(n.components.map((c) => c.id).sort())
      const bus = n.blocks.find((k) => k.prefix === BUS_BLOCK)
      expect(bus?.componentIds).toEqual([`bus_${b}_1`, `bus_${b}_2`])
      expect(Object.keys(bus?.ports ?? {}).sort()).toEqual([...BUS_NETS].sort())
      // Decision 9: a port is named by the full net name it is bound to.
      for (const k of n.blocks) for (const [name, parent] of Object.entries(k.ports)) expect(name).toBe(parent)
    })

    test(`${b}: every component has a designator, none repeats, and the header parts are J38 and J39`, () => {
      const n = drawnBoardNetwork(b)
      const refs = n.components.map((c) => STACK_DESIGNATORS[c.id])
      expect(refs.filter((r) => r === undefined)).toEqual([])
      expect(new Set(refs).size).toBe(refs.length)
      expect([STACK_DESIGNATORS[`bus_${b}_1`], STACK_DESIGNATORS[`bus_${b}_2`]]).toEqual(["J38", "J39"])
    })
  }

  test("the header parts draw on Conn_02x10_Odd_Even and Conn_02x30_Odd_Even, whose pins on disk are the model's", () => {
    const n = drawnBoardNetwork("seed")
    const symbols = ["Connector_Generic:Conn_02x10_Odd_Even", "Connector_Generic:Conn_02x30_Odd_Even"]
    symbols.forEach((symbol, i) => {
      const header = n.components.find((c) => c.id === `bus_seed_${i + 1}`)
      expect(header?.part?.symbol).toBe(symbol)
      const modelPins = (header?.units ?? []).flatMap((u) => Object.keys(u.pins)).sort()
      expect([...installedSymbolPinNumbers(symbol)].sort()).toEqual(modelPins)
    })
  })
})

describe("decision 5: one numbering across the stack", () => {
  test("a part the bench designates keeps the bench's designator; every other part but the header takes the box version's", () => {
    const fromBox = new Set<string>()
    for (const b of STACK_BOARDS) {
      for (const c of drawnBoardNetwork(b).components) {
        if (c.id.startsWith("bus_")) continue
        const bench = BENCH_DESIGNATORS[c.id]
        if (bench !== undefined) {
          expect({ id: c.id, ref: STACK_DESIGNATORS[c.id] }).toEqual({ id: c.id, ref: bench })
        } else {
          expect({ id: c.id, ref: STACK_DESIGNATORS[c.id] }).toEqual({ id: c.id, ref: BOX_DESIGNATORS[c.id] })
          fromBox.add(c.id)
        }
      }
    }
    // The moved panel parts: the DC jack, four audio jacks, six pots, six buttons, two footswitches, three io jacks.
    expect([...fromBox].sort()).toEqual([
      "bypass_j_in_l", "bypass_j_in_r", "bypass_j_out_l", "bypass_j_out_r", "io_j_exp", "io_j_midi_in", "io_j_midi_out",
      "panel_rv_pos1", "panel_rv_pos2", "panel_rv_pos3", "panel_rv_pos4", "panel_rv_pos5", "panel_rv_pos6",
      "panel_sw_btn1", "panel_sw_btn2", "panel_sw_btn3", "panel_sw_btn4", "panel_sw_btn5", "panel_sw_btn6",
      "panel_sw_fsw1", "panel_sw_fsw2", "power_j_dc",
    ])
  })
})

describe("controls (decisions 3 and 4)", () => {
  test("draws both fits of every position, and three pages: panel, connectors and bus", () => {
    const n = drawnBoardNetwork("controls")
    const ids = new Set(n.components.map((c) => c.id))
    for (const k of [1, 2, 3, 4, 5, 6]) {
      expect(ids.has(`panel_rv_pos${k}`)).toBe(true)
      expect(ids.has(`panel_sw_btn${k}`)).toBe(true)
    }
    expect(n.blocks.map((k) => k.prefix).sort()).toEqual([BUS_BLOCK, CONNECTORS_BLOCK, "panel"].sort())
    const connectors = n.blocks.find((k) => k.prefix === CONNECTORS_BLOCK)?.componentIds ?? []
    expect([...connectors].sort()).toEqual([
      "bypass_j_in_l", "bypass_j_in_r", "bypass_j_out_l", "bypass_j_out_r", "io_j_exp", "io_j_midi_in", "io_j_midi_out", "io_j_usb", "power_j_dc",
    ])
  })
})

describe("the pages that are the bench's, byte for byte", () => {
  test("the bus page's intent is one intent on all seven boards (ruling R3)", () => {
    const intents = STACK_BOARDS.map((b) => intentBytes(b, BUS_BLOCK))
    expect(new Set(intents).size).toBe(1)
  })

  for (const block of ["audio_in", "audio_out", "seed"] as const) {
    test(`the ${block} page's intent is the bench's committed repair/${block}/intent.json`, () => {
      const committed = fs.readFileSync(path.join(ROOT, `drafted/h7-seed-bench/h7-seed-bench/repair/${block}/intent.json`), "utf8")
      expect(intentBytes(block, block)).toBe(committed)
    })
  }
})

describe("each board's declaration and thin drawing module", () => {
  for (const b of STACK_BOARDS) {
    test(`boards/${boardDir(b)} names a module whose exports the page tools and make draw read`, async () => {
      const declaration = loadDeclaration(path.join(ROOT, "boards", boardDir(b), "perfboard.json"))
      expect(declaration.kind).toBe("pcb")
      expect(fs.readFileSync(path.join(ROOT, "boards", boardDir(b), "Makefile"), "utf8")).toBe(
        fs.readFileSync(path.join(ROOT, "boards/h7-seed-bench/Makefile"), "utf8"),
      )
      const module = await importCircuitModule(declaration)
      const builder = module[declaration.exportName]
      const pages = module["drawingPages"]
      if (typeof builder !== "function" || typeof pages !== "function") throw new Error(`${b}: builder or drawingPages is not a function`)
      expect(builder()).toEqual(drawnBoardNetwork(b))
      expect(pages()).toEqual(drawnPages(b))
      expect(module["DESIGNATORS"]).toBe(STACK_DESIGNATORS)
      expect(module["PIN_NUMBERS"]).toBe(STACK_PIN_NUMBERS)
      // Only the bypass board draws from a project library: the relay's symbol, held in h7-platform (G351).
      expect(module["PROJECT_SYMBOL_LIBRARIES"]).toEqual(b === "bypass" ? [PROJECT_SYMBOL_LIBRARY] : [])
      expect(module["PAGE_NOTES"]).toBeDefined()
    })
  }
})
