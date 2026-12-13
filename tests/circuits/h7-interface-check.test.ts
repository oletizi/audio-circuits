import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { loadContract, parseContract, socketPadFor } from "../../circuits/h7-platform/contract.ts"
import { checkInterface, PROTOTYPE_RESERVED_NETS } from "../../circuits/h7-platform/interface-check.ts"
import type { BoardKind } from "../../circuits/h7-platform/interface-check.ts"
import { NC, net } from "../../lib/model/index.ts"
import type { Component, Connection, Network } from "../../lib/model/index.ts"

const SOCKETS = { J_MOD_A: "j_mod_a", J_MOD_B: "j_mod_b" }
type Overrides = Readonly<Record<number, Connection | "absent">>

/** Test fixture only: a board whose socket pads follow the contract for `board`, with per-pin overrides. */
function fixture(board: BoardKind, overrides: Overrides = {}, extra: readonly Component[] = []): Network {
  const pads: Record<"J_MOD_A" | "J_MOD_B", Record<string, Connection>> = { J_MOD_A: {}, J_MOD_B: {} }
  const breakouts: Record<string, Connection> = {}
  for (const cp of loadContract().pins) {
    const { part, pad } = socketPadFor(cp.pin)
    const override = overrides[cp.pin]
    if (override === "absent") continue
    let connection: Connection
    if (override !== undefined) connection = override
    else if (cp.signal !== null) connection = net(cp.signal)
    else if (board === "prototype") connection = net(PROTOTYPE_RESERVED_NETS[cp.pin] ?? `UNEXPECTED_${cp.pin}`)
    else if (board === "carrier") {
      connection = net(`RESERVED_${cp.pin}`)
      breakouts[`r${cp.pin}`] = connection
    } else connection = NC
    pads[part][String(pad)] = connection
  }
  const socket = (id: string, pins: Record<string, Connection>): Component =>
    ({ id, kind: "connector", parameters: {}, pins: {}, units: [{ name: "MAIN", pins }] })
  return {
    blocks: [],
    components: [
      socket(SOCKETS.J_MOD_A, pads.J_MOD_A), socket(SOCKETS.J_MOD_B, pads.J_MOD_B),
      socket("breakout", breakouts), ...extra,
    ],
    ports: {},
  }
}

test("a board whose socket nets equal the contract passes", () => {
  for (const board of ["carrier", "module", "pedal"] as const) {
    expect(checkInterface(fixture(board), board, SOCKETS).mismatches).toEqual([])
  }
})

test("a signal net misnamed on one pad is reported", () => {
  const { mismatches } = checkInterface(fixture("module", { 8: net("RELAY") }), "module", SOCKETS)
  expect(mismatches).toHaveLength(1)
  expect(mismatches[0]).toContain("pin 8")
  expect(mismatches[0]).toContain("J_MOD_A pad 8")
  expect(mismatches[0]).toContain("RELAY_EN")
  expect(mismatches[0]).toContain('"RELAY"')
})

test("contract pin 21 on J_MOD_A pad 1 is reported", () => {
  // Pin 21 (VREF_A) belongs on J_MOD_B pad 1; here it is placed on J_MOD_A pad 1 instead.
  const board = fixture("module", { 1: net("VREF_A"), 21: "absent" })
  const { mismatches } = checkInterface(board, "module", SOCKETS)
  expect(mismatches.some((m) => m.includes("pin 1 ") && m.includes("J_MOD_A pad 1"))).toBe(true)
  expect(mismatches.some((m) => m.includes("pin 21") && m.includes("J_MOD_B pad 1"))).toBe(true)
})

test("a reserved pin connected on the pedal is reported", () => {
  const { mismatches } = checkInterface(fixture("pedal", { 16: net("AUDIO_L") }), "pedal", SOCKETS)
  expect(mismatches).toHaveLength(1)
  expect(mismatches[0]).toContain("pin 16")
  expect(mismatches[0]).toContain("nc")
})

test("a reserved pad the socket does not list is a mismatch, not nc", () => {
  const { mismatches } = checkInterface(fixture("module", { 16: "absent" }), "module", SOCKETS)
  expect(mismatches).toHaveLength(1)
  expect(mismatches[0]).toContain("J_MOD_A pad 16")
  expect(mismatches[0]).toContain("missing")
})

test("a pad 21 on J_MOD_A is reported", () => {
  const board = fixture("module")
  const withStray: Network = {
    ...board,
    components: board.components.map((c) => c.id === SOCKETS.J_MOD_A
      ? { ...c, units: [{ name: "MAIN", pins: { ...c.units[0]?.pins, "21": net("VREF_A") } }] } : c),
  }
  const { mismatches } = checkInterface(withStray, "module", SOCKETS)
  expect(mismatches).toHaveLength(1)
  expect(mismatches[0]).toContain('J_MOD_A pad "21"')
})

test("a carrier reserved pin with one breakout terminal passes", () => {
  expect(checkInterface(fixture("carrier"), "carrier", SOCKETS).mismatches).toEqual([])
})

test("a carrier reserved pin reaching a second part is reported", () => {
  const second: Component = {
    id: "intruder", kind: "connector", parameters: {}, pins: {},
    units: [{ name: "MAIN", pins: { "1": net("RESERVED_16") } }],
  }
  const { mismatches } = checkInterface(fixture("carrier", {}, [second]), "carrier", SOCKETS)
  expect(mismatches).toHaveLength(1)
  expect(mismatches[0]).toContain("pin 16")
  expect(mismatches[0]).toContain("exactly 2 members")
})

