/**
 * Test pads on the bench board (plan Task 4; CR-BENCH-TEST-POINTS in docs/h7-seed-bench/decisions.md).
 *
 * - A pad on every supply net the model has. The list is DERIVED, by `supplyNets`, never typed: a supply net is a non-GND net
 *   on an op-amp package's `v+` or `v-`, a regulator's input or output pin (`./regulator-pins.ts`, each pin from its data
 *   sheet), a Seed socket pad the contract marks as power, or either end of a 0 ohm rail link.
 * - A pad on each audio stage's output: the twelve op-amp unit outputs of `TEST_POINT_STAGES`.
 * - `GROUND_LOOPS` loops on GND for a scope probe's clip.
 *
 * Each pad sits in the block that owns its net (`ownerBlock`): a net private to a block is that block's; otherwise the block of
 * the regulator that drives it, else of the 0 ohm link it ends, else the first block in page order that touches it. The pads are
 * added to the composed board by `withTestPoints`, as the components of that block (its id prefix and its `blocks` record), so
 * a page draws them with the block. The pads are bench-only: `TEST_POINT_IDS` joins the equivalence check's `benchOnly`.
 */
import type { Component, Connection, Network, PartSpec } from "../../lib/model/index.ts"
import { loadContract, socketPadFor } from "../h7-platform/contract.ts"
import { SEED_SOCKETS } from "./blocks/seed.ts"
import { GROUND_LOOP, TEST_PAD } from "./parts.ts"
import { REGULATOR_PINS } from "./regulator-pins.ts"

const GND = "GND"

/** The number of ground loops. */
export const GROUND_LOOPS = 4

/**
 * The op-amp unit outputs probed: each dual's component id on the board, and its unit. Twelve are audio stage outputs; the
 * thirteenth is the VMID reference buffer, which carries its `reason`.
 */
export const TEST_POINT_STAGES: readonly { readonly component: string; readonly unit: "A" | "B"; readonly reason?: string }[] = [
  {
    component: "power_u_vmid", unit: "A",
    reason: "the VMID reference buffer's output, VMID_PROTO; a bias rail driven by an op-amp, so the supply rule does not derive it",
  },
  { component: "audio_in_u_in", unit: "A" }, { component: "audio_in_u_in", unit: "B" },
  { component: "audio_in_u_lvl", unit: "A" }, { component: "audio_in_u_lvl", unit: "B" },
  { component: "audio_out_u_olvl", unit: "A" }, { component: "audio_out_u_olvl", unit: "B" },
  { component: "audio_out_u_ocom", unit: "A" }, { component: "audio_out_u_ocom", unit: "B" },
  { component: "adc_drv_u_adc", unit: "A" }, { component: "adc_drv_u_adc", unit: "B" },
  { component: "diff_u_out", unit: "A" }, { component: "diff_u_out", unit: "B" },
]

const netOf = (c: Connection | undefined): string | undefined => (c !== undefined && c.kind === "net" ? c.net : undefined)

/** Every net a component touches, package pins and units' alike. */
function componentNets(c: Component): string[] {
  const all = [...Object.values(c.pins), ...c.units.flatMap((u) => Object.values(u.pins))]
  return all.flatMap((conn) => netOf(conn) ?? [])
}

/** The net on one pin of a component, whether it is a package pin or a unit's. */
function pinNet(c: Component, pin: string): string | undefined {
  const own = netOf(c.pins[pin])
  if (own !== undefined) return own
  for (const u of c.units) {
    const n = netOf(u.pins[pin])
    if (n !== undefined) return n
  }
  return undefined
}

function seedSocket(network: Network, id: string): Component {
  const found = network.components.find((c) => c.id === id)
  if (found === undefined) {
    throw new Error(`test-points: the Seed socket "${id}" is not in the network; supplyNets reads the contract's power pins off the sockets (blocks/seed.ts SEED_SOCKETS)`)
  }
  return found
}

