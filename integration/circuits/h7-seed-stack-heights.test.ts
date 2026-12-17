/**
 * The h7 Seed stack's height census (plan 4 Task 3): every part against the frame's limit, per board and face. The
 * census changes nothing; this test holds what it finds, so a change in what is over the limit is seen.
 *
 * In the integration tier: it builds all six boards' models, which takes longer than the unit tier's 1 s a test (G352).
 */
import { describe, expect, test } from "bun:test"
import { heightCensus, heightsOf, partAbove, REARMOST, SEATED_SEED_TOP, STACK_PART_HEIGHTS } from "../../circuits/h7-seed-stack/layout/heights.ts"
import { boardRefs, LAID_OUT_BOARDS } from "../../circuits/h7-seed-stack/layout/model-boards.ts"
import { boardPowerNets } from "../../circuits/h7-seed-stack/layout/net-classes.ts"
import { heightLimit } from "../../circuits/h7-seed-stack/layout/frame.ts"

describe("the stack's module boards", () => {
  test("six boards, the controls board set aside (G356), each part on exactly one board but the bus header", () => {
    expect([...LAID_OUT_BOARDS]).toEqual(["power", "bypass", "audio_in", "audio_out", "io", "seed"])
    const all = LAID_OUT_BOARDS.flatMap((b) => boardRefs(b).filter((r) => r !== "J38" && r !== "J39"))
    expect(new Set(all).size).toBe(all.length)
    for (const b of LAID_OUT_BOARDS) expect(boardRefs(b)).toEqual(expect.arrayContaining(["J38", "J39"]))
  })

  test("every board carries GND in Power, and only the power board VIN_9V", () => {
    for (const b of LAID_OUT_BOARDS) expect(boardPowerNets(b)).toContain("GND")
    expect(LAID_OUT_BOARDS.filter((b) => boardPowerNets(b).includes("VIN_9V"))).toEqual(["power"])
  })
})

describe("the height census", () => {
  test("every footprint on every board has a height on record", () => {
    for (const b of LAID_OUT_BOARDS) expect(Object.keys(heightsOf(b)).length).toBeGreaterThan(0)
    expect(STACK_PART_HEIGHTS["Connector_PinSocket_2.54mm:PinSocket_2x20_P2.54mm_Vertical"]).toMatchObject({ above: 11.05, below: 10.59 })
  })

  test("the over-limit parts, by footprint: the KEMET C326 on the 5 mm disc, the vertical TO-220 and the 12.5 mm disc", () => {
    expect(heightLimit()).toBe(13.6)
    const over = LAID_OUT_BOARDS.flatMap((b) => heightCensus(b).filter((l) => l.over).map((l) => `${b} ${l.ref} ${l.face} ${l.height} ${l.footprint}`))
    const byFootprint = new Map<string, string[]>()
    for (const line of over) {
      const [board, ref, face, , footprint] = line.split(" ")
      expect(face).toBe("back")
      const list = byFootprint.get(footprint ?? "") ?? []
      list.push(`${board}:${ref}`)
      byFootprint.set(footprint ?? "", list)
    }
    expect(Object.fromEntries(byFootprint)).toEqual({
      "Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm": ["audio_in:C12", "audio_in:C17"],
      "Package_TO_SOT_THT:TO-220-3_Vertical": ["power:U2"],
      "Capacitor_THT:C_Disc_D12.5mm_W5.0mm_P7.50mm": ["io:C87"],
    })
  })

  test("each part on the 5 mm disc footprint is measured by its own MPN, and an unknown MPN is refused", () => {
    expect(heightCensus("io").find((l) => l.ref === "C81" && l.face === "back")?.height).toBe(5.6)
    expect(heightCensus("audio_in").find((l) => l.ref === "C12" && l.face === "back")?.height).toBe(15.49)
    expect(() => partAbove("Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm", "NOT-A-PART", { above: 1, below: 1, source: "x" })).toThrow(/MPN_HEIGHTS/)
  })

  test("the Seed board is at the back, so its seated Seed (15.454) meets no limit; no lead is over the trim", () => {
    expect(REARMOST).toBe("seed")
    expect(SEATED_SEED_TOP.value).toBe(15.454)
    const seed = heightCensus("seed").find((l) => l.ref === "Seed")
    expect(seed).toMatchObject({ limit: undefined, over: false })
    for (const b of LAID_OUT_BOARDS) expect(heightCensus(b).filter((l) => l.face === "front" && l.over)).toEqual([])
  })
})
