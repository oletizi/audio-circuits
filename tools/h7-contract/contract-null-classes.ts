/**
 * Classifies every null `enumerateContractNulls` finds in module-interface.json
 * (CONTRACT-FREEZE blocker 10, "every plan-time value is present").
 *
 * - `stated`: a schema or document line says the field has no value in this case.
 * - `derived`: no line says so outright; it follows, by the step named in `basis`,
 *   from the cited lines. The step is this classifier's author's, so a derived null
 *   is NOT a closure: it stands only once a reviewer who did not class it accepts it
 *   (controller ruling 15, h7 carrier loopback plan Task 6, fix round 1). The final
 *   whole-branch review of that plan, which classed none of them, accepted all 21 on
 *   2026-11-30 (final-review.md, in the plan's execution record); a reclass or a new
 *   derived null needs a reviewer's acceptance again.
 * - `missing`: no line read establishes the null as structural. Each says why, and
 *   whether the value exists elsewhere in the contract.
 * - `ruled`: a null that would be `missing`, settled by the owner decision
 *   OWNER-CONTRACT-PIN-NULLS (docs/h7-platform/decisions.md, 2026-11-30): on the power,
 *   reference and ground pins a null current field means the limit is the rail's, in
 *   `rails[]`, and a null port field means the pin has no MCU port. Only those two
 *   kinds are ruled; any other missing null stays `missing`.
 *
 * Citations. SPLIT = the split spec at the commit the port pins,
 * https://github.com/oletizi/pedals/blob/5b926d0aaf002d3ea111786f6ab9cdb72b8a913e/docs/superpowers/specs/2026-10-05-h7-modular-split-design.md
 * (its per-pin table, lines 462-481; its contract checks, line 764). ARCH =
 * docs/h7-platform/architecture.md in this repository. CONTRACT = the contract file.
 * Line numbers were read on 2026-11-30.
 *
 * Run: bun tools/h7-contract/contract-null-classes.ts
 */
import { readFileSync } from "node:fs"
import { CONTRACT_PATH, enumerateContractNulls, type ContractNull } from "./contract-nulls.ts"

export type NullStatus = "stated" | "derived" | "missing" | "ruled"

/** The owner decision that settles the missing nulls on power, reference and ground pins. */
const OWNER_PIN_NULLS = "OWNER-CONTRACT-PIN-NULLS (decisions.md, owner decision 2026-11-30)"
const RULED_CATEGORIES = new Set(["power", "reference", "ground"])
const RULED_KEYS = new Set(["maxSourceCurrent", "maxSinkCurrent", "seedMcuPin", "moduleMcuPin", "function", "resetState"])

function applyOwnerRuling(n: ContractNull, f: PinFacts, c: { status: NullStatus; basis: string }): { status: NullStatus; basis: string } {
  if (c.status !== "missing" || !RULED_CATEGORIES.has(f.category) || !RULED_KEYS.has(n.key)) return c
  const reading = n.key.endsWith("Current")
    ? "the pin's current limit is its rail's, in rails[]"
    : "the pin has no MCU port, so the field has no value"
  return { status: "ruled", basis: `${OWNER_PIN_NULLS}: ${reading}. Before the ruling: ${c.basis}` }
}

export interface ClassifiedNull extends ContractNull {
  readonly status: NullStatus
  readonly basis: string
}

interface PinFacts {
  readonly pin: number
  readonly category: string
  readonly failsafeRequired: boolean
}

/**
 * Categories a cited line places outside the MCU ports: SPLIT line 475 ("null for
 * power and NC pins") and line 764 (reservedCompatibility). Ground and reference are
 * not in it: ARCH line 191 lists "power, reference and ground" as three things, so
 * 475's "power" is not read to cover them (fix round 1, ruling 15).
 */
