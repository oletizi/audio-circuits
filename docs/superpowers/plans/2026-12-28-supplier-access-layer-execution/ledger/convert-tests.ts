// One-off conversion of client tests onto the access layer. Run: bun convert-tests.ts <file>...
import { readFileSync, writeFileSync } from "node:fs"

for (const file of process.argv.slice(2)) {
  let text = readFileSync(file, "utf8")
  // Mouser, default credentials
  text = text.replace(/mouserClient\(\s*CREDENTIALS,\s*([\s\S]*?),\s*TODAY,\s*fakePacing\(\)\.pacing,?\s*\)/g, "(await mouser($1))")
  // Mouser, custom credentials
  text = text.replace(/mouserClient\(\s*\{ apiKey: ([^}]+?) \},\s*([\s\S]*?),\s*TODAY,\s*fakePacing\(\)\.pacing,?\s*\)/g, "(await mouser($2, $1))")
  // Digi-Key with the shared fake clock
  text = text.replace(/digikeyClient\(\s*(CREDENTIALS|credentials),\s*([\s\S]*?),\s*TODAY,\s*\(\) => (T0|clock|0),\s*fakePacing\(\)\.pacing,?\s*\)/g, (_m, creds, f, clock) => {
    const credArg = creds === "credentials" ? ", credentials" : ""
    const nowArg = clock === "clock" ? ", () => clock" : ""
    return `(await digikey(${f}${credArg || (nowArg ? ", undefined" : "")}${nowArg}))`
  })
  writeFileSync(file, text)
}
