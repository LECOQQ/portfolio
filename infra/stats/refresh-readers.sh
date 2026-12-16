#!/usr/bin/env bash
# Publishes the reader count of each article as a small static file.
#
# Reads the unique visitors of every page from the Umami API, adds the French
# (/blog/<slug>) and English (/en/blog/<slug>) pages of an article together,
# keeps the totals of at least MIN_READERS for the MAX_ARTICLES most read
# articles and writes them atomically to READERS_OUTPUT. When Umami does not
# answer, the previous file stays in place and the script exits with an error.
#
# The Umami account should only have read access to the one site: the script
# runs with whatever rights it is given.
#
# Environment:
#   UMAMI_URL         base URL of the Umami instance
#   UMAMI_WEBSITE_ID  identifier of the portfolio site in Umami
#   UMAMI_API_KEY     Umami API key (preferred; skips the login)
#   UMAMI_USERNAME    read-only Umami user, used when there is no API key
#   UMAMI_PASSWORD    its password
#   READERS_OUTPUT    path of the JSON file to publish
#   READERS_MAX_PAGES pages read before giving up (positive integer, optional, 200)
# The key, the password and the session token never travel in an argument.
set -euo pipefail

readonly MIN_READERS=10
# Bounds the published file (and what the site downloads) however many
# articles reach MIN_READERS.
readonly MAX_ARTICLES=200
readonly PAGE_SIZE=500
readonly MAX_PAGES="${READERS_MAX_PAGES:-200}"
readonly REQUEST_TIMEOUT_SECONDS=30

die() {
  printf 'refresh-readers: %s\n' "$1" >&2
  exit 1
}

for name in UMAMI_URL UMAMI_WEBSITE_ID READERS_OUTPUT; do
  [[ -n "${!name:-}" ]] || die "$name is not set."
done
if [[ -z "${UMAMI_API_KEY:-}" && (-z "${UMAMI_USERNAME:-}" || -z "${UMAMI_PASSWORD:-}") ]]; then
  die "UMAMI_API_KEY, or UMAMI_USERNAME and UMAMI_PASSWORD, is not set."
fi
[[ "$UMAMI_WEBSITE_ID" =~ ^[0-9A-Fa-f-]+$ ]] || die "UMAMI_WEBSITE_ID is not an identifier."
[[ "$MAX_PAGES" =~ ^[1-9][0-9]*$ ]] || die "READERS_MAX_PAGES is not a positive integer without a leading zero."

# jq reads the credentials from the environment, so they never reach an
# argument list.
export UMAMI_USERNAME UMAMI_PASSWORD

readonly BASE_URL="${UMAMI_URL%/}"
OUTPUT_DIRECTORY="$(dirname -- "$READERS_OUTPUT")"
readonly OUTPUT_DIRECTORY
[[ -d "$OUTPUT_DIRECTORY" ]] || die "The output directory does not exist."

work_directory="$(mktemp -d)"
temporary_output="$(mktemp "$READERS_OUTPUT.XXXXXX")"
trap 'rm -rf "$work_directory" "$temporary_output"' EXIT

# curl fails on any HTTP error and says nothing of the response body, which
# could echo a credential.
call_umami() {
  curl --silent --show-error --fail --max-time "$REQUEST_TIMEOUT_SECONDS" "$@"
}

# An API key is used as the bearer token as it is; without one, the login
# returns a session token.
if [[ -n "${UMAMI_API_KEY:-}" ]]; then
  token="$UMAMI_API_KEY"
else
  token="$(
    jq -n '{username: env.UMAMI_USERNAME, password: env.UMAMI_PASSWORD}' \
      | call_umami --header 'Content-Type: application/json' --data @- \
        "$BASE_URL/api/auth/login" \
      | jq -er '.token'
  )" || die "Umami login failed."
fi

# The token travels through a curl configuration on standard input, not an
# argument.
call_umami_authenticated() {
  printf 'header = "Authorization: Bearer %s"\n' "$token" \
    | call_umami --config - "$@"
}

now_milliseconds=$(($(date +%s) * 1000))
pages_file="$work_directory/pages.json"
page_file="$work_directory/page.json"
offset=0
complete=false

for ((page = 0; page < MAX_PAGES; page++)); do
  call_umami_authenticated \
    "$BASE_URL/api/websites/$UMAMI_WEBSITE_ID/metrics/expanded?startAt=0&endAt=$now_milliseconds&type=path&limit=$PAGE_SIZE&offset=$offset" \
    > "$page_file" || die "Umami did not return the page metrics."
  jq -e 'type == "array"' "$page_file" > /dev/null \
    || die "Umami returned an unexpected answer."

  jq -c '.[]' "$page_file" >> "$pages_file"
  count="$(jq 'length' "$page_file")"
  # Only an empty page ends the reading: a server may cap its pages below
  # PAGE_SIZE, and a short page would then cut the list silently.
  if ((count == 0)); then
    complete=true
    break
  fi
  offset=$((offset + count))
done

[[ "$complete" == true ]] || die "Umami returned more pages than expected."

# One total per slug: query strings, fragments and trailing slashes are
# dropped, then both languages are added.
jq -s \
  --arg updatedAt "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  --argjson minimum "$MIN_READERS" \
  --argjson maximum "$MAX_ARTICLES" \
  '{
    updatedAt: $updatedAt,
    readers: (
      [
        .[]
        | select(
            (.name | type) == "string"
            and (.visitors | type) == "number"
            and .visitors > 0
            and .visitors == (.visitors | floor)
          )
        | (.name | sub("[?#].*$"; "") | sub("/+$"; "")) as $path
        | ($path | capture("^(/en)?/blog/(?<slug>[a-z0-9]+(-[a-z0-9]+)*)$")?) as $match
        | {slug: $match.slug, visitors: .visitors}
      ]
      | group_by(.slug)
      | map({key: .[0].slug, value: (map(.visitors) | add)})
      | map(select(.value >= $minimum))
      | sort_by([-.value, .key])
      | .[:$maximum]
      | from_entries
    )
  }' "$pages_file" > "$temporary_output" \
  || die "The page metrics could not be aggregated."

jq -e '(.readers | type) == "object" and (.updatedAt | type) == "string"' \
  "$temporary_output" > /dev/null || die "The aggregated file is not valid."

chmod 644 "$temporary_output"
mv -f "$temporary_output" "$READERS_OUTPUT"
