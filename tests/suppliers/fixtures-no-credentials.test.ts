/**
 * No committed supplier fixture carries a credential. The real key files are read through
 * `tools/suppliers/credentials.ts` (the only module that reads them) and each fixture is
 * checked for every value in them - and for an `apiKey=` query string or a bearer token.
 * Nothing here prints a credential, even on failure: each check is a boolean, and a failure
 * names only the fixture and which credential it holds, never its value.
 *
 * On a machine without the key files the credential check cannot run, and it is SKIPPED -
 * reported as a skip, never as a pass. The `apiKey=` / bearer check needs no key file and
 * always runs.
 */
import { test, expect } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { readDigikeyCredentials, readMouserCredentials } from "../../tools/suppliers/credentials.ts"

const FIXTURE_DIRS = [path.join(import.meta.dir, "fixtures/status"), path.join(import.meta.dir, "../fixtures/suppliers")]

function fixtureFiles(): readonly { name: string; text: string }[] {
  return FIXTURE_DIRS.flatMap((dir) =>
    fs
      .readdirSync(dir)
      .filter((name) => name.endsWith(".json"))
      .map((name) => ({ name: path.join(path.basename(dir), name), text: fs.readFileSync(path.join(dir, name), "utf8") })),
  )
}

function readText(filePath: string): string {
  return fs.readFileSync(filePath, "utf8")
}

interface Secret {
  readonly label: string
  readonly value: string
}

function loadSecrets(): { readonly secrets: readonly Secret[]; readonly missing: readonly string[] } {
  const secrets: Secret[] = []
  const missing: string[] = []
  try {
    secrets.push({ label: "Mouser apiKey", value: readMouserCredentials(readText, os.homedir()).apiKey })
  } catch {
    missing.push("Mouser")
  }
  try {
    const digikey = readDigikeyCredentials(readText, os.homedir())
    secrets.push({ label: "Digi-Key clientID", value: digikey.clientId })
    secrets.push({ label: "Digi-Key clientSecret", value: digikey.clientSecret })
  } catch {
    missing.push("Digi-Key")
  }
  return { secrets, missing }
}

const { secrets, missing } = loadSecrets()

test("there are status fixtures to check", () => {
  expect(fixtureFiles().some((file) => file.name.startsWith("status/"))).toBe(true)
})

test.skipIf(missing.length > 0)(
  `no fixture contains any credential value${missing.length > 0 ? ` (SKIPPED: no ${missing.join(" or ")} key file on this machine)` : ""}`,
  () => {
    const leaks: string[] = []
    for (const file of fixtureFiles()) {
      for (const secret of secrets) {
        const forms = [secret.value, encodeURIComponent(secret.value)]
        const found = secret.value !== "" && forms.some((form) => file.text.includes(form))
        if (found) leaks.push(`${file.name} holds the ${secret.label}`)
      }
    }
    expect(leaks).toEqual([])
  },
)

test("no fixture carries an apiKey query string or a bearer token", () => {
  const leaks = fixtureFiles()
    .filter((file) => /apiKey=/i.test(file.text) || /Bearer\s+[A-Za-z0-9]/.test(file.text))
    .map((file) => file.name)
  expect(leaks).toEqual([])
})
