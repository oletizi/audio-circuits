/**
 * The field readers bom.json's parsers share (tools/bom/board-bom.ts, tools/bom/board-bom-picks.ts).
 * Each refusal names the file (`where`) and the field (`what`); nothing is defaulted.
 */
import { isRecord } from "../perfboard/guards.ts"
import { requireIsoDate } from "./status.ts"

export function requireRecord(value: unknown, what: string, where: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error(`${where}: ${what} is a ${typeof value}, not an object.`)
  }
  return value
}

export function requireNonEmptyString(value: unknown, what: string, where: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${where}: ${what} is missing or not a non-empty string.`)
  }
  return value
}

export function requireFiniteNumber(value: unknown, what: string, where: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${where}: ${what} is missing or not a finite number.`)
  }
  return value
}

/** A "YYYY-MM-DD" date that exists on the calendar. */
export function requireDate(value: unknown, what: string, where: string): string {
  return requireIsoDate(value, what, where)
}

/** Refuses any field of `record` not in `allowed`, naming it and what the object holds. */
export function refuseUnknownFields(
  record: Record<string, unknown>, allowed: ReadonlySet<string>, what: string, where: string,
): void {
  for (const field of Object.keys(record)) {
    if (!allowed.has(field)) {
      throw new Error(`${where}: ${what}.${field} is not a field of ${what}; it holds only ${[...allowed].join(", ")}.`)
    }
  }
}
