Re-review 1: isolation scan fix (f9bbc335..6f2de72a, one file: tests/circuits/h7-seed-bench-isolation.test.ts)

I read the diff once and ran `bun test tests/circuits/h7-seed-bench-isolation.test.ts` at HEAD 6f2de72a: 6 pass, 0 fail.

Finding 1 (scan can be walked around): ADDRESSED, with one residual gap listed under Minor.
- Two-line window: gone. `textFindings` flags any non-comment line containing a prototype prefix, with no read token required. The const-defined-far-above case is caught, and the negative control plants it (`string-path.ts`, a read three blank lines below the path).
- `.ts` only: gone. `filesUnder` returns every file, and `benchFiles` reads the bench directories under `circuits/`, `drafted/` and `boards/`, plus every `tests/circuits/h7-seed-bench*` file. `data.json` is planted and caught. `.md` is exempt as prose, which is stated in the header.
- `boards/` omitted: fixed. `AREAS` has four entries and `boards-path.ts` is planted and caught.
- Not transitive: `graphFindings` walks relative imports from every bench `.ts` and reports any reached file under a prototype path. Unresolvable relative specifiers are reported rather than skipped. The multi-line import is handled because `SPECIFIER` runs over the whole text, and it is planted.

Finding 2 (negative control tests four strings): ADDRESSED. The control now calls the real `isolationFindings(scratch)` over a temp tree. It covers the file gathering, the `BENCH` directory filter, the comment exemption, a direct and a multi-line import, a string path with no read, a `boards/` path, a `.json` file, and a transitive import through `circuits/shared/helper.ts`. The `via-helper.ts` case asserts that only the graph reports it, so the graph is tested apart from the text scan. The real-tree test also asserts more than 40 files are read, so an empty glob cannot pass.

New findings in the fix diff

None Critical or Important.

Minor
1. The graph tests reached modules only for being under a prototype path. It does not run the text scan on reached shared modules. A bench file importing a shared helper that itself names or reads a prototype path as a string (no import) still passes. The original review described exactly this helper case. The review's own check found none today. A cheap close is to run `textFindings` over each reached file outside the shared tool directories, or to state the limit in the header.
2. `codeOf` treats only whole-line `*`, `//` and `/*` openers and a trailing ` // ` as comment. A prototype path inside a mid-line block comment is a false positive. A string containing ` // ` followed by the path is a false negative. This gives no way to evade the scan in practice, since the false-positive direction fails loudly.
3. Only relative specifiers are followed. An aliased `@/` import that resolves to a prototype file would not be followed, though the text scan would still catch the literal prefix. A path built from pieces (as this file builds `PROTO`) is not caught by design.
4. `EXCEPTIONS` is an empty list with a stated reason, which is fine. `tests/fixtures/h7-seed-bench/` is not scanned. It is data, and the fork-point check covers it.

Out of scope
- The five items the original review listed as Minor (3 to 9) are untouched by this diff, as expected.
- The `.kicad_pro` working-tree modification is pre-existing.
