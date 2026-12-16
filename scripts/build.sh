#!/usr/bin/env bash
set -Eeuo pipefail

pnpm run images:generate

if [[ -z "${SITEMAP_LASTMOD_JSON:-}" ]]; then
  SITEMAP_LASTMOD_JSON="$(bash scripts/generate-sitemap-lastmod.sh)"
  export SITEMAP_LASTMOD_JSON
fi

export NEXT_TELEMETRY_DISABLED=1
pnpm exec next build

# Only the export is cleaned, never the tracked files of public/.
node scripts/check-image-metadata.mjs out --strip

if ! grep -Rqs 'src[Ss]et="/images/generated/' out; then
  echo "Build validation failed: no responsive image srcset found in out/." >&2
  exit 1
fi

# The dev palette and the component catalogue (features/dev-tools) exist
# under next dev only.
if [[ -e out/dev ]] || grep -Rqs 'data-dev-palette' out; then
  echo "Build validation failed: the dev palette or the component catalogue reached out/." >&2
  exit 1
fi

node scripts/check-internal-links.mjs

# The inline scripts of the export are what the Content-Security-Policy of
# infra/nginx lets run: list them per page, then check what was written.
node scripts/csp-hashes.mjs
node scripts/csp-hashes.mjs --check
