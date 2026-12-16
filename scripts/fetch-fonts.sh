#!/usr/bin/env bash
# Download the fonts served by the site into ui/fonts and check each file
# against its pinned SHA-256: the build reads only these local copies.
#
# Files come from the Google Fonts distribution (fonts.gstatic.com), the same
# latin and latin-ext subsets, with the same weight axis, that next/font/google
# used to fetch at build time. Licenses (SIL OFL 1.1) come from the
# google/fonts repository. To update a font, change its URL and hash here.
set -Eeuo pipefail

destination="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/ui/fonts"
gstatic="https://fonts.gstatic.com/s"
licenses="https://raw.githubusercontent.com/google/fonts/main/ofl"

# name | url | sha256
assets=(
  "Inter-latin.woff2|${gstatic}/inter/v21/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2|b7d69bafd0704aab5f420a560e89d7d1d9794670d298c0f9c643313cc15fbe38"
  "Inter-latin-ext.woff2|${gstatic}/inter/v21/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa25L7W0Q5n-wU.woff2|67278d9f80ca49fbd23c1be15a0e541eb8fd4480ef4b48a4594ee48cf181039b"
  "Montserrat-latin.woff2|${gstatic}/montserrat/v31/JTUSjIg1_i6t8kCHKm459WlhyyTh89Y.woff2|6438d7b8ea9c7c3992d5e2fd2afdb1ff948570a3ef0bedae76247b51632960ba"
  "FiraCode-latin.woff2|${gstatic}/firacode/v27/uU9NCBsR6Z2vfE9aq3bh3dSDqFGedA.woff2|d32d5b5a7c9720cf3812f7d1e3ebdb54116f8f656e7471a03a5a93bdd93c98b3"
  "OFL-Inter.txt|${licenses}/inter/OFL.txt|5b9321a4298cfeb6b34354164a1c3afc3db114569984c502b9b35d988fd58c57"
  "OFL-Montserrat.txt|${licenses}/montserrat/OFL.txt|8b7141c03fa4f8d44e6345d5d4931709290f0f67875e452e95ac1fd3a027802e"
  "OFL-FiraCode.txt|${licenses}/firacode/OFL.txt|926041dac670e6922505e35ac1661a4e8d20f1ffeabbbcb5edb5544370702369"
)

mkdir -p "$destination"
workdir="$(mktemp -d)"
trap 'rm -rf "$workdir"' EXIT

for asset in "${assets[@]}"; do
  IFS='|' read -r name url expected <<< "$asset"
  curl --fail --silent --show-error --location "$url" --output "$workdir/$name"
  actual="$(sha256sum "$workdir/$name" | cut -d' ' -f1)"
  if [[ "$actual" != "$expected" ]]; then
    echo "ERROR: $name does not match its pinned SHA-256 (got $actual)." >&2
    exit 1
  fi
  install -m 644 "$workdir/$name" "$destination/$name"
  echo "OK: $name"
done
