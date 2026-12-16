#!/usr/bin/env python3
"""Regression tests for the architecture boundary guard."""

from __future__ import annotations

import contextlib
import io
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import check_arch_boundaries as guard


def violations(files: dict[str, str], allowed: dict | None = None) -> list[str]:
    """Run the guard on a throwaway tree and return its violation lines."""
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        for rel_path, content in files.items():
            target = root / rel_path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(content, encoding="utf-8")

        output = io.StringIO()
        with (
            mock.patch.object(guard, "FRONT_END_ROOT", root),
            mock.patch.object(guard, "ALLOWED_IMPORTS", allowed or {}),
            contextlib.redirect_stdout(output),
        ):
            guard.main()
    return [
        line
        for line in output.getvalue().splitlines()
        if not line.startswith(("Guardrail violations", "OK:"))
    ]


INFRA = "export const read = () => 1\n"


class LayerImportTests(unittest.TestCase):
    def test_refuses_an_alias_import_of_infrastructure(self) -> None:
        self.assertEqual(
            violations(
                {
                    "features/a/application/x.ts": (
                        "import { read } from '@/features/a/infrastructure/y'\n"
                    ),
                    "features/a/infrastructure/y.ts": INFRA,
                }
            ),
            [
                "features/a/application/x.ts:1:"
                "@/features/a/infrastructure/y [features/application]"
            ],
        )

    def test_refuses_a_relative_import_of_infrastructure(self) -> None:
        self.assertEqual(
            violations(
                {
                    "features/a/application/x.ts": (
                        "import { read } from '../infrastructure/y.ts'\n"
                    ),
                    "features/a/infrastructure/y.ts": INFRA,
                }
            ),
            [
                "features/a/application/x.ts:1:"
                "../infrastructure/y.ts [features/application]"
            ],
        )

    def test_accepts_a_relative_import_inside_the_layer_rules(self) -> None:
        self.assertEqual(
            violations(
                {
                    "features/a/application/x.ts": (
                        "import { read } from './z.ts'\n"
                        "import type { T } from '../types.ts'\n"
                    ),
                    "features/a/application/z.ts": INFRA,
                    "features/a/types.ts": "export type T = string\n",
                }
            ),
            [],
        )

    def test_refuses_the_bare_next_specifier(self) -> None:
        self.assertEqual(
            violations(
                {
                    "features/a/application/x.ts": (
                        "import type { Metadata } from 'next'\n"
                        "import { notFound } from 'next/navigation'\n"
                    )
                }
            ),
            [
                "features/a/application/x.ts:1:next [features/application]",
                "features/a/application/x.ts:2:next/navigation "
                "[features/application]",
            ],
        )

    def test_does_not_mistake_a_package_for_next(self) -> None:
        self.assertEqual(
            violations(
                {"features/a/application/x.ts": "import { a } from 'nextra'\n"}
            ),
            [],
        )


class ImportFormTests(unittest.TestCase):
    def test_a_side_effect_import_does_not_swallow_the_next_import(self) -> None:
        self.assertEqual(
            violations(
                {
                    "features/a/application/x.ts": (
                        "import 'react'\nimport { a } from './z.ts'\n"
                    ),
                    "features/a/application/z.ts": INFRA,
                }
            ),
            ["features/a/application/x.ts:1:react [features/application]"],
        )

    def test_reads_an_import_written_over_several_lines(self) -> None:
        self.assertEqual(
            violations(
                {
                    "features/a/application/x.ts": (
                        "import {\n  read,\n  write,\n} from '../infrastructure/y.ts'\n"
                    ),
                    "features/a/infrastructure/y.ts": INFRA,
                }
            ),
            [
                "features/a/application/x.ts:1:"
                "../infrastructure/y.ts [features/application]"
            ],
        )

    def test_refuses_a_re_export_of_infrastructure(self) -> None:
        self.assertEqual(
            violations(
                {
                    "features/a/application/x.ts": (
                        "export { read } from '../infrastructure/y.ts'\n"
                        "export * from '../infrastructure/y.ts'\n"
                        "export type { T } from '../infrastructure/y.ts'\n"
                    ),
                    "features/a/infrastructure/y.ts": INFRA,
                }
            ),
            [
                f"features/a/application/x.ts:{line}:"
                "../infrastructure/y.ts [features/application]"
                for line in (1, 2, 3)
            ],
        )

    def test_refuses_a_dynamic_import_of_infrastructure(self) -> None:
        self.assertEqual(
            violations(
                {
                    "features/a/application/x.ts": (
                        "export const load = () =>\n"
                        "  import('@/features/a/infrastructure/y')\n"
                    ),
                    "features/a/infrastructure/y.ts": INFRA,
                }
            ),
            [
                "features/a/application/x.ts:2:"
                "@/features/a/infrastructure/y [features/application]"
            ],
        )


