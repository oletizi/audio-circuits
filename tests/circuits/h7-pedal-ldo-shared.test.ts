/**
 * The pedal's 5 V LDO is one helper both boards call (h7 carrier loopback plan, Task 2). The fixture is
 * the JSON of `ldoVmidBlock()` taken before the helper was factored out of it.
 */
import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { ldo5v, ldoVmidBlock } from "../../circuits/h7-platform/pedal/ldo-vmid.ts"

describe("the shared 5 V LDO", () => {
  test("ldoVmidBlock is unchanged by the factoring", () => {
    const before: unknown = JSON.parse(readFileSync(join(import.meta.dir, "../fixtures/h7-pedal-ldo-vmid-block.json"), "utf8"))
    expect(JSON.parse(JSON.stringify(ldoVmidBlock()))).toEqual(before)
  })

  test("ldo5v puts the LDO on the nets it is given", () => {
    const parts = ldo5v("VIN_IN", "5V_A_CODEC")
    expect(parts.map((c) => c.id)).toEqual(["u_ldo", "r_ldot", "r_ldob", "c_lin", "c_lout", "c_nr", "c_ff"])
    const unit = parts.find((c) => c.id === "u_ldo")?.units?.[0]
    if (unit === undefined) throw new Error("ldo5v returned no u_ldo unit")
    expect(unit.pins["8"]).toEqual({ kind: "net", net: "VIN_IN" })
    expect(unit.pins["5"]).toEqual({ kind: "net", net: "VIN_IN" })
    expect(unit.pins["1"]).toEqual({ kind: "net", net: "5V_A_CODEC" })
  })
})
