/**
 * THE h7 SEED PROTOTYPE'S THREE BOARDS, AGAINST THE MODEL (plan 2, Task 5).
 *
 * The main board and the two hung footswitch boards are written by `make -C <board-dir> pcb-populate` from
 * `h7SeedPrototype()` restricted to each board's refs (`BOARD_PARTITION`). These tests read the COMMITTED
 * boards: a board a person or a later step changed is checked as it is on disk, not as it was generated.
 *
 * KiCad's schematic parity cannot stand in for this: the drawn pages are one schematic for the whole model,
 * and each board holds a third of it. `boardAgainstModel` is the replacement, and it checks footprint
 * identity, the two-way pad inventory and every pad's net, NC pads included (`tests/pcb/board-model-check.test.ts`
 * holds its negative controls).
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { DESIGNATORS, h7SeedPrototype } from "../../circuits/h7-seed-prototype/board.ts"
import { MANIFEST } from "../../circuits/h7-seed-prototype/manifest.ts"
import { BOARD_PARTITION, HUNG_BOARD_PARTS } from "../../circuits/h7-seed-prototype/layout/partition.ts"
import { H7_MODEL_CONTEXT } from "../../circuits/h7-seed-prototype/layout/model-boards.ts"
import { POWER_NETS } from "../../circuits/h7-seed-prototype/layout/net-classes.ts"
import { boardPath, loadPcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { boardAgainstModel, readBoardFootprints } from "../../tools/pcb/board-model-check.ts"
import { modelPartitionJson, MODEL_PARTITION_FILE } from "../../tools/pcb/model-partition.ts"
import { verifyFabStandard } from "../../tools/pcb/fab-standard.ts"
import { isInClass, surveyNetClasses } from "../../tools/pcb/netclass-survey.ts"

const PCB = path.resolve(import.meta.dir, "../../circuits/h7-seed-prototype/pcb")
const BOARDS = ["main", "fsw1", "fsw2"] as const

const network = h7SeedPrototype()

describe("the partition", () => {
  test("the partition covers every model part exactly once", () => {
    const all = Object.values(BOARD_PARTITION).flat()
    expect(new Set(all).size).toBe(all.length)
    const modelRefs = network.components.map((c) => {
      const ref = DESIGNATORS[c.id]
      if (ref === undefined) throw new Error(`model component ${c.id} has no designator`)
      return ref
    })
    expect([...all].sort()).toEqual([...modelRefs].sort())
  })
  test("each hung board holds its footswitch and the header it hangs from, by the model's ids", () => {
    expect(HUNG_BOARD_PARTS).toEqual({
      fsw1: { panel_sw_fsw1: "SW7", panel_j_fsw1_hung: "J13" },
      fsw2: { panel_sw_fsw2: "SW8", panel_j_fsw2_hung: "J15" },
    })
    expect(BOARD_PARTITION.fsw1).toEqual(["J13", "SW7"])
    expect(BOARD_PARTITION.fsw2).toEqual(["J15", "SW8"])
  })
  test("every not-fitted part of seed-default, and every option of every alternative, is on the main board", () => {
    const main = new Set(BOARD_PARTITION.main)
    const ids = [...MANIFEST.notFitted["seed-default"], ...MANIFEST.alternatives.flatMap((a) => Object.values(a.options).flat())]
    expect(ids.length).toBeGreaterThan(0)
    const onBoard = new Set(readBoardFootprints(boardPath(loadPcbBoardConfig(path.join(PCB, "main")))).map((f) => f.ref))
    for (const id of ids) {
      const ref = DESIGNATORS[id]
      expect({ id, ref, inPartition: ref !== undefined && main.has(ref), onBoard: ref !== undefined && onBoard.has(ref) })
        .toEqual({ id, ref, inPartition: true, onBoard: true })
    }
  })
})

for (const name of BOARDS) describe(`the ${name} board`, () => {
  const config = loadPcbBoardConfig(path.join(PCB, name))
  const refs = BOARD_PARTITION[name]

  test("each populated board agrees with the model restricted to its refs", () => {
    const result = boardAgainstModel(boardPath(config), network, DESIGNATORS, refs, H7_MODEL_CONTEXT)
    expect(result).toEqual({
      missingParts: [],
      extraParts: [],
      footprintMismatches: [],
      missingPads: [],
      extraPads: [],
      padNetMismatches: [],
      ncConnected: [],
      exemptPadsNetted: [],
    })
    // Not vacuous: the board holds every ref the partition gives it.
    expect(readBoardFootprints(boardPath(config)).map((f) => f.ref).sort()).toEqual([...refs].sort())
  })

  test("the committed model partition is the model's, and two generations are byte-identical", () => {
    const first = modelPartitionJson(network, DESIGNATORS, refs, H7_MODEL_CONTEXT)
    const second = modelPartitionJson(h7SeedPrototype(), DESIGNATORS, [...refs].reverse(), H7_MODEL_CONTEXT)
    expect(second).toBe(first)
    expect(fs.readFileSync(path.join(config.dir, MODEL_PARTITION_FILE), "utf8")).toBe(first)
  })

  test("the fab standard holds on each .kicad_pro, with the board's power nets in Power and no other net", () => {
    verifyFabStandard(path.join(config.dir, `${config.basename}.kicad_pro`))
    const survey = surveyNetClasses(boardPath(config))
    const power = Object.keys(survey.nets).filter((net) => POWER_NETS.includes(net))
    expect(power).toContain("GND")
    for (const net of Object.keys(survey.nets)) {
      expect({ net, power: isInClass(survey, net, "Power") }).toEqual({ net, power: POWER_NETS.includes(net) })
    }
    expect(survey.classes["Power"]).toEqual({ trackWidthMm: 0.5, clearanceMm: 0.25, viaDiameterMm: 0.8 })
    expect(survey.classes["Default"]).toEqual({ trackWidthMm: 0.3, clearanceMm: 0.25, viaDiameterMm: 0.8 })
  })

  test("the .kicad_pro Power class is CR-SEED-POWER-NETCLASS's list, restricted to the board's nets", () => {
    const project: unknown = JSON.parse(fs.readFileSync(path.join(config.dir, `${config.basename}.kicad_pro`), "utf8"))
    const settings = typeof project === "object" && project !== null && "net_settings" in project ? project.net_settings : undefined
    const patterns = typeof settings === "object" && settings !== null && "netclass_patterns" in settings ? settings.netclass_patterns : undefined
    if (!Array.isArray(patterns)) throw new Error(`${config.basename}.kicad_pro has no net_settings.netclass_patterns list`)
    const power = patterns
      .filter((p: unknown) => typeof p === "object" && p !== null && "netclass" in p && p.netclass === "Power")
      .map((p: unknown) => (typeof p === "object" && p !== null && "pattern" in p ? p.pattern : undefined))
    const boardNets = new Set(readBoardFootprints(boardPath(config)).flatMap((f) => f.pads.map((p) => p.net)))
    expect([...power].sort()).toEqual(POWER_NETS.filter((n) => boardNets.has(n)).sort())
    // The main board carries every rail in the ruling, so there the class is the whole list.
    if (name === "main") expect([...power].sort()).toEqual([...POWER_NETS].sort())
  })
})
