import { describe, expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { createHash } from "node:crypto"
import { loadVendorManifest, vendorModelPath, verifyVendorEntry } from "../../tools/cad/vendor.ts"
import { runGeometry, checkDims } from "../../tools/cad/geometry.ts"
import { tmpDir } from "./fixtures.ts"

const T = 600_000

describe("vendorModelPath", () => {
  const dir = tmpDir("cad-vendor-")
  const payload = path.join(dir, "payload.step")
  fs.writeFileSync(payload, "ISO-10303-21;\nEND-ISO-10303-21;\n")
  const actual = createHash("sha256").update(fs.readFileSync(payload)).digest("hex")
  const wrong = "0".repeat(64)

  function manifest(sha: string): string {
    const file = path.join(dir, `manifest-${sha.slice(0, 4)}.json`)
    const entry = {
      name: "fixture",
      mpn: "X",
      manufacturer: "Y",
      url: `file://${payload}`,
      sha256: sha,
      fetched: "2026-12-20",
      terms: "none shown",
      transform: { offset: [0, 0, 0], rotate: [0, 0, 0], scale: [1, 1, 1] },
      checks: [],
      datums: [],
    }
    fs.writeFileSync(file, JSON.stringify([entry]))
    return file
  }

  test("a manual entry that is not in the cache throws with the URL and the cache path, and never fetches", () => {
    const file = path.join(dir, "manifest-manual.json")
    const entry = {
      name: "manual-fixture",
      mpn: "X",
      manufacturer: "Y",
      url: `file://${payload}`,
      sha256: actual,
      fetched: "2026-12-20",
      terms: "none shown",
      manual: "the maker blocks automated downloads",
      transform: { offset: [0, 0, 0], rotate: [0, 0, 0], scale: [1, 1, 1] },
      checks: [],
      datums: [],
    }
    fs.writeFileSync(file, JSON.stringify([entry]))
    const cacheDir = path.join(dir, "cache-manual")
    let message = ""
    try {
      vendorModelPath("manual-fixture", { manifest: file, cacheDir })
    } catch (e) {
      message = e instanceof Error ? e.message : String(e)
    }
    expect(message).toContain(`file://${payload}`)
    expect(message).toContain(path.join(cacheDir, "manual-fixture.download"))
    expect(message).toContain("by hand")
    expect(fs.existsSync(path.join(cacheDir, "manual-fixture.download"))).toBe(false)
    fs.mkdirSync(cacheDir, { recursive: true })
    fs.copyFileSync(payload, path.join(cacheDir, "manual-fixture.download"))
    expect(fs.readFileSync(vendorModelPath("manual-fixture", { manifest: file, cacheDir }), "utf8")).toContain("ISO-10303-21")
  })

  test("a checksum mismatch is refused with both hashes and the URL", () => {
    const opts = { manifest: manifest(wrong), cacheDir: path.join(dir, "cache-a") }
    let message = ""
    try {
      vendorModelPath("fixture", opts)
    } catch (e) {
      message = e instanceof Error ? e.message : String(e)
    }
    expect(message).toContain(wrong)
    expect(message).toContain(actual)
    expect(message).toContain(`file://${payload}`)
    expect(message).toContain("update cad/models/vendor.json")
  })

  test("a matching checksum returns the cached file, and a corrupted cache is refused", () => {
    const opts = { manifest: manifest(actual), cacheDir: path.join(dir, "cache-b") }
    const p = vendorModelPath("fixture", opts)
    expect(fs.readFileSync(p, "utf8")).toContain("ISO-10303-21")
    fs.writeFileSync(p, "tampered")
    expect(() => vendorModelPath("fixture", opts)).toThrow(actual)
  })

  test("an extracted archive member that was altered is replaced from the pinned zip", () => {
    const zip = path.join(dir, "bundle.zip")
    fs.rmSync(zip, { force: true })
    const made = spawnSync("zip", ["-j", "-q", zip, payload])
    if (made.status !== 0) throw new Error(`the zip command is required by this test: ${String(made.stderr)}`)
    const zsha = createHash("sha256").update(fs.readFileSync(zip)).digest("hex")
    const file = path.join(dir, "manifest-zip.json")
    const base: unknown = JSON.parse(fs.readFileSync(manifest(actual), "utf8"))
    if (!Array.isArray(base)) throw new Error("fixture manifest is not an array")
    fs.writeFileSync(file, JSON.stringify([{ ...base[0], url: `file://${zip}`, sha256: zsha, archive_member: "payload.step" }]))
    const opts = { manifest: file, cacheDir: path.join(dir, "cache-z") }
    const p = vendorModelPath("fixture", opts)
    fs.writeFileSync(p, "tampered")
    expect(fs.readFileSync(vendorModelPath("fixture", opts), "utf8")).toContain("ISO-10303-21")
  })

  test("an unknown name is refused, listing the known names", () => {
    const opts = { manifest: manifest(actual), cacheDir: path.join(dir, "cache-c") }
    expect(() => vendorModelPath("nope", opts)).toThrow(/nope.*fixture/s)
  })
})

describe("the committed manifest", () => {
  const entries = loadVendorManifest()

  test("names the NMJ6HCD2 and the Daisy Seed, each with a public https URL", () => {
    for (const e of entries) expect(e.url.startsWith("https://")).toBe(true)
    expect(entries.map((e) => e.name)).toContain("neutrik-nmj6hcd2")
    expect(entries.map((e) => e.name)).toContain("daisy-seed")
  })

  test("every entry downloads and matches its sha256", () => {
    for (const e of entries) {
      expect(fs.existsSync(vendorModelPath(e.name))).toBe(true)
    }
  }, T)

  test("every entry that is not rejected passes its dimension checks", () => {
    for (const e of entries) {
      if (e.rejected !== undefined) continue
      const g = runGeometry(vendorModelPath(e.name), e.transform)
      expect(checkDims(g, e.checks)).toEqual([])
    }
  }, T)

  test("a rejected entry still fails the checks its note cites, so the note stays true", () => {
    for (const e of entries) {
      if (e.rejected === undefined) continue
      const g = runGeometry(vendorModelPath(e.name), e.transform)
      expect(checkDims(g, e.checks).length).toBeGreaterThan(0)
    }
  }, T)

  test("verifyVendorEntry reports a datum with no citation", () => {
    const e = entries[0]
    if (e === undefined) throw new Error("manifest is empty")
    expect(verifyVendorEntry({ ...e, datums: [{ name: "x", mm: 1, cite: "" }] })).toContain("datum x has no cite")
  })
})
