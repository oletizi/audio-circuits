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
  // "Not Recommended for New Designs" is the spec's guess; Mouser sends "NRND".
  for (const lifecycle of ["Not Recommended for New Designs", "Preliminary"]) {
    const mapped = mapMouserStatus(lifecycle, "10 In Stock", SEEN)
    expect(mapped.lifecycle).toBe("unknown")
    expect(mapped.text).toContain(lifecycle)
  }
})

test("Mouser New Product and New At Mouser beside stock are active: a newly introduced line is active", () => {
  for (const lifecycle of ["New Product", "New At Mouser"]) {
    expect(mapMouserStatus(lifecycle, "10 In Stock", SEEN)).toEqual({
      lifecycle: "active",
      stocking: "normally-stocked",
      seen: SEEN,
      text: `LifecycleStatus: ${lifecycle}; Availability: 10 In Stock`,
    })
  }
})

test("Mouser New Product without stock is unknown", () => {
  expect(mapMouserStatus("New Product", "None", SEEN)).toEqual({
    lifecycle: "unknown",
    stocking: "unknown",
    seen: SEEN,
    text: "LifecycleStatus: New Product; Availability: None",
  })
  expect(mapMouserStatus("New At Mouser", "0 In Stock", SEEN).lifecycle).toBe("unknown")
})

test("Mouser 0 In Stock is not normally-stocked: with a null lifecycle it is unknown/unknown", () => {
  expect(mapMouserStatus(undefined, "0 In Stock", SEEN)).toEqual({
    lifecycle: "unknown",
    stocking: "unknown",
    seen: SEEN,
    text: "Availability: 0 In Stock",
  })
  expect(mapMouserStatus("NRND", "0 In Stock", SEEN).stocking).toBe("unknown")
})

test("Mouser Non-Stocked is non-stocked (not seen in a capture; the owner reports the website shows it)", () => {
  expect(mapMouserStatus(undefined, "Non-Stocked", SEEN)).toEqual({
    lifecycle: "unknown",
    stocking: "non-stocked",
    seen: SEEN,
    text: "Availability: Non-Stocked",
  })
})

test("Mouser states nothing: unknown / unknown with empty text", () => {
  expect(mapMouserStatus(undefined, undefined, SEEN)).toEqual({
    lifecycle: "unknown",
    stocking: "unknown",
    seen: SEEN,
    text: "",
  })
})
