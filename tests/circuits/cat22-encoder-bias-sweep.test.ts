import { describe, expect, test } from "bun:test"
import type { SuppliedValues } from "../../circuits/cat22/build.ts"
import { CAT22_DESIGNATORS } from "../../circuits/cat22/build.ts"
import { cat22Card } from "../../circuits/cat22/index.ts"
import { modelFileFet } from "../../circuits/cat22/fit/fet-candidate.ts"
import type { SuppliedDesignator } from "../../circuits/cat22/sheet/exclusions.ts"
import { parseValue } from "../../lib/model/units.ts"
import type { Component, Network } from "../../lib/model/types.ts"
import { operatingPoint } from "../../circuits/cat22/reference/ac.ts"
import { ENCODER_ENV, ENCODER_SUPPLIED } from "./cat22-encoder-fixture.ts"

// DIAGNOSTIC, LOGGED, NOT ASSERTED (Task 6 fix round 1; docs/cat22/encoder-bias-diagnostic.md,
// "Placeholder sweep"). With the placeholder AOT values the encoder's shunt FETs Qn01/Qn02 rest
// with Vgs about +0.48 V, fully on. This sweep asks whether the placeholder values alone can
// account for that. The AOTs on the FETs' source and gate paths are scaled x0.1 and x10:
// - Rn01, Rn02: from Qn00's base to ground, against Rn00 15K from the 9.1 V rail. They set
//   Qn00's emitter, the shunt FETs' common source.
// - Rn11, Rn12: from the control line to the Rn10-Rn13 divider, the gate path of Qn02.
// Qn01's gate reaches the control line through Rn04 330K, which is printed.
// All four together, then one pair at a time; every other value is the fixture's. No card
// value or part is changed. Only that each run gives a finite Vgs is asserted.

const BANDS = [1, 2, 3, 4] as const
// SPF321_SHUNT's VTO, read from lib/sim/models/SPF321_SHUNT.spice (the fitted value since the
// fitting plan's Task 3), not typed here. A shunt FET is off when its Vgs is below this, not
// merely when Vgs is negative.
const SPF321_SHUNT_VTO = modelFileFet().vto
const SOURCE_PAIR = (n: number): SuppliedDesignator[] => pair(n, "01", "02")
const GATE_PAIR = (n: number): SuppliedDesignator[] => pair(n, "11", "12")

function isSupplied(d: string): d is SuppliedDesignator {
  return Object.prototype.hasOwnProperty.call(ENCODER_SUPPLIED, d)
}

function pair(n: number, a: string, b: string): SuppliedDesignator[] {
  return [`R${n}${a}`, `R${n}${b}`].map((d) => {
    if (!isSupplied(d)) throw new Error(`${d} is not a supplied designator`)
    return d
  })
}

function scaled(designators: readonly SuppliedDesignator[], factor: number): SuppliedValues {
  const values: Record<SuppliedDesignator, string> = { ...ENCODER_SUPPLIED }
  for (const d of designators) values[d] = (parseValue(ENCODER_SUPPLIED[d]) * factor).toExponential()
  return values
}

interface Setting {
  readonly label: string
  readonly supplied: SuppliedValues
}

const SETTINGS: readonly Setting[] = [
  { label: "placeholder (x1)", supplied: ENCODER_SUPPLIED },
  ...[0.1, 10].flatMap((f) => [
    { label: `Rn01, Rn02, Rn11, Rn12 x${f}`, supplied: scaled(BANDS.flatMap((n) => [...SOURCE_PAIR(n), ...GATE_PAIR(n)]), f) },
    { label: `Rn01, Rn02 x${f}`, supplied: scaled(BANDS.flatMap(SOURCE_PAIR), f) },
    { label: `Rn11, Rn12 x${f}`, supplied: scaled(BANDS.flatMap(GATE_PAIR), f) },
  ]),
]

function byDesignator(network: Network, designator: string): Component {
  const c = network.components.find((x) => CAT22_DESIGNATORS[x.id] === designator)
  if (c === undefined) throw new Error(`no component for ${designator}`)
  return c
}

function pinNet(c: Component, pin: string): string {
  const conn = c.units[0]?.pins[pin]
  if (conn === undefined || conn.kind !== "net") throw new Error(`${c.id} has no net on pin ${pin}`)
  return conn.net
}

describe("encoder shunt-FET bias against the placeholder AOT values (logged, not asserted)", () => {
  test("Qn01/Qn02 Vgs at x0.1 and x10 of Rn01, Rn02, Rn11, Rn12", async () => {
    const rows: string[] = []
    let anyOff = false
    for (const setting of SETTINGS) {
      const network = cat22Card({ supplied: setting.supplied, bandsOff: [], composition: "encoder", mode: "record" })
      const fets = BANDS.flatMap((n) => [`Q${n}01`, `Q${n}02`]).map((d) => byDesignator(network, d))
      const nets = [...new Set(fets.flatMap((f) => [pinNet(f, "gate"), pinNet(f, "source")]))]
      const op = await operatingPoint(network, ENCODER_ENV, nets)
      const vgs = fets.map((f) => {
        const g = op.get(pinNet(f, "gate"))
        const s = op.get(pinNet(f, "source"))
        if (g === undefined || s === undefined) throw new Error(`no operating point for ${f.id}`)
        return g - s
      })
      for (const v of vgs) expect(Number.isFinite(v)).toBe(true)
      const off = vgs.filter((v) => v < SPF321_SHUNT_VTO).length
      if (off > 0) anyOff = true
      const source = op.get(pinNet(fets[4], "source")) ?? Number.NaN
      rows.push(`| ${setting.label} | ${vgs.map((v) => v.toFixed(3)).join(" | ")} | ${source.toFixed(3)} | ${off} |`)
    }
    console.log("bias sweep: | Setting | " + BANDS.map((n) => `Q${n}01 | Q${n}02`).join(" | ") +
      " | band 3 source (V) | Vgs < VTO (off) |\n" + rows.join("\n"))
    console.log(`bias sweep: ${anyOff ? "some setting brings a shunt FET's Vgs below VTO" : "no setting brings any Vgs below VTO"}`)
  }, 600_000)
})
