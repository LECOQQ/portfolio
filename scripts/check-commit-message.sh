#!/usr/bin/env bash
set -Eeuo pipefail

# Writing gate for commit messages, on top of commitlint's conventional title.
# Keeps machine-written commits indistinguishable from hand-written ones: no
# generator trailers, no em or en dashes, no bare "--", and a body made of
# bullets.

message_file="${1:?usage: check-commit-message.sh <file>}"
message="$(grep -v '^#' "$message_file" | sed '/^$/N;/^\n$/D')"

errors=()

if printf '%s' "$message" | grep -qP '[\x{2013}\x{2014}]'; then
  errors+=("no em or en dash in a commit message; use a plain hyphen")
fi

# `--flag` stays legal; `--` used as punctuation does not.
if printf '%s' "$message" | grep -qE '(^|[^-[:alnum:]])--([^[:alnum:]]|$)'; then
  errors+=("no bare -- in a commit message; use a plain hyphen")
fi

if printf '%s' "$message" | grep -qiE '^[[:space:]]*(co-authored-by|claude-session|generated-with|signed-off-by|assisted-by)[[:space:]]*:'; then
  errors+=("no attribution or generator trailer in a commit message")
fi

# Everything after the title and its blank line must read as a bullet list.
body="$(printf '%s' "$message" | tail -n +2 | sed '/^[[:space:]]*$/d')"
if [[ -n "$body" ]]; then
  while IFS= read -r line; do
    if [[ ! "$line" =~ ^(-\ |[[:space:]]+) ]]; then
      errors+=("commit body must be a bullet list; offending line: ${line}")
      break
    fi
  done <<< "$body"
fi

if ((${#errors[@]} > 0)); then
  printf 'Commit message rejected:\n' >&2
  printf '  - %s\n' "${errors[@]}" >&2
  exit 1
fi
