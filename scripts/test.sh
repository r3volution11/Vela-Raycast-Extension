#!/bin/sh
# The extension's tests and those of scripts/check-vela-terms.mjs, with
# Node's own test runner. They make no sound and never talk to Vela
# (CONTRIBUTING.md, "Testing"). Options go to `node --test`.
#
# It's a script rather than `npm test` because the Raycast Store's copy of
# the extension leaves the tests out (scripts/publish.sh), so its
# package.json, which is this one, can't name them.
cd "$(dirname "$0")/.." || exit 1
exec node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test "$@" "src/**/*.test.ts" "scripts/*.test.mjs"
