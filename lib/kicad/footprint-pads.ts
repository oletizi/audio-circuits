/**
 * What kinds of pad a KiCad footprint carries, read from its `.kicad_mod` on
 * disk. A footprint is through-hole when it has at least one `thru_hole` or
 * `np_thru_hole` pad and no `smd` pad. Nothing is assumed from the name: the
 * file is the authority, and a missing library or footprint throws rather than
 * being guessed at.
 */
import fs from "node:fs"
import path from "node:path"
import { children, parseSexpr } from "./sexpr.ts"

export interface PadKinds {
  readonly tht: number
  readonly smd: number
}

export function footprintPadKinds(fpid: string, footprintDir: string): PadKinds {
  const colon = fpid.indexOf(":")
  if (colon <= 0 || colon === fpid.length - 1) {
    throw new Error(`footprint id "${fpid}" is not of the form Library:Name; write it that way, it is not defaulted`)
  }
  const library = fpid.slice(0, colon)
  const name = fpid.slice(colon + 1)
  const libDir = path.join(footprintDir, `${library}.pretty`)
  if (!fs.existsSync(libDir)) {
    throw new Error(`footprint library "${library}" not found under ${footprintDir}; check the library name or the KiCad install`)
  }
  const file = path.join(libDir, `${name}.kicad_mod`)
  if (!fs.existsSync(file)) {
    throw new Error(`footprint "${name}" not found in library "${library}" (${file}); verify the name on disk`)
  }
  let tht = 0
  let smd = 0
  for (const pad of children(parseSexpr(fs.readFileSync(file, "utf8")), "pad")) {
    const type = pad.atoms[1]
    if (type === "thru_hole" || type === "np_thru_hole") tht += 1
    else if (type === "smd") smd += 1
  }
  return { tht, smd }
}

export function isThroughHole(fpid: string, footprintDir: string): boolean {
  const { tht, smd } = footprintPadKinds(fpid, footprintDir)
  return smd === 0 && tht > 0
}
