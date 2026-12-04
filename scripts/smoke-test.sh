#!/usr/bin/env bash
# India Articles — post-deploy smoke test. Hits the public health/readiness
# surfaces and fails loudly if anything is down. Run after deploy.sh.
#
#   BASE=https://indiaarticles.com ./scripts/smoke-test.sh
set -euo pipefail

BASE="${BASE:-http://localhost}"
fail=0

check() {
  local name="$1" url="$2" expect="${3:-200}"
  code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$url" || echo 000)"
  if [ "$code" = "$expect" ]; then
    echo "  OK   $name ($code)"
  else
    echo "  FAIL $name — $url returned $code, expected $expect"
    fail=1
  fi
}

echo "==> Smoke testing $BASE"
check "API health"        "$BASE/api/v1/health"
check "Frontend (en)"     "$BASE/en"
check "Sitemap"           "$BASE/sitemap.xml"
check "robots.txt"        "$BASE/robots.txt"
check "Public articles"   "$BASE/api/v1/public/articles"
check "Markets overview"  "$BASE/api/v1/markets/overview"

if [ "$fail" = "0" ]; then
  echo "==> All checks passed."
else
  echo "==> Smoke test FAILED." >&2
  exit 1
fi
