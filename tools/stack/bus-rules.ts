/**
 * The rules a board-stack bus pinout follows (plan 1 Task 5; spec "The bus"). Generic: it knows nothing of any circuit.
 * The caller gives the header, the pinout, each net's class, the nets that cross between boards (`crossingNets`) and
 * each supply and ground net's current; it returns one message per breach, naming the pin and the net. An empty list
 * is a compliant pinout.
 *
 * Pin numbering is the header's: odd pins on one row, even pins on the other; pin n sits beside n - 2 and n + 2 in its
 * row and beside its pair across (n + 1 for odd n, n - 1 for even n). Diagonals are not neighbours.
 *
 * The rules:
 * - pins are numbered 1 to 2 x columns, each once; a spare is listed with net null, never left out;
 * - every crossing net is on at least one pin, and every net on a pin is a crossing net;
 * - every net on a pin has a class;
 * - every audio pin has a ground pin beside it, and no switching pin beside it;
 * - every supply net and every ground net is on at least two pins and on at least ceil(amps / amps_per_pin), its
 *   current stated in `railAmps` (a missing current refuses, not defaulted);
 * - USB data pairs sit on neighbouring pins, each with a ground pin beside it. A USB data net is recognised by its name:
 *   one ending in `_DP` or `_DM` (for example `USB_DP`, `io_USB_C_DM`), its partner the same name with the other suffix.
 *   The interface carries no pair list, so the name is the convention; a data net named otherwise is not checked as a
 *   pair, which is why the bus file's test names the pairs it expects this rule to find.
 */
import type { CrossingNet } from "./crossing-nets.ts"

export type BusLineClass = "ground" | "supply" | "audio" | "switching" | "slow"

export interface BusHeader {
  readonly rows: 2
  readonly columns: number
  readonly mpn: string
  readonly amps_per_pin: number
  readonly source: string
}

/** One header pin; `net: null` is a reserved spare. */
export interface BusPin {
  readonly pin: number
  readonly net: string | null
}

export interface BusRuleArgs {
  header: BusHeader
  pins: readonly BusPin[]
  classes: Readonly<Record<string, BusLineClass>>
  crossing: readonly CrossingNet[]
  railAmps: Readonly<Record<string, number>>
}

/** The pins beside pin `n` on a two-row header of `total` pins: n - 2 and n + 2 in its row, and its pair across. */
export function neighbourPins(n: number, total: number): readonly number[] {
  const across = n % 2 === 1 ? n + 1 : n - 1
  return [n - 2, n + 2, across].filter((m) => m >= 1 && m <= total)
}

const USB_DATA = /_D([PM])$/

/** The partner of a USB data net named by the `_DP`/`_DM` convention, or null for any other net. */
export function usbPartner(net: string): string | null {
  const m = USB_DATA.exec(net)
  if (m === null) return null
  return `${net.slice(0, -1)}${m[1] === "P" ? "M" : "P"}`
}

function numberingViolations(header: BusHeader, pins: readonly BusPin[]): string[] {
  const total = header.rows * header.columns
  const out: string[] = []
  const seen = new Map<number, number>()
  for (const p of pins) {
    if (!Number.isInteger(p.pin) || p.pin < 1 || p.pin > total) out.push(`pin ${p.pin} is outside the header's pins 1 to ${total}`)
    seen.set(p.pin, (seen.get(p.pin) ?? 0) + 1)
  }
  for (const [pin, count] of [...seen.entries()].sort((a, b) => a[0] - b[0])) if (count > 1) out.push(`pin ${pin} is numbered twice`)
  for (let pin = 1; pin <= total; pin++) {
    if (!seen.has(pin)) out.push(`pin ${pin} is missing from the pinout; a spare is listed with net null`)
  }
  return out
}

