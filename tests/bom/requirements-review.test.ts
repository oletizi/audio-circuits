import { createHash } from "node:crypto"
import { describe, expect, test } from "bun:test"
import { canonicalRequirementsJson } from "../../tools/bom/requirements.ts"
import type { BoardRequirements } from "../../tools/bom/requirements.ts"
import { checkRequirementsReview } from "../../tools/bom/requirements-review.ts"

const OPERATING = { ambientC: { min: 0, max: 40 }, statement: "Test fixture." }

function requirementsFor(role: "supply" | "control"): BoardRequirements {
  return { positions: { c1: { kind: "role", role, constraints: [], why: "w" } }, couplings: [], operating: OPERATING }
}

function sha(requirements: BoardRequirements): string {
  return createHash("sha256").update(canonicalRequirementsJson(requirements)).digest("hex")
}

function memoryFs(files: Record<string, string>) {
  return {
    exists: (path: string) => path in files,
    readText: (path: string) => {
      const text = files[path]
      if (text === undefined) throw new Error(`no ${path}`)
      return text
    },
  }
}

const REVIEW = "boards/demo/requirements-review.json"

function record(hash: string): string {
  return JSON.stringify({ sha256: hash, reviewer: "reviewer-x", commit: "abc123", verdict: "docs/verdict.md" })
}

describe("checkRequirementsReview", () => {
  test("passes when the sha matches and the verdict exists", () => {
    const requirements = requirementsFor("supply")
    const fs = memoryFs({ [REVIEW]: record(sha(requirements)), "docs/verdict.md": "ok" })
    expect(() => checkRequirementsReview(requirements, REVIEW, fs)).not.toThrow()
  })

  test("refuses requirements edited after review, naming both hashes", () => {
    const reviewed = requirementsFor("supply")
    const edited = requirementsFor("control")
    const fs = memoryFs({ [REVIEW]: record(sha(reviewed)), "docs/verdict.md": "ok" })
    let message = ""
    try {
      checkRequirementsReview(edited, REVIEW, fs)
    } catch (error) {
      message = error instanceof Error ? error.message : String(error)
    }
    expect(message).toContain(sha(reviewed))
    expect(message).toContain(sha(edited))
    expect(message).toContain(REVIEW)
  })

  test("refuses a missing review file", () => {
    expect(() => checkRequirementsReview(requirementsFor("supply"), REVIEW, memoryFs({}))).toThrow(/requirements-review\.json/)
  })

  test("refuses a malformed review file", () => {
    const fs = memoryFs({ [REVIEW]: "{not json" })
    expect(() => checkRequirementsReview(requirementsFor("supply"), REVIEW, fs)).toThrow(/not valid JSON/)
    const partial = memoryFs({ [REVIEW]: JSON.stringify({ sha256: "x" }) })
    expect(() => checkRequirementsReview(requirementsFor("supply"), REVIEW, partial)).toThrow(/reviewer/)
  })

  test("refuses a missing verdict file", () => {
    const requirements = requirementsFor("supply")
    const fs = memoryFs({ [REVIEW]: record(sha(requirements)) })
    expect(() => checkRequirementsReview(requirements, REVIEW, fs)).toThrow(/docs\/verdict\.md/)
  })
})
