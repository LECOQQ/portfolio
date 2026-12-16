"""Enforce front-end boundaries and static-export constraints."""

from __future__ import annotations

import posixpath
import re
from pathlib import Path

FRONT_END_ROOT = Path(__file__).resolve().parents[2]

SOURCE_SUFFIXES = {".ts", ".tsx", ".js", ".jsx"}

# An import clause never holds a quote, so `import './x'` cannot swallow the
# import that follows it.
IMPORT_PATTERNS = (
    re.compile(r"\bimport\s+[^'\"]*?\bfrom\s+['\"]([^'\"]+)['\"]"),
    re.compile(r"\bimport\s*['\"]([^'\"]+)['\"]"),
    re.compile(
        r"\bexport\s+(?:type\s+)?(?:\*(?:\s+as\s+[\w$]+)?|\{[^}]*\})"
        r"\s*from\s*['\"]([^'\"]+)['\"]"
    ),
    re.compile(r"\bimport\s*\(\s*['\"]([^'\"]+)['\"]\s*\)"),
)

STATIC_EXPORT_REDIRECT_PATTERN = re.compile(
    r"import\s*\{(?P<imports>[^}]*)\}\s*from\s*['\"]next/navigation['\"]",
    re.DOTALL,
)

# (importing file, import specifier as written) -> why it is tolerated. A
# tolerated import that no longer exists is itself reported.
ALLOWED_IMPORTS: dict[tuple[str, str], str] = {
    ("features/blog/application/post-metadata.ts", "next"): (
        "type-only Metadata of the framework, to move out of application"
    ),
    ("features/projects/application/project-metadata.ts", "next"): (
        "type-only Metadata of the framework, to move out of application"
    ),
    ("features/projects/application/projects.ts", "@/features/activity/activity"): (
        "reads the activity history from disk through the activity facade"
    ),
    ("features/projects/application/projects.ts", "@/features/activity/stars"): (
        "reads the repository stars from disk through the stars facade"
    ),
    ("lib/structured-data.ts", "@/features/blog/application/posts"): (
        "type-only BlogPost, which lib cannot own without moving the model"
    ),
    ("lib/structured-data.ts", "@/features/projects/application/projects"): (
        "type-only Project, which lib cannot own without moving the model"
    ),
    ("ui/footer.tsx", "@/features/blog/application/feed"): (
        "feed path constant, to move to a shared module"
    ),
    ("ui/dev-tools.tsx", "@/features/dev-tools/ui/dev-palette"): (
        "dev-only palette loaded on demand by the shared dev entry"
    ),
    ("ui/topbar.tsx", "@/features/contact/ui/resume-request-dialog"): (
        "the dialog is a contact component mounted by the topbar"
    ),
}

FEATURE_LAYERS = {
    "application": "features/application",
    "infrastructure": "features/infrastructure",
    "admin": "features/ui",
    "hooks": "features/ui",
    "presentation": "features/ui",
    "ui": "features/ui",
}
FEATURE_ZONES = (
    "features/application",
    "features/infrastructure",
    "features/ui",
    "features/root",
)
FRAMEWORK_PACKAGES = ("@tanstack/react-query", "next", "react", "react-hook-form")

# "packages": module specifiers (and their subpaths) the layer must not import.
# "zones": repository zones it must not import, directly or through a file at
# the root of a feature.
LAYER_RULES = {
    "features/application": {
        "packages": FRAMEWORK_PACKAGES,
        "zones": ("features/infrastructure", "features/ui", "components", "ui"),
    },
    "features/infrastructure": {
        "packages": (*FRAMEWORK_PACKAGES, "framer-motion"),
        "zones": ("features/application", "features/ui", "components", "ui"),
    },
    "features/root": {
        "packages": (*FRAMEWORK_PACKAGES, "framer-motion"),
        "zones": ("features/ui", "components", "ui"),
    },
    "lib": {"packages": (), "zones": (*FEATURE_ZONES, "components", "ui")},
    "components": {"packages": (), "zones": FEATURE_ZONES},
    "ui": {"packages": (), "zones": FEATURE_ZONES},
}


# A string that is one color utility of the theme (`text-rose`, `hover:bg-x`):
# presentation, which the application layer does not own.
COLOR_CLASS_LITERAL = re.compile(
    r"""(['"`])(?:[\w-]+:)*(?:text|bg|border|ring|fill|stroke)-[\w/.\[\]-]+\1"""
)


def _iter_target_files(root: Path) -> list[Path]:
    """Return the source files of every zone the layer rules cover."""
    return [
        file_path
        for name in ("features", "lib", "components", "ui")
        for file_path in (root / name).rglob("*")
        if file_path.suffix in SOURCE_SUFFIXES and file_path.is_file()
    ]


def _iter_app_files(root: Path) -> list[Path]:
    """Return route source files that must remain statically exportable."""
    app_root = root / "app"
    if not app_root.exists():
        return []

    return [
        file_path
        for file_path in app_root.rglob("*")
        if file_path.suffix in {".ts", ".tsx", ".js", ".jsx"}
        and file_path.is_file()
    ]


def _detect_layer(rel_path: str) -> str | None:
    """Detect the architectural zone of a repository path, without extension."""
    parts = rel_path.split("/")
    if parts[0] in {"lib", "components", "ui"}:
        return parts[0]
    if parts[0] != "features" or len(parts) < 2:
        return None
    if len(parts) == 2:
        return "features/root"  # `features/x` designates its index file
    if parts[2] in FEATURE_LAYERS:
        return FEATURE_LAYERS[parts[2]]
    return "features/root" if len(parts) == 3 else None


