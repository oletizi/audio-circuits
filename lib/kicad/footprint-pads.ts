/**
 * What kinds of pad a KiCad footprint carries, read from its `.kicad_mod` on
 * disk: plated `thru_hole` pads (`tht`), unplated `np_thru_hole` holes (`npth`)
 * and `smd` pads. A footprint is through-hole when it has at least one plated
 * `thru_hole` pad and no `smd` pad; an unplated hole carries no lead, so a
 * footprint of holes alone is not a through-hole part. Nothing is assumed from
 * the name: the file is the authority, and a missing library or footprint
 * throws rather than being guessed at. So does a pad type outside those three
 * (KiCad's `connect`, say): the through-hole check is a gate, and a gate that
 * skipped what it could not classify would pass it quietly (final review, M4).
 *
 * A footprint resolves from the installed library root, or from a PROJECT
 * library: an optional map from library nickname to its `.pretty` directory,
 * for footprints a project draws itself because KiCad does not ship them
 * (`circuits/h7-seed-prototype/footprint-library.ts` is one). There is no
 * search order: a nickname in the map resolves only from the map, any other
 * nickname only from the root, and a nickname present in both throws, because
 * which file was read would otherwise depend on which place was looked at first.
 */
import fs from "node:fs"
import path from "node:path"
import { children, parseSexpr } from "./sexpr.ts"

export interface PadKinds {
  /** Plated `thru_hole` pads. */
  readonly tht: number
  /** Unplated `np_thru_hole` holes: mounting and locating holes, no lead. */
  readonly npth: number
  readonly smd: number
}

/** Library nickname to its `.pretty` directory, for footprints a project draws itself. */
export type ProjectFootprintLibraries = Readonly<Record<string, string>>

/** The `.kicad_mod` file a `Library:Name` fpid names, from exactly one place. Throws when it is not there. */
export function footprintFilePath(
  fpid: string,
  footprintDir: string,
  projectLibraries: ProjectFootprintLibraries = {},
): string {
  const colon = fpid.indexOf(":")
  if (colon <= 0 || colon === fpid.length - 1) {
    throw new Error(`footprint id "${fpid}" is not of the form Library:Name; write it that way, it is not defaulted`)
  }
  const library = fpid.slice(0, colon)
  const name = fpid.slice(colon + 1)
  const installedDir = path.join(footprintDir, `${library}.pretty`)
  const projectDir = projectLibraries[library]
  if (projectDir !== undefined && fs.existsSync(installedDir)) {
    throw new Error(
      `footprint library "${library}" is both installed (${installedDir}) and a project library (${projectDir}); ` +
        "rename the project library, since an fpid must resolve from exactly one place and no search order is assumed",
    )
  }
  const libDir = projectDir ?? installedDir
  if (!fs.existsSync(libDir)) {
    const where = projectDir === undefined ? `under ${footprintDir}` : `at the project library path ${projectDir}`
    throw new Error(`footprint library "${library}" not found ${where}; check the library name, the project map or the KiCad install`)
  }
  const file = path.join(libDir, `${name}.kicad_mod`)
  if (!fs.existsSync(file)) {
    throw new Error(`footprint "${name}" not found in library "${library}" (${file}); verify the name on disk`)
  }
  return file
}

export function footprintPadKinds(
  fpid: string,
  footprintDir: string,
  projectLibraries: ProjectFootprintLibraries = {},
): PadKinds {
  const file = footprintFilePath(fpid, footprintDir, projectLibraries)
  let tht = 0
  let npth = 0
  let smd = 0
  for (const pad of children(parseSexpr(fs.readFileSync(file, "utf8")), "pad")) {
    const type = pad.atoms[1]
    if (type === "thru_hole") tht += 1
    else if (type === "np_thru_hole") npth += 1
    else if (type === "smd") smd += 1
    else {
      throw new Error(
        `footprint "${fpid}" (${file}): pad "${pad.atoms[0] ?? ""}" has pad type "${type ?? "(none)"}", which is none of ` +
          "thru_hole, np_thru_hole or smd. Classify the type in footprintPadKinds (lib/kicad/footprint-pads.ts) with a " +
          "test beside it; it is not counted as either kind by default, because the through-hole check is a gate",
      )
    }
  }
  return { tht, npth, smd }
}

export function isThroughHole(
  fpid: string,
  footprintDir: string,
  projectLibraries: ProjectFootprintLibraries = {},
): boolean {
  const { tht, smd } = footprintPadKinds(fpid, footprintDir, projectLibraries)
  return smd === 0 && tht > 0
}
