#!/usr/bin/env bash
# Print NAME=value for every ARG NEXT_PUBLIC_* of infra/Dockerfile, the value
# read from an env file (default infra/build.env). The Dockerfile is the one
# list of names; a missing or empty value fails and names the variable.
set -Eeuo pipefail

env_file="${1:-infra/build.env}"

names="$(sed -n 's/^ARG \(NEXT_PUBLIC_[A-Za-z0-9_]*\)$/\1/p' infra/Dockerfile)"
[[ -n "$names" ]] \
  || {
    echo "ERROR: no ARG NEXT_PUBLIC_* in infra/Dockerfile" >&2
    exit 1
  }

for name in $names; do
  value="$(sed -n "s/^$name=//p" "$env_file" | tail -n 1)"
  [[ -n "$value" ]] \
    || {
      echo "ERROR: missing or empty $name in $env_file" >&2
      exit 1
    }
  printf '%s=%s\n' "$name" "$value"
done
