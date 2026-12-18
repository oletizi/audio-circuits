import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { readSoundSketchPin } from "../../tools/soundsketch/acquire.ts"

const ROOT = path.resolve(import.meta.dir, "..", "..")

function tmpPin(body: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sspin-"))
  const file = path.join(dir, "soundsketch.pin")
  fs.writeFileSync(file, body)
  return file
}

describe("soundsketch.pin", () => {
  test("the committed pin names our fork, upstream, and a full sha", () => {
    const pin = readSoundSketchPin(path.join(ROOT, "soundsketch.pin"))
    expect(pin.repo).toBe("https://github.com/oletizi/SoundSketch.git")
    expect(pin.upstream).toBe("https://github.com/GuitarML/SoundSketch.git")
    expect(pin.commit).toMatch(/^[0-9a-f]{40}$/)
  })

  test("a missing field is refused by name, not defaulted", () => {
    const file = tmpPin("repo a\ncommit " + "0".repeat(40) + "\n")
    expect(() => readSoundSketchPin(file)).toThrow(/missing required field "upstream"/)
  })

  test("a short sha or branch is refused", () => {
    const file = tmpPin("repo a\nupstream b\ncommit main\n")
    expect(() => readSoundSketchPin(file)).toThrow(/not a full 40-hex sha/)
  })

  test("comments and blank lines are skipped", () => {
    const file = tmpPin("# c\n\nrepo a\nupstream b\ncommit " + "a".repeat(40) + "\n")
    expect(readSoundSketchPin(file).repo).toBe("a")
  })
})
