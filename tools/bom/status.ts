/**
 * A supplier's own statement of a part's availability, captured with the date it was seen.
 * Two axes, because a part can be `active` and still not held in stock (`non-stocked`,
 * `factory-order`): lifecycle is the manufacturer's word, stocking is the distributor's.
 * `text` keeps the site's own words so a classification can be re-checked against them.
 */
import { isRecord } from "../perfboard/guards.ts"

export const LIFECYCLE_LIST = ["active", "nrnd", "last-time-buy", "obsolete", "unknown"] as const
export type Lifecycle = (typeof LIFECYCLE_LIST)[number]

export const STOCKING_LIST = ["normally-stocked", "non-stocked", "factory-order", "unknown"] as const
export type Stocking = (typeof STOCKING_LIST)[number]

export interface SourceStatus {
  readonly lifecycle: Lifecycle
  readonly stocking: Stocking
  /** YYYY-MM-DD. */
  readonly seen: string
  /** The site's own words. */
  readonly text: string
}

function isLifecycle(value: string): value is Lifecycle {
  return LIFECYCLE_LIST.some((item) => item === value)
}

function isStocking(value: string): value is Stocking {
  return STOCKING_LIST.some((item) => item === value)
}

function requireText(value: unknown, what: string, where: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${where}: ${what} is missing or not a non-empty string.`)
  }
  return value
}

/** `text` may be empty: a site that states nothing is `unknown`/`unknown` with `text: ""`
 * (tools/suppliers/status-map.ts), and `unknown` never qualifies. It must still be present. */
function requireString(value: unknown, what: string, where: string): string {
  if (typeof value !== "string") {
    throw new Error(`${where}: ${what} is missing or not a string (use "" when the site states nothing).`)
  }
  return value
}

const ISO_DATE_PATTERN = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/

/** Rejects a syntactically matching but impossible date such as 2026-02-30. */
export function requireIsoDate(value: unknown, what: string, where: string): string {
  const text = requireText(value, what, where)
  const match = ISO_DATE_PATTERN.exec(text)
  if (match !== null) {
    const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
    const date = new Date(Date.UTC(year, month - 1, day))
    if (date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day) {
      return text
    }
  }
  throw new Error(`${where}: ${what} "${text}" is not a valid "YYYY-MM-DD" date.`)
}

export function parseSourceStatus(value: unknown, where: string): SourceStatus {
  if (!isRecord(value)) {
    throw new Error(`${where}: status is a ${typeof value}, not an object.`)
  }
  const lifecycle = requireText(value["lifecycle"], "status.lifecycle", where)
  if (!isLifecycle(lifecycle)) {
    throw new Error(
      `${where}: status.lifecycle "${lifecycle}" is not one of ${LIFECYCLE_LIST.join(", ")}. It is not ` +
        'defaulted: record "unknown" if the site does not say.',
    )
  }
  const stocking = requireText(value["stocking"], "status.stocking", where)
  if (!isStocking(stocking)) {
    throw new Error(
      `${where}: status.stocking "${stocking}" is not one of ${STOCKING_LIST.join(", ")}. It is not ` +
        'defaulted: record "unknown" if the site does not say.',
    )
  }
  return {
    lifecycle,
    stocking,
    seen: requireIsoDate(value["seen"], "status.seen", where),
    text: requireString(value["text"], "status.text", where),
  }
}