const PORTLESS = new Set(["power", "reservedCompatibility"])

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function pinFacts(contract: unknown): Map<number, PinFacts> {
  if (!isRecord(contract) || !Array.isArray(contract.pins)) {
    throw new Error("contract-null-classes: the contract has no pins array, so no null on a pin can be classified")
  }
  const out = new Map<number, PinFacts>()
  for (const p of contract.pins) {
    if (!isRecord(p) || typeof p.pin !== "number" || typeof p.category !== "string" || typeof p.failsafeRequired !== "boolean") {
      throw new Error("contract-null-classes: a pins[] entry lacks a numeric pin, a string category or a boolean failsafeRequired; the classification reads all three")
    }
    out.set(p.pin, { pin: p.pin, category: p.category, failsafeRequired: p.failsafeRequired })
  }
  return out
}

const NO_PORT =
  "the pin has no MCU port: SPLIT line 475 (seedMcuPin \"null for power and NC pins\") and line 764 (a reservedCompatibility pin may have no port); the step from the Seed's port to the module's is this classifier's"

/**
 * The lines that put pins 38 and 39 outside the MCU's ports, added at the final whole-branch review of the
 * h7 carrier loopback plan (2026-11-30), which accepted their derived port-field nulls and asked for them.
 */
const POWER_PIN_NOT_A_PORT: Readonly<Record<number, string>> = {
  38: "power.md line 31: U_BUCK's \"output feeds the module and leaves on pin 38 as 3V3_D\"; ARCH line 191 counts pins 20, 21, 38, 39 and 40 apart from the 31 signal-capable pins",
  39: "power.md line 55: \"interface pin 39 -> module input network -> module buck\", not an MCU port; ARCH line 191 counts pins 20, 21, 38, 39 and 40 apart from the 31 signal-capable pins",
}

/** NO_PORT, with the power pin's own lines where the review gave them. */
function noPort(f: PinFacts): string {
  const own = POWER_PIN_NOT_A_PORT[f.pin]
  return own === undefined ? NO_PORT : `${NO_PORT}; ${own}`
}

function classify(n: ContractNull, f: PinFacts): { status: NullStatus; basis: string } {
  const reserved = f.category === "reservedCompatibility"
  switch (n.key) {
    case "reason":
      if (!reserved) return { status: "stated", basis: "SPLIT line 466: reason is \"Required when category is reservedCompatibility\"; ARCH line 276: \"a reason when reserved\"" }
      break
    case "signal":
      if (reserved) return { status: "stated", basis: "SPLIT line 468: signal \"null for reservedCompatibility\"; line 764; ARCH line 288" }
      break
    case "protection":
      if (!f.failsafeRequired) return { status: "stated", basis: "SPLIT line 474: protection names a class only when failsafeRequired is true; here it is false" }
      break
    case "seedMcuPin":
      if (reserved || f.category === "power") return { status: "stated", basis: "SPLIT line 475: \"null for power and NC pins\"; line 764 for reservedCompatibility" }
      break
    case "moduleMcuPin":
      if (reserved) return { status: "stated", basis: "SPLIT line 764: a reservedCompatibility pin may have no port" }
      if (PORTLESS.has(f.category)) return { status: "derived", basis: `SPLIT line 476 allows null without a condition; ${noPort(f)}` }
      break
    case "function":
      if (reserved) return { status: "stated", basis: "SPLIT line 764: a reservedCompatibility pin may have no function; ARCH line 288" }
      if (PORTLESS.has(f.category)) return { status: "derived", basis: `SPLIT line 477 defines function as the port's peripheral signal; ${noPort(f)}` }
      break
    case "resetState":
      if (PORTLESS.has(f.category)) return { status: "derived", basis: `SPLIT line 478 defines it as the required state at and through reset (e.g. hi-z for RELAY_EN), a state of the MCU port; ${noPort(f)}` }
      break
    case "seedOnboardPullTolerance":
      if (f.category !== "signal") return { status: "stated", basis: "ARCH line 270: the tolerance is stated \"For each signal pin\"; SPLIT line 482 adds it as the R-2a margin; this pin is not a signal pin" }
      break
    case "maxSourceCurrent":
    case "maxSinkCurrent":
      return classifyCurrent(n.key, f)
  }
  if (f.category === "ground" || f.category === "reference") {
    return { status: "missing", basis: `SPLIT line 475 makes port fields null for "power and NC pins"; ARCH line 191 lists ground and reference apart from power, so no line read makes ${n.key} null on this ${f.category} pin` }
  }
  return { status: "missing", basis: `no line read establishes ${n.key} null on a ${f.category} pin` }
}

