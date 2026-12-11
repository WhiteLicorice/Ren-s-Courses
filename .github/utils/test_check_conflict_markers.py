"""Unit tests for .github/utils/check_conflict_markers.sh."""

import os
import stat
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


def _run_checker(*repos: Path, extra_env: dict[str, str] | None = None) -> subprocess.CompletedProcess[str]:
    env = os.environ.copy()
    env.pop("BASH_ENV", None)
    if extra_env:
        env.update(extra_env)
    return subprocess.run(
        ["bash", str(SCRIPT_PATH), *(str(r) for r in repos)],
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

    def test_crlf_conflict_markers_are_caught_without_setext_false_positive(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            _init_repo(repo)
            marker_start = "<" * 7 + " HEAD"
            marker_mid = "=" * 7
            marker_end = ">" * 7 + " feature"
            (repo / "SETEXT.md").write_bytes(b"Long Heading Title\r\n==================\r\n\r\nText.\r\n")
            _run_git(repo, "add", "SETEXT.md")
            _run_git(repo, "commit", "-m", "crlf setext heading")

            clean_result = _run_checker(repo)
            self.assertEqual(clean_result.returncode, 0, clean_result.stdout + clean_result.stderr)

            (repo / "CRLF.md").write_bytes(
                f"line 1\r\n{marker_start}\r\nours\r\n{marker_mid}\r\ntheirs\r\n{marker_end}\r\n".encode("utf-8")
            )
            _run_git(repo, "add", "CRLF.md")
            _run_git(repo, "commit", "-m", "plant crlf markers")

            fail_result = _run_checker(repo)
            self.assertNotEqual(fail_result.returncode, 0)
            self.assertIn("CRLF.md:2:", fail_result.stdout)
            self.assertIn("CRLF.md:4:", fail_result.stdout)
            self.assertIn("CRLF.md:6:", fail_result.stdout)
            self.assertNotIn("SETEXT.md", fail_result.stdout)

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

    def test_non_git_directory_fails_with_error(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            non_git = Path(tmp) / "not-a-repo"
            non_git.mkdir()

            result = _run_checker(non_git)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("is not a Git work tree", result.stdout)

    def test_git_grep_error_status_gt_1_fails(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            fake_bin = root / "bin"
            fake_bin.mkdir()
            fake_git = fake_bin / "git"
            fake_git.write_text(
                "#!/usr/bin/env bash\n"
                "for arg in \"$@\"; do\n"
                "  if [ \"$arg\" = \"rev-parse\" ]; then exit 0; fi\n"
                "  if [ \"$arg\" = \"grep\" ]; then exit 2; fi\n"
                "done\n"
                "exit 0\n",
                encoding="utf-8",
            )
            fake_git.chmod(fake_git.stat().st_mode | stat.S_IXUSR)

            result = _run_checker(
                root,
                extra_env={"PATH": f"{fake_bin}:{os.environ.get('PATH', '')}"},
            )
            self.assertEqual(result.returncode, 2)
            self.assertIn("git grep exited with status 2", result.stdout)

    def test_multiple_roots_scans_every_repo(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            repo_a = root / "repo-a"
            repo_b = root / "repo-b"
            repo_a.mkdir()
            repo_b.mkdir()
            _init_repo(repo_a)
            _init_repo(repo_b)

            (repo_a / "clean.md").write_text("# Clean\n", encoding="utf-8")
            _run_git(repo_a, "add", "clean.md")
            _run_git(repo_a, "commit", "-m", "clean a")

            (repo_b / "clean.md").write_text("# Also clean\n", encoding="utf-8")
            _run_git(repo_b, "add", "clean.md")
            _run_git(repo_b, "commit", "-m", "clean b")

            ok_result = _run_checker(repo_a, repo_b)
            self.assertEqual(ok_result.returncode, 0, ok_result.stdout + ok_result.stderr)

            marker = "<" * 7 + " HEAD"
            (repo_b / "conflict.md").write_text(f"intro\n{marker}\n", encoding="utf-8")
            _run_git(repo_b, "add", "conflict.md")
            _run_git(repo_b, "commit", "-m", "plant conflict in second root")

            fail_result = _run_checker(repo_a, repo_b)
            self.assertNotEqual(fail_result.returncode, 0)
            self.assertIn("conflict.md:2:", fail_result.stdout)


if __name__ == "__main__":
    unittest.main()
