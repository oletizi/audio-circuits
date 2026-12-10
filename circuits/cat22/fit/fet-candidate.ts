// The shared SPF321_SHUNT parameters the Cat. 35 fit varies (operator decision 2: one set for
// all four bands' shunt FETs Qn01/Qn02). Only VTO and BETA are fitted; LAMBDA, CGS and CGD
// stay as lib/sim/models/SPF321_SHUNT.spice gives them. A candidate is applied to an emitted
// deck by rewriting the one `.model SPF321_SHUNT` line, so the model file and the sheet data
// are never edited.
import { deviceModel } from "../../../lib/sim/models/index.ts"

export interface FetCandidate { readonly vto: number; readonly beta: number } // LAMBDA, CGS, CGD stay as in SPF321_SHUNT.spice

const MODEL_LINE = /^\.model\s+SPF321_SHUNT\s.*$/gim

function parameter(line: string, name: string): number {
  const m = new RegExp(`\\b${name}=([^\\s)]+)`, "i").exec(line)
  if (m === null || m[1] === undefined) throw new Error(`SPF321_SHUNT model line has no ${name}: ${line}`)
  const value = Number(m[1])
  if (!Number.isFinite(value)) throw new Error(`SPF321_SHUNT model line: ${name}=${m[1]} is not a number`)
  return value
}

function modelLines(text: string): readonly string[] {
  return [...text.matchAll(MODEL_LINE)].map((m) => m[0])
}

function onlyModelLine(text: string, where: string): string {
  const lines = modelLines(text)
  if (lines.length !== 1) {
    throw new Error(`${where}: expected exactly one ".model SPF321_SHUNT" line, found ${lines.length}`)
  }
  return lines[0]
}

// The VTO and BETA SPF321_SHUNT.spice carries, read from the file, not retyped.
export function modelFileFet(): FetCandidate {
  const line = onlyModelLine(deviceModel("SPF321_SHUNT").spice, "SPF321_SHUNT.spice")
  return { vto: parameter(line, "VTO"), beta: parameter(line, "BETA") }
}

// The model file's parameters. Until Task 3 of the fitting plan these were the 2N5457
// stand-in's (VTO -3.058, BETA 3.207e-4), and the fit's stage a started from them; the file
// now carries the fitted values (circuits/cat22/fitted-values.ts, CAT22_FITTED_FET), so this
// is the fitted FET. The name is kept for the Task 2 and Task 3 code that reads it.
export const STAND_IN_FET: FetCandidate = modelFileFet()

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
  const line = onlyModelLine(netlist, "withFetCandidate")
  const replaced = replaceParameter(replaceParameter(line, "VTO", fet.vto), "BETA", fet.beta)
  const at = netlist.indexOf(line)
  return netlist.slice(0, at) + replaced + netlist.slice(at + line.length)
}