/** The nets on a Seed socket pad the contract marks as power. */
function contractPowerNets(network: Network): string[] {
  const nets: string[] = []
  for (const cp of loadContract().pins) {
    if (cp.category !== "power") continue
    const { part, pad } = socketPadFor(cp.pin)
    const socket = seedSocket(network, `seed_${part === "J_MOD_A" ? SEED_SOCKETS.a : SEED_SOCKETS.b}`)
    const net = pinNet(socket, String(pad))
    if (net === undefined) throw new Error(`test-points: contract pin ${cp.pin} (${cp.signal ?? "no signal"}) is marked power but its socket pad ${pad} is on no net`)
    nets.push(net)
  }
  return nets
}

/** The regulator pins `REGULATOR_PINS` lists for a component, as [role, net]. */
function regulatorPins(c: Component): readonly { readonly role: "input" | "output"; readonly net: string }[] {
  const mpn = c.part?.mpn
  const entry = mpn === undefined ? undefined : REGULATOR_PINS[mpn]
  if (entry === undefined) return []
  const wanted: { role: "input" | "output"; pin: string }[] = [
    ...entry.inputs.map((pin): { role: "input" | "output"; pin: string } => ({ role: "input", pin })),
    { role: "output", pin: entry.output },
  ]
  return wanted.map(({ role, pin }) => {
    const net = pinNet(c, pin)
    if (net === undefined) throw new Error(`test-points: ${c.id} (${mpn}) has no net on pin ${pin}, which REGULATOR_PINS (${entry.source}) names as its ${role}`)
    return { role, net }
  })
}

const isZeroOhmLink = (c: Component): boolean => c.kind === "resistor" && "ohms" in c.parameters && c.parameters.ohms === 0

/** A supply net is a non-GND net on an op-amp package's v+ or v-, a regulator's input or output, a power contract pad, or a 0 ohm link. */
export function supplyNets(network: Network): ReadonlySet<string> {
  const nets: string[] = []
  for (const c of network.components) {
    if (c.kind === "opamp") {
      for (const pin of ["v+", "v-"]) {
        const net = netOf(c.pins[pin])
        if (net === undefined) {
          throw new Error(`test-points: op-amp ${c.id} has no net on its package pin "${pin}", so its supply rail cannot be found; wire the pin (an unwired supply is not skipped, because a skipped rail is a rail with no pad)`)
        }
        nets.push(net)
      }
    }
    nets.push(...regulatorPins(c).map((p) => p.net))
    if (isZeroOhmLink(c)) nets.push(...componentNets(c))
  }
  nets.push(...contractPowerNets(network))
  return new Set(nets.filter((n) => n !== GND))
}

/** Whether a component is a test pad or a ground loop: a one-pin connector on one of the two test-point footprints. */
export function isTestPad(c: Component): boolean {
  const footprint = c.part?.footprint
  return c.kind === "connector" && (footprint === TEST_PAD.footprint || footprint === GROUND_LOOP.footprint)
}

/** One test pad, ready to join the board. */
export interface TestPad {
  /** The component id on the board: its block's prefix, then `tp_...`. */
  readonly id: string
  readonly block: string
  readonly net: string
  readonly value: string
  readonly part: PartSpec
}

function blockOf(network: Network): ReadonlyMap<string, string> {
  const owner = new Map<string, string>()
  for (const b of network.blocks) for (const id of b.componentIds) owner.set(id, b.prefix)
  return owner
}

/** The block that owns a net; see the module comment. */
function ownerBlock(network: Network, net: string): string {
  const owner = blockOf(network)
  const prefixes = network.blocks.map((b) => b.prefix).sort((a, b) => b.length - a.length)
  const priv = prefixes.find((p) => net.startsWith(`${p}_`))
  if (priv !== undefined) return priv
  const driver = network.components.find((c) => regulatorPins(c).some((p) => p.role === "output" && p.net === net))
  const link = network.components.find((c) => isZeroOhmLink(c) && componentNets(c).includes(net))
  const first = network.components.find((c) => componentNets(c).includes(net))
  const chosen = driver ?? link ?? first
  const block = chosen === undefined ? undefined : owner.get(chosen.id)
  if (block === undefined) throw new Error(`test-points: net "${net}" is on no component that belongs to a block, so no block owns its test pad`)
  return block
}

/** A net's name inside its owning block: the prefix an `include()` added is taken off. */
function localName(block: string, net: string): string {
  return net.startsWith(`${block}_`) ? net.slice(block.length + 1) : net
}

