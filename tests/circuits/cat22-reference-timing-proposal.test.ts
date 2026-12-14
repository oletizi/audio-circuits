import { describe, expect, test } from "bun:test"
import type { TimingJob } from "../../tools/cat22-reference/sensitivity.ts"
import { afterDriveProposal, PROPOSAL_STATUS } from "../../tools/cat22-reference/timing-proposal.ts"
import { c6Steps } from "../../tools/cat22-reference/timing.ts"
import type { C6Record, Crossing, Measure } from "../../tools/cat22-reference/timing.ts"

const IDS = ["nominal", "leakage-x0.1", "leakage-x10", "vto-2", "vto-4", "idss-1", "idss-2"]
const A = ["leakage-x0.1", "leakage-x10", "vto-2", "idss-1", "idss-2"]
const B = [...A.slice(0, 3), "vto-4", ...A.slice(3)]

const resolved = (seconds: number): Crossing => ({ status: "resolved", seconds })
const instantaneous: Crossing = { status: "instantaneous", seconds: null }
const m = (t10: Crossing, t90: Crossing, resolutionLimited = false): Measure => ({ t10, t90, resolutionLimited })

// afterDrive t10 = 4 ms x scale, t90 = 40 ms x scale at 1 kHz; raw instantaneous.
function records(scale: number, over: Partial<C6Record> = {}): C6Record[] {
  return c6Steps().map((step) => ({
    ...step, raw: m(instantaneous, instantaneous), afterDrive: m(resolved(0.004 * scale), resolved(0.04 * scale)),
    peakProgress: 1.5, preSettled: true, preRelativeChange: 0, settled: true, relativeChange: 0, finalRms: 0.01,
    envelope: { firstSeconds: 0, periodSeconds: 0.001, rms: [] }, wallSeconds: 0, ...over,
  }))
}

const SCALES: Readonly<Record<string, number>> = {
  nominal: 1, "leakage-x0.1": 1.02, "leakage-x10": 0.95, "vto-2": 1.0731, "vto-4": 3, "idss-1": 1, "idss-2": 1.03,
}

function jobs(over: (id: string) => Partial<C6Record> = () => ({})): TimingJob[] {
  return IDS.map((id) => ({ variant: "studio-trick", frequencyHz: 1000, perturbation: id, records: records(SCALES[id] ?? 1, over(id)) }))
}

describe("afterDrive timing proposal", () => {
  test("A leaves VTO -4 V out; B includes it; each is the largest spread rounded up", () => {
    const a = afterDriveProposal("A", jobs(), IDS, A)
    const b = afterDriveProposal("B", jobs(), IDS, B)
    expect(a.status).toBe(PROPOSAL_STATUS)
    expect(PROPOSAL_STATUS).toMatch(/^not approved \(operator decision 2026-12-11/)
    expect(PROPOSAL_STATUS).toContain("evidence of hardware uncertainty")
    expect(a.perturbations).not.toContain("vto-4")
    expect(b.perturbations).toContain("vto-4")
    expect(a.maximum?.spread).toBeCloseTo(0.0731, 9)
    expect(a.maximum?.perturbation).toBe("vto-2")
    expect(a.proposedPercent).toBe(8)
    expect(b.maximum?.spread).toBeCloseTo(2, 9)
    expect(b.maximum?.perturbation).toBe("vto-4")
    expect(b.proposedPercent).toBe(200)
    expect(a.maximum?.at).toBe("studio-trick 1000 Hz up10/away t10")
    expect(a.validNominalTimes).toBe(16)
    expect(a.spreadsComputed).toBe(16)
    expect(a.maximum?.perturbedValid).toBe(5)
    expect(b.maximum?.perturbedTotal).toBe(6)
    expect(a.reason).toBeNull()
  })

  test("an exact whole percent is not rounded past itself", () => {
    const exact = jobs().map((j) => (j.perturbation === "vto-2" ? { ...j, records: records(1.05) } : j))
    expect(afterDriveProposal("A", exact, IDS, A).proposedPercent).toBe(5)
  })

  test("exclusions are counted by reason over the nominal and the set's perturbed times", () => {
    const p = afterDriveProposal("A", jobs((id) => (id === "idss-1" ? { settled: false } : {})), IDS, A)
    expect(p.exclusionsByReason).toEqual({ "the post-step level did not settle": 16 })
    expect(p.spreads.every((s) => s.perturbedValid === 4)).toBe(true)
  })

  test("no valid afterDrive time gives null with a reason, not 0", () => {
    const p = afterDriveProposal("A", jobs(() => ({ afterDrive: m(resolved(0.0006), resolved(0.0014), true) })), IDS, A)
    expect(p.proposedPercent).toBeNull()
    expect(p.maximum).toBeNull()
    expect(p.reason).toBe("no valid afterDrive spread over this perturbation set")
    expect(p.validNominalTimes).toBe(0)
    expect(p.spreadsComputed).toBe(0)
  })

  test("a perturbation not in the jobs, or nominal, is refused", () => {
    expect(() => afterDriveProposal("A", jobs(), IDS, ["vto-9"])).toThrow(/vto-9/)
    expect(() => afterDriveProposal("A", jobs(), IDS, ["nominal"])).toThrow(/nominal/)
  })
})
