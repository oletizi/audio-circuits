/**
 * The rules a board-stack bus pinout follows (plan 1 Task 5; spec "The bus"; G360). Generic: it knows nothing of any
 * circuit. The caller gives the header, the pinout, each net's class, the nets that cross between boards
 * (`crossingNets`), each supply and ground net's current and the audio supplies; it returns one message per breach,
 * naming the pin and the net. An empty list is a compliant pinout.
 *
 * The header is one or more parts (`BusHeaderPart`), each a two-row socket of its own. Bus pins are numbered across the
 * parts in order: part 1 holds pins 1 to 2 x its columns, the next part the pins after. Within a part, odd pins are one
 * row and even pins the other; pin n sits beside n - 2 and n + 2 in its row and beside its pair across (n + 1 for odd
 * n, n - 1 for even n). Diagonals are not neighbours, and NEITHER IS THE GAP BETWEEN TWO PARTS: the last column of one
 * part and the first of the next are separate sockets, so no rule may lean on a neighbour across it.
 *
 * The rules:
 * - pins are numbered 1 to the header's pin count, each once; a spare is listed with net null, never left out;
 * - every crossing net is on at least one pin, and every net on a pin is a crossing net;
 * - every net on a pin has a class;
 * - every audio pin has a ground pin beside it, and no switching pin beside it, within its own part;
 * - every supply net and every ground net is on at least two pins and on at least ceil(amps / amps_per_pin), its
 *   current stated in `railAmps` (a missing current refuses, not defaulted);
 * - USB data pairs sit on neighbouring pins, each with a ground pin beside it. A USB data net is recognised by its name:
 *   one ending in `_DP` or `_DM` (for example `USB_DP`, `io_USB_C_DM`), its partner the same name with the other suffix.
 *   The interface carries no pair list, so the name is the convention; a data net named otherwise is not checked as a
 *   pair, which is why the bus file's test names the pairs it expects this rule to find;
 * - (G360, the owner at the split pinout's verdict) every neighbour of a USB data pin is its own partner or a ground
 *   pin: ground, signal, signal, ground, so no other line, a reserved pin included, sits beside either side of a pair;
 *   and no USB data pin is in its part's first or last column, where the part's end would stand in for a ground;
 * - (G360, the owner's option A) every audio-class pin's pair across the row is a ground pin, so each audio signal has
 *   its own ground, and on a ribbon, where conductor k lies beside k - 1 and k + 1, a ground on at least one side;
 * - (G360, option A) no audio input sits beside an audio output along its row (n - 2, n + 2). Which nets are inputs and
 *   which outputs is the caller's `audioDirection`; every audio-class net on the bus must be in it (a net left out
 *   refuses, rather than escaping the check);
 * - (G360) every pin of a part marked `audio` carries an audio-class net, one of `audioSupplies`, or a ground net. A
 *   switching or slow net there refuses, and so does a reserved spare: a spare's future net is unknown, so it cannot be
 *   promised to be audio;
 * - (G360, the owner's "put the switching pins and the audio pins to the end of their respective rows") on a part whose
 *   `facingEnd` is set, the far group sits farther from that end than the near group, counted in columns. On an audio
 *   part the far group is its audio signals (audio class, not in `audioSupplies`) and the near group `audioSupplies`; on
 *   any other part the far group is its switching nets and the `switchedSupplies` (supply nets that carry switched
 *   current), and the near group its slow nets and its other supplies. Ground and reserved pins belong to neither group
 *   and may sit anywhere.
 */
import type { CrossingNet } from "./crossing-nets.ts"

export type BusLineClass = "ground" | "supply" | "audio" | "switching" | "slow"

/** One physical part of the header: a two-row socket of `columns` columns. */
export interface BusHeaderPart {
  readonly columns: number
  /**
   * The end of this part's rows that faces the header's other part: its column 1 or its last column. Null where the
   * part faces no other (a one-part header), and then the ordering rule does not apply to it.
   */
  readonly facingEnd: "first-column" | "last-column" | null
  /** An audio part carries only audio-class nets, the audio supplies, and ground (G360). */
  readonly audio: boolean
}

export interface BusHeader {
  readonly rows: 2
  readonly parts: readonly BusHeaderPart[]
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
  /** The supply nets an audio part may carry besides audio-class nets and ground; empty where no part is audio. */
  audioSupplies: ReadonlySet<string>
  /** Supply nets that carry switched current: the ordering rule puts them with the switching nets. */
  switchedSupplies: ReadonlySet<string>
  /**
   * Each audio-class net's direction: `input` on the way into the processing, `output` on the way out, `bias` for a
   * reference that is neither. The input-beside-output rule reads it.
   */
  audioDirection: Readonly<Record<string, AudioDirection>>
}

export type AudioDirection = "input" | "output" | "bias"

/** Every pin of the header, all parts together. */
export function headerPinCount(header: Pick<BusHeader, "rows" | "parts">): number {
  return header.parts.reduce((s, p) => s + header.rows * p.columns, 0)
}