function stageNet(network: Network, component: string, unit: string): string {
  const c = network.components.find((x) => x.id === component)
  if (c === undefined) throw new Error(`test-points: stage component "${component}" is not on the board; fix TEST_POINT_STAGES`)
  if (c.kind !== "opamp") throw new Error(`test-points: stage component "${component}" is a ${c.kind}, not an op-amp; a stage output is an op-amp unit's out`)
  const net = netOf(c.units.find((x) => x.name === unit)?.pins.out)
  if (net === undefined) throw new Error(`test-points: ${component} unit ${unit} has no net on its out pin, so there is no stage output to probe`)
  return net
}

/** The block the ground loops sit in: the one that owns the supply entry, where the probe's reference is nearest. */
export const GROUND_LOOP_BLOCK = "power"

/** A block's place in the page order. */
export function blockIndex(network: Network, prefix: string): number {
  const index = network.blocks.findIndex((b) => b.prefix === prefix)
  if (index < 0) throw new Error(`test-points: block "${prefix}" is not among the board's blocks (${network.blocks.map((b) => b.prefix).join(", ")}), so its pads have no place in the page order`)
  return index
}

/** Every pad the board carries, in page order: per block, the rails by name, the stage outputs in table order, then the ground loops. */
export function testPads(network: Network): readonly TestPad[] {
  const pads: TestPad[] = []
  for (const net of [...supplyNets(network)].sort()) {
    const block = ownerBlock(network, net)
    const local = localName(block, net)
    pads.push({ id: `${block}_tp_${local.toLowerCase()}`, block, net, value: local, part: TEST_PAD })
  }
  const blocks = blockOf(network)
  for (const { component, unit } of TEST_POINT_STAGES) {
    const net = stageNet(network, component, unit)
    const block = blocks.get(component)
    if (block === undefined) throw new Error(`test-points: stage component "${component}" belongs to no block`)
    const local = localName(block, component)
    pads.push({ id: `${block}_tp_${local}_${unit.toLowerCase()}`, block, net, value: `${local.toUpperCase()} ${unit}`, part: TEST_PAD })
  }
  if (!network.blocks.some((b) => b.prefix === GROUND_LOOP_BLOCK)) {
    throw new Error(`test-points: the board has no block "${GROUND_LOOP_BLOCK}" to hold the ground loops`)
  }
  for (let i = 1; i <= GROUND_LOOPS; i++) {
    pads.push({ id: `${GROUND_LOOP_BLOCK}_tp_gnd${i}`, block: GROUND_LOOP_BLOCK, net: GND, value: GND, part: GROUND_LOOP })
  }
  return pads
    .map((p, i) => ({ p, i }))
    .sort((x, y) => blockIndex(network, x.p.block) - blockIndex(network, y.p.block) || x.i - y.i)
    .map(({ p }) => p)
}

function asComponent(pad: TestPad): Component {
  return {
    id: pad.id, kind: "connector", parameters: {}, part: { ...pad.part, value: pad.value },
    pins: {}, units: [{ name: "MAIN", pins: { "1": { kind: "net", net: pad.net } } }],
    provenance: { source: "CR-BENCH-TEST-POINTS (bench plan Task 4): a probe point on a rail or a stage output, derived from the model" },
  }
}

/** The ids of the pads `withTestPoints` adds, for the equivalence check's `benchOnly`. */
export function testPointIds(network: Network): readonly string[] {
  return testPads(network).map((p) => p.id)
}

/** The composed board with its test pads added to their owning blocks. Pads are derived from `network`, which must not have them yet. */
export function withTestPoints(network: Network): Network {
  const pads = testPads(network)
  const known = new Set(network.components.map((c) => c.id))
  for (const p of pads) {
    if (known.has(p.id)) throw new Error(`test-points: ${p.id} is already on the board; withTestPoints adds pads once, to a board without them`)
  }
  return {
    ...network,
    components: [...network.components, ...pads.map(asComponent)],
    blocks: network.blocks.map((b) => ({ ...b, componentIds: [...b.componentIds, ...pads.filter((p) => p.block === b.prefix).map((p) => p.id)] })),
  }
}
