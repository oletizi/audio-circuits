/**
 * `make bench-packet`: build the bench packet into `build/packet/`.
 *
 * The three tools are resolved by the Makefile (`make/bench-packet.mk`, through
 * `tools/cli/resolved-default.ts`) and arrive here as `KICAD_CLI`,
 * `HTML_TO_PDF` and `PDF_MERGE`. They are required, never defaulted: a packet
 * built with a tool this script guessed at would be a different packet from the
 * one asked for, and the refusal names the variable and how to set it.
 */
import { defaultPdfPageCount } from "../guide/merge-pdf.ts"
import { PACKET_CIRCUITS } from "./packet-circuits.ts"
import { buildPacket, type PacketTools } from "./packet.ts"
import { repoPath } from "./packet-html.ts"

function required(name: string): string {
  const value = process.env[name]
  if (value === undefined || value.trim() === "") {
    throw new Error(
      `${name} is not set. The bench packet needs it resolved: run it as \`make bench-packet\`, which ` +
        `resolves ${name} for this machine, or set ${name} to your own binary. It is not defaulted here, ` +
        "because kicad-cli is not on PATH and a guessed tool prints a different packet.",
    )
  }
  return value
}

function main(): void {
  const tools: PacketTools = {
    kicadCli: required("KICAD_CLI"),
    htmlToPdf: required("HTML_TO_PDF"),
    pdfMerge: required("PDF_MERGE"),
    sheets: Object.fromEntries(PACKET_CIRCUITS.map((c) => [c.name, c.sch])),
  }
  const out = buildPacket(tools, repoPath("build/packet"))
  console.log(`${out}\n${defaultPdfPageCount(tools.pdfMerge, out)} pages`)
}

if (import.meta.main) {
  try {
    main()
  } catch (caught) {
    console.error(caught instanceof Error ? caught.message : String(caught))
    process.exit(1)
  }
}