/**
 * Where bus pin `n` is: its part (1-based, in `parts` order), the part's own pin number, and the part's own column
 * (1-based). Null for a pin outside every part.
 */
export function pinPlace(
  n: number,
  header: Pick<BusHeader, "rows" | "parts">,
): { readonly part: number; readonly pin: number; readonly column: number } | null {
  if (!Number.isInteger(n) || n < 1) return null
  let first = 1
  for (let i = 0; i < header.parts.length; i++) {
    const count = header.rows * header.parts[i].columns
    if (n < first + count) {
      const pin = n - first + 1
      return { part: i + 1, pin, column: Math.ceil(pin / 2) }
    }
    first += count
  }
  return null
}

/**
 * The pins beside pin `n`: n - 2 and n + 2 in its row, and its pair across, each only if it is on the same part. The
 * gap between parts is not adjacency (module comment).
 */
export function neighbourPins(n: number, header: Pick<BusHeader, "rows" | "parts">): readonly number[] {
  const here = pinPlace(n, header)
  if (here === null) return []
  const across = n % 2 === 1 ? n + 1 : n - 1
  return [n - 2, n + 2, across].filter((m) => pinPlace(m, header)?.part === here.part)
}

const USB_DATA = /_D([PM])$/

/** The partner of a USB data net named by the `_DP`/`_DM` convention, or null for any other net. */
export function usbPartner(net: string): string | null {
  const m = USB_DATA.exec(net)
  if (m === null) return null
  return `${net.slice(0, -1)}${m[1] === "P" ? "M" : "P"}`
}

function numberingViolations(header: BusHeader, pins: readonly BusPin[]): string[] {
  const total = headerPinCount(header)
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
  const { header, pins, classes, crossing, railAmps, audioSupplies, switchedSupplies, audioDirection } = args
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
  const hasGroundBeside = (pin: number) => neighbourPins(pin, header).some((m) => classAt(m) === "ground")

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
      for (const m of neighbourPins(pin, header)) {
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
    for (const pin of netPins) {
      if (!hasGroundBeside(pin)) out.push(`USB data pin ${pin} ("${net}") has no ground pin beside it`)
      const at = pinPlace(pin, header)
      if (at !== null && (at.column === 1 || at.column === header.parts[at.part - 1].columns)) {
        out.push(
          `USB data pin ${pin} ("${net}") is in part ${at.part}'s ${at.column === 1 ? "first" : "last"} column, with no pin beyond it; ` +
            "the owner's G360 puts a ground on both sides of each USB pair, and the part's end is not a ground. Give the pair a ground column on that side",
        )
      }
      for (const m of neighbourPins(pin, header)) {
        const other = netAt.get(m)
        if (other === partner || classAt(m) === "ground") continue
        out.push(
          `USB data pin ${pin} ("${net}") is beside pin ${m} (${other === null || other === undefined ? "reserved" : `"${other}"`}), which is ` +
            "neither its partner nor ground; the owner's G360 puts a ground on both sides of each USB pair (ground, signal, signal, ground)",
        )
      }
    }
    const partnerPins = pinsOfNet.get(partner)
    if (partnerPins === undefined) {
      out.push(`USB data net "${net}" has no partner "${partner}" on the bus`)
      continue
    }
    if (!net.endsWith("_DP")) continue
    const beside = netPins.some((p) => neighbourPins(p, header).some((m) => partnerPins.includes(m)))
    if (!beside) out.push(`USB pair "${net}" / "${partner}" is not on neighbouring pins`)
  }
  out.push(...audioPartViolations(header, netAt, classes, audioSupplies))
  out.push(...audioPairingViolations(header, netAt, classes, audioDirection))
  out.push(...orderingViolations(header, netAt, classes, audioSupplies, switchedSupplies))
  return out
}

/** G360: every pin of an audio part carries an audio-class net, an audio supply, or ground. */
function audioPartViolations(
  header: BusHeader,
  netAt: ReadonlyMap<number, string | null>,
  classes: Readonly<Record<string, BusLineClass>>,
  audioSupplies: ReadonlySet<string>,
): string[] {
  const out: string[] = []
  for (const [pin, net] of [...netAt.entries()].sort((a, b) => a[0] - b[0])) {
    const at = pinPlace(pin, header)
    if (at === null || !header.parts[at.part - 1].audio) continue
    const where = `pin ${pin} (part ${at.part} pin ${at.pin}, an audio part)`
    if (net === null) {
      out.push(
        `${where} is a reserved spare; a spare's future net is unknown, so it cannot be promised to be audio, an audio ` +
          "supply or ground (G360). Put reserved spares on a part that is not audio, or give the pin a ground",
      )
      continue
    }
    const cls = classes[net]
    if (cls === "audio" || cls === "ground" || audioSupplies.has(net)) continue
    out.push(
      `${where} carries "${net}" (${cls ?? "no class"}), which is not an audio net, an audio supply or ground; G360 keeps ` +
        "the audio socket to those so that nothing but audio and its references shares it with the audio lines. Move it to a part that is not audio",
    )
  }
  return out
}