test("a carrier reserved pin left nc is reported", () => {
  const { mismatches } = checkInterface(fixture("carrier", { 16: NC }), "carrier", SOCKETS)
  expect(mismatches).toHaveLength(1)
  expect(mismatches[0]).toContain("RESERVED_16")
})

test("protectionUnchecked lists exactly the contract's failsafe pins", () => {
  const raw: unknown = JSON.parse(readFileSync(join(import.meta.dir, "../../circuits/h7-platform/module-interface.json"), "utf8"))
  const expected: number[] = []
  if (typeof raw === "object" && raw !== null && "pins" in raw && Array.isArray(raw.pins)) {
    for (const p of raw.pins) {
      if (typeof p === "object" && p !== null && "pin" in p && "failsafeRequired" in p &&
        typeof p.pin === "number" && p.failsafeRequired === true) expected.push(p.pin)
    }
  }
  expect(expected.length).toBeGreaterThan(0)
  expect(checkInterface(fixture("module"), "module", SOCKETS).protectionUnchecked).toEqual(expected)
})

test("the loader refuses a 39-pin contract", () => {
  const full = loadContract()
  expect(full.pins).toHaveLength(40)
  expect(() => parseContract({ status: "draft", pins: full.pins.slice(1) })).toThrow(/exactly 40 pins/)
})

test("the loader refuses a repeated pin number", () => {
  const pins = loadContract().pins.map((p) => (p.pin === 40 ? { ...p, pin: 39 } : p))
  expect(() => parseContract({ status: "draft", pins })).toThrow(/repeated/)
})

test("moduleMcuPin is kept, a string or null", () => {
  const pins = loadContract().pins
  expect(pins.find((p) => p.pin === 1)?.moduleMcuPin).toBe("PB12")
  expect(pins.find((p) => p.pin === 22)?.moduleMcuPin).toBe("PC0")
  expect(pins.filter((p) => p.moduleMcuPin === null)).toHaveLength(9)
})

test("a pin without moduleMcuPin refuses", () => {
  const raw: unknown = JSON.parse(readFileSync(join(import.meta.dir, "../../circuits/h7-platform/module-interface.json"), "utf8"))
  if (typeof raw !== "object" || raw === null || !("pins" in raw) || !Array.isArray(raw.pins)) {
    throw new Error("module-interface.json has no pins array; the refusal tests below edit a copy of it")
  }
  const pins: readonly unknown[] = raw.pins
  const isPin3 = (p: unknown): p is object => typeof p === "object" && p !== null && "pin" in p && p.pin === 3
  const withPin3 = (edit: (p: object) => object): unknown => ({ ...raw, pins: pins.map((p) => (isPin3(p) ? edit(p) : p)) })
  const missing = withPin3((p) => Object.fromEntries(Object.entries(p).filter(([k]) => k !== "moduleMcuPin")))
  expect(() => parseContract(missing)).toThrow(/pin 3.*moduleMcuPin/)
  expect(() => parseContract(withPin3((p) => ({ ...p, moduleMcuPin: 7 })))).toThrow(/pin 3.*moduleMcuPin/)
  expect(() => parseContract(withPin3((p) => ({ ...p, moduleMcuPin: "" })))).toThrow(/pin 3.*moduleMcuPin/)
})

test("a prototype with pins 16-19 on the named Seed-audio nets passes", () => {
  expect(PROTOTYPE_RESERVED_NETS).toEqual({
    16: "SEED_AUDIO_IN_L", 17: "SEED_AUDIO_IN_R", 18: "SEED_AUDIO_OUT_L", 19: "SEED_AUDIO_OUT_R",
  })
  expect(checkInterface(fixture("prototype"), "prototype", SOCKETS).mismatches).toEqual([])
})

test("a prototype reserved pin on another net is reported, naming the expected net", () => {
  const { mismatches } = checkInterface(fixture("prototype", { 16: net("AUDIO_L") }), "prototype", SOCKETS)
  expect(mismatches).toHaveLength(1)
  expect(mismatches[0]).toContain("pin 16")
  expect(mismatches[0]).toContain("SEED_AUDIO_IN_L")
  expect(mismatches[0]).toContain('"AUDIO_L"')
})

test("a prototype reserved pin left nc is reported", () => {
  const { mismatches } = checkInterface(fixture("prototype", { 19: NC }), "prototype", SOCKETS)
  expect(mismatches).toHaveLength(1)
  expect(mismatches[0]).toContain("SEED_AUDIO_OUT_R")
})

test("a prototype's signal pins are checked as on the pedal", () => {
  const { mismatches } = checkInterface(fixture("prototype", { 8: net("RELAY") }), "prototype", SOCKETS)
  expect(mismatches).toHaveLength(1)
  expect(mismatches[0]).toContain("RELAY_EN")
})

test("socketPads: prototype puts pins 16-19 on the Seed-audio nets; module and pedal keep them nc", async () => {
  const { socketPads } = await import("../../circuits/h7-platform/socket-pads.ts")
  const proto = socketPads("prototype")
  expect(proto.J_MOD_A["16"]).toEqual(net("SEED_AUDIO_IN_L"))
  expect(proto.J_MOD_A["19"]).toEqual(net("SEED_AUDIO_OUT_R"))
  expect(proto.nets).toContain("SEED_AUDIO_IN_R")
  for (const board of ["module", "pedal"] as const) {
    const pads = socketPads(board)
    expect(pads.J_MOD_A["16"]).toEqual(NC)
    expect(pads.nets).not.toContain("SEED_AUDIO_IN_L")
  }
})