export function busRuleViolations(args: BusRuleArgs): readonly string[] {
  const { header, pins, classes, crossing, railAmps } = args
  const total = header.rows * header.columns
  const out = numberingViolations(header, pins)

  /** Pin number to net; with a pin numbered twice, the first entry stands (the duplicate is already reported). */
  const netAt = new Map<number, string | null>()
  for (const p of pins) if (!netAt.has(p.pin)) netAt.set(p.pin, p.net)
  const pinsOfNet = new Map<string, number[]>()
  for (const [pin, net] of [...netAt.entries()].sort((a, b) => a[0] - b[0])) {
    if (net === null) continue
    pinsOfNet.set(net, [...(pinsOfNet.get(net) ?? []), pin])
  }
  const classAt = (pin: number): BusLineClass | null => {
    const net = netAt.get(pin)
    if (net === undefined || net === null) return null
    return classes[net] ?? null
  }
  const hasGroundBeside = (pin: number) => neighbourPins(pin, total).some((m) => classAt(m) === "ground")

  const crossingSet = new Set(crossing.map((c) => c.net))
  for (const c of crossing) if (!pinsOfNet.has(c.net)) out.push(`crossing net "${c.net}" is not on the bus`)
  for (const [net, netPins] of pinsOfNet) {
    if (!crossingSet.has(net)) out.push(`pin ${netPins[0]} carries "${net}", which crosses no boards`)
    if (classes[net] === undefined) out.push(`pin ${netPins[0]} carries "${net}", which has no class`)
  }

  for (const [net, netPins] of pinsOfNet) {
    if (classes[net] !== "audio") continue
    for (const pin of netPins) {
      if (!hasGroundBeside(pin)) out.push(`audio pin ${pin} ("${net}") has no ground pin beside it`)
      for (const m of neighbourPins(pin, total)) {
        if (classAt(m) === "switching") out.push(`audio pin ${pin} ("${net}") is beside switching pin ${m} ("${netAt.get(m)}")`)
      }
    }
  }

  for (const [net, netPins] of pinsOfNet) {
    const cls = classes[net]
    if (cls !== "supply" && cls !== "ground") continue
    const amps = railAmps[net]
    if (amps === undefined) {
      out.push(
        `${cls} net "${net}" has no current in railAmps: state its current where the bus file reads its rail currents; ` +
          "not defaulted, because a rail sized for a guessed current is sized for nothing",
      )
      continue
    }
    const needed = Math.max(2, Math.ceil(amps / header.amps_per_pin))
    if (netPins.length < needed) {
      const n = netPins.length
      out.push(`${cls} net "${net}" is on ${n} pin${n === 1 ? "" : "s"} (${netPins.join(", ")}); it needs at least ${needed}`)
    }
  }

  for (const [net, netPins] of pinsOfNet) {
    const partner = usbPartner(net)
    if (partner === null) continue
    for (const pin of netPins) if (!hasGroundBeside(pin)) out.push(`USB data pin ${pin} ("${net}") has no ground pin beside it`)
    const partnerPins = pinsOfNet.get(partner)
    if (partnerPins === undefined) {
      out.push(`USB data net "${net}" has no partner "${partner}" on the bus`)
      continue
    }
    if (!net.endsWith("_DP")) continue
    const beside = netPins.some((p) => neighbourPins(p, total).some((m) => partnerPins.includes(m)))
    if (!beside) out.push(`USB pair "${net}" / "${partner}" is not on neighbouring pins`)
  }
  return out
}

/**
 * Messages for each pin of a net in `nets` that is header-adjacent (`neighbourPins`) to an audio pin. A guard beside
 * `busRuleViolations` for nets whose class is not `switching` but whose current is: the caller names them, and the
 * class the pinout is drawn by stays as it was.
 */
export function netsBesideAudio(args: {
  header: BusHeader
  pins: readonly BusPin[]
  classes: Readonly<Record<string, BusLineClass>>
  nets: ReadonlySet<string>
}): readonly string[] {
  const { header, pins, classes, nets } = args
  const total = header.rows * header.columns
  const netAt = new Map<number, string | null>()
  for (const p of pins) if (!netAt.has(p.pin)) netAt.set(p.pin, p.net)
  const out: string[] = []
  for (const p of pins) {
    if (p.net === null || !nets.has(p.net)) continue
    for (const m of neighbourPins(p.pin, total)) {
      const other = netAt.get(m)
      if (other !== undefined && other !== null && classes[other] === "audio") {
        out.push(`pin ${p.pin} ("${p.net}") carries switched current and is beside audio pin ${m} ("${other}")`)
      }
    }
  }
  return out
}
