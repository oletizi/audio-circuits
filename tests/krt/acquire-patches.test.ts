/**
 * The pinned engine's committed patches (krt.pin `patch` lines): applied after checkout, refused loudly when they
 * no longer apply, and recorded in the build stamp so a build without them is detectable. No test here clones or
 * builds anything; the runner is a fake that records calls.
 */
import { test, expect } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { createHash } from "node:crypto"
import {
  readPin, ensureBuilt, builtCommit, builtCommitFile, routerLibraryPath, buildIdentity, filesPatchAdds,
} from "../../tools/krt/acquire.ts"
import type { Pin, CommandRunner, CommandResult } from "../../tools/krt/acquire.ts"

const REPO = path.join(import.meta.dir, "..", "..")
const PATCH_REL = path.join("patches", "fix.patch")
const PATCH_TEXT = "--- a/x.py\n+++ b/x.py\n@@ -1 +1 @@\n-a\n+b\n"

function withPatchedRoot(body: (root: string, pin: Pin) => void): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "krt-patches-"))
  try {
    fs.mkdirSync(path.join(root, "patches"))
    fs.writeFileSync(path.join(root, PATCH_REL), PATCH_TEXT)
    body(root, { url: "https://example.invalid/engine.git", tag: "v0", commit: "abc123", patches: [PATCH_REL] })
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}

interface Call {
  readonly command: string
  readonly args: readonly string[]
}

function runner(root: string, calls: Call[], applyCheckStatus: number): CommandRunner {
  return (command, args): CommandResult => {
    calls.push({ command, args })
    if (command === "git" && args[0] === "clone") fs.mkdirSync(String(args[2]), { recursive: true })
    // The pinned commit tracks none of the fake patches' paths.
    if (command === "git" && args[0] === "cat-file") return { status: 1, output: "" }
    if (command === "git" && args[0] === "apply" && args[1] === "--check") {
      return { status: applyCheckStatus, output: applyCheckStatus === 0 ? "" : "error: patch failed: x.py:1" }
    }
    if (args.includes("build_router.py")) {
      const lib = routerLibraryPath(root)
      fs.mkdirSync(path.dirname(lib), { recursive: true })
      fs.writeFileSync(lib, "")
    }
    return { status: 0, output: "" }
  }
}

const sha = (text: string): string => createHash("sha256").update(text).digest("hex")

test("readPin collects every patch line in order and refuses any other field given twice", () => {
  withPatchedRoot((root) => {
    const file = path.join(root, "krt.pin")
    fs.writeFileSync(file, "url u\ntag t\ncommit c\npatch p/one.patch\npatch p/two.patch\n")
    expect(readPin(file)).toEqual({ url: "u", tag: "t", commit: "c", patches: ["p/one.patch", "p/two.patch"] })
    fs.writeFileSync(file, "url u\ntag t\ncommit c\ncommit d\n")
    expect(() => readPin(file)).toThrow(/"commit" appears twice/)
  })
})

test("the build identity is the commit plus each patch's name and sha256", () => {
  withPatchedRoot((root, pin) => {
    expect(buildIdentity(pin, root)).toBe(`abc123+fix.patch@sha256:${sha(PATCH_TEXT)}`)
    expect(buildIdentity({ ...pin, patches: [] }, root)).toBe("abc123")
  })
})

test("patches are checked, then applied, after the checkout and before the build, and the stamp names them", () => {
  withPatchedRoot((root, pin) => {
    const calls: Call[] = []
    const built = ensureBuilt(pin, { repoRoot: root, run: runner(root, calls, 0), env: {} })
    const at = (pred: (c: Call) => boolean): number => calls.findIndex(pred)
    const reset = at((c) => c.command === "git" && c.args[0] === "reset" && c.args[1] === "--hard")
    const checkout = at((c) => c.command === "git" && c.args[0] === "checkout" && c.args[1] === "abc123")
    const check = at((c) => c.command === "git" && c.args[0] === "apply" && c.args[1] === "--check")
    const apply = at((c) => c.command === "git" && c.args[0] === "apply" && c.args[1] === path.join(root, PATCH_REL))
    const build = at((c) => c.args.includes("build_router.py"))
    expect(reset).toBeGreaterThanOrEqual(0)
    expect(reset).toBeLessThan(checkout)
    expect(checkout).toBeLessThan(check)
    expect(check).toBeLessThan(apply)
    expect(apply).toBeLessThan(build)
    expect(builtCommit(root)).toBe(buildIdentity(pin, root))
    expect(built.commit).toBe(buildIdentity(pin, root))
  })
})

test("a patch that no longer applies is refused, never skipped, and the tree is left unstamped", () => {
  withPatchedRoot((root, pin) => {
    fs.mkdirSync(path.dirname(builtCommitFile(root)), { recursive: true })
    fs.writeFileSync(builtCommitFile(root), "old\n")
    const calls: Call[] = []
    expect(() => ensureBuilt(pin, { repoRoot: root, run: runner(root, calls, 1), env: {} }))
      .toThrow(/no longer applies at abc123[\s\S]*never skipped[\s\S]*patch failed/)
    expect(builtCommit(root)).toBeUndefined()
    expect(calls.some((c) => c.args.includes("build_router.py"))).toBe(false)
  })
})

