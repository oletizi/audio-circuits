// The shared SPF321_SHUNT parameters the Cat. 35 fit varies (operator decision 2: one set for
// all four bands' shunt FETs Qn01/Qn02). Only VTO and BETA are fitted; LAMBDA, CGS and CGD
// stay as lib/sim/models/SPF321_SHUNT.spice gives them. A candidate is applied to an emitted
// deck by rewriting the one `.model SPF321_SHUNT` line, so the model file and the sheet data
// are never edited.
import { deviceModel } from "../../../lib/sim/models/index.ts"

export interface FetCandidate { readonly vto: number; readonly beta: number } // LAMBDA, CGS, CGD stay as in SPF321_SHUNT.spice

const modelLinePattern = (name: string): RegExp => new RegExp(`^\\.model\\s+${name}\\s.*$`, "gim")

function parameter(line: string, name: string): number {
  const m = new RegExp(`\\b${name}=([^\\s)]+)`, "i").exec(line)
  if (m === null || m[1] === undefined) throw new Error(`model line has no ${name}: ${line}`)
  const value = Number(m[1])
  if (!Number.isFinite(value)) throw new Error(`model line: ${name}=${m[1]} is not a number`)
  return value
}

function onlyModelLine(text: string, model: string, where: string): string {
  const lines = [...text.matchAll(modelLinePattern(model))].map((m) => m[0])
  const only = lines[0]
  if (lines.length !== 1 || only === undefined) {
    throw new Error(`${where}: expected exactly one ".model ${model}" line, found ${lines.length}`)
  }
  return only
}

function fetOf(model: string): FetCandidate {
  const line = onlyModelLine(deviceModel(model).spice, model, `${model}.spice`)
  return { vto: parameter(line, "VTO"), beta: parameter(line, "BETA") }
}

// The current SPF321_SHUNT parameters: the VTO and BETA lib/sim/models/SPF321_SHUNT.spice
// carries, read from the file. Since the fitting plan's Task 3 these are the fitted values
// (circuits/cat22/fitted-values.ts, CAT22_FITTED_FET).
export function modelFileFet(): FetCandidate {
  return fetOf("SPF321_SHUNT")
}

// The 2N5457 stand-in: VTO and BETA read from lib/sim/models/SPF321.spice, not retyped. That
// file carries the onsemi 2N5457 derivation (VTO -3.058 V, BETA 3.207e-4), which is what
// SPF321_SHUNT.spice carried before the fit (as at e9861206). The fit's stage a started from
// it, and the R5 DC record (cat35-dc.ts) and Task 2's termination check were made with it.
export const STAND_IN_FET: FetCandidate = fetOf("SPF321")

function checkCandidate(fet: FetCandidate): void {
  if (!Number.isFinite(fet.vto)) throw new Error(`FET candidate VTO must be finite, got ${fet.vto}`)
  if (!Number.isFinite(fet.beta) || fet.beta <= 0) {
    throw new Error(`FET candidate BETA must be finite and greater than zero, got ${fet.beta}`)
  }
}

function replaceParameter(line: string, name: string, value: number): string {
  parameter(line, name) // throws if absent
  return line.replace(new RegExp(`\\b${name}=[^\\s)]+`, "i"), `${name}=${value.toExponential(12)}`)
}

// `netlist` with the SPF321_SHUNT model line's VTO and BETA set to `fet`; every other byte
// of the deck unchanged. Throws unless the deck has exactly one `.model SPF321_SHUNT` line.
export function withFetCandidate(netlist: string, fet: FetCandidate): string {
  checkCandidate(fet)
  const line = onlyModelLine(netlist, "SPF321_SHUNT", "withFetCandidate")
  const replaced = replaceParameter(replaceParameter(line, "VTO", fet.vto), "BETA", fet.beta)
  const at = netlist.indexOf(line)
  return netlist.slice(0, at) + replaced + netlist.slice(at + line.length)
}
