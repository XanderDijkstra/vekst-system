#!/bin/bash
# scripts/check.sh: what has to pass before a change is pushed to main.
# The Stop hook (.claude/hooks/on-stop.sh) runs this in cloud sessions, e.g. the weekly article routine.
# Works from a fresh clone. Kept fast: typecheck + build only. Exits non-zero if anything fails.
set -u
cd "$(dirname "$0")/.." || exit 1
if [ ! -d node_modules ]; then
  if [ -f package-lock.json ]; then npm ci --no-audit --no-fund || exit 1
  else npm install --no-audit --no-fund || exit 1; fi
fi
failed=""
step() { local name=$1; shift; echo "--- $name"; "$@" || failed="$failed $name"; }
step typecheck npx tsc --noEmit -p tsconfig.app.json
step build npx vite build
if [ -n "$failed" ]; then echo "FAILED:$failed"; exit 1; fi
echo "All checks passed"
