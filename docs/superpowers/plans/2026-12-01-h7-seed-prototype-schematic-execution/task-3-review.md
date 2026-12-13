### Spec Compliance
- BoardKind and export: met. "prototype" added; PROTOTYPE_RESERVED_NETS exported from interface-check.ts (16 SEED_AUDIO_IN_L, 17 SEED_AUDIO_IN_R, 18 SEED_AUDIO_OUT_L, 19 SEED_AUDIO_OUT_R).
- Risk 1 (pedal/module reserved connected still reported): holds. The prototype branch returns before the untouched old logic; carrier path unchanged.
- Risk 2 (prototype pin NC reported): holds. found.kind !== "net" is true for NC, so a mismatch naming the expected net is pushed. Test covers it.
- Risk 3 (socketPads prototype): holds. The reserved+prototype branch precedes the NC branch and also adds the net to `nets`. Module/pedal keep NC; test asserts it.
- Risk 4 (other pins as on pedal): holds. The cp.signal !== null check sits above the prototype branch, untouched. Test uses pin 8 on net RELAY, expects one mismatch naming RELAY_EN.
- Constraints: module-interface.json not in the diff; no behaviour change for h7-pedal, h7-module or carrier by reading. Tests not re-run.
- Missing: nothing against the brief. Unverifiable from the diff: Step 4 "17 PASS" and h7- suite results.
- Extra: none.

### Strengths
- Minimal change; early returns before existing branches.
- New throws name what is missing, where to fix it and why there is no default.
- Tests assert real behaviour (exact mismatch count, message content, module/pedal regression). Test fixture fallback is test-only and would surface as a mismatch.

### Issues
Critical: none.
Important: none.
Minor:
1. socket-pads.ts:101 imports a constant from the checker module; a builder now depends on a verifier. No cycle today; a shared location (e.g. contract.ts) would be cleaner. Acceptable because the brief mandates the export from interface-check.ts.
2. socket-pads.ts header comment still says reserved pins are unconnected "on every audio board"; stale re prototype.
3. The two near-duplicate `wanted === undefined` throws (different wording) could share a helper.
4. Test uses a dynamic await import for socket-pads where a static import would do.

### Assessment
Task quality: Approved. Meets the brief; all four named risks hold by reading the diff with a test each; throws are loud. Only polish issues. Suite not re-run; the 17 PASS claim is the implementer's.
