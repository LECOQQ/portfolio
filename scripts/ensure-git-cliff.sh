#!/usr/bin/env bash
set -Eeuo pipefail

# Installs the pinned git-cliff release into ~/.local/bin, without sudo, after
# checking the archive against its SHA-256. The digest is the one of the
# x86_64-unknown-linux-gnu archive on the project's release page for this
# version; it changes with GIT_CLIFF_VERSION, never on its own. When the
# script runs in a GitHub-compatible workflow, the directory is added to the
# PATH of the next steps.

GIT_CLIFF_VERSION="2.13.1"
GIT_CLIFF_SHA256="9a1263f24e59a2f508c7b3d3283c9dea94a8bf697f96dbc18cc783cac6284546"

archive="git-cliff-${GIT_CLIFF_VERSION}-x86_64-unknown-linux-gnu.tar.gz"
url="https://github.com/orhun/git-cliff/releases/download/v${GIT_CLIFF_VERSION}/${archive}"

workdir="$(mktemp -d)"
trap 'rm -rf "$workdir"' EXIT

curl --fail --silent --show-error --location "$url" --output "$workdir/git-cliff.tar.gz"

printf '%s  %s\n' "$GIT_CLIFF_SHA256" "$workdir/git-cliff.tar.gz" \
  | sha256sum --check --status \
  || {
    echo "ERROR: $archive does not match the pinned SHA-256 $GIT_CLIFF_SHA256; nothing was installed." >&2
    echo "Check the release page, then update GIT_CLIFF_SHA256 in scripts/ensure-git-cliff.sh." >&2
    exit 1
  }

tar --extract --gzip --file "$workdir/git-cliff.tar.gz" --directory "$workdir"

install_directory="$HOME/.local/bin"
install -D -m 755 \
  "$workdir/git-cliff-${GIT_CLIFF_VERSION}/git-cliff" \
  "$install_directory/git-cliff"

if [[ -n "${GITHUB_PATH:-}" ]]; then
  printf '%s\n' "$install_directory" >> "$GITHUB_PATH"
fi

"$install_directory/git-cliff" --version
