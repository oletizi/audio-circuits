Task 3 report: board ownership

Status: DONE.
Files: circuits/h7-seed-stack/ownership.ts, tests/circuits/h7-seed-stack-ownership.test.ts.

Rule implemented: controls when the id is a fitted part of any OFF_BOARD item (both fits of each position, derived from OFF_BOARD),
or the MPN is a PANEL_FEEDTHROUGHS benchMpn (the USB4085), or the id prefix is `panel`. Otherwise longest-prefix match in the
explicit BLOCK_BOARD table (panel, power, bypass, audio_in, audio_out, io, seed; read from the network's block records). Unknown
prefix throws naming the id. Test pads stay on their block's board by prefix.

Evidence: RED = module absent, 0 pass 1 fail 1 error. GREEN = 7 pass, 0 fail. (RED was taken after writing both files by
moving the module away; the first run also failed once on my own wrong guess at the reverse-protection ids, fixed to
power_d_mod / power_d_9v.) Typecheck clean. Guard against 1d87b315 exits 0. Full suite not run.
Tests: all 64 fits board membership; block table equals the network's block prefixes; each board non-empty; substituted parts,
off-board parts, USB4085 and DC jack on controls; other io and power parts on their own boards; test pads by prefix; unknown prefix.
