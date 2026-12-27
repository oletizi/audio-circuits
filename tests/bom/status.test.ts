import { test, expect } from "bun:test"
import { parseSourceStatus } from "../../tools/bom/status.ts"

const OK: Record<string, unknown> = { lifecycle: "active", stocking: "normally-stocked", seen: "2026-12-27", text: "Active" }

test("parses a valid status", () => {
  const parsed = parseSourceStatus(OK, "x")
  expect(parsed.lifecycle).toBe("active")
  expect(parsed.stocking).toBe("normally-stocked")
  expect(parsed.seen).toBe("2026-12-27")
  expect(parsed.text).toBe("Active")
})

test("refuses a status with a lifecycle outside the vocabulary", () => {
  expect(() => parseSourceStatus({ ...OK, lifecycle: "dead" }, "x")).toThrow(/lifecycle[\s\S]*nrnd/)
})

test("refuses a non-date seen", () => {
  expect(() => parseSourceStatus({ ...OK, seen: "yesterday" }, "x")).toThrow(/seen/)
})
