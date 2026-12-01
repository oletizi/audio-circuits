/**
 * Classifies every null `enumerateContractNulls` finds in module-interface.json
 * (CONTRACT-FREEZE blocker 10, "every plan-time value is present").
 *
 * - `stated`: a schema or document line says the field has no value in this case.
 * - `derived`: no line says so outright; it follows, by the step named in `basis`,
 *   from the cited lines.
 * - `open`: no line read establishes the null as structural. Each says why, and
 *   whether the value exists elsewhere in the contract.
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

export type NullStatus = "stated" | "derived" | "open"

export interface ClassifiedNull extends ContractNull {
  readonly status: NullStatus
  readonly basis: string
}

interface PinFacts {
  readonly pin: number
  readonly category: string
  readonly failsafeRequired: boolean
}

const PORTLESS = new Set(["power", "ground", "reference", "reservedCompatibility"])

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
  "the pin has no MCU port: SPLIT line 475 (seedMcuPin \"null for power and NC pins\") and line 764 (a reservedCompatibility pin may have no port); ARCH line 191 counts pins 20, 21, 38, 39, 40 as \"power, reference and ground\", outside the 31 signal-capable pins"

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
      if (PORTLESS.has(f.category)) return { status: "derived", basis: `SPLIT line 475 says \"power and NC pins\"; ARCH line 191 groups this ${f.category} pin with the power pins as not signal-capable, so "power" is read to include it` }
      break
    case "moduleMcuPin":
      if (reserved) return { status: "stated", basis: "SPLIT line 764: a reservedCompatibility pin may have no port" }
      if (PORTLESS.has(f.category)) return { status: "derived", basis: `SPLIT line 476 allows null without a condition; ${NO_PORT}` }
      break
    case "function":
      if (reserved) return { status: "stated", basis: "SPLIT line 764: a reservedCompatibility pin may have no function; ARCH line 288" }
      if (PORTLESS.has(f.category)) return { status: "derived", basis: `SPLIT line 477 defines function as the port's peripheral signal; ${NO_PORT}` }
      break
    case "resetState":
      if (PORTLESS.has(f.category)) return { status: "derived", basis: `SPLIT line 478 defines it as the required state at and through reset (e.g. hi-z for RELAY_EN), a state of the MCU port; ${NO_PORT}` }
      break
    case "seedOnboardPullTolerance":
      if (f.category !== "signal") return { status: "stated", basis: "ARCH line 270: the tolerance is stated \"For each signal pin\"; SPLIT line 482 adds it as the R-2a margin; this pin is not a signal pin" }
      break
    case "maxSourceCurrent":
    case "maxSinkCurrent":
      return classifyCurrent(n.key, f)
  }
  return { status: "open", basis: `no line read establishes ${n.key} null on a ${f.category} pin` }
}

function classifyCurrent(key: string, f: PinFacts): { status: NullStatus; basis: string } {
  const sink = key === "maxSinkCurrent"
  if (f.category === "reservedCompatibility") {
    return { status: "derived", basis: "SPLIT line 472: currents \"Where relevant\"; ARCH line 288: the pin is unconnected on every audio board and on the module, so no current crosses it" }
  }
  if (f.pin === 21) {
    return sink
      ? { status: "derived", basis: "ARCH line 289: nothing on the pedal sources current into VREF_A, so the module pin sinks none" }
      : { status: "open", basis: "SPLIT line 472 names this pin's value as a per-pin example (\"pin 21: 10 mA continuous, 15 mA transient\"); CONTRACT carries it on rails[VREF_A].limits (maxContinuousMa line 312, maxTransientMa line 318), not on the pin. Whether the rail entry satisfies the per-pin field is not decided" }
  }
  if (f.pin === 38) {
    return sink
      ? { status: "derived", basis: "ARCH line 290: nothing on the pedal sources current into 3V3_D, so the module pin sinks none" }
      : { status: "open", basis: "SPLIT line 472 names this pin's value as a per-pin example (\"pin 38: 25 mA\"); CONTRACT carries it on rails[3V3_D].limits.maxContinuousMa (line 246), not on the pin. Whether the rail entry satisfies the per-pin field is not decided" }
  }
  if (f.pin === 39) {
    return sink
      ? { status: "open", basis: "SPLIT line 472 \"Where relevant\" does not say whether VIN_MOD's draw is relevant on the pin; CONTRACT carries it on rails[VIN_MOD].limits (maxSteadyCurrentMa line 144, maxPeakCurrentMa line 150). Not decided" }
      : { status: "derived", basis: "ARCH line 291: VIN_MOD is never back-fed from the module, so the module pin sources none" }
  }
  return { status: "open", basis: `no line read says whether a source or sink limit is relevant on a ${f.category} pin (SPLIT line 472 \"Where relevant\" only)` }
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
    return { ...n, ...classify(n, f) }
  })
}

if (import.meta.main) {
  const all = classifyContractNulls(readFileSync(CONTRACT_PATH, "utf8"))
  for (const n of all) console.log(`${n.line}\tpin ${n.pin}\t${n.key}\t${n.status}\t${n.basis}`)
  const by = (s: NullStatus): number => all.filter((n) => n.status === s).length
  console.log(`${all.length} nulls: ${by("stated")} stated, ${by("derived")} derived, ${by("open")} open`)
}
