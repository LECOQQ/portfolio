#!/usr/bin/env bash
set -Eeuo pipefail

repository_root="$(git rev-parse --show-toplevel 2> /dev/null)" \
  || {
    echo "ERROR: Git history is required to generate sitemap lastmod values." >&2
    exit 1
  }
cd "$repository_root"

readonly semantic_shared_sources=(
  'app/(fr)/layout.tsx'
  lib/i18n.ts
  lib/i18n-messages.ts
  lib/ui-messages
  lib/site-config.ts
  ui/site-root-layout.tsx
  ui/structured-data.tsx
)

first_route=true

last_modified() {
  local value

  value="$(git log -1 --format=%cI -- "$@" "${semantic_shared_sources[@]}")"
  [[ -n "$value" ]] \
    || {
      echo "ERROR: No Git modification date found for $*." >&2
      exit 1
    }
  printf '%s' "$value"
}

emit_route() {
  local route="$1"
  shift

  if [[ "$first_route" == false ]]; then
    printf ','
  fi
  printf '"%s":"%s"' "$route" "$(last_modified "$@")"
  first_route=false
}

# A draft is not published, so the sitemap has no route for it. `draft` is read
# from the frontmatter only, and only the YAML booleans the site's schema takes
# (true, True, TRUE and the false forms) are understood: any other value stops
# the script, as it stops the site's build. The `exit` is explicit because
# `set -e` does not act inside the `if` that calls this function.
is_draft() {
  local line

  # Prints "=<value>" when the frontmatter holds a `draft` key, else nothing.
  line="$(
    awk '
      NR == 1 { if ($0 !~ /^---[ \t]*\r?$/) exit; next }
      /^---[ \t]*\r?$/ { closed = 1; exit }
      /^draft:/ {
        value = $0
        sub(/^draft:[ \t]*/, "", value)
        sub(/[ \t]+#.*$/, "", value)
        sub(/[ \t\r]+$/, "", value)
        found = 1
      }
      END { if (closed && found) print "=" value }
    ' "$1"
  )"
  [[ -n "$line" ]] || return 1

  case "${line#=}" in
    true | True | TRUE) return 0 ;;
    false | False | FALSE) return 1 ;;
    *)
      echo "ERROR: $1: draft must be true or false, got: ${line#=}" >&2
      exit 1
      ;;
  esac
}

# Emits one route per MDX file, plus one per translation. A translation lives
# next to its canonical file under `<slug>.en.mdx` and owns the `/en` route:
# it must never be emitted as a `<slug>.en` route of its own. With a third
# argument of `drafts`, a canonical file marked as a draft is skipped along
# with its translation, as the project catalogue does; a translation's own
# flag is never read, and the blog has no draft.
emit_mdx_routes() {
  local content_dir="$1"
  local route_prefix="$2"
  local honor_drafts="${3:-}"
  local source
  local slug
  local translation

  [[ -d "$content_dir" ]] || return 0

  for source in "$content_dir"/*.mdx; do
    [[ -e "$source" ]] || continue
    slug="$(basename "$source" .mdx)"
    if [[ "$slug" == *.en ]]; then
      continue
    fi
    if [[ "$honor_drafts" == drafts ]] && is_draft "$source"; then
      continue
    fi
    emit_route "$route_prefix/$slug/" "$source"

    translation="$content_dir/$slug.en.mdx"
    if [[ -e "$translation" ]]; then
      emit_route "/en$route_prefix/$slug/" "$translation"
    fi
  done
}

# The /en prefix and .en suffix are those of localeConfig (lib/i18n.ts); tests/unit/routes-registry.test.ts compares them.

# A fully translated static route is emitted for both locales, from the same
# sources: the two versions ship together, so they share a modification date.
emit_translated_route() {
  local route="$1"
  shift

  emit_route "$route" "$@"
  emit_route "/en$route" "$@"
}

printf '{'
emit_translated_route '/' 'app/(fr)/page.tsx' 'features/home/ui/home-page.tsx' features/activity/data/activity.json
emit_translated_route '/about/' 'app/(fr)/about/page.tsx' 'features/resume/ui/about-page.tsx'
emit_translated_route '/activity/' 'app/(fr)/activity/page.tsx' 'features/activity/ui/activity-index.tsx' features/activity/data/activity.json
emit_translated_route '/articles/' 'app/(fr)/articles/page.tsx' 'features/resume/ui/articles-page.tsx' features/resume/application/publications.ts
emit_translated_route '/blog/' 'app/(fr)/blog/page.tsx' 'features/blog/ui/blog-page.tsx'
emit_translated_route '/blog/feed/' 'app/(fr)/blog/feed/page.tsx' 'features/blog/ui/blog-feed-page.tsx' features/blog/ui/feed-address.tsx features/blog/ui/blog-table.tsx
emit_translated_route '/contact/' 'app/(fr)/contact/page.tsx' 'features/contact/ui/contact-page.tsx'
emit_translated_route '/projects/' 'app/(fr)/projects/page.tsx'
emit_route '/privacy/' 'app/(fr)/privacy/page.tsx' content/legal/privacy.mdx
if [[ -e content/legal/privacy.en.mdx ]]; then
  emit_route '/en/privacy/' 'app/(en)/en/privacy/page.tsx' content/legal/privacy.en.mdx
fi
emit_mdx_routes content/blog /blog
emit_mdx_routes content/projects /projects drafts
printf '}\n'
