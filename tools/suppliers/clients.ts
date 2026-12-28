/**
 * Building the Mouser and Digi-Key clients, for every verb that calls a supplier (`parts`, and
 * `perfboard select`). Credentials are read only through tools/suppliers/credentials.ts, here, when a
 * client is built; nothing else reads, prints or logs a key file.
 *
 * `supplierClients` never throws for a missing key file: it records the supplier as
 * "missing-credentials" with the reason, so the caller refuses when - and only when - it needs that
 * supplier (tools/suppliers/refresh.ts, tools/bom/live-check.ts).
 */
import fs from "node:fs"
import os from "node:os"
import { localDate } from "../bom/local-date.ts"
import { readDigikeyCredentials, readMouserCredentials } from "./credentials.ts"
import { digikeyClient } from "./digikey.ts"
import { mouserClient } from "./mouser.ts"
import type { SupplierClients } from "./refresh.ts"
import type { SupplierClient, SupplierName } from "./types.ts"
import type { FetchLike } from "./access/types.ts"

/** Every supplier this repository has a client for, in the order they are queried. */
export const SUPPORTED_SUPPLIERS: readonly SupplierName[] = ["Mouser", "Digi-Key"]

export interface ClientDeps {
  readonly home: string
  readonly readFile: (filePath: string) => string
  readonly fetch: FetchLike
  readonly today: () => string
  /** Milliseconds; drives the Digi-Key token's expiry and the Mouser request pacing. */
  readonly now: () => number
  /** Resolves after `ms` milliseconds: how the Mouser client waits out its per-minute limit. */
  readonly wait: (ms: number) => Promise<void>
  /** One line to stderr: the Mouser client announces a pause or retry. */
  readonly log: (line: string) => void
}

/** The real home directory, filesystem, network and clock. */
export function realClientDeps(): ClientDeps {
  return {
    home: os.homedir(),
    readFile: (filePath) => fs.readFileSync(filePath, "utf8"),
    fetch: (url, init) => fetch(url, init),
    today: () => localDate(new Date()),
    now: () => Date.now(),
    wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    log: (line) => {
      process.stderr.write(`${line}\n`)
    },
  }
}

/** An error's message, with the value of any `apiKey=` query parameter and any bearer token
 * redacted - a second guard behind the HTTP layer's own, so no error path can print a key. */
export function safeErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  return message
    .replace(/(apiKey=)[^&\s"'<>]*/gi, "$1<redacted>")
    .replace(/(Bearer\s+)[^\s"'<>]+/gi, "$1<redacted>")
}

/** Throws naming the key file when that supplier's credentials cannot be read. */
export function buildSupplierClient(supplier: SupplierName, deps: ClientDeps): SupplierClient {
  if (supplier === "Mouser") {
    return mouserClient(readMouserCredentials(deps.readFile, deps.home), deps.fetch, deps.today, {
      now: deps.now,
      wait: deps.wait,
      log: deps.log,
    })
  }
  return digikeyClient(readDigikeyCredentials(deps.readFile, deps.home), deps.fetch, deps.today, deps.now, {
    now: deps.now,
    wait: deps.wait,
    log: deps.log,
  })
}

/** Every supported supplier's client, or why it could not be built. */
export function supplierClients(deps: ClientDeps): SupplierClients {
  const clients: SupplierClients = {}
  for (const supplier of SUPPORTED_SUPPLIERS) {
    try {
      clients[supplier] = { kind: "ready", client: buildSupplierClient(supplier, deps) }
    } catch (caught) {
      clients[supplier] = { kind: "missing-credentials", message: safeErrorMessage(caught) }
    }
  }
  return clients
}