/** Which ordering group a net is in on a part, or null for ground, reserved and unclassed pins. */
function orderGroup(
  part: BusHeaderPart,
  net: string | null,
  classes: Readonly<Record<string, BusLineClass>>,
  audioSupplies: ReadonlySet<string>,
  switchedSupplies: ReadonlySet<string>,
): "near" | "far" | null {
  if (net === null) return null
  const cls = classes[net]
  if (part.audio) {
    if (audioSupplies.has(net)) return "near"
    return cls === "audio" ? "far" : null
  }
  if (cls === "switching" || switchedSupplies.has(net)) return "far"
  return cls === "slow" || cls === "supply" ? "near" : null
}

/**
 * G360's ordering: on a part with a `facingEnd`, every far-group pin is more columns from that end than every
 * near-group pin (module comment). One message per far-group pin that is not.
 */
function orderingViolations(
  header: BusHeader,
  netAt: ReadonlyMap<number, string | null>,
  classes: Readonly<Record<string, BusLineClass>>,
  audioSupplies: ReadonlySet<string>,
  switchedSupplies: ReadonlySet<string>,
): string[] {
  const out: string[] = []
  header.parts.forEach((part, i) => {
    if (part.facingEnd === null) return
    const distance = (column: number) => (part.facingEnd === "first-column" ? column - 1 : part.columns - column)
    const near: { pin: number; net: string; d: number }[] = []
    const far: { pin: number; net: string; d: number }[] = []
    for (const [pin, net] of [...netAt.entries()].sort((a, b) => a[0] - b[0])) {
      const at = pinPlace(pin, header)
      if (at === null || at.part !== i + 1 || net === null) continue
      const g = orderGroup(part, net, classes, audioSupplies, switchedSupplies)
      if (g === "near") near.push({ pin, net, d: distance(at.column) })
      if (g === "far") far.push({ pin, net, d: distance(at.column) })
    }
    if (near.length === 0) return
    const farthestNear = near.reduce((a, b) => (b.d > a.d ? b : a))
    const end = part.facingEnd === "first-column" ? "column 1" : `column ${part.columns}`
    const farName = part.audio ? "audio signal" : "switching or switched-current"
    const nearName = part.audio ? "audio supply" : "slow or supply"
    for (const f of far) {
      if (f.d > farthestNear.d) continue
      out.push(
        `${farName} pin ${f.pin} ("${f.net}") on part ${i + 1} is ${f.d} columns from the end facing the other part ` +
          `(${end}), no farther than ${nearName} pin ${farthestNear.pin} ("${farthestNear.net}") at ${farthestNear.d}; the ` +
          `owner's G360 puts the ${farName} pins at the far end of the rows, for the most separation between the parts' signals`,
      )
    }
  })
  return out
}

/**
 * G360 option A: each audio-class pin has a ground pin across the row, and no audio input sits beside an audio output
 * along its row. An audio-class net with no direction refuses, so a new audio net cannot slip past the second check.
 */
function audioPairingViolations(
  header: BusHeader,
  netAt: ReadonlyMap<number, string | null>,
  classes: Readonly<Record<string, BusLineClass>>,
  audioDirection: Readonly<Record<string, AudioDirection>>,
): string[] {
  const out: string[] = []
  const unmapped = new Set<string>()
  for (const [pin, net] of [...netAt.entries()].sort((a, b) => a[0] - b[0])) {
    if (net === null || classes[net] !== "audio") continue
    const across = pin % 2 === 1 ? pin + 1 : pin - 1
    const acrossNet = pinPlace(across, header)?.part === pinPlace(pin, header)?.part ? netAt.get(across) : undefined
    if (acrossNet === undefined || acrossNet === null || classes[acrossNet] !== "ground") {
      out.push(
        `audio pin ${pin} ("${net}") has ${acrossNet === undefined ? "no pin" : acrossNet === null ? "a reserved pin" : `"${acrossNet}"`} across ` +
          `the row at pin ${across}, not ground; the owner's G360 option A gives each audio signal its own ground across the row`,
      )
    }
    const dir = audioDirection[net]
    if (dir === undefined) {
      if (!unmapped.has(net)) {
        out.push(
          `audio net "${net}" has no direction in audioDirection; say whether it is an input, an output or a bias where the bus ` +
            "file states the directions. Not defaulted: a net with no direction would escape the input-beside-output check",
        )
      }
      unmapped.add(net)
      continue
    }
    if (dir !== "input") continue
    for (const m of [pin - 2, pin + 2]) {
      if (pinPlace(m, header)?.part !== pinPlace(pin, header)?.part) continue
      const other = netAt.get(m)
      if (other === undefined || other === null || audioDirection[other] !== "output") continue
      out.push(
        `audio input pin ${pin} ("${net}") is beside audio output pin ${m} ("${other}") along its row; the owner's G360 option ` +
          "A never puts an input beside an output, where coupling would feed an output back into an input",
      )
    }
  }
  return out
}