class ZoneTests(unittest.TestCase):
    def test_a_root_file_does_not_hide_infrastructure_from_application(
        self,
    ) -> None:
        self.assertEqual(
            violations(
                {
                    "features/p/application/x.ts": (
                        "import { read } from '@/features/a/facade'\n"
                    ),
                    "features/a/facade.ts": (
                        "import { read } from './infrastructure/y.ts'\n"
                    ),
                    "features/a/infrastructure/y.ts": INFRA,
                }
            ),
            [
                "features/p/application/x.ts:1:@/features/a/facade "
                "[features/application] via features/a/facade.ts -> "
                "features/a/infrastructure/y.ts"
            ],
        )

    def test_a_chain_of_two_root_files_does_not_hide_infrastructure(self) -> None:
        self.assertEqual(
            violations(
                {
                    "features/p/application/x.ts": "import { r } from '../one.ts'\n",
                    "features/p/one.ts": "export { r } from './two.ts'\n",
                    "features/p/two.ts": "export * from './infrastructure/y.ts'\n",
                    "features/p/infrastructure/y.ts": INFRA,
                }
            ),
            [
                "features/p/application/x.ts:1:../one.ts [features/application] "
                "via features/p/one.ts -> features/p/two.ts -> "
                "features/p/infrastructure/y.ts"
            ],
        )

    def test_a_feature_index_is_a_root_file(self) -> None:
        self.assertEqual(
            violations(
                {
                    "features/p/application/x.ts": (
                        "import { r } from '@/features/a'\n"
                    ),
                    "features/a/index.ts": "export * from './infrastructure/y.ts'\n",
                    "features/a/infrastructure/y.ts": INFRA,
                    "lib/z.ts": "import { r } from '../features/a'\n",
                }
            ),
            [
                "features/p/application/x.ts:1:@/features/a [features/application] "
                "via features/a/index.ts -> features/a/infrastructure/y.ts",
                "lib/z.ts:1:../features/a [lib]",
            ],
        )

    def test_application_cannot_import_components_or_shared_ui(self) -> None:
        self.assertEqual(
            violations(
                {
                    "features/a/application/x.ts": (
                        "import { C } from '@/components/c'\n"
                        "import { U } from '@/ui/u'\n"
                    ),
                    "components/c.tsx": "export const C = 1\n",
                    "ui/u.tsx": "export const U = 1\n",
                }
            ),
            [
                "features/a/application/x.ts:1:@/components/c [features/application]",
                "features/a/application/x.ts:2:@/ui/u [features/application]",
            ],
        )

    def test_infrastructure_cannot_import_application(self) -> None:
        self.assertEqual(
            violations(
                {
                    "features/a/infrastructure/y.ts": (
                        "import { x } from '@/features/a/application/x'\n"
                    ),
                    "features/a/application/x.ts": INFRA,
                }
            ),
            [
                "features/a/infrastructure/y.ts:1:@/features/a/application/x "
                "[features/infrastructure]"
            ],
        )

    def test_a_root_file_cannot_import_the_ui(self) -> None:
        self.assertEqual(
            violations(
                {
                    "features/a/sync.ts": "import { A } from './ui/a.tsx'\n",
                    "features/a/ui/a.tsx": "export const A = 1\n",
                }
            ),
            ["features/a/sync.ts:1:./ui/a.tsx [features/root]"],
        )

    def test_lib_cannot_import_a_feature(self) -> None:
        self.assertEqual(
            violations(
                {
                    "lib/x.ts": "import type { P } from '@/features/a/application/p'\n",
                    "features/a/application/p.ts": INFRA,
                }
            ),
            ["lib/x.ts:1:@/features/a/application/p [lib]"],
        )

    def test_shared_ui_and_components_cannot_import_a_feature(self) -> None:
        self.assertEqual(
            violations(
                {
                    "ui/x.tsx": "import { A } from '../features/a/ui/a'\n",
                    "components/y.tsx": "import { A } from '@/features/a/ui/a'\n",
                    "features/a/ui/a.tsx": "export const A = 1\n",
                }
            ),
            [
                "components/y.tsx:1:@/features/a/ui/a [components]",
                "ui/x.tsx:1:../features/a/ui/a [ui]",
            ],
        )


class ColorClassTests(unittest.TestCase):
    def test_refuses_a_color_class_in_the_application_layer(self) -> None:
        self.assertEqual(
            violations(
                {
                    "features/p/application/x.ts": (
                        "export const A = { a: 'text-rose' }\n"
                        'export const B = "hover:bg-slate/50"\n'
                    ),
                }
            ),
            [
                "features/p/application/x.ts:1:'text-rose' "
                "[color class in features/application]",
                'features/p/application/x.ts:2:"hover:bg-slate/50" '
                "[color class in features/application]",
            ],
        )

    def test_accepts_a_color_class_in_the_ui_layer(self) -> None:
        self.assertEqual(
            violations(
                {"features/p/ui/x.ts": "export const A = { a: 'text-rose' }\n"}
            ),
            [],
        )

    def test_accepts_a_slug_or_a_sentence_in_the_application_layer(self) -> None:
        self.assertEqual(
            violations(
                {
                    "features/p/application/x.ts": (
                        "export const A = ['my-text-post', 'border']\n"
                        "export const B = 'Plain text-only mode'\n"
                    ),
                }
            ),
            [],
        )


class AllowedImportTests(unittest.TestCase):
    FILES = {"lib/x.ts": "import { A } from '@/features/a/ui/a'\n"}
    KEY = ("lib/x.ts", "@/features/a/ui/a")

    def test_a_named_exception_lets_the_import_through(self) -> None:
        self.assertEqual(violations(self.FILES, {self.KEY: "reason"}), [])

    def test_an_exception_without_its_import_is_reported(self) -> None:
        self.assertEqual(
            violations({"lib/x.ts": "export const a = 1\n"}, {self.KEY: "reason"}),
            ["lib/x.ts:@/features/a/ui/a [allowed import no longer present]"],
        )


if __name__ == "__main__":
    unittest.main()