def _line_number(content: str, index: int) -> int:
    """Return the 1-based line number for the given character index."""
    return content.count("\n", 0, index) + 1


def _resolve(module_spec: str, importer: str) -> str | None:
    """Return the repository path an import points at, None for a package."""
    if module_spec.startswith("@/"):
        return posixpath.normpath(module_spec[2:])
    if module_spec.startswith("."):
        base = posixpath.dirname(importer)
        return posixpath.normpath(posixpath.join(base, module_spec))
    return None


def _source_file(path: str, files: set[str]) -> str | None:
    """Return the source file a repository path designates, if any."""
    suffixes = sorted(SOURCE_SUFFIXES)
    for candidate in (
        path,
        *(f"{path}{s}" for s in suffixes),
        *(f"{path}/index{s}" for s in suffixes),
    ):
        if candidate in files:
            return candidate
    return None


def _imports(content: str) -> list[tuple[int, str]]:
    """Return the (line, specifier) of every import, re-export and import()."""
    found = {
        (_line_number(content, match.start()), match.group(1))
        for pattern in IMPORT_PATTERNS
        for match in pattern.finditer(content)
    }
    return sorted(found)


def _forbidden_target(
    module_spec: str, target: str | None, rule: dict
) -> bool:
    """Return True if the import itself is forbidden by the layer rule."""
    if target is None:
        return any(
            module_spec == package or module_spec.startswith(f"{package}/")
            for package in rule["packages"]
        )
    return _detect_layer(target) in rule["zones"]


def _reached_through_root(
    start: str, rule: dict, sources: dict[str, str], files: set[str]
) -> list[str] | None:
    """Follow the files at the root of features from `start`; return the chain
    ending on a forbidden zone, None when none is reached."""
    seen = {start}
    queue = [[start]]
    while queue:
        chain = queue.pop(0)
        for _, spec in _imports(sources[chain[-1]]):
            target = _resolve(spec, chain[-1])
            if target is None:
                continue
            if _detect_layer(target) in rule["zones"]:
                return [*chain, target]
            nxt = _source_file(target, files)
            if nxt and nxt not in seen and _detect_layer(nxt) == "features/root":
                seen.add(nxt)
                queue.append([*chain, nxt])
    return None


def _layer_violations(root: Path) -> list[str]:
    """Return the imports that break a layer rule, or an exception gone stale."""
    sources = {
        path.relative_to(root).as_posix(): path.read_text(encoding="utf-8")
        for path in _iter_target_files(root)
    }
    files = set(sources)
    violations: list[str] = []
    used: set[tuple[str, str]] = set()

    for rel_path, content in sources.items():
        layer = _detect_layer(rel_path)
        rule = LAYER_RULES.get(layer)
        if rule is None:
            continue

        for line, module_spec in _imports(content):
            target = _resolve(module_spec, rel_path)
            chain = None
            if _forbidden_target(module_spec, target, rule):
                chain = [] if target is None else [target]
            elif target is not None:
                start = _source_file(target, files)
                if start and _detect_layer(start) == "features/root":
                    chain = _reached_through_root(start, rule, sources, files)
            if chain is None:
                continue

            if (rel_path, module_spec) in ALLOWED_IMPORTS:
                used.add((rel_path, module_spec))
                continue
            via = f" via {' -> '.join(chain)}" if len(chain) > 1 else ""
            violations.append(f"{rel_path}:{line}:{module_spec} [{layer}]{via}")

    violations.extend(
        f"{importer}:{module_spec} [allowed import no longer present]"
        for importer, module_spec in ALLOWED_IMPORTS
        if (importer, module_spec) not in used
    )
    return violations


def _color_class_violations(root: Path) -> list[str]:
    """Return the color utilities written in the application layer."""
    violations = []
    for path in _iter_target_files(root):
        rel_path = path.relative_to(root).as_posix()
        if _detect_layer(rel_path) != "features/application":
            continue
        content = path.read_text(encoding="utf-8")
        violations.extend(
            f"{rel_path}:{_line_number(content, match.start())}:{match.group(0)} "
            "[color class in features/application]"
            for match in COLOR_CLASS_LITERAL.finditer(content)
        )
    return violations


def main() -> int:
    """Run architecture and static-export checks and return exit code."""
    root = FRONT_END_ROOT
    violations: list[str] = []

    public_cv_root = root / "public/cv"
    if public_cv_root.exists():
        violations.append(
            "public/cv [CV assets must not be included in the static export]"
        )

    violations.extend(_layer_violations(root))
    violations.extend(_color_class_violations(root))

    for file_path in _iter_app_files(root):
        rel_path = file_path.relative_to(root).as_posix()
        content = file_path.read_text(encoding="utf-8")

        for match in STATIC_EXPORT_REDIRECT_PATTERN.finditer(content):
            imported_names = match.group("imports")
            if re.search(r"\b(?:redirect|permanentRedirect)\b", imported_names):
                line = _line_number(content, match.start())
                violations.append(
                    f"{rel_path}:{line}:next/navigation redirect "
                    "[unsupported by output: export]"
                )

    if violations:
        print("Guardrail violations found:")
        for violation in violations:
            print(violation)
        return 1

    print(
        "OK: architecture boundaries, static-export constraints and "
        "private CV boundary hold."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
