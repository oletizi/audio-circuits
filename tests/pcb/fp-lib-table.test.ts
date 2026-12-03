/**
 * A project library named in a board's `pcb-board.json` resolves under the same
 * one-place rule as `lib/kicad/footprint-pads.ts`: a nickname is defined in
 * exactly one place, and no search order is assumed between two.
 */
import { afterAll, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { resolveFootprintLibraries } from "../../tools/pcb/fp-lib-table.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

function scratch(): { readonly projectDir: string; readonly userConfigDir: string; readonly root: string } {
  const root = freshTempScratch("fp-lib-table-")
  const projectDir = path.join(root, "project")
  const userConfigDir = path.join(root, "user")
  fs.mkdirSync(projectDir)
  fs.mkdirSync(userConfigDir)
  return { projectDir, userConfigDir, root }
}

function table(name: string, uri: string): string {
  return `(fp_lib_table\n\t(version 7)\n\t(lib (name "${name}")(type "KiCad")(uri "${uri}")(options "")(descr ""))\n)\n`
}

test("a nickname in both a project map and an fp-lib-table throws", () => {
  const { projectDir, userConfigDir, root } = scratch()
  fs.writeFileSync(path.join(projectDir, "fp-lib-table"), table("shared", "${KIPRJMOD}/from-table.pretty"))
  const options = { projectDir, footprintRoot: root, userConfigDir, env: {} }
  expect(() =>
    resolveFootprintLibraries({ ...options, projectLibraries: { shared: path.join(root, "from-map.pretty") } }),
  ).toThrow(/shared.*both/s)
})

test("a nickname both places that point at one directory is one place, not two", () => {
  const { projectDir, userConfigDir, root } = scratch()
  fs.writeFileSync(path.join(projectDir, "fp-lib-table"), table("shared", "${KIPRJMOD}/lib.pretty"))
  const resolved = resolveFootprintLibraries({
    projectDir, footprintRoot: root, userConfigDir, env: {},
    projectLibraries: { shared: path.join(projectDir, "lib.pretty") },
  })
  expect(resolved.directories["shared"]).toBe(path.join(projectDir, "lib.pretty"))
})

test("a project-map nickname with no table entry resolves to its directory", () => {
  const { projectDir, userConfigDir, root } = scratch()
  const resolved = resolveFootprintLibraries({
    projectDir, footprintRoot: root, userConfigDir, env: {},
    projectLibraries: { only_in_map: path.join(root, "only.pretty") },
  })
  expect(resolved.directories["only_in_map"]).toBe(path.join(root, "only.pretty"))
})
