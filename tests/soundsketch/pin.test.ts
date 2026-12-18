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
  test("the committed pin names our fork, upstream, and our working branch", () => {
    const pin = readSoundSketchPin(path.join(ROOT, "soundsketch.pin"))
    expect(pin.repo).toBe("git@github.com:oletizi/SoundSketch.git")
    expect(pin.upstream).toBe("https://github.com/GuitarML/SoundSketch.git")
    expect(pin.branch).toBe("audio-circuits")
  })

  test("a missing field is refused by name, not defaulted", () => {
    expect(() => readSoundSketchPin(tmpPin("repo a\nbranch b\n"))).toThrow(/missing required field "upstream"/)
    expect(() => readSoundSketchPin(tmpPin("repo a\nupstream b\n"))).toThrow(/missing required field "branch"/)
  })

  test("a sha in place of a branch is refused, since it would detach HEAD", () => {
    expect(() => readSoundSketchPin(tmpPin("repo a\nupstream b\nbranch 55d02e6\n"))).toThrow(/looks like a commit sha/)
  })

  test("a leftover commit field is refused by name", () => {
    const body = "repo a\nupstream b\nbranch c\ncommit " + "a".repeat(40) + "\n"
    expect(() => readSoundSketchPin(tmpPin(body))).toThrow(/has a "commit" field/)
  })

  test("comments and blank lines are skipped", () => {
    expect(readSoundSketchPin(tmpPin("# c\n\nrepo a\nupstream b\nbranch c\n")).branch).toBe("c")
  })
})
