/**
 * safeErrorMessage (tools/suppliers/clients.ts) is the second redaction guard on the select verb's
 * error path: whatever a supplier's error text carries, no key or token is printed. The values below
 * are invented placeholders, not credentials.
 */
import { describe, expect, test } from "bun:test"
import { safeErrorMessage } from "../../tools/suppliers/clients.ts"

const KEY = "invented-key-0123456789"
const TOKEN = "invented.token-abcdef"

describe("safeErrorMessage", () => {
  test("redacts an apiKey= query parameter, keeping the rest of the URL", () => {
    const error = new Error(`GET https://api.example.test/search?apiKey=${KEY}&q=1 failed: 403`)
    const message = safeErrorMessage(error)
    expect(message).not.toContain(KEY)
    expect(message).toContain("apiKey=<redacted>&q=1")
    expect(message).toContain("failed: 403")
  })

  test("redacts a Bearer token, in any letter case", () => {
    const message = safeErrorMessage(new Error(`request refused; sent Authorization: bearer ${TOKEN} (401)`))
    expect(message).not.toContain(TOKEN)
    expect(message).toContain("bearer <redacted> (401)")
  })

  test("redacts both in one message, and a thrown non-Error value too", () => {
    const both = safeErrorMessage(new Error(`url ?APIKEY=${KEY} header "Bearer ${TOKEN}"`))
    expect(both).not.toContain(KEY)
    expect(both).not.toContain(TOKEN)
    expect(safeErrorMessage(`apiKey=${KEY}`)).toBe("apiKey=<redacted>")
  })

  test("leaves a message with nothing secret unchanged", () => {
    expect(safeErrorMessage(new Error("Mouser refused the lookup: rate limit"))).toBe("Mouser refused the lookup: rate limit")
  })
})
