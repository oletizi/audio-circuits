// tests/draught/version-range.test.ts
import { expect, test } from "bun:test"
import { readLock } from "../../tools/draught/toolchain.ts"
import {
  assertRange,
  isExactVersion,
  isRange,
  normalizeInstalled,
  pipRequirement,
  satisfiesRange,
} from "../../tools/draught/version-range.ts"

/** G351: the committed lock declares ranges. An exact version there is the thing the owner ruled out. */
test("every version the committed lock declares is a range, not one exact version", () => {
  const exact = Object.entries(readLock())
    .filter(([, spec]) => isExactVersion(spec.version))
    .map(([tool, spec]) => `${tool}: ${spec.version}`)
  expect(exact, "docs/known-gaps.md G351: write these as ranges (^1.2.3, >=1.2.3, *)").toEqual([])
})

test("a caret range accepts a newer patch and minor, and refuses an older version and the next major", () => {
  expect(satisfiesRange("10.0.9", "^10.0.5")).toBe(true)
  expect(satisfiesRange("10.1.0", "^10.0.5")).toBe(true)
  expect(satisfiesRange("10.0.4", "^10.0.5")).toBe(false)
  expect(satisfiesRange("11.0.0", "^10.0.5")).toBe(false)
})

test("a 0.x caret range is held to its minor, as npm holds it", () => {
  expect(satisfiesRange("0.22.7", "^0.22.0")).toBe(true)
  expect(satisfiesRange("0.23.0", "^0.22.0")).toBe(false)
})

test("ImageMagick's numeric -N patch level is read as build metadata, not as a pre-release semver would exclude", () => {
  expect(normalizeInstalled("7.1.2-18")).toBe("7.1.2+18")
  expect(satisfiesRange("7.1.2-18", "^7.1.1")).toBe(true)
  expect(satisfiesRange("7.1.1-47", "^7.1.1")).toBe(true)
  expect(satisfiesRange("7.0.11-3", "^7.1.1")).toBe(false)
})

test("a real pre-release suffix is left as one, so it stays outside an ordinary range", () => {
  expect(normalizeInstalled("10.1.0-rc1")).toBe("10.1.0-rc1")
  expect(satisfiesRange("10.1.0-rc1", "^10.0.5")).toBe(false)
})

test("* accepts any version that was found", () => {
  expect(satisfiesRange("12.3.0", "*")).toBe(true)
  expect(satisfiesRange("11.9", "*")).toBe(true)
})

test("a range the check cannot read is refused by name rather than rejecting every installed version", () => {
  for (const bad of ["any", "latest", "10.0.5.1.2", ">> 1.0.0", ""]) {
    expect(isRange(bad)).toBe(false)
    expect(() => assertRange(bad, "lock: tool.version")).toThrow(/is not an npm version range/)
  }
  for (const good of ["^10.0.5", "~2.5.4", ">=7.1.1", ">=1.2.3 <2.0.0", "1.x", "*", "1.2.3 - 2.0.0", "^1.0.0 || ^2.0.0"]) {
    expect(isRange(good)).toBe(true)
  }
})

test("a range becomes the pip requirement that installs inside it", () => {
  expect(pipRequirement("akcli-kicad", "^0.22.0")).toBe("akcli-kicad>=0.22.0,<0.23.0")
  expect(pipRequirement("numpy", "^2.5.4")).toBe("numpy>=2.5.4,<3.0.0")
  expect(pipRequirement("pkg", "^0.0.3")).toBe("pkg>=0.0.3,<0.0.4")
  expect(pipRequirement("pkg", "~2.5.4")).toBe("pkg>=2.5.4,<2.6.0")
  expect(pipRequirement("pkg", ">=1.2.3")).toBe("pkg>=1.2.3")
  expect(pipRequirement("pkg", "*")).toBe("pkg")
  expect(pipRequirement("pkg", "0.0.1")).toBe("pkg==0.0.1")
})

test("a range pip cannot be given faithfully is refused, not approximated", () => {
  expect(() => pipRequirement("pkg", "1.x")).toThrow(/not a form this translates/)
  expect(() => pipRequirement("pkg", "^1.2")).toThrow(/needs a full major.minor.patch/)
})
