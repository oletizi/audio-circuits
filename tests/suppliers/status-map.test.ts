/**
 * The supplier-status mapping, with the exact strings the live captures of 2026-12-27
 * carried (tests/suppliers/fixtures/status/, and the header of tools/suppliers/status-map.ts).
 */
import { test, expect } from "bun:test"
import { mapDigikeyStatus, mapMouserStatus } from "../../tools/suppliers/status-map.ts"

const SEEN = "2026-12-27"

test("Digi-Key Active and normally stocking is active / normally-stocked", () => {
  expect(mapDigikeyStatus("Active", true, SEEN)).toEqual({
    lifecycle: "active",
    stocking: "normally-stocked",
    seen: SEEN,
    text: "ProductStatus: Active; NormallyStocking: true",
  })
})

test("Digi-Key lifecycle strings as captured", () => {
  expect(mapDigikeyStatus("Not For New Designs", true, SEEN).lifecycle).toBe("nrnd")
  expect(mapDigikeyStatus("Last Time Buy", true, SEEN).lifecycle).toBe("last-time-buy")
  expect(mapDigikeyStatus("Obsolete", false, SEEN).lifecycle).toBe("obsolete")
  expect(mapDigikeyStatus("Discontinued at DigiKey", false, SEEN).lifecycle).toBe("obsolete")
})

test("Digi-Key not normally stocking is non-stocked, whatever the lifecycle", () => {
  expect(mapDigikeyStatus("Active", false, SEEN)).toEqual({
    lifecycle: "active",
    stocking: "non-stocked",
    seen: SEEN,
    text: "ProductStatus: Active; NormallyStocking: false",
  })
})

test("Digi-Key: a string not captured is unknown, and text keeps it", () => {
  // "Discontinued at Digi-Key" (hyphenated) is the spec's guess; the site sends "DigiKey".
  for (const status of ["Discontinued at Digi-Key", "Preliminary", "active"]) {
    const mapped = mapDigikeyStatus(status, true, SEEN)
    expect(mapped.lifecycle).toBe("unknown")
    expect(mapped.text).toContain(status)
  }
})

test("Digi-Key states nothing: unknown / unknown with empty text", () => {
  expect(mapDigikeyStatus(undefined, undefined, SEEN)).toEqual({
    lifecycle: "unknown",
    stocking: "unknown",
    seen: SEEN,
    text: "",
  })
})

test("Mouser null lifecycle with stock is active / normally-stocked (null is what Mouser sends for an active part)", () => {
  expect(mapMouserStatus(undefined, "51524 In Stock", SEEN)).toEqual({
    lifecycle: "active",
    stocking: "normally-stocked",
    seen: SEEN,
    text: "Availability: 51524 In Stock",
  })
})

test("Mouser null lifecycle without stock is unknown: Mouser sends null for parts it no longer sells too", () => {
  expect(mapMouserStatus(undefined, "None", SEEN)).toEqual({
    lifecycle: "unknown",
    stocking: "unknown",
    seen: SEEN,
    text: "Availability: None",
  })
  expect(mapMouserStatus(undefined, "4283 On Order", SEEN).stocking).toBe("unknown")
})

test("Mouser lifecycle strings as captured", () => {
  expect(mapMouserStatus("NRND", "2533 In Stock", SEEN)).toEqual({
    lifecycle: "nrnd",
    stocking: "normally-stocked",
    seen: SEEN,
    text: "LifecycleStatus: NRND; Availability: 2533 In Stock",
  })
  expect(mapMouserStatus("End of Life", "30077 In Stock", SEEN).lifecycle).toBe("last-time-buy")
  expect(mapMouserStatus("Obsolete", undefined, SEEN)).toEqual({
    lifecycle: "obsolete",
    stocking: "unknown",
    seen: SEEN,
    text: "LifecycleStatus: Obsolete",
  })
})

test("Mouser Factory Special Order is factory-order stocking even with stock on hand", () => {
  expect(mapMouserStatus("Factory Special Order", "4763 In Stock", SEEN)).toEqual({
    lifecycle: "unknown",
    stocking: "factory-order",
    seen: SEEN,
    text: "LifecycleStatus: Factory Special Order; Availability: 4763 In Stock",
  })
})

test("Mouser: any other string is unknown, and text keeps it", () => {
  // "Non-Stocked" and "Not Recommended for New Designs" are the spec's guesses; no capture
  // carried either. "New Product" and "New At Mouser" were captured and are not mapped.
  for (const lifecycle of ["New Product", "New At Mouser", "Not Recommended for New Designs"]) {
    const mapped = mapMouserStatus(lifecycle, "10 In Stock", SEEN)
    expect(mapped.lifecycle).toBe("unknown")
    expect(mapped.text).toContain(lifecycle)
  }
  const nonStocked = mapMouserStatus(undefined, "Non-Stocked", SEEN)
  expect(nonStocked).toEqual({ lifecycle: "unknown", stocking: "unknown", seen: SEEN, text: "Availability: Non-Stocked" })
})

test("Mouser states nothing: unknown / unknown with empty text", () => {
  expect(mapMouserStatus(undefined, undefined, SEEN)).toEqual({
    lifecycle: "unknown",
    stocking: "unknown",
    seen: SEEN,
    text: "",
  })
})
