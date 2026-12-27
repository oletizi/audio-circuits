/**
 * The review record binding a board's requirements to a reviewer's verdict.
 *
 * `boards/<board>/requirements-review.json` holds
 *   { "sha256", "reviewer", "commit", "verdict" }
 * where `sha256` is over `canonicalRequirementsJson` and `verdict` is a repo-relative path.
 * Requirements edited after review no longer match, so the check refuses until a reviewer that
 * did not propose them reviews again (spec Settled 4).
 */
import { createHash } from "node:crypto"
import { isRecord } from "../perfboard/guards.ts"
import { canonicalRequirementsJson } from "./requirements.ts"
import type { BoardRequirements } from "./requirements.ts"

export interface RequirementsReviewFs {
  exists(path: string): boolean
  readText(path: string): string
}

function field(record: Record<string, unknown>, name: string, reviewFile: string): string {
  const value = record[name]
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(
      `${reviewFile}: "${name}" is missing or not a non-empty string. The record holds ` +
        "sha256, reviewer, commit and verdict; none is defaulted.",
    )
  }
  return value
}

export function checkRequirementsReview(
  requirements: BoardRequirements,
  reviewFile: string,
  fs: RequirementsReviewFs,
): void {
  if (!fs.exists(reviewFile)) {
    throw new Error(
      `${reviewFile}: no requirements review record. A reviewer that did not propose the requirements ` +
        "must review them and commit this file (sha256, reviewer, commit, verdict); it is not defaulted.",
    )
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(fs.readText(reviewFile))
  } catch (error) {
    throw new Error(`${reviewFile}: not valid JSON (${error instanceof Error ? error.message : String(error)}).`)
  }
  if (!isRecord(parsed)) throw new Error(`${reviewFile}: is a ${typeof parsed}, not an object.`)
  const reviewed = field(parsed, "sha256", reviewFile)
  field(parsed, "reviewer", reviewFile)
  field(parsed, "commit", reviewFile)
  const verdict = field(parsed, "verdict", reviewFile)
  if (!fs.exists(verdict)) {
    throw new Error(`${reviewFile}: its verdict file ${verdict} does not exist. Commit the reviewer's verdict there.`)
  }
  const actual = createHash("sha256").update(canonicalRequirementsJson(requirements)).digest("hex")
  if (reviewed !== actual) {
    throw new Error(
      `${reviewFile}: the requirements were edited after review. Reviewed sha256 ${reviewed}; the ` +
        `requirements now hash to ${actual}. Have them reviewed again and update the record.`,
    )
  }
}
