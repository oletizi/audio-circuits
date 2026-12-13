Task 6 report: export the sheets and concatenate, with page identity

Commit: c1d0af1b. Files: tools/bench-packet/concat-pdf.ts (new), tests/bench-packet/concat-pdf.test.ts (new). Nothing else touched.

Implemented
- exportSheetPdf(kicadCli, sch, pdf): `kicad-cli sch export pdf --output`, no --black-and-white. Clears the output path first, requires exit 0, existence and %PDF. defaultExportSchematicPdf is not used or changed.
- pageContentHashes(pdfMerge, pdf): per page, qpdf --json=latest --json-key=pages gives the `contents` references (read, not assumed; multiple streams are hashed in order), then --show-object=n --filtered-stream-data, sha256. Zero-byte streams are refused.
- concatPdfs(pdfMerge, inputs, out): reads count/sizes/hashes of every input first, clears out, runs qpdf --empty --pages <each> 1-z -- out, requires exit 0 (a nonzero status throws with qpdf's stdout/stderr and the invocation), then refuses unless page count is the sum, each page size equals its source (within 1pt) and each content hash equals its source's, in order. Messages name the merged page and the source "page N of <input>".

kicad-cli resolution: never defaulted in the tool; both tools are parameters. The test resolves `process.env.KICAD_CLI ?? defaultKicadCli()` (lib/kicad/install.ts), likewise PDF_MERGE via defaultPdfMerge(), and a beforeAll throws if either path is absent (no skip).

Page identity and timestamp independence
- Identity is the decoded content stream hash. Measured with two real exports of the LFO sheet two seconds apart: whole-file sha256 differs (83f39aba... vs 42b67981...), `cmp -l` shows exactly 1 differing byte, and the content stream (object 5) hashes are identical, 55044caa6f4353a5d0e6871ecb838cd2981a065489d5bd28242e2ab2dee5ac44 both times (matches the committed page's hash in the brief).
- Limitation: resources a stream refers to (fonts, images) are not hashed; the drawing operators are.

TDD
- RED: `bun test tests/bench-packet/concat-pdf.test.ts` -> `error: Cannot find module '../../tools/bench-packet/concat-pdf.ts'`, 0 pass 1 fail 1 error. Expected: module did not exist.
- GREEN: same command -> `10 pass 0 fail 16 expect() calls`. `bun run typecheck` -> `$ tsc --noEmit`, no errors.
- Brief's three named tests used verbatim; I filled in the two placeholder tests and added: content-swap refusal, stale-output/no-output refusal, unrunnable qpdf and kicad-cli refusal. Stub merge tools (shell scripts in a temp dir) stand in for misbehaving mergers; the resize case uses an A4 copy of the LFO sheet in the temp dir only.

Controls (each mutation applied by script to the source, then restored from a saved copy; tree clean afterwards)
- M1 export gains --black-and-white: "the exported pages match the committed pages by content stream" fails (toEqual diff, 1 line differs).
- M2 hash ignores content: "the two circuits' pages have equal size and different content" fails (expected not-equal), plus concatenation and swap tests fail with "page 2 of the merged PDF ... does not carry the content of page 1 of ...vco-current-drive.pdf: content stream sha256 6b86b2..., expected 5feceb...". This is the swapped-pages control: equal size and count cannot be told apart without the content hash.
- M3 stale output not cleared: stale-file test fails, "the merged PDF ...stale.pdf has 1 pages, not the 2 its inputs hold" (a previous run's file was being verified).
- M4 content comparison dropped: swap test fails ("Received function did not throw"), so an export differing from its source is caught only by the hash.
- M5 size comparison dropped (both dimensions): resize test fails; the message is then "does not carry the content of page 1 of drafted/cmos-chaos-lfo/...pdf: content stream sha256 c2b96128..., expected 55044caa...". I tightened the resize test to require /RESIZED/ after the first M5 run (with only the width dropped the height check still caught it, so it had passed).
- M6 exit 3 accepted: warning test fails ("exited 0 but wrote no PDF" instead of "exited 3 ... WARNING: stand-in repaired a page").
All six fail with a message naming what differs; the final suite is green after restoring.

Self-review
- Swap control deliberately absent, as the brief says; slot binding is Task 8's.
- No black-and-white path anywhere; no fallbacks; no sed; no verdict words in code or comments; no measured counts in comments except the dated "Measured 2026-12-12" line the brief supplies in the test.
- Did not touch tools/guide/, drafted/, verdicts.md, or known-gaps.md. print-pdf's assertPrinted hole is not built on; my path clears the output and verifies the artifact.
- concat-pdf.ts is about 190 lines.

Concerns
- The temp directory used by the tests is under os.tmpdir() and not cleaned up.
- pageContentHashes does not cover page resources (see above).

Fix round 1 (commit 376fd3f4)
- Item 1: pageFontHashes (per page, per font resource name, sha256 of every /CharProcs glyph stream via the qpdf object table). concatPdfs compares source vs merged (error: "does not carry the glyphs of page N of <input>: font /KiCadStrokeK"); the export test compares export vs committed. Control: a copy of the committed LFO page (in the temp dir) with one digit changed in one glyph stream keeps the content hash and changes only /KiCadStroke0 (test), and a stub merge carrying it is refused naming page 1 and the font. Mutations: N1 (font comparison dropped) and N2 (glyph bytes not hashed) each fail those tests.
- Item 2: the CreationDate test now sleeps 1.1s between exports, asserts the bytes differ and every differing offset lies inside the /CreationDate (...) value, and that content and font hashes agree.
- Item 3: stub that exits 3 and writes a valid merged PDF is refused with the stderr attached; mutation N3 (accept 3) fails it ("did not throw").
- Item 4: afterAll removes the temp dir; verified zero concat-pdf-test-* dirs remain after a run.
- Suite: 13 pass, 0 fail; typecheck clean. The suite now takes about 16s because font hashing runs qpdf once per glyph.

Fix round 2: glyph name and data are now length-prefixed (4-byte big-endian) in the font hash. No colliding fixture was built: the committed fonts name glyphs with fixed-width two-digit names (/g01 to /g26), so a g1/g12 boundary shift cannot be made from real KiCad fonts, and a synthetic one would be built backwards from the implementation. The existing glyph-refusal tests, the altered-glyph control and the export-vs-committed font comparison were re-run after the change: 13 pass, 0 fail; typecheck clean.
