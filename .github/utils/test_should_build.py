import contextlib
import datetime
import io
import tempfile
import unittest
from pathlib import Path

import should_build


class ShouldBuildTests(unittest.TestCase):
    def test_unchanged_depot_and_no_release_skips(self):
        with tempfile.TemporaryDirectory() as materials:
            self._write_material(materials, "course-a/act1/act1.md", "2026-11-10")

            build, _ = should_build.decide(
                "9e9af1b",
                [self._deployed("netlify-pages", "9e9af1b", "2026-11-11T19:17:29Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-11T19:30:00Z"),
            )

            self.assertFalse(build)

    def test_changed_depot_builds(self):
        with tempfile.TemporaryDirectory() as materials:
            self._write_material(materials, "course-a/act1/act1.md", "2026-11-10")

            build, reason = should_build.decide(
                "abc1234",
                [self._deployed("netlify-pages", "9e9af1b", "2026-11-11T19:17:29Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-11T19:30:00Z"),
            )

            self.assertTrue(build)
            self.assertIn("9e9af1b", reason)

    def test_release_after_last_build_builds(self):
        with tempfile.TemporaryDirectory() as materials:
            # published: 2026-11-12 is midnight Manila, or 2026-11-11T16:00Z.
            self._write_material(materials, "course-a/act15/act15.md", "2026-11-12")

            build, _ = should_build.decide(
                "9e9af1b",
                [self._deployed("netlify-pages", "9e9af1b", "2026-11-11T14:10:51Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-11T16:12:00Z"),
            )

            self.assertTrue(build)

    def test_release_exactly_at_last_build_skips(self):
        with tempfile.TemporaryDirectory() as materials:
            self._write_material(materials, "course-a/act15/act15.md", "2026-11-12")

            build, _ = should_build.decide(
                "9e9af1b",
                [self._deployed("netlify-pages", "9e9af1b", "2026-11-11T16:00:00Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-11T17:00:00Z"),
            )

            self.assertFalse(build)

    def test_release_exactly_at_now_builds(self):
        with tempfile.TemporaryDirectory() as materials:
            self._write_material(materials, "course-a/act15/act15.md", "2026-11-12")

            build, _ = should_build.decide(
                "9e9af1b",
                [self._deployed("netlify-pages", "9e9af1b", "2026-11-11T14:10:51Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-11T16:00:00Z"),
            )

            self.assertTrue(build)

    def test_release_during_day_after_midnight_builds(self):
        with tempfile.TemporaryDirectory() as materials:
            self._write_material(
                materials,
                "course-a/act15/act15.md",
                "2026-11-12T14:00:00Z",
            )

            build, _ = should_build.decide(
                "9e9af1b",
                [self._deployed("netlify-pages", "9e9af1b", "2026-11-11T16:00:01Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-12T14:00:00Z"),
            )

            self.assertTrue(build)

    def test_case_insensitive_published_release_builds(self):
        with tempfile.TemporaryDirectory() as materials:
            path = Path(materials, "course-a/act15/act15.md")
            path.parent.mkdir(parents=True)
            path.write_text(
                "---\ntitle: Test\nPublished: 2026-11-12T14:00:00Z\n---\nBody\n",
                encoding="utf-8",
            )

            build, _ = should_build.decide(
                "9e9af1b",
                [self._deployed("netlify-pages", "9e9af1b", "2026-11-11T16:00:01Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-12T14:00:00Z"),
            )

            self.assertTrue(build)

    def test_capital_draft_key_does_not_build_for_daytime_release(self):
        with tempfile.TemporaryDirectory() as materials:
            path = Path(materials, "course-a/act15/act15.md")
            path.parent.mkdir(parents=True)
            path.write_text(
                "---\ntitle: Test\nPublished: 2026-11-12T14:00:00Z\nIsDraft: true\n---\nBody\n",
                encoding="utf-8",
            )

            build, _ = should_build.decide(
                "9e9af1b",
                [self._deployed("netlify-pages", "9e9af1b", "2026-11-11T16:00:01Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-12T15:00:00Z"),
            )

            self.assertFalse(build)

    def test_future_release_skips(self):
        with tempfile.TemporaryDirectory() as materials:
            self._write_material(materials, "course-a/ps4/ps4.md", "2026-11-13")

            build, _ = should_build.decide(
                "9e9af1b",
                [self._deployed("netlify-pages", "9e9af1b", "2026-11-11T19:17:29Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-12T12:00:00Z"),
            )

            self.assertFalse(build)

    def test_draft_release_does_not_build(self):
        with tempfile.TemporaryDirectory() as materials:
            self._write_material(materials, "course-a/act15/act15.md", "2026-11-12", draft=True)

            build, _ = should_build.decide(
                "9e9af1b",
                [self._deployed("netlify-pages", "9e9af1b", "2026-11-11T14:10:51Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-11T15:12:00Z"),
            )

            self.assertFalse(build)

    def test_ps3_deadline_pht_midnight_builds_after_last_build(self):
        with tempfile.TemporaryDirectory() as materials:
            self._write_material(
                materials,
                "fixture-course-a/ps3.md",
                "2026-10-29",
                deadline="2026-11-12",
            )

            build, _ = should_build.decide(
                "a6c8c96",
                [self._deployed("gh-pages", "a6c8c96", "2026-11-12T05:40:03Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-16T02:49:50Z"),
            )

            self.assertTrue(build)

    def test_act15_deadline_pht_midnight_builds_after_last_build(self):
        with tempfile.TemporaryDirectory() as materials:
            self._write_material(
                materials,
                "fixture-course-a/act15.md",
                "2026-11-12",
                deadline="2026-11-15",
            )

            build, _ = should_build.decide(
                "a6c8c96",
                [self._deployed("gh-pages", "a6c8c96", "2026-11-12T05:40:03Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-16T02:49:50Z"),
            )

            self.assertTrue(build)

    def test_deadline_day_midnight_builds_due_today_badge(self):
        with tempfile.TemporaryDirectory() as materials:
            self._write_material(
                materials,
                "course-a/ps3.md",
                "2026-10-29",
                deadline="2026-11-20",
            )

            build, _ = should_build.decide(
                "a6c8c96",
                [self._deployed("gh-pages", "a6c8c96", "2026-11-19T05:00:00Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-20T02:00:00Z"),
            )

            self.assertTrue(build)

    def test_term_end_midnight_builds_empty_pages_and_feed(self):
        with tempfile.TemporaryDirectory() as materials:
            self._write_material(
                materials,
                "course-a/no-deadline.md",
                "2026-10-29",
                no_deadline=True,
            )

            build, _ = should_build.decide(
                "a6c8c96",
                [self._deployed("gh-pages", "a6c8c96", "2026-12-30T05:00:00Z")],
                materials,
                should_build.generate_feed.parse_date("2027-01-01T01:00:00Z"),
            )

            self.assertTrue(build)

    def test_next_calendar_day_midnight_builds(self):
        with tempfile.TemporaryDirectory() as materials:
            self._write_material(
                materials,
                "course-a/no-deadline.md",
                "2026-10-29",
                no_deadline=True,
            )

            build, _ = should_build.decide(
                "a6c8c96",
                [self._deployed("gh-pages", "a6c8c96", "2026-11-18T05:00:00Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-19T02:00:00Z"),
            )

            self.assertTrue(build)

    def test_build_after_last_pht_midnight_does_not_repeat(self):
        with tempfile.TemporaryDirectory() as materials:
            build, _ = should_build.decide(
                "a6c8c96",
                [self._deployed("gh-pages", "a6c8c96", "2026-11-20T01:00:00Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-20T02:00:00Z"),
            )

            self.assertFalse(build)

    def test_same_day_rerun_does_not_build_again(self):
        with tempfile.TemporaryDirectory() as materials:
            build, _ = should_build.decide(
                "a6c8c96",
                [self._deployed("gh-pages", "a6c8c96", "2026-11-19T16:00:10Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-19T17:00:00Z"),
            )

            self.assertFalse(build)

    def test_deadline_pht_midnight_builds_due_today_and_does_not_repeat(self):
        with tempfile.TemporaryDirectory() as materials:
            self._write_material(
                materials,
                "course-a/act1.md",
                "2026-10-29",
                deadline="2026-11-12",
            )
            deployed = [self._deployed("gh-pages", "a6c8c96", "2026-11-12T05:40:03Z")]

            before_expiry, _ = should_build.decide(
                "a6c8c96",
                deployed,
                materials,
                should_build.generate_feed.parse_date("2026-11-12T15:59:59Z"),
            )
            at_expiry, _ = should_build.decide(
                "a6c8c96",
                deployed,
                materials,
                should_build.generate_feed.parse_date("2026-11-12T16:00:00Z"),
            )
            after_expiry_build, _ = should_build.decide(
                "a6c8c96",
                [self._deployed("gh-pages", "a6c8c96", "2026-11-12T16:00:00Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-12T17:00:00Z"),
            )

            self.assertFalse(before_expiry)
            self.assertTrue(at_expiry)
            self.assertFalse(after_expiry_build)

    def test_default_deadline_pht_midnight_builds_after_last_build(self):
        with tempfile.TemporaryDirectory() as materials:
            self._write_material(materials, "course-a/act1.md", "2026-01-31")

            build, _ = should_build.decide(
                "a6c8c96",
                [self._deployed("gh-pages", "a6c8c96", "2026-02-28T15:59:59Z")],
                materials,
                should_build.generate_feed.parse_date("2026-02-28T16:00:00Z"),
            )

            self.assertTrue(build)

    def test_draft_and_no_deadline_materials_still_trigger_daily_build(self):
        with tempfile.TemporaryDirectory() as materials:
            self._write_material(
                materials,
                "course-a/draft.md",
                "2026-10-29",
                deadline="2026-11-12",
                draft=True,
            )
            self._write_material(
                materials,
                "course-a/no-deadline.md",
                "2026-10-29",
                deadline="2026-11-12",
                no_deadline=True,
            )

            build, _ = should_build.decide(
                "a6c8c96",
                [self._deployed("gh-pages", "a6c8c96", "2026-11-18T05:00:00Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-19T02:00:00Z"),
            )

            self.assertTrue(build)

    def test_any_stale_branch_builds(self):
        with tempfile.TemporaryDirectory() as materials:
            self._write_material(materials, "course-a/act1/act1.md", "2026-11-10")

            build, reason = should_build.decide(
                "9e9af1b",
                [
                    self._deployed("netlify-pages", "9e9af1b", "2026-11-11T19:17:29Z"),
                    self._deployed("gh-pages", "oldc0de", "2026-11-11T19:17:29Z"),
                ],
                materials,
                should_build.generate_feed.parse_date("2026-11-11T19:30:00Z"),
            )

            self.assertTrue(build)
            self.assertIn("gh-pages", reason)

    def test_metadata_without_depot_commit_builds(self):
        with tempfile.TemporaryDirectory() as materials, tempfile.TemporaryDirectory() as metadata:
            self._write_material(materials, "course-a/act1/act1.md", "2026-11-10")
            path = Path(metadata, "netlify-pages.txt")
            path.write_text("Build Time: 2026-11-11T19:17:29Z\n", encoding="utf-8")

            build, _ = should_build.decide(
                "9e9af1b",
                [should_build.read_deployed("netlify-pages", str(path))],
                materials,
                should_build.generate_feed.parse_date("2026-11-11T19:30:00Z"),
            )

            self.assertTrue(build)

    def test_missing_metadata_file_builds(self):
        with tempfile.TemporaryDirectory() as materials, tempfile.TemporaryDirectory() as metadata:
            self._write_material(materials, "course-a/act1/act1.md", "2026-11-10")

            build, _ = should_build.decide(
                "9e9af1b",
                [should_build.read_deployed("netlify-pages", str(Path(metadata, "missing.txt")))],
                materials,
                should_build.generate_feed.parse_date("2026-11-11T19:30:00Z"),
            )

            self.assertTrue(build)

    def test_metadata_round_trip(self):
        with tempfile.TemporaryDirectory() as metadata:
            path = Path(metadata, "gh-pages.txt")
            path.write_text(
                "Build Time: 2026-11-11T19:17:29Z\nDepot Commit: 9e9af1bb63\n",
                encoding="utf-8",
            )

            deployed = should_build.read_deployed("gh-pages", str(path))

            self.assertEqual("gh-pages", deployed.name)
            self.assertEqual("9e9af1bb63", deployed.depot_sha)
            self.assertEqual(
                should_build.generate_feed.parse_date("2026-11-11T19:17:29Z"),
                deployed.build_time,
            )

    def test_cli_prints_build_false(self):
        with tempfile.TemporaryDirectory() as materials, tempfile.TemporaryDirectory() as metadata:
            self._write_material(materials, "course-a/act1/act1.md", "2026-11-10")
            path = Path(metadata, "netlify-pages.txt")
            path.write_text(
                "Build Time: 2026-11-11T19:17:29Z\nDepot Commit: 9e9af1b\n",
                encoding="utf-8",
            )

            stdout = io.StringIO()
            with contextlib.redirect_stdout(stdout):
                should_build.main(
                    [
                        "--materials-dir", materials,
                        "--depot-sha", "9e9af1b",
                        "--deployed", f"netlify-pages={path}",
                        "--now", "2026-11-11T19:30:00Z",
                    ]
                )

            self.assertEqual("build=false\n", stdout.getvalue())


    def test_intraday_faq_release_builds(self):
        with tempfile.TemporaryDirectory() as materials, tempfile.TemporaryDirectory() as faqs:
            self._write_material(materials, "course-a/act1/act1.md", "2026-10-01")
            self._write_faq(faqs, "grading-faq.md", "2026-10-05T14:00:00+08:00")

            build, reason = should_build.decide(
                "9e9af1b",
                [self._deployed("netlify-pages", "9e9af1b", "2026-10-05T05:12:00Z")],
                materials,
                should_build.generate_feed.parse_date("2026-10-05T06:12:00Z"),
                faqs_dir=faqs,
            )

            self.assertTrue(build)
            self.assertIn("grading-faq.md", reason)

    def test_future_intraday_faq_release_skips(self):
        with tempfile.TemporaryDirectory() as materials, tempfile.TemporaryDirectory() as faqs:
            self._write_material(materials, "course-a/act1/act1.md", "2026-10-01")
            self._write_faq(faqs, "grading-faq.md", "2026-10-05T14:00:00+08:00")

            build, _ = should_build.decide(
                "9e9af1b",
                [self._deployed("netlify-pages", "9e9af1b", "2026-10-05T05:12:00Z")],
                materials,
                should_build.generate_feed.parse_date("2026-10-05T05:59:59Z"),
                faqs_dir=faqs,
            )

            self.assertFalse(build)

    def test_already_released_faq_skips(self):
        with tempfile.TemporaryDirectory() as materials, tempfile.TemporaryDirectory() as faqs:
            self._write_material(materials, "course-a/act1/act1.md", "2026-10-01")
            self._write_faq(faqs, "grading-faq.md", "2026-10-05T14:00:00+08:00")

            build, _ = should_build.decide(
                "9e9af1b",
                [self._deployed("netlify-pages", "9e9af1b", "2026-10-05T06:12:00Z")],
                materials,
                should_build.generate_feed.parse_date("2026-10-05T07:12:00Z"),
                faqs_dir=faqs,
            )

            self.assertFalse(build)

    def test_capitalized_published_intraday_faq_builds(self):
        with tempfile.TemporaryDirectory() as materials, tempfile.TemporaryDirectory() as faqs:
            path = Path(faqs, "capitalized-faq.md")
            path.write_text(
                "---\nQuestion: When is the quiz?\nPublished: 2026-10-05T14:00:00+08:00\n---\nFriday.\n",
                encoding="utf-8",
            )

            build, _ = should_build.decide(
                "9e9af1b",
                [self._deployed("netlify-pages", "9e9af1b", "2026-10-05T05:12:00Z")],
                materials,
                should_build.generate_feed.parse_date("2026-10-05T06:12:00Z"),
                faqs_dir=faqs,
            )

            self.assertTrue(build)

    def test_draft_intraday_faq_skips(self):
        with tempfile.TemporaryDirectory() as materials, tempfile.TemporaryDirectory() as faqs:
            path = Path(faqs, "draft-faq.md")
            path.write_text(
                "---\nQuestion: Draft FAQ\nPublished: 2026-10-05T14:00:00+08:00\nIsDraft: true\n---\nWIP.\n",
                encoding="utf-8",
            )

            build, _ = should_build.decide(
                "9e9af1b",
                [self._deployed("netlify-pages", "9e9af1b", "2026-10-05T05:12:00Z")],
                materials,
                should_build.generate_feed.parse_date("2026-10-05T06:12:00Z"),
                faqs_dir=faqs,
            )

            self.assertFalse(build)

    def test_cli_with_faqs_dir_prints_build_true_on_intraday_release(self):
        with tempfile.TemporaryDirectory() as materials,              tempfile.TemporaryDirectory() as faqs,              tempfile.TemporaryDirectory() as metadata:
            self._write_material(materials, "course-a/act1/act1.md", "2026-10-01")
            self._write_faq(faqs, "grading-faq.md", "2026-10-05T14:00:00+08:00")
            path = Path(metadata, "netlify-pages.txt")
            path.write_text(
                "Build Time: 2026-10-05T05:12:00Z\nDepot Commit: 9e9af1b\n",
                encoding="utf-8",
            )

            stdout = io.StringIO()
            with contextlib.redirect_stdout(stdout):
                should_build.main(
                    [
                        "--materials-dir", materials,
                        "--faqs-dir", faqs,
                        "--depot-sha", "9e9af1b",
                        "--deployed", f"netlify-pages={path}",
                        "--now", "2026-10-05T06:12:00Z",
                    ]
                )

            self.assertEqual("build=true\n", stdout.getvalue())

    def test_missing_faqs_dir_does_not_fail(self):
        with tempfile.TemporaryDirectory() as materials:
            self._write_material(materials, "course-a/act1/act1.md", "2026-10-01")

            build, _ = should_build.decide(
                "9e9af1b",
                [self._deployed("netlify-pages", "9e9af1b", "2026-10-05T05:12:00Z")],
                materials,
                should_build.generate_feed.parse_date("2026-10-05T06:12:00Z"),
                faqs_dir=str(Path(materials, "nonexistent-faqs")),
            )

            self.assertFalse(build)

    def test_release_due_discovers_dot_directory_and_skips_md_directory(self):
        with tempfile.TemporaryDirectory() as materials:
            # A directory ending in .md must be skipped, not treated as a material file.
            Path(materials, "notes.md").mkdir()
            # A material inside a dot-prefixed directory must be discovered like generate_feed.
            self._write_material(materials, ".hidden-dir/act15.md", "2026-11-12")

            due = should_build.release_due(
                Path(materials),
                should_build.generate_feed.parse_date("2026-11-11T14:10:51Z"),
                should_build.generate_feed.parse_date("2026-11-11T16:12:00Z"),
            )
            self.assertIsNotNone(due)
            self.assertIn("act15.md", due)

            build, reason = should_build.decide(
                "9e9af1b",
                [self._deployed("netlify-pages", "9e9af1b", "2026-11-11T14:10:51Z")],
                materials,
                should_build.generate_feed.parse_date("2026-11-11T16:12:00Z"),
            )
            self.assertTrue(build)
            self.assertIn("act15.md", reason)

    def test_read_deployed_parses_naive_build_time_as_utc(self):
        with tempfile.TemporaryDirectory() as metadata:
            path = Path(metadata, "gh-pages.txt")
            path.write_text(
                "Build Time: 2026-11-11T19:17:29\nDepot Commit: 9e9af1bb63\n",
                encoding="utf-8",
            )

            deployed = should_build.read_deployed("gh-pages", str(path))

            self.assertEqual(
                datetime.datetime(2026, 11, 11, 19, 17, 29, tzinfo=datetime.timezone.utc),
                deployed.build_time,
            )

    def test_cli_parses_naive_now_as_utc(self):
        with tempfile.TemporaryDirectory() as materials, tempfile.TemporaryDirectory() as metadata:
            # published: 2026-11-12 is 2026-11-11T16:00:00Z.
            # Naive --now 2026-11-11T16:12:00 must be UTC (triggers build), not PHT (08:12Z).
            self._write_material(materials, "course-a/act15/act15.md", "2026-11-12")
            path = Path(metadata, "netlify-pages.txt")
            path.write_text(
                "Build Time: 2026-11-11T14:10:51Z\nDepot Commit: 9e9af1b\n",
                encoding="utf-8",
            )

            stdout = io.StringIO()
            with contextlib.redirect_stdout(stdout):
                should_build.main(
                    [
                        "--materials-dir", materials,
                        "--depot-sha", "9e9af1b",
                        "--deployed", f"netlify-pages={path}",
                        "--now", "2026-11-11T16:12:00",
                    ]
                )

            self.assertEqual("build=true\n", stdout.getvalue())

    def test_decide_with_empty_deployed_list_builds(self):
        with tempfile.TemporaryDirectory() as materials:
            build, reason = should_build.decide(
                "9e9af1b",
                [],
                materials,
                should_build.generate_feed.parse_date("2026-11-11T19:30:00Z"),
            )

            self.assertTrue(build)
            self.assertIn("no deployed branch metadata", reason)

    def test_cli_rejects_invalid_now_argument(self):
        with tempfile.TemporaryDirectory() as materials:
            stderr = io.StringIO()
            with contextlib.redirect_stderr(stderr):
                with self.assertRaises(SystemExit) as ctx:
                    should_build.main(
                        [
                            "--materials-dir", materials,
                            "--depot-sha", "9e9af1b",
                            "--now", "not-a-timestamp",
                        ]
                    )

            self.assertIn("Invalid --now value", str(ctx.exception))

    def test_cli_rejects_malformed_deployed_argument(self):
        with tempfile.TemporaryDirectory() as materials:
            with self.assertRaises(SystemExit) as ctx:
                should_build.main(
                    [
                        "--materials-dir", materials,
                        "--depot-sha", "9e9af1b",
                        "--deployed", "missing-separator",
                        "--now", "2026-11-11T19:30:00Z",
                    ]
                )

            self.assertIn("NAME=PATH", str(ctx.exception))

    def test_release_due_logs_and_skips_corrupt_frontmatter(self):
        with tempfile.TemporaryDirectory() as materials:
            corrupt = Path(materials, "course-a/broken.md")
            corrupt.parent.mkdir(parents=True)
            corrupt.write_text(
                "---\ntitle: [unterminated\npublished: 2026-11-12\n---\nBody\n",
                encoding="utf-8",
            )

            stderr = io.StringIO()
            with contextlib.redirect_stderr(stderr):
                due = should_build.release_due(
                    materials,
                    should_build.generate_feed.parse_date("2026-11-11T14:10:51Z"),
                    should_build.generate_feed.parse_date("2026-11-11T16:12:00Z"),
                )

            self.assertIsNone(due)
            self.assertIn("[gate] Cannot read", stderr.getvalue())
            self.assertIn("broken.md", stderr.getvalue())

    @staticmethod
    def _write_material(
        materials: str,
        relative: str,
        published: str,
        draft: bool = False,
        deadline=None,
        no_deadline: bool = False,
    ) -> None:
        path = Path(materials, relative)
        path.parent.mkdir(parents=True, exist_ok=True)
        draft_line = "isDraft: true\n" if draft else ""
        deadline_line = f"deadline: {deadline}\n" if deadline else ""
        no_deadline_line = "noDeadline: true\n" if no_deadline else ""
        path.write_text(
            f"---\ntitle: Test\npublished: {published}\n{deadline_line}{draft_line}{no_deadline_line}---\nBody\n",
            encoding="utf-8",
        )


    @staticmethod
    def _write_faq(faqs: str, relative: str, published: str) -> None:
        path = Path(faqs, relative)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(
            f"---\nquestion: Synthetic FAQ?\npublished: {published}\n---\nAnswer body.\n",
            encoding="utf-8",
        )

    @staticmethod
    def _deployed(name: str, depot_sha: str, build_time: str) -> should_build.Deployed:
        return should_build.Deployed(
            name, depot_sha, should_build.generate_feed.parse_date(build_time)
        )


if __name__ == "__main__":
    unittest.main()