test("a build stamped with the bare commit does not agree with a patched pin, and re-acquires", () => {
  withPatchedRoot((root, pin) => {
    fs.mkdirSync(path.dirname(builtCommitFile(root)), { recursive: true })
    fs.writeFileSync(builtCommitFile(root), "abc123\n")
    const calls: Call[] = []
    expect(ensureBuilt(pin, { repoRoot: root, run: runner(root, calls, 0), env: {} }).acquired).toBe(true)
  })
})

test("an edited patch changes the identity, so the build made with the old copy re-acquires", () => {
  withPatchedRoot((root, pin) => {
    ensureBuilt(pin, { repoRoot: root, run: runner(root, [], 0), env: {} })
    const calls: Call[] = []
    expect(ensureBuilt(pin, { repoRoot: root, run: runner(root, calls, 0), env: {} }).acquired).toBe(false)
    fs.writeFileSync(path.join(root, PATCH_REL), `${PATCH_TEXT}\n`)
    expect(ensureBuilt(pin, { repoRoot: root, run: runner(root, calls, 0), env: {} }).acquired).toBe(true)
  })
})

test("a patch named in the pin and missing from disk refuses before anything runs", () => {
  withPatchedRoot((root, pin) => {
    fs.rmSync(path.join(root, PATCH_REL))
    const calls: Call[] = []
    expect(() => ensureBuilt(pin, { repoRoot: root, run: runner(root, calls, 0), env: {} })).toThrow(/is not on disk/)
    expect(calls).toEqual([])
  })
})

test("the committed krt.pin carries the strap-floor patch, and it gives both finalize calls the fab floor", () => {
  const pin = readPin(path.join(REPO, "krt.pin"))
  // The strap patch is first; tests/krt/edge-margin-patch.test.ts covers the one after it.
  expect(pin.patches[0]).toBe(path.join("tools", "krt", "patches", "route-finalize-strap-floor.patch"))
  const text = fs.readFileSync(path.join(REPO, pin.patches[0] ?? ""), "utf8")
  expect(text).toContain("+++ b/py_router/route.py")
  expect(text.match(/^\+\s+min_track_width=_strap_w9,$/gm)?.length).toBe(2)
  expect(text).toContain("_ffp9('min_track_width', _ncu9)")
})

test("a file an earlier build's patch created is cleaned (untracked only) before the patches apply again", () => {
  const ADDS = "--- /dev/null\n+++ b/pkg/new_module.py\n@@ -0,0 +1 @@\n+x = 1\n"
  expect(filesPatchAdds(ADDS, "adds.patch")).toEqual(["pkg/new_module.py"])
  expect(filesPatchAdds(PATCH_TEXT, "fix.patch")).toEqual([])
  expect(() => filesPatchAdds("--- /dev/null\n+++ b/../escape.py\n", "bad.patch")).toThrow(/outside the engine checkout/)
  withPatchedRoot((root, pin) => {
    fs.writeFileSync(path.join(root, PATCH_REL), ADDS)
    const calls: Call[] = []
    ensureBuilt(pin, { repoRoot: root, env: {}, run: runner(root, calls, 0) })
    const at = (pred: (c: Call) => boolean): number => calls.findIndex(pred)
    const checkout = at((c) => c.args[0] === "checkout")
    const tracked = at((c) => c.args[0] === "cat-file" && c.args[2] === "abc123:pkg/new_module.py")
    const clean = at((c) => c.args.join(" ") === "clean -f -- pkg/new_module.py")
    const check = at((c) => c.args[0] === "apply" && c.args[1] === "--check")
    expect(checkout).toBeGreaterThanOrEqual(0)
    expect(checkout).toBeLessThan(tracked)
    expect(tracked).toBeLessThan(clean)
    expect(clean).toBeLessThan(check)
  })
})

test("a patch that creates a file the pinned commit tracks is refused, the file is left, and nothing is stamped", () => {
  const ADDS = "--- /dev/null\n+++ b/pkg/upstream.py\n@@ -0,0 +1 @@\n+x = 1\n"
  withPatchedRoot((root, pin) => {
    fs.writeFileSync(path.join(root, PATCH_REL), ADDS)
    const calls: Call[] = []
    const base = runner(root, calls, 0)
    const run: CommandRunner = (command, args, cwd, env) =>
      command === "git" && args[0] === "cat-file" && args[2] === "abc123:pkg/upstream.py"
        ? (calls.push({ command, args }), { status: 0, output: "" })
        : base(command, args, cwd, env)
    expect(() => ensureBuilt(pin, { repoRoot: root, env: {}, run })).toThrow(/already tracks that file[\s\S]*not built/)
    expect(calls.some((c) => c.args[0] === "clean")).toBe(false)
    expect(calls.some((c) => c.args[0] === "apply")).toBe(false)
    expect(builtCommit(root)).toBeUndefined()
  })
})
