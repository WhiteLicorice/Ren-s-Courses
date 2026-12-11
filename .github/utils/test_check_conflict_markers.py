"""Unit tests for .github/utils/check_conflict_markers.sh."""

import os
import subprocess
import tempfile
import unittest
from pathlib import Path

SCRIPT_PATH = Path(__file__).resolve().parent / "check_conflict_markers.sh"


def _run_git(cwd: Path, *args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["git", *args],
        cwd=cwd,
        check=True,
        text=True,
        capture_output=True,
    )


def _run_checker(repo: Path) -> subprocess.CompletedProcess[str]:
    env = os.environ.copy()
    env.pop("BASH_ENV", None)
    return subprocess.run(
        ["bash", str(SCRIPT_PATH), str(repo)],
        env=env,
        text=True,
        capture_output=True,
    )


def _init_repo(path: Path) -> None:
    _run_git(path, "init")
    _run_git(path, "config", "user.name", "Test Runner")
    _run_git(path, "config", "user.email", "test@example.com")


class CheckConflictMarkersTests(unittest.TestCase):
    def test_clean_repo_passes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            _init_repo(repo)
            (repo / "README.md").write_text("# Clean doc\n\nNo markers here.\n", encoding="utf-8")
            _run_git(repo, "add", "README.md")
            _run_git(repo, "commit", "-m", "initial")

            result = _run_checker(repo)
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
            self.assertIn("No merge conflict markers found", result.stdout)

    def test_planted_conflict_markers_fail_with_file_and_line(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            _init_repo(repo)
            marker_start = "<" * 7 + " HEAD"
            marker_mid = "=" * 7
            marker_end = ">" * 7 + " feature"
            (repo / "TESTING.md").write_text(
                f"line 1\n{marker_start}\nours\n{marker_mid}\ntheirs\n{marker_end}\n",
                encoding="utf-8",
            )
            _run_git(repo, "add", "TESTING.md")
            _run_git(repo, "commit", "-m", "plant markers")

            result = _run_checker(repo)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("TESTING.md:2:", result.stdout)
            self.assertIn("TESTING.md:4:", result.stdout)
            self.assertIn("TESTING.md:6:", result.stdout)

    def test_untracked_and_ignored_files_are_skipped(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            _init_repo(repo)
            (repo / ".gitignore").write_text("node_modules/\noutput/\n", encoding="utf-8")
            (repo / "clean.txt").write_text("clean\n", encoding="utf-8")
            _run_git(repo, "add", ".gitignore", "clean.txt")
            _run_git(repo, "commit", "-m", "initial")

            marker = "<" * 7 + " HEAD\n"
            (repo / "untracked.md").write_text(marker, encoding="utf-8")
            (repo / "node_modules").mkdir()
            (repo / "node_modules" / "pkg.js").write_text(marker, encoding="utf-8")
            (repo / "output").mkdir()
            (repo / "output" / "index.html").write_text(marker, encoding="utf-8")

            result = _run_checker(repo)
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_binary_files_are_skipped(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            _init_repo(repo)
            payload = b"\x00\x01\x02\n" + (b"<" * 7) + b" HEAD\n\x00"
            (repo / "asset.bin").write_bytes(payload)
            _run_git(repo, "add", "asset.bin")
            _run_git(repo, "commit", "-m", "binary asset")

            result = _run_checker(repo)
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)


    def test_diff3_marker_is_caught(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            _init_repo(repo)
            marker_base = "|" * 7 + " merged common ancestors"
            (repo / "notes.md").write_text(f"intro\n{marker_base}\nbody\n", encoding="utf-8")
            _run_git(repo, "add", "notes.md")
            _run_git(repo, "commit", "-m", "diff3 marker")

            result = _run_checker(repo)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("notes.md:2:", result.stdout)

    def test_long_setext_equals_heading_does_not_false_positive(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            _init_repo(repo)
            (repo / "GUIDE.md").write_text("Long Heading Title\n==================\n\nText.\n", encoding="utf-8")
            _run_git(repo, "add", "GUIDE.md")
            _run_git(repo, "commit", "-m", "setext heading")

            result = _run_checker(repo)
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)


if __name__ == "__main__":
    unittest.main()
