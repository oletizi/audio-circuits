/**
 * `capture`: one lookup's raw responses written to a file, redacted of every credential and
 * token. Every credential here is fake; nothing touches the network or the real key files.
 */
import { test, expect } from "bun:test"
import { captureLookup, dispatchCapture } from "../../tools/suppliers/capture.ts"
import type { FetchLike } from "../../tools/suppliers/access/types.ts"

const HOME = "/home/fixture"
const MOUSER_KEY = "FAKE-MOUSER-KEY-5e1d"
const DK_ID = "FAKE-CLIENT-ID-71b2"
const DK_SECRET = "FAKE-SECRET-90d4e"
const DK_TOKEN = "FAKE-TOKEN-3f9a1c"

const FILES: Record<string, string> = {
  [`${HOME}/.config/mouser/mouser-credentials.txt`]: `${MOUSER_KEY}\n`,
  [`${HOME}/.config/digikey/digikey-credentials.txt`]: `clientID: ${DK_ID}\nclientSecret: ${DK_SECRET}\n`,
}

function readFile(filePath: string): string {
  const text = FILES[filePath]
  if (text === undefined) throw new Error(`ENOENT: ${filePath}`)
  return text
}

/** A Mouser answer that echoes the request URL (with its apiKey) and the key itself. */
const mouserFetch: FetchLike = async (url) => ({
  status: 200,
  text: async () =>
    JSON.stringify({
      Errors: [],
      SearchResults: {
        NumberOfResult: 1,
        Parts: [
          {
            MouserPartNumber: "603-X",
            Manufacturer: "Acme",
            ManufacturerPartNumber: "X",
            Description: `echo ${url} key ${MOUSER_KEY}`,
            ProductDetailUrl: "https://www.mouser.com/X",
            LifecycleStatus: null,
            Availability: "5 In Stock",
            AvailabilityInStock: "5",
            PriceBreaks: [],
          },
        ],
      },
    }),
})

test("capture writes Mouser's response with the apiKey and the echoed URL redacted", async () => {
  const written: Record<string, string> = {}
  const result = await captureLookup("Mouser", "X", "/out/m.json", {
    home: HOME,
    readFile,
    writeFile: (filePath, contents) => {
      written[filePath] = contents
    },
    fetch: mouserFetch,
    today: () => "2026-12-27",
    now: () => 0,
    wait: async () => {},
    log: () => {},
  })
  expect(result.responses).toBe(1)
  const text = written["/out/m.json"]
  expect(text).toBeDefined()
  expect(text.includes(MOUSER_KEY)).toBe(false)
  expect(/apiKey=/i.test(text)).toBe(false)
  const json: unknown = JSON.parse(text)
  expect(json).toMatchObject({ supplier: "Mouser", mpn: "X", captured: "2026-12-27" })
  expect(text).toContain("search/partnumber")
})

const digikeyFetch: FetchLike = async (url) => {
  if (url.endsWith("/v1/oauth2/token")) {
    return {
      status: 200,
      text: async () => JSON.stringify({ access_token: DK_TOKEN, token_type: "Bearer", expires_in: 599 }),
    }
  }
  return {
    status: 200,
    text: async () =>
      JSON.stringify({
        Products: [],
        ExactMatches: [],
        SearchLocaleUsed: { Site: "US", Language: "en", Currency: "USD" },
        Echo: `${DK_ID} ${DK_SECRET} ${DK_TOKEN}`,
      }),
  }
}

test("capture drops Digi-Key's token exchange and redacts the client id, secret and token", async () => {
  const written: Record<string, string> = {}
  const result = await captureLookup("Digi-Key", "X", "/out/d.json", {
    home: HOME,
    readFile,
    writeFile: (filePath, contents) => {
      written[filePath] = contents
    },
    fetch: digikeyFetch,
    today: () => "2026-12-27",
    now: () => 0,
    wait: async () => {},
    log: () => {},
  })
  expect(result.responses).toBe(1)
  const text = written["/out/d.json"]
  for (const secret of [DK_ID, DK_SECRET, DK_TOKEN]) expect(text.includes(secret)).toBe(false)
  expect(text.includes("oauth2/token")).toBe(false)
  expect(text).toContain("<redacted>")
})

test("the capture verb refuses without --supplier and --out, writing nothing", async () => {
  const errors: string[] = []
  const written: string[] = []
  const code = await dispatchCapture(["X"], {
    home: HOME,
    readFile,
    writeFile: (filePath) => {
      written.push(filePath)
    },
    fetch: mouserFetch,
    today: () => "2026-12-27",
    now: () => 0,
    wait: async () => {},
    log: () => {},
  }, () => {}, (line) => {
    errors.push(line)
  })
  expect(code).toBe(1)
  expect(errors.join("\n")).toContain("--supplier mouser|digikey --out <path>")
  expect(written).toEqual([])
})
