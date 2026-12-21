# The repository's CAD environment (CadQuery / OpenCascade), pinned in cad.lock.
#
# `make cad` is a no-op once the environment under .tools/cad/ is built and its
# stamp agrees with cad.lock. All the work - venv, pip install, stamp - is
# tools/cad/acquire.ts; this file only names the entry point.

ifndef CAD_MK
CAD_MK := 1

CAD_REPO_ROOT := $(abspath $(dir $(lastword $(MAKEFILE_LIST)))..)

.PHONY: cad

cad:
	@bun "$(CAD_REPO_ROOT)/tools/cad/acquire.ts"

endif
