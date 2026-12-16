#!/usr/bin/env bash
set -Eeuo pipefail

# Runs `nginx -t` on the templates of infra/nginx/ rendered as the image
# renders them: the nginx image of the Dockerfile, its envsubst entrypoint, the
# UMAMI_ORIGIN default of the Dockerfile (a placeholder, never the production
# value) and a CSP hash map written by scripts/csp-hashes.mjs for one dummy
# page. The templates travel in a throwaway image built from the Dockerfile's
# own base, not in bind mounts: a bind mount names a path of the Docker host,
# which a job running in a container does not share.

cd "$(dirname "${BASH_SOURCE[0]}")/.."

dockerfile="infra/Dockerfile"
base_image="$(sed -n 's/^FROM \(nginx:[^ ]*\) AS runtime$/\1/p' "$dockerfile")"
umami_origin="$(sed -n 's/^ENV UMAMI_ORIGIN=//p' "$dockerfile")"
[[ -n "$base_image" && -n "$umami_origin" ]] \
  || {
    echo "ERROR: $dockerfile no longer names the nginx runtime image or its UMAMI_ORIGIN default." >&2
    exit 1
  }

context="$(mktemp -d)"
image="portfolio-nginx-check:$$"
trap 'rm -rf "$context"; docker rmi --force "$image" > /dev/null 2>&1 || true' EXIT

cp infra/nginx/default.conf.template infra/nginx/security-headers.conf.template "$context/"
node --input-type=module --eval "
import { formatMap, inlineScriptHashes } from './scripts/csp-hashes.mjs'
const page = inlineScriptHashes('<script>window.page = 1</script>')
process.stdout.write(formatMap(new Map([['/index.html', page]])))
" > "$context/csp-hashes.conf"

docker build --quiet --tag "$image" --file - "$context" << DOCKERFILE > /dev/null
FROM $base_image
ENV UMAMI_ORIGIN=$umami_origin
COPY default.conf.template /etc/nginx/templates/default.conf.template
COPY security-headers.conf.template /etc/nginx/templates/snippets/security-headers.conf.template
COPY csp-hashes.conf /etc/nginx/csp-hashes.conf
DOCKERFILE

docker run --rm "$image" nginx -t
