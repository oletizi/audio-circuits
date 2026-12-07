/**
 * The check that no relay, LED, MIDI OUT or pull-up current is drawn from Seed pin 38 (h7 Seed prototype plan, Task 9).
 * Pin 38 is the Seed's 3V3_D output, which has no published current rating (contract seedExceptions S-2), so this board
 * puts every such load on the R-78E's 3.3 V rail instead (CR-SEED-3V3-RAILS, CR-SEED-PULL-UPS, CR-SEED-MIDI).
 *
 * `pin38Findings` does two things over a composed board network:
 * - a sweep: any component pin on pin 38's net other than the Seed socket's own pad is a finding, whatever it is;
 * - a trace: each load of the kinds the plan names is followed to the net that feeds it, through the 0 ohm branch links
 *   (`supplyRoot`), and a load whose supply is pin 38's net is a finding. The traced loads are returned with their
 *   roots, so a test can also say where each one is fed from.
 *
 * The roles are recognised by part, not by id: an LED is a `diode` with the WP7113ID's part number; a relay coil is
 * pin 1 of a G6K-2P-Y; the MIDI OUT loop is the LP0701's source, and its gate pull-up any resistor from its gate; a
 * switch pull-up is a resistor from a push-button's net to a net that is neither GND nor a contract signal (so the
 * series resistor to the contract pin and the button's resistor to GND are not pull-ups); the MIDI TX pull-up is
 * a resistor from the SN74HC125's input (pin 1) to a net that is neither GND nor a contract signal (so the series
 * R_TXS from MIDI_UART_TX is not one), the MIDI RX pull-up a resistor from MIDI_UART_RX; the MIDI logic supplies are the SN74HC125's pin 14 and
 * the H11L1M's pin 6.
 */
import type { Component, Network } from "../../lib/model/index.ts"
import { loadContract } from "../h7-platform/contract.ts"
import { OFF_BOARD, requireWiredPart } from "./off-board.ts"
import { LED_KEPT, MIDI_IN_OPTO, MIDI_OUT_BUFFER, PFET_LOGIC, RELAY_DPDT, SEED_SOCKET } from "./parts.ts"
import { isTestPad } from "./test-points.ts"

function pin38(): string {
  const p = loadContract().pins.find((x) => x.pin === 38)
  if (p === undefined || p.signal === null) {
    throw new Error("module-interface.json gives contract pin 38 no signal; pin38.ts cannot name the net it guards")
  }
  return p.signal
}

/** Seed pin 38's net, read from the contract. */
export const PIN38_NET = pin38()

const CONTRACT_SIGNALS: ReadonlySet<string> = new Set(
  loadContract().pins.flatMap((p) => (p.signal === null ? [] : [p.signal])),
)

export interface TracedLoad {
  readonly role: string
  readonly component: string
  readonly net: string
  readonly root: string
}

export interface Pin38Report {
  readonly findings: readonly string[]
  readonly traced: readonly TracedLoad[]
}

function pinsOf(c: Component): ReadonlyArray<readonly [string, string]> {
  const out: Array<readonly [string, string]> = []
  for (const [pin, conn] of Object.entries(c.pins)) if (conn.kind === "net") out.push([pin, conn.net])
  for (const u of c.units) for (const [pin, conn] of Object.entries(u.pins)) if (conn.kind === "net") out.push([pin, conn.net])
  return out
}

function netOf(c: Component, pin: string): string | undefined {
  return pinsOf(c).find(([p]) => p === pin)?.[1]
}

function ohms(c: Component): number | undefined {
  const p = c.parameters
  return "ohms" in p && typeof p.ohms === "number" ? p.ohms : undefined
}

/** The resistor's two nets, or undefined for anything else. */
function ends(c: Component): readonly [string, string] | undefined {
  if (c.kind !== "resistor") return undefined
  const a = netOf(c, "a")
  const b = netOf(c, "b")
  return a === undefined || b === undefined ? undefined : [a, b]
}

/**
 * The net that feeds `net`, following 0 ohm resistors (the branch links of CR-SEED-3V3-RAILS) to the net none of them
 * leads further from. A 0 ohm link joins two names of one supply, so the root is the name with no link toward a source:
 * here the R-78E's output, 3V3_PROTO, which the links fan out from.
 */
export function supplyRoot(network: Network, net: string): string {
  const links = network.components.flatMap((c) => {
    const e = ends(c)
    return e !== undefined && ohms(c) === 0 ? [e] : []
  })
  let current = net
  const seen = new Set<string>([current])
  for (;;) {
    const next = links.find(([a, b]) => b === current && !seen.has(a))
    if (next === undefined) return current
    current = next[0]
    seen.add(current)
  }
}

