Task 4 report

Status: DONE.
Commit: 8d53992f (pushed).
Files: tools/stack/crossing-nets.ts (generic, imports only lib/model types), tests/stack/crossing-nets.test.ts (5 tests), tests/circuits/h7-seed-stack-crossing.test.ts (4 tests).
RED: both test files failed with "Export named 'crossingNets' not found" against a stub module. GREEN: 9 pass, 0 fail; typecheck clean; h7-seed-bench guard exits 0.
Findings: power_VIN_JACK, bypass_IN_TIP_L and io_USB_C_DP exist under those exact names and cross in all 64 fits, so decisions.md has no mapping to record. The crossing set is identical across all 64 fits. GND crosses all seven boards. The count is asserted in a test body only (not in prose or a test name).
Concerns: none.
