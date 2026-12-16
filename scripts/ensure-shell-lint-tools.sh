#!/usr/bin/env bash
set -Eeuo pipefail

# ShellCheck comes with the runner image; when it is missing it is installed
# from the distribution. shfmt is the pinned upstream release, installed into
# ~/.local/bin without sudo after checking it against its SHA-256: the digest
# is the one of the linux_amd64 binary on the project's release page for this
# version; it changes with SHFMT_VERSION, never on its own. When the script
# runs in a GitHub-compatible workflow, the directory is added to the PATH of
# the next steps.

SHFMT_VERSION="3.8.0"
SHFMT_SHA256="27b3c6f9d9592fc5b4856c341d1ff2c88856709b9e76469313642a1d7b558fe0"

if ! command -v shellcheck > /dev/null 2>&1; then
  privilege=()
  if ((EUID != 0)); then
    command -v sudo > /dev/null 2>&1 \
      || {
        echo "ERROR: shellcheck missing and sudo is unavailable." >&2
        exit 1
      }
    privilege=(sudo)
  fi
  "${privilege[@]}" apt-get update
  "${privilege[@]}" apt-get install --yes --no-install-recommends shellcheck
fi

if ! command -v shfmt > /dev/null 2>&1; then
  binary="shfmt_v${SHFMT_VERSION}_linux_amd64"
  url="https://github.com/mvdan/sh/releases/download/v${SHFMT_VERSION}/${binary}"

  workdir="$(mktemp -d)"
  trap 'rm -rf "$workdir"' EXIT

  curl --fail --silent --show-error --location "$url" --output "$workdir/shfmt"

  printf '%s  %s\n' "$SHFMT_SHA256" "$workdir/shfmt" \
    | sha256sum --check --status \
    || {
      echo "ERROR: $binary does not match the pinned SHA-256 $SHFMT_SHA256; nothing was installed." >&2
      echo "Check the release page, then update SHFMT_SHA256 in scripts/ensure-shell-lint-tools.sh." >&2
      exit 1
    }

  install_directory="$HOME/.local/bin"
  install -D -m 755 "$workdir/shfmt" "$install_directory/shfmt"

  if [[ -n "${GITHUB_PATH:-}" ]]; then
    printf '%s\n' "$install_directory" >> "$GITHUB_PATH"
  fi
  export PATH="$install_directory:$PATH"
fi

shellcheck --version
shfmt --version
