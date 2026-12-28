import fs from "node:fs"
const f = process.argv[2]
const t = fs.readFileSync(f, "utf8")
fs.writeFileSync("/tmp/rt-out.json", JSON.stringify(JSON.parse(t), null, 2) + "\n")
