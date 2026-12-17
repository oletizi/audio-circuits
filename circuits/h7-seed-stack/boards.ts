/**
 * One circuit network per board of the h7 Seed stack, each with its bus header, and the bus extender (plan 1 Task 6).
 *
 * A board's network is the stack's components that `boardOf` puts on it (`./ownership.ts`), nets as the stack names them,
 * plus its header: two connector components, `bus_<board>_1` and `bus_<board>_2`, one per physical part of the header
 * (`BUS_HEADER_PARTS`, `./bus.ts`), each numbered in its own part's pins through `busPinPlacement`. A header pin sits on its
 * bus net; a reserved pin is NC. A board that does not use a bus net still passes it through, so every bus net is a port of
 * every board (a header pin is that net's only pin there, and the model refuses a floating net that is not a port).
 *
 * Header footprints: KiCad's `Connector_PinSocket_2.54mm` 2x10 (audio) and 2x30 (digital) vertical sockets, the 2-row 2.54 mm
 * through-hole socket of the right column count; the library has no Samtec stackthrough body, so the footprint stands for
 * the pad field (CR-STACK-BUS in docs/h7-seed-stack/decisions.md records the substitution).
 */
import { NC, net, validateNetwork } from "../../lib/model/index.ts"
import type { Component, Connection, Network, PartSpec } from "../../lib/model/index.ts"
import type { ControlFits } from "../h7-seed-bench/manifest.ts"
import { BUS_HEADER, BUS_HEADER_PARTS, BUS_PINS, busPinPlacement } from "./bus.ts"
import { STACK_BOARDS, boardOf } from "./ownership.ts"
import { h7SeedStack } from "./stack.ts"

/**
 * The symbol each header part is drawn with (plan 2 decision 6), in `BUS_HEADER_PARTS` order: KiCad's 2-row generic
 * connector of the part's column count, whose pins on disk are numbered 1.. as the model numbers the part's pins and the
 * socket footprint its pads (held by integration/circuits/h7-seed-stack-drawing.test.ts).
 */
const HEADER_SYMBOLS: readonly string[] = ["Connector_Generic:Conn_02x10_Odd_Even", "Connector_Generic:Conn_02x30_Odd_Even"]

/** Pin n of part `part` is pad n: the socket's pins and pads are numbered alike. */
function headerPart(part: number): PartSpec {
  const spec = BUS_HEADER_PARTS[part - 1]
  const symbol = HEADER_SYMBOLS[part - 1]
  if (symbol === undefined || !symbol.endsWith(`Conn_02x${spec.columns}_Odd_Even`)) {
    throw new Error(`boards.ts: header part ${part} (${spec.columns} columns) has no matching entry in HEADER_SYMBOLS; give it its 2 x ${spec.columns} symbol there`)
  }
  const pads = Object.fromEntries(
    Array.from({ length: BUS_HEADER.rows * spec.columns }, (_, i) => [String(i + 1), String(i + 1)]),
  )
  return { mpn: spec.mpn, footprint: spec.footprint, symbol, pads, electricallyInert: true, pinField: { name: "bus", mating: "stacking" } }
}

/** The ids of `board`'s header components, one per header part, in `BUS_HEADER_PARTS` order. */
export function headerIds(board: string): readonly string[] {
  return BUS_HEADER_PARTS.map((_, i) => `bus_${board}_${i + 1}`)
}

/**
 * The header's connector components, one per part, from `netAt(busPin)`: a net name, or null for a reserved pin (NC). A
 * connector is a single `MAIN` unit, as the model's builder makes one.
 */
function headerComponents(end: string, netAt: (busPin: number) => string | null): Component[] {
  const maps: Record<string, Connection>[] = BUS_HEADER_PARTS.map(() => ({}))
  for (const { pin } of BUS_PINS) {
    const at = busPinPlacement(pin)
    const name = netAt(pin)
    maps[at.part - 1][String(at.pin)] = name === null ? NC : net(name)
  }
  return headerIds(end).map((id, i) => ({
    id, kind: "connector", parameters: {}, pins: {}, units: [{ name: "MAIN", pins: maps[i] }], part: headerPart(i + 1),
  }))
}

const netsOf = (c: Component): string[] =>
  [...Object.values(c.pins), ...c.units.flatMap((u) => Object.values(u.pins))].flatMap((k) => (k.kind === "net" ? [k.net] : []))

/**
 * Nets with one pin in the whole stack: the bench's lab-wire ends whose other pad was a junction, left open without it. A
 * board holding one declares it a port, so the model's floating-net check passes without hiding the net: the open end stays
 * visible as a port on the board that carries it.
 */
export function danglingNets(stack: Network): ReadonlySet<string> {
  const count = new Map<string, number>()
  for (const c of stack.components) for (const n of netsOf(c)) count.set(n, (count.get(n) ?? 0) + 1)
  return new Set([...count].filter(([, k]) => k === 1).map(([n]) => n))
}

/** The stack's components on `board` with their blocks' records cut to them, and the bus header added. */
export function boardNetwork(fits: ControlFits, board: string): Network {
  if (!STACK_BOARDS.some((b) => b === board)) {
    throw new Error(`boardNetwork: "${board}" is not a stack board (${STACK_BOARDS.join(", ")}); see STACK_BOARDS in circuits/h7-seed-stack/ownership.ts`)
  }
  const stack = h7SeedStack(fits)
  const own: readonly Component[] = stack.components.filter((c) => boardOf(c) === board)
  const ids = new Set(own.map((c) => c.id))
  const ports = new Set(BUS_PINS.flatMap((p) => (p.net === null ? [] : [p.net])))
  for (const n of danglingNets(stack)) if (own.some((c) => netsOf(c).includes(n))) ports.add(n)
  const built: Network = {
    components: [...own, ...headerComponents(board, (pin) => BUS_PINS[pin - 1].net)],
    ports: Object.fromEntries([...ports].map((n) => [n, n])),
    blocks: stack.blocks
      .map((k) => ({ ...k, componentIds: k.componentIds.filter((id) => ids.has(id)) }))
      .filter((k) => k.componentIds.length > 0),
  }
  validateNetwork(built)
  return built
}

/**
 * The bus extender: the header at both ends, `bus_a_1`, `bus_a_2`, `bus_b_1`, `bus_b_2`. Each bus position is its own net
 * `bus_pin_<n>` joining that position at end a to the same at end b, a reserved position included (a spare passes through,
 * which is what lifting a board off the stack must not break); nothing joins two positions.
 */
export function busExtender(): Network {
  const built: Network = {
    components: ["a", "b"].flatMap((end) => headerComponents(end, (pin) => `bus_pin_${pin}`)),
    ports: {},
    blocks: [],
  }
  validateNetwork(built)
  return built
}
