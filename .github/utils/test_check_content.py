import os
import subprocess
import tempfile
import unittest
from pathlib import Path

SCRIPT_PATH = Path(__file__).resolve().parent / "check_content.sh"
REQUIRED_DIRS = ("Bookings", "Events", "FAQs", "Materials", "Projects")


def run_guard(cwd: Path) -> subprocess.CompletedProcess:
    env = {k: v for k, v in os.environ.items() if k != "BASH_ENV"}
    return subprocess.run(
        ["bash", str(SCRIPT_PATH)],
        cwd=str(cwd),
        env=env,
        capture_output=True,
        text=True,
    )


def make_content_tree(root: Path, omit: str | None = None) -> Path:
    content = root / "Content"
    for name in REQUIRED_DIRS:
        if name == omit:
            continue
        (content / name).mkdir(parents=True, exist_ok=True)
    return content


class CheckContentGuardTests(unittest.TestCase):
    def test_fails_when_required_folder_is_missing(self):
        for missing in REQUIRED_DIRS:
            with self.subTest(missing=missing), tempfile.TemporaryDirectory() as tmp:
                tmp_path = Path(tmp)
                content = make_content_tree(tmp_path, omit=missing)
                if missing != "Materials":
                    (content / "Materials" / "lab1.md").write_text(
                        "---\nname: Lab 1\ntags: [fixture-course-a]\n---\nBody\n",
                        encoding="utf-8",
                    )
                result = run_guard(tmp_path)
                self.assertNotEqual(result.returncode, 0)
                self.assertIn(f"Content/{missing}", result.stdout + result.stderr)

    def test_fails_when_only_unrelated_readme_without_frontmatter_exists(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            content = make_content_tree(tmp_path)
            (content / "Materials" / "README.md").write_text(
                "# Materials\n\nThis folder holds course notes.\n",
                encoding="utf-8",
            )
            result = run_guard(tmp_path)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("No Markdown file with valid YAML frontmatter", result.stdout + result.stderr)

    def test_fails_when_frontmatter_is_empty_or_unclosed(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            content = make_content_tree(tmp_path)
            (content / "Materials" / "empty-fm.md").write_text("---\n---\nBody\n", encoding="utf-8")
            (content / "Materials" / "unclosed-fm.md").write_text("---\nname: Broken\nBody\n", encoding="utf-8")
            result = run_guard(tmp_path)
            self.assertNotEqual(result.returncode, 0)

    def test_passes_with_nested_material_frontmatter(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            content = make_content_tree(tmp_path)
            nested = content / "Materials" / "fixture-course-a" / "week-01"
            nested.mkdir(parents=True)
            (nested / "lecture-01.md").write_text(
                "---\r\nname: Synthetic Lecture\r\ntags:\r\n  - fixture-course-a\r\n---\r\n# Hello\r\n",
                encoding="utf-8",
            )
            (content / "Materials" / "README.md").write_text("# Notes\n", encoding="utf-8")
            result = run_guard(tmp_path)
            self.assertEqual(result.returncode, 0, msg=result.stdout + result.stderr)
            self.assertIn("found 1 material(s) with YAML frontmatter", result.stdout)

    def test_passes_with_utf8_bom_and_dot_frontmatter_closer(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            content = make_content_tree(tmp_path)
            (content / "Materials" / "bom-doc.md").write_text(
                "\ufeff---\nname: BOM Material\ntags: [fixture-course-a]\n---\nBody\n",
                encoding="utf-8",
            )
            (content / "Materials" / "dot-closer.md").write_text(
                "---\nname: Dot Closer Material\ntags: [fixture-course-a]\n...\nBody\n",
                encoding="utf-8",
            )
            result = run_guard(tmp_path)
            self.assertEqual(result.returncode, 0, msg=result.stdout + result.stderr)
            self.assertIn("found 2 material(s) with YAML frontmatter", result.stdout)


if __name__ == "__main__":
    unittest.main()
