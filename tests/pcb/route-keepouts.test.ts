/**
 * The runner's keep-out step (G370; tools/pcb/route-keepout-config.ts, tools/pcb/route-keepouts.ts), without KiCad:
 * the `pcb-board.json` declaration and its refusals, the policy gate that refuses the step until the approved policy
 * lists it, the rule area's text form and its replacement on a re-run, and the post-route verdict. The region itself
 * comes from KiCad's pcbnew and is tested with it, in integration/pcb/route-keepout-region.test.ts. Throwaway files
 * only; the policy here is a minimal one written for the test, not a board's.
 */
import { afterAll, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { loadPcbBoardConfig, type PcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { parseRouteKeepouts, ROUTE_KEEPOUT_OPERATION, routeKeepoutName, type RouteKeepoutDecl } from "../../tools/pcb/route-keepout-config.ts"
import { appliedFrom, keepoutVerdict, regionArgv, requireRouteKeepoutPolicy, ruleAreaForm, withRouteKeepouts } from "../../tools/pcb/route-keepouts.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

const U2: RouteKeepoutDecl = { reference: "U2", layer: "F.Cu", keepPadRowOpen: true, source: "G370" }
const F = "pcb-board.json"

test("a declaration parses, and every malformed one is refused by name", () => {
  expect(parseRouteKeepouts([U2], F)).toEqual([U2])
  expect(() => parseRouteKeepouts([], F)).toThrow(/non-empty list/)
  expect(() => parseRouteKeepouts({}, F)).toThrow(/non-empty list/)
  expect(() => parseRouteKeepouts([{ ...U2, padRow: true }], F)).toThrow(/unknown key "padRow"/)
  expect(() => parseRouteKeepouts([{ ...U2, reference: "" }], F)).toThrow(/"reference"/)
  expect(() => parseRouteKeepouts([{ ...U2, layer: "In1.Cu" }], F)).toThrow(/"layer" must be "F.Cu" or "B.Cu"/)
  const { keepPadRowOpen: _open, ...noOpen } = U2
  expect(() => parseRouteKeepouts([noOpen], F)).toThrow(/"keepPadRowOpen" must be true or false. It is not defaulted/)
  const { source: _source, ...noSource } = U2
  expect(() => parseRouteKeepouts([noSource], F)).toThrow(/"source" must name the decision/)
  expect(() => parseRouteKeepouts([U2, { ...U2, keepPadRowOpen: false }], F)).toThrow(/U2 on F.Cu is declared twice/)
  expect(parseRouteKeepouts([U2, { ...U2, layer: "B.Cu" }], F)).toHaveLength(2)
})

function boardDir(extra: Readonly<Record<string, unknown>>, policy: unknown, floor = "clearance = 0.25\n"): PcbBoardConfig {
  const dir = freshTempScratch("route-keepouts-")
  fs.writeFileSync(path.join(dir, "floor.txt"), floor)
  fs.writeFileSync(path.join(dir, "policy.json"), JSON.stringify(policy))
  fs.writeFileSync(path.join(dir, "pcb-board.json"), JSON.stringify({ basename: "zz", fabFloor: "floor.txt", projectLibraries: {}, policy: "policy.json", ...extra }))
  return loadPcbBoardConfig(dir)
}

const LISTED = {
  operations: {
    [ROUTE_KEEPOUT_OPERATION]: {
      required: [{ flag: "--reference" }, { flag: "--layer" }],
      allowed: [{ flag: "--pad-row-clearance", value: "0.25" }],
    },
  },
}

test("a board without routeKeepouts loads as before and needs no policy entry", () => {
  const config = boardDir({}, { operations: {} })
  expect("routeKeepouts" in config).toBe(false)
  expect(() => requireRouteKeepoutPolicy(config)).not.toThrow()
})

test("a board that declares keep-outs refuses until its policy lists the operation, then holds the argv to it", () => {
  expect(boardDir({ routeKeepouts: [U2] }, LISTED).routeKeepouts).toEqual([U2])
  expect(() => requireRouteKeepoutPolicy(boardDir({ routeKeepouts: [U2] }, { operations: {} }))).toThrow(/has no operations.route-keepout; a run does not perform an operation the approved policy does not govern/)
  expect(() => requireRouteKeepoutPolicy(boardDir({ routeKeepouts: [U2] }, LISTED))).not.toThrow()
  // the band's clearance is the fab floor's, and the policy allows it only at its approved figure
  expect(() => requireRouteKeepoutPolicy(boardDir({ routeKeepouts: [U2] }, LISTED, "clearance = 0.2\n"))).toThrow(/--pad-row-clearance 0.2: the policy allows --pad-row-clearance only at 0.25/)
  expect(() => requireRouteKeepoutPolicy(boardDir({ routeKeepouts: [U2] }, LISTED, "track_width = 0.25\n"))).toThrow(/states no "clearance"/)
  const noBand = { operations: { [ROUTE_KEEPOUT_OPERATION]: { required: [{ flag: "--reference" }, { flag: "--layer" }] } } }
  expect(() => requireRouteKeepoutPolicy(boardDir({ routeKeepouts: [U2] }, noBand))).toThrow(/--pad-row-clearance is neither required nor allowed/)
  expect(() => requireRouteKeepoutPolicy(boardDir({ routeKeepouts: [{ ...U2, keepPadRowOpen: false }] }, noBand))).not.toThrow()
  // a closed pad row has no band, so the fab floor's clearance is not read and need not be stated
  expect(() => requireRouteKeepoutPolicy(boardDir({ routeKeepouts: [{ ...U2, keepPadRowOpen: false }] }, noBand, "track_width = 0.25\n"))).not.toThrow()
})

test("the region argv carries the band's clearance only when the pad row is kept open", () => {
  expect(regionArgv("py", "b.kicad_pcb", U2, 0.25).slice(2)).toEqual(["region", "b.kicad_pcb", "--reference", "U2", "--layer", "F.Cu", "--pad-row-clearance", "0.25"])
  expect(regionArgv("py", "b.kicad_pcb", { ...U2, keepPadRowOpen: false }, null).slice(2)).toEqual(["region", "b.kicad_pcb", "--reference", "U2", "--layer", "F.Cu"])
})

const SQUARE = JSON.stringify({ courtyardAreaMm2: 6, areaMm2: 4, padRow: { bandMm: 1.25 }, polygon: [[0, 0], [2, 0], [2, 2], [0, 2]] })

test("the region's print is taken whole or refused", () => {
  const a = appliedFrom(U2, SQUARE, "t")
  expect(a.name).toBe(routeKeepoutName(U2))
  expect(a.polygon).toEqual([[0, 0], [2, 0], [2, 2], [0, 2]])
  expect(() => appliedFrom({ ...U2, keepPadRowOpen: false }, SQUARE, "t")).toThrow(/keepPadRowOpen is false but the region has pad-row band/)
  expect(() => appliedFrom(U2, JSON.stringify({ courtyardAreaMm2: 6, areaMm2: 4, padRow: {}, polygon: [[0, 0], [1, 1]] }), "t")).toThrow(/no polygon of three or more points/)
  expect(() => appliedFrom(U2, JSON.stringify({ polygon: [] }), "t")).toThrow(/no areaMm2/)
})

const BOARD = '(kicad_pcb\n\t(version 20260206)\n\t(zone\n\t\t(net 0)\n\t\t(name "keepout: MH1 washer keep-out (copper)")\n\t)\n)\n'

test("the rule area forbids tracks and vias on its one layer, and a re-run replaces it and nothing else", () => {
  const a = appliedFrom(U2, SQUARE, "t")
  const form = ruleAreaForm(a)
  expect(form).toContain('(layers "F.Cu")')
  expect(form).toContain(`(name "${routeKeepoutName(U2)}")`)
  for (const line of ["(tracks not_allowed)", "(vias not_allowed)", "(pads allowed)", "(copperpour allowed)", "(footprints allowed)", "(xy 2 2)"]) expect(form).toContain(line)
  const once = withRouteKeepouts(BOARD, "t", [a])
  const twice = withRouteKeepouts(once, "t", [a])
  expect(twice).toBe(once)
  expect(once).toContain("keepout: MH1 washer keep-out (copper)")
  expect(once.split(routeKeepoutName(U2)).length - 1).toBe(1)
  expect(withRouteKeepouts(once, "t", [])).not.toContain("route keepout:")
})

test("the post-route verdict fails on a missing area or any intruder, and passes only on neither", () => {
  const name = routeKeepoutName(U2)
  expect(keepoutVerdict([{ name, problems: [], intruders: [] }]).status).toBe("pass")
  expect(keepoutVerdict([{ name, problems: ["0 zone(s) named it, not one"], intruders: [] }]).detail).toContain("0 zone(s)")
  const via = keepoutVerdict([{ name, problems: [], intruders: [{ kind: "via", net: "/X", at: [1, 2] }] }])
  expect(via.status).toBe("fail")
  expect(via.detail).toContain("a via of /X at (1, 2) lies in it")
})
