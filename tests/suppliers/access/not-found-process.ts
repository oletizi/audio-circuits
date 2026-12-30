/**
 * A second process for the `not-found is a cached answer` test: a Digi-Key client on the given
 * cache file whose transport throws, asked for a SKU the first process learned Digi-Key does not
 * list. Prints what lookupSku returned. Usage: bun not-found-process.ts <cacheFile> <sku>
 */
import { digikeyClient } from "../../../tools/suppliers/digikey.ts"
import { testAccess } from "./test-access.ts"

const [cacheFile, sku] = process.argv.slice(2)
if (cacheFile === undefined || sku === undefined) throw new Error("usage: not-found-process.ts <cacheFile> <sku>")

const access = await testAccess(
  async () => {
    throw new Error("second process sent a request: the cache did not answer it")
  },
  { cacheFile },
)
try {
  console.log(String(await digikeyClient(access).lookupSku(sku)))
} finally {
  await access.close()
}
