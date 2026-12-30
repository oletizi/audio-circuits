import fs from "node:fs"
let bad = 0
for (const f of fs.readdirSync("parts")) {
  const t = fs.readFileSync(`parts/${f}`, "utf8")
  if (JSON.stringify(JSON.parse(t), null, 2) + "\n" !== t) { bad++; console.log("differs", f) }
}
console.log("bad", bad)