function isSocket(c: Component): boolean {
  return c.part?.mpn === SEED_SOCKET.mpn
}

/** A momentary push button (`pushButton`: positions released and pressed). */
function isPushButton(c: Component): boolean {
  const p = c.parameters
  return c.kind === "switch" && "positions" in p && Array.isArray(p.positions) && p.positions.includes("pressed")
}

export function pin38Findings(network: Network): Pin38Report {
  const findings: string[] = []
  for (const c of network.components) {
    if (isSocket(c)) continue
    // A test pad (CR-BENCH-TEST-POINTS) is a bare pad that draws no current: pin 38 is probed, not loaded.
    if (isTestPad(c)) continue
    for (const [pin, net] of pinsOf(c)) if (net === PIN38_NET) findings.push(`${c.id}.${pin} is on ${PIN38_NET}, Seed pin 38 (contract S-2)`)
  }

  const traced: TracedLoad[] = []
  const trace = (role: string, c: Component, net: string): void => {
    const root = supplyRoot(network, net)
    traced.push({ role, component: c.id, net, root })
    if (root === PIN38_NET) findings.push(`${role} ${c.id} is fed from ${PIN38_NET}, Seed pin 38 (contract S-2)`)
  }
  const resistorsOn = (net: string): Array<{ readonly c: Component; readonly far: string }> =>
    network.components.flatMap((c) => {
      const e = ends(c)
      if (e === undefined) return []
      if (e[0] === net) return [{ c, far: e[1] }]
      if (e[1] === net) return [{ c, far: e[0] }]
      return []
    })

  // On the bench the buttons and footswitches are wired to junctions (bench plan Task 3): a pull-up is found by the button
  // on its net, so a network holding a button's junction without its wired part is refused rather than traced as having
  // no pull-up there. Run this on the rig (`./rig.ts`), with the buttons fitted, for the pull-ups to be traced.
  for (const item of OFF_BOARD) {
    const hasButton = Object.values(item.fits).some((f) => isPushButton(f.component))
    if (hasButton && network.components.some((c) => c.id === item.junction)) requireWiredPart(network, item.junction, "pin38Findings")
  }
  const switchNets = new Set<string>()
  for (const c of network.components) if (isPushButton(c)) {
    for (const [, net] of pinsOf(c)) if (net !== "GND") switchNets.add(net)
  }

  for (const c of network.components) {
    const mpn = c.part?.mpn
    if (c.kind === "diode" && mpn === LED_KEPT.mpn) {
      const anode = netOf(c, "anode")
      const feed = anode === undefined ? [] : resistorsOn(anode)
      if (anode === undefined || feed.length !== 1) {
        findings.push(`LED ${c.id}: its anode has ${feed.length} resistors; the check expects one series resistor to its supply`)
      } else {
        const only = feed[0]
        if (only !== undefined) trace("LED anode", c, only.far)
      }
    }
    if (mpn === RELAY_DPDT.mpn) {
      const coil = netOf(c, "1")
      if (coil !== undefined) trace("relay coil", c, coil)
    }
    if (mpn === PFET_LOGIC.mpn) {
      const source = netOf(c, "1")
      const gate = netOf(c, "2")
      if (source !== undefined) trace("MIDI OUT loop", c, source)
      if (gate !== undefined) for (const r of resistorsOn(gate)) trace("MIDI OUT gate pull-up", r.c, r.far)
    }
    if (mpn === MIDI_OUT_BUFFER.mpn) {
      const vcc = netOf(c, "14")
      if (vcc !== undefined) trace("MIDI logic supply", c, vcc)
      const input = netOf(c, "1")
      if (input !== undefined) {
        for (const r of resistorsOn(input)) {
          if (r.far === "GND" || (CONTRACT_SIGNALS.has(r.far) && r.far !== PIN38_NET)) continue
          trace("MIDI TX pull-up", r.c, r.far)
        }
      }
    }
    if (mpn === MIDI_IN_OPTO.mpn) {
      const vcc = netOf(c, "6")
      if (vcc !== undefined) trace("MIDI logic supply", c, vcc)
    }
  }
  for (const net of switchNets) {
    for (const r of resistorsOn(net)) {
      if (r.far === "GND" || (CONTRACT_SIGNALS.has(r.far) && r.far !== PIN38_NET) || switchNets.has(r.far)) continue
      trace("switch pull-up", r.c, r.far)
    }
  }
  for (const r of resistorsOn("MIDI_UART_RX")) if (r.far !== "GND") trace("MIDI RX pull-up", r.c, r.far)
  return { findings, traced }
}