function classifyCurrent(key: string, f: PinFacts): { status: NullStatus; basis: string } {
  const sink = key === "maxSinkCurrent"
  if (f.category === "reservedCompatibility") {
    return { status: "derived", basis: "SPLIT line 472: currents \"Where relevant\"; ARCH line 288: the pin is unconnected on every audio board and on the module, so no current crosses it" }
  }
  if (f.pin === 21) {
    return sink
      ? { status: "derived", basis: "ARCH line 289: nothing on the pedal sources current into VREF_A, so the module pin sinks none" }
      : { status: "missing", basis: "SPLIT line 472 names this pin's value as a per-pin example (\"pin 21: 10 mA continuous, 15 mA transient\"); CONTRACT carries it on rails[VREF_A].limits (maxContinuousMa line 312, maxTransientMa line 318), not on the pin. Whether the rail entry satisfies the per-pin field is not decided" }
  }
  if (f.pin === 38) {
    return sink
      ? { status: "derived", basis: "ARCH line 290: nothing on the pedal sources current into 3V3_D, so the module pin sinks none" }
      : { status: "missing", basis: "SPLIT line 472 names this pin's value as a per-pin example (\"pin 38: 25 mA\"); CONTRACT carries it on rails[3V3_D].limits.maxContinuousMa (line 246), not on the pin. Whether the rail entry satisfies the per-pin field is not decided" }
  }
  if (f.pin === 39) {
    return sink
      ? { status: "missing", basis: "SPLIT line 472 \"Where relevant\" does not say whether VIN_MOD's draw is relevant on the pin; CONTRACT carries it on rails[VIN_MOD].limits (maxSteadyCurrentMa line 144, maxPeakCurrentMa line 150). Not decided" }
      : { status: "derived", basis: "ARCH line 291: VIN_MOD is never back-fed from the module, so the module pin sources none" }
  }
  return { status: "missing", basis: `no line read says whether a source or sink limit is relevant on a ${f.category} pin (SPLIT line 472 \"Where relevant\" only)` }
}

/** Every null in the contract, classified. Throws on a null outside `pins`, which no rule here covers. */
export function classifyContractNulls(text: string): ClassifiedNull[] {
  const facts = pinFacts(JSON.parse(text))
  return enumerateContractNulls(text).map((n) => {
    if (n.pin === null) {
      throw new Error(`contract-null-classes: ${n.path} (line ${n.line}) is a null outside pins[]; no rule classifies it, so add one with its citation`)
    }
    const f = facts.get(n.pin)
    if (f === undefined) throw new Error(`contract-null-classes: ${n.path} names pin ${n.pin}, which the pins array does not hold`)
    return { ...n, ...applyOwnerRuling(n, f, classify(n, f)) }
  })
}

if (import.meta.main) {
  const all = classifyContractNulls(readFileSync(CONTRACT_PATH, "utf8"))
  for (const n of all) console.log(`${n.line}\tpin ${n.pin}\t${n.key}\t${n.status}\t${n.basis}`)
  const by = (s: NullStatus): number => all.filter((n) => n.status === s).length
  console.log(`${all.length} nulls: ${by("stated")} stated, ${by("derived")} derived, ${by("ruled")} ruled, ${by("missing")} missing`)
}
