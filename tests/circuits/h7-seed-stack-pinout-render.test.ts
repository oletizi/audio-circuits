/** The bus pinout drawing (plan 1 Task 7): rendered from bus.ts alone, every pin and net on it, stable bytes. */
import { describe, expect, test } from "bun:test"
import { existsSync, readFileSync } from "node:fs"
import { BUS_HEADER, BUS_PINS } from "../../circuits/h7-seed-stack/bus.ts"
import { NET_DESCRIPTIONS } from "../../docs/h7-seed-stack/bus-pinout/descriptions.ts"
import { renderPinoutSvg } from "../../docs/h7-seed-stack/bus-pinout/render.ts"
import { headerPinCount } from "../../tools/stack/bus-rules.ts"

const OUT = "docs/h7-seed-stack/bus-pinout"
const svg = renderPinoutSvg()
const busNets = [...new Set(BUS_PINS.flatMap((p) => (p.net === null ? [] : [p.net])))]

describe("the bus pinout drawing", () => {
  test("every pin number is named exactly once", () => {
    const total = headerPinCount(BUS_HEADER)
    for (let pin = 1; pin <= total; pin++) {
      const found = svg.match(new RegExp(`<text class="pin" data-pin="${pin}"[^>]*>${pin}</text>`, "g")) ?? []
      expect(found.length).toBe(1)
    }
    expect((svg.match(/data-pin="/g) ?? []).length).toBe(total)
  })

  test("every bus net is named, with its description beside it", () => {
    for (const net of busNets) {
      expect(NET_DESCRIPTIONS[net]).toBeDefined()
      expect(svg).toContain(`>${net}</text>`)
      expect(svg).toContain(`>${NET_DESCRIPTIONS[net]}</text>`)
    }
  })

  test("every described net is a bus net", () => {
    for (const net of Object.keys(NET_DESCRIPTIONS)) expect(busNets).toContain(net)
  })

  test("every reserved pin is marked spare", () => {
    const reserved = BUS_PINS.filter((p) => p.net === null).length
    expect((svg.match(/class="spare-mark"/g) ?? []).length).toBe(reserved)
  })

  test("rendering twice gives identical bytes", () => {
    expect(renderPinoutSvg()).toBe(svg)
  })

  test("the committed files are the render", () => {
    expect(readFileSync(`${OUT}/pinout.svg`, "utf8")).toBe(svg)
    expect(existsSync(`${OUT}/pinout.png`)).toBe(true)
    expect(readFileSync(`${OUT}/pinout.png`).subarray(1, 4).toString("latin1")).toBe("PNG")
  })
})
