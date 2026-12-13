// Device-current vectors for runTransient: the `.save` line that asks ngspice for them, and the
// checks that must run before the engine sees it.
//
// The engine (eecircuit-engine 1.5.8) does not report a saved vector it cannot produce: given
// `.save all @q9[ic]` for a device not in the deck, or `@q1[foo]` for a quantity a BJT does not
// have, it prints "vector ... is not available", fails to write its output, and runSim never
// resolves. So every requested current is checked here against the deck's element lines and a
// table of the quantities this module asks for, and refused, naming it, before the run.

const CURRENT_VECTOR = /^@(?<device>[a-z0-9_]+)\[(?<quantity>[a-z0-9_]+)\]$/i

// The device-current quantities accepted, by SPICE element letter (ngspice's instance
// parameters: a resistor's or capacitor's current, a diode's current, a BJT's or JFET's
// terminal currents).
const QUANTITIES: Readonly<Record<string, readonly string[]>> = {
  r: ["i"],
  c: ["i"],
  d: ["id"],
  q: ["ic", "ib", "ie", "is"],
  j: ["id", "ig", "is"],
}

function elementNames(lines: readonly string[]): ReadonlySet<string> {
  const names = new Set<string>()
  for (const l of lines) {
    const first = l.trim().split(/\s+/)[0]
    if (first === undefined || first === "" || /^[.*+]/.test(first)) continue
    names.add(first.toLowerCase())
  }
  return names
}

/** `netlist` with a `.save all <currents>` line before its one `.tran` line (`all` keeps every
 * default vector saved). Refuses a name not of the form `@device[quantity]`, a device with no
 * element line in the deck, a quantity outside QUANTITIES for the device's letter, a deck
 * that already has a `.save` line (its own selection would be silently changed), and a deck
 * without exactly one `.tran` line. */
export function withSavedCurrents(netlist: string, currents: readonly string[]): string {
  const lines = netlist.split("\n")
  const elements = elementNames(lines)
  for (const c of currents) {
    const groups = CURRENT_VECTOR.exec(c)?.groups
    const device = groups?.device?.toLowerCase()
    const quantity = groups?.quantity?.toLowerCase()
    if (device === undefined || quantity === undefined) {
      throw new Error(`Device-current name ${c} is not of the form @device[quantity]`)
    }
    if (!elements.has(device)) throw new Error(`Device current ${c}: the deck has no element ${device}`)
    const allowed = QUANTITIES[device.charAt(0)]
    if (allowed === undefined || !allowed.includes(quantity)) {
      throw new Error(`Device current ${c}: quantity ${quantity} is not one of ${allowed?.join(", ") ?? "none"} ` +
        `for a ${device.charAt(0)} element`)
    }
  }
  if (lines.some((l) => /^\.save\b/i.test(l.trim()))) {
    throw new Error("Deck already has a .save line; runTransient will not merge device currents into it")
  }
  const tran = lines.flatMap((l, i) => (/^\.tran\b/i.test(l.trim()) ? [i] : []))
  const [i] = tran
  if (tran.length !== 1 || i === undefined) throw new Error(`Expected one .tran line, found ${tran.length}`)
  return [...lines.slice(0, i), `.save all ${currents.join(" ")}`, ...lines.slice(i)].join("\n")
}
