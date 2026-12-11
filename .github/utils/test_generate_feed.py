import datetime
import json
import os
import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path
from unittest import mock

import generate_feed


class GenerateFeedTests(unittest.TestCase):
    def test_parse_date_date_only_uses_midnight_pht(self):
        parsed = generate_feed.parse_date("2026-05-26")

        self.assertEqual(
            datetime.datetime(2026, 5, 25, 16, 0, tzinfo=datetime.timezone.utc),
            parsed,
        )

    def test_parse_date_z_suffix_stays_utc(self):
        parsed = generate_feed.parse_date("2026-05-25T23:20:01Z")

        self.assertEqual(
            datetime.datetime(2026, 5, 25, 23, 20, 1, tzinfo=datetime.timezone.utc),
            parsed,
        )

    def test_last_day_of_term_still_generates_posts(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "last-day-post.md",
                """---
title: Last Day Post
subtitle: Boundary check
published: 2026-05-25
tags:
  - fixture-course-a
lead: Still visible on the last day.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a",
            )

            feed_xml = Path(output_dir, "feed.xml").read_text(encoding="utf-8")

            self.assertIn("Last Day Post", feed_xml)
            self.assertIn("Latest course materials and announcements.", feed_xml)

    def test_term_end_boundary_is_inclusive_for_full_day(self):
        now = generate_feed.parse_date("2026-05-25T23:20:01Z")
        end = generate_feed.parse_date("2026-05-26") + datetime.timedelta(days=1)

        self.assertLess(now, end)

    def test_exact_term_end_boundary_writes_empty_feed(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-26T16:00:00Z",  # exactly midnight PHT of day-after-term-end
                term_start="2026-01-19",
                term_end="2026-05-26",
            )

            feed_path = Path(output_dir, "feed.xml")
            self.assertTrue(feed_path.exists())
            self.assertIn("No current materials", feed_path.read_text(encoding="utf-8"))

    def test_term_ended_writes_empty_feed(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "archived-post.md",
                """---
title: Archived Post
published: 2026-05-20
lead: Past post.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-27T01:00:00Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
            )

            feed_path = Path(output_dir, "feed.xml")
            self.assertTrue(feed_path.exists())

            feed_xml = feed_path.read_text(encoding="utf-8")
            self.assertIn("No current materials. The term has ended.", feed_xml)
            self.assertNotIn("<item>", feed_xml)

    def test_showcase_mode_skips_feed_generation(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "showcase-post.md",
                """---
title: Showcase Post
published: 2026-05-20
lead: Hidden from RSS in showcase mode.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-20T01:00:00Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                showcase_mode="true",
            )

            self.assertFalse(Path(output_dir, "feed.xml").exists())
            self.assertEqual([], list(Path(output_dir).glob("feed*.xml")))

    def test_active_course_post_outside_term_window_excluded(self):
        # Parity with the site: posts outside the term window are not
        # published at all, even for active courses.
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "carry-over-post.md",
                """---
title: Carry Over Post
published: 2025-08-24
tags:
  - fixture-course-a
lead: Old material of an active course is not published.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a",
            )

            feed_xml = Path(output_dir, "feed.xml").read_text(encoding="utf-8")
            self.assertNotIn("Carry Over Post", feed_xml)
            self.assertNotIn("<item>", feed_xml)

    def test_inactive_course_post_excluded_from_feed(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "inactive-post.md",
                """---
title: Inactive Course Post
published: 2026-05-20
tags:
  - fixture-course-c
lead: Hidden from the site, so hidden from the feed.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a",
            )

            feed_xml = Path(output_dir, "feed.xml").read_text(encoding="utf-8")
            self.assertNotIn("Inactive Course Post", feed_xml)
            self.assertNotIn("<item>", feed_xml)

    def test_untagged_post_in_term_window_included(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "untagged-post.md",
                """---
title: Untagged In-Window Post
published: 2026-05-20
lead: Untagged posts keep the term-window rule.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a",
            )

            feed_xml = Path(output_dir, "feed.xml").read_text(encoding="utf-8")
            self.assertIn("Untagged In-Window Post", feed_xml)

    def test_untagged_post_outside_term_window_excluded(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "old-untagged-post.md",
                """---
title: Old Untagged Post
published: 2025-08-24
lead: Untagged posts keep the term-window rule.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a",
            )

            feed_xml = Path(output_dir, "feed.xml").read_text(encoding="utf-8")
            self.assertNotIn("Old Untagged Post", feed_xml)

    def test_lowercase_draft_key_excludes_post_from_feed(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "draft-post.md",
                """---
title: Draft Post
published: 2026-05-20
tags:
  - fixture-course-a
isDraft: true
lead: A draft must not reach the feed.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a",
            )

            feed_xml = Path(output_dir, "feed.xml").read_text(encoding="utf-8")
            self.assertNotIn("Draft Post", feed_xml)

    def test_capital_draft_key_excludes_post_from_feed(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "draft-post.md",
                """---
title: Draft Post
published: 2026-05-20
tags:
  - fixture-course-a
IsDraft: true
lead: A draft must not reach the feed.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a",
            )

            feed_xml = Path(output_dir, "feed.xml").read_text(encoding="utf-8")
            self.assertNotIn("Draft Post", feed_xml)

    def test_explicit_false_draft_key_keeps_post_in_feed(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "published-post.md",
                """---
title: Published Post
published: 2026-05-20
tags:
  - fixture-course-a
isDraft: false
lead: A completed material stays in the feed.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a",
            )

            feed_xml = Path(output_dir, "feed.xml").read_text(encoding="utf-8")
            self.assertIn("Published Post", feed_xml)

    def test_nested_material_is_included_with_its_flat_article_link(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            nested = Path(content_dir, "fixture-course-a", "fixture-lab-nested")
            nested.mkdir(parents=True)
            (nested / "fixture-course-a-lab-nested.md").write_text(
                """---
title: Nested Material
published: 2026-05-20
tags:
  - fixture-course-a
lead: A material inside course and material folders.
---
Body
""",
                encoding="utf-8",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a",
            )

            feed_xml = Path(output_dir, "feed.xml").read_text(encoding="utf-8")

            self.assertIn("Nested Material", feed_xml)
            self.assertIn(
                "<link>https://renscourses.netlify.app/articles/fixture-course-a-lab-nested</link>",
                feed_xml,
            )

    def test_nested_index_material_links_to_its_folder_name(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            nested = Path(content_dir, "fixture-course-a", "fixture-lab-index")
            nested.mkdir(parents=True)
            (nested / "index.md").write_text(
                """---
title: Nested Index Material
published: 2026-05-20
tags:
  - fixture-course-a
lead: An index file inside course and material folders.
---
Body
""",
                encoding="utf-8",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a",
            )

            feed_xml = Path(output_dir, "feed.xml").read_text(encoding="utf-8")

            self.assertIn("Nested Index Material", feed_xml)
            self.assertIn(
                "<link>https://renscourses.netlify.app/articles/fixture-lab-index</link>",
                feed_xml,
            )

    def test_article_slug_matches_the_shared_material_table(self):
        table = json.loads(
            (Path(__file__).resolve().parents[2]
             / "tests" / "fixtures" / "material-slugs.json").read_text(encoding="utf-8")
        )

        with tempfile.TemporaryDirectory() as content_dir:
            for raw, expected in table.items():
                path = Path(content_dir, raw + ".md")
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text("---\ntitle: Test\n---\n", encoding="utf-8")

                with mock.patch.object(generate_feed, "CONTENT_DIR", content_dir):
                    self.assertEqual(expected, generate_feed.article_slug(str(path)), raw)


    def test_capitalized_frontmatter_keys_included_in_master_and_tag_feeds(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "capitalized-keys.md",
                """---
Title: Capitalized Post
Subtitle: Uppercase Subtitle
Published: 2026-05-20
Tags:
  - fixture-course-a
Lead: Capitalized lead description.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a",
            )

            for feed_name in ("feed.xml", "feed-fixture-course-a.xml"):
                feed_xml = Path(output_dir, feed_name).read_text(encoding="utf-8")
                root = ET.fromstring(feed_xml)
                items = root.findall("./channel/item")
                self.assertEqual(1, len(items), feed_name)
                self.assertEqual("Capitalized Post", items[0].findtext("title"))
                self.assertEqual("Uppercase Subtitle", items[0].findtext("subtitle"))
                self.assertEqual("Capitalized lead description.", items[0].findtext("description"))

    def test_capitalized_published_with_capitalized_isdraft_still_excluded(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "capitalized-draft.md",
                """---
Title: Capitalized Draft
Published: 2026-05-20
Tags:
  - fixture-course-a
IsDraft: true
Lead: Should stay hidden.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a",
            )

            feed_xml = Path(output_dir, "feed.xml").read_text(encoding="utf-8")
            root = ET.fromstring(feed_xml)
            self.assertEqual([], root.findall("./channel/item"))

    def test_generate_rss_xml_escapes_title_suffix_and_url(self):
        posts = [
            {
                "title": "A & B <Intro>",
                "subtitle": "Sub & <Title>",
                "url": "articles/a&b",
                "date": datetime.datetime(2026, 5, 20, 0, 0, tzinfo=datetime.timezone.utc),
                "tags": ["r&d"],
                "abstract": "Desc with <tag> & quotes",
            }
        ]

        xml_text = generate_feed.generate_rss_xml(posts, title_suffix='(R&D <Alpha> "Beta")')
        self.assertIn("(R&amp;D &lt;Alpha&gt; &quot;Beta&quot;)", xml_text)

        root = ET.fromstring(xml_text)
        self.assertEqual("Ren's Courses (R&D <Alpha> \"Beta\")", root.findtext("./channel/title"))
        item = root.find("./channel/item")
        self.assertIsNotNone(item)
        self.assertEqual("A & B <Intro>", item.findtext("title"))
        self.assertEqual("https://renscourses.netlify.app/articles/a&b", item.findtext("link"))

    def test_tag_with_xml_special_chars_produces_valid_xml_feed(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "special-tag.md",
                """---
title: Special Tag Post
published: 2026-05-20
tags:
  - r&d
lead: Tag contains ampersand.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="r&d",
            )

            tag_feed = Path(output_dir, "feed-r&d.xml")
            self.assertTrue(tag_feed.exists())
            xml_text = tag_feed.read_text(encoding="utf-8")
            self.assertIn("Ren's Courses (r&amp;d)", xml_text)
            root = ET.fromstring(xml_text)
            self.assertEqual("Ren's Courses (r&d)", root.findtext("./channel/title"))
            self.assertEqual(1, len(root.findall("./channel/item")))

    def test_mixed_case_tags_group_into_single_lowercase_feed_without_duplicates(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "upper-tag.md",
                """---
title: Upper Tag Post
published: 2026-05-20
tags:
  - FIXTURE-COURSE-A
lead: Uppercase tag.
---
Body
""",
            )
            self._write_post(
                content_dir,
                "lower-tag.md",
                """---
title: Lower Tag Post
published: 2026-05-21
tags:
  - fixture-course-a
lead: Lowercase tag.
---
Body
""",
            )
            self._write_post(
                content_dir,
                "both-cases.md",
                """---
title: Both Cases Post
published: 2026-05-22
tags:
  - Fixture-Course-A
  - fixture-course-a
lead: Duplicate mixed-case tags on one post.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a",
            )

            tag_feeds = sorted(path.name for path in Path(output_dir).glob("feed-*.xml"))
            self.assertEqual(["feed-fixture-course-a.xml"], tag_feeds)

            root = ET.fromstring(
                Path(output_dir, "feed-fixture-course-a.xml").read_text(encoding="utf-8")
            )
            titles = [item.findtext("title") for item in root.findall("./channel/item")]
            self.assertEqual(
                ["Both Cases Post", "Lower Tag Post", "Upper Tag Post"],
                titles,
            )

    def test_normalize_course_type_slug_and_effective_keys(self):
        self.assertIsNone(generate_feed.normalize_course_type_slug(None))
        self.assertIsNone(generate_feed.normalize_course_type_slug("   "))
        self.assertIsNone(generate_feed.normalize_course_type_slug("---"))
        self.assertEqual("lec", generate_feed.normalize_course_type_slug("Lecture"))
        self.assertEqual("lec", generate_feed.normalize_course_type_slug("  LEC  "))
        self.assertEqual("lab", generate_feed.normalize_course_type_slug("Laboratory"))
        self.assertEqual("lab", generate_feed.normalize_course_type_slug("lab"))
        self.assertEqual("recitation", generate_feed.normalize_course_type_slug("Recitation"))
        self.assertEqual("studio-workshop", generate_feed.normalize_course_type_slug("Studio / Workshop"))

        self.assertEqual(
            ["fixture-course-a-lec"],
            generate_feed.effective_course_keys(["fixture-course-a"], "Lecture"),
        )
        self.assertEqual(
            ["fixture-course-a-lab"],
            generate_feed.effective_course_keys(["fixture-course-a", "FIXTURE-COURSE-A"], "Laboratory"),
        )
        self.assertEqual(
            ["fixture-course-a-recitation"],
            generate_feed.effective_course_keys(["fixture-course-a"], "Recitation"),
        )
        self.assertEqual(
            ["fixture-course-c"],
            generate_feed.effective_course_keys(["fixture-course-c"], None),
        )

    def test_course_type_selective_active_courses_and_effective_feeds(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "fixture-course-b-lab1.md",
                """---
title: FIXTURE B Lab 1
published: 2026-05-20
tags:
  - fixture-course-b
type: Laboratory
lead: Lab exercise.
---
Body
""",
            )
            self._write_post(
                content_dir,
                "fixture-course-b-lec1.md",
                """---
title: FIXTURE B Lecture 1
published: 2026-05-20
tags:
  - fixture-course-b
type: Lecture
lead: Lecture notes.
---
Body
""",
            )
            self._write_post(
                content_dir,
                "fixture-course-a-rec1.md",
                """---
title: FIXTURE A Recitation 1
published: 2026-05-21
tags:
  - fixture-course-a
type: Recitation
lead: Custom type recitation.
---
Body
""",
            )
            self._write_post(
                content_dir,
                "fixture-course-c-1.md",
                """---
title: FIXTURE C Intro
published: 2026-05-22
tags:
  - fixture-course-c
lead: Omitted type defaults to None.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-b-lab,fixture-course-a-recitation,fixture-course-c",
            )

            tag_feeds = sorted(path.name for path in Path(output_dir).glob("feed-*.xml"))
            self.assertEqual(
                [
                    "feed-fixture-course-a-recitation.xml",
                    "feed-fixture-course-a.xml",
                    "feed-fixture-course-b-lab.xml",
                    "feed-fixture-course-b.xml",
                    "feed-fixture-course-c.xml",
                ],
                tag_feeds,
            )

            master_root = ET.fromstring(Path(output_dir, "feed.xml").read_text(encoding="utf-8"))
            master_titles = [item.findtext("title") for item in master_root.findall("./channel/item")]
            self.assertEqual(
                ["FIXTURE C Intro", "FIXTURE A Recitation 1", "FIXTURE B Lab 1"],
                master_titles,
            )

    def test_bare_course_tag_in_active_courses_matches_all_types(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "fixture-course-a-lec.md",
                """---
title: FIXTURE A Lecture
published: 2026-05-20
tags:
  - fixture-course-a
type: Lecture
lead: Lecture.
---
Body
""",
            )
            self._write_post(
                content_dir,
                "fixture-course-a-lab.md",
                """---
title: FIXTURE A Lab
published: 2026-05-21
tags:
  - fixture-course-a
type: Laboratory
lead: Lab.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a",
            )

            tag_feeds = sorted(path.name for path in Path(output_dir).glob("feed-*.xml"))
            self.assertEqual(
                ["feed-fixture-course-a-lab.xml", "feed-fixture-course-a-lec.xml", "feed-fixture-course-a.xml"],
                tag_feeds,
            )

    def test_guid_is_byte_identical_before_and_after_adding_course_type(self):
        with tempfile.TemporaryDirectory() as content_before,              tempfile.TemporaryDirectory() as output_before,              tempfile.TemporaryDirectory() as content_after,              tempfile.TemporaryDirectory() as output_after:
            self._write_post(
                content_before,
                "fixture-alpha-notes.md",
                """---
title: Fixture Alpha Notes
published: 2026-05-20
tags:
  - fixture-alpha
lead: Lecture handout before type field.
---
Body
""",
            )
            self._write_post(
                content_after,
                "fixture-alpha-notes.md",
                """---
title: Fixture Alpha Notes
published: 2026-05-20
tags:
  - fixture-alpha
type: Lecture
lead: Lecture handout after type field.
---
Body
""",
            )
            self._write_post(
                content_before,
                "fixture-alpha-lab1.md",
                """---
title: Fixture Alpha Lab 1
published: 2026-05-21
tags:
  - fixture-alpha
lead: Lab exercise before type field.
---
Body
""",
            )
            self._write_post(
                content_after,
                "fixture-alpha-lab1.md",
                """---
title: Fixture Alpha Lab 1
published: 2026-05-21
tags:
  - fixture-alpha
type: Laboratory
lead: Lab exercise after type field.
---
Body
""",
            )

            self._run_generate_feed(
                content_before,
                output_before,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-alpha",
            )
            self._run_generate_feed(
                content_after,
                output_after,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-alpha-lec,fixture-alpha-lab",
            )

            for feed_name in ("feed.xml", "feed-fixture-alpha.xml"):
                before_root = ET.fromstring(Path(output_before, feed_name).read_text(encoding="utf-8"))
                after_root = ET.fromstring(Path(output_after, feed_name).read_text(encoding="utf-8"))
                before_guids = [item.findtext("guid") for item in before_root.findall("./channel/item")]
                after_guids = [item.findtext("guid") for item in after_root.findall("./channel/item")]
                self.assertEqual(
                    [
                        "https://renscourses.netlify.app/articles/fixture-alpha-lab1",
                        "https://renscourses.netlify.app/articles/fixture-alpha-notes",
                    ],
                    before_guids,
                )
                self.assertEqual(before_guids, after_guids)

            lec_root = ET.fromstring(Path(output_after, "feed-fixture-alpha-lec.xml").read_text(encoding="utf-8"))
            self.assertEqual(
                ["https://renscourses.netlify.app/articles/fixture-alpha-notes"],
                [item.findtext("guid") for item in lec_root.findall("./channel/item")],
            )
            lab_root = ET.fromstring(Path(output_after, "feed-fixture-alpha-lab.xml").read_text(encoding="utf-8"))
            self.assertEqual(
                ["https://renscourses.netlify.app/articles/fixture-alpha-lab1"],
                [item.findtext("guid") for item in lab_root.findall("./channel/item")],
            )

    def test_umbrella_and_component_feeds_partition_active_items_accurately(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "fixture-124-lec1.md",
                """---
title: Fixture 124 Lecture 1
published: 2026-05-20
tags:
  - fixture-124
type: Lecture
lead: Lecture notes.
---
Body
""",
            )
            self._write_post(
                content_dir,
                "fixture-124-lab1.md",
                """---
title: Fixture 124 Lab 1
published: 2026-05-21
tags:
  - fixture-124
type: Laboratory
lead: Lab activity.
---
Body
""",
            )
            self._write_post(
                content_dir,
                "fixture-131-lec1.md",
                """---
title: Fixture 131 Lecture 1
published: 2026-05-20
tags:
  - fixture-131
type: Lecture
lead: Inactive lecture.
---
Body
""",
            )
            self._write_post(
                content_dir,
                "fixture-131-lab1.md",
                """---
title: Fixture 131 Lab 1
published: 2026-05-22
tags:
  - fixture-131
type: Laboratory
lead: Active lab.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-124-lec,fixture-124-lab,fixture-131-lab",
            )

            tag_feeds = sorted(path.name for path in Path(output_dir).glob("feed-*.xml"))
            self.assertEqual(
                [
                    "feed-fixture-124-lab.xml",
                    "feed-fixture-124-lec.xml",
                    "feed-fixture-124.xml",
                    "feed-fixture-131-lab.xml",
                    "feed-fixture-131.xml",
                ],
                tag_feeds,
            )

            umbrella_124 = ET.fromstring(Path(output_dir, "feed-fixture-124.xml").read_text(encoding="utf-8"))
            self.assertEqual(
                ["Fixture 124 Lab 1", "Fixture 124 Lecture 1"],
                [item.findtext("title") for item in umbrella_124.findall("./channel/item")],
            )

            lec_124 = ET.fromstring(Path(output_dir, "feed-fixture-124-lec.xml").read_text(encoding="utf-8"))
            self.assertEqual(
                ["Fixture 124 Lecture 1"],
                [item.findtext("title") for item in lec_124.findall("./channel/item")],
            )

            lab_124 = ET.fromstring(Path(output_dir, "feed-fixture-124-lab.xml").read_text(encoding="utf-8"))
            self.assertEqual(
                ["Fixture 124 Lab 1"],
                [item.findtext("title") for item in lab_124.findall("./channel/item")],
            )

            umbrella_131 = ET.fromstring(Path(output_dir, "feed-fixture-131.xml").read_text(encoding="utf-8"))
            self.assertEqual(
                ["Fixture 131 Lab 1"],
                [item.findtext("title") for item in umbrella_131.findall("./channel/item")],
            )

    def test_sibling_courses_metadata_directory_is_never_scanned_into_rss(self):
        self.assertEqual("Content/Materials", generate_feed.CONTENT_DIR)
        with tempfile.TemporaryDirectory() as root_dir, tempfile.TemporaryDirectory() as output_dir:
            materials_dir = Path(root_dir, "Materials")
            courses_dir = Path(root_dir, "Courses")
            materials_dir.mkdir(parents=True)
            courses_dir.mkdir(parents=True)

            self._write_post(
                str(materials_dir),
                "fixture-course-a-lec1.md",
                """---
title: Fixture Material One
published: 2026-05-20
tags:
  - fixture-course-a
type: Lecture
lead: Active material.
---
Body
""",
            )
            # Course metadata file beside Materials/ even with a published date must never appear in RSS.
            self._write_post(
                str(courses_dir),
                "fixture-course-a.md",
                """---
title: Synthetic Course Overview Metadata
code: FIX 101
published: 2026-05-20
tags:
  - fixture-course-a
credits: 3.0
description: Course catalog entry sitting in Courses/.
---
""",
            )

            self._run_generate_feed(
                str(materials_dir),
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a-lec",
            )

            for feed_file in Path(output_dir).glob("feed*.xml"):
                xml_text = feed_file.read_text(encoding="utf-8")
                self.assertNotIn("Synthetic Course Overview Metadata", xml_text)
                root = ET.fromstring(xml_text)
                titles = [item.findtext("title") for item in root.findall("./channel/item")]
                self.assertEqual(["Fixture Material One"], titles, feed_file.name)

    def test_multi_tag_post_does_not_leak_inactive_course_feeds(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "shared-note.md",
                """---
title: Shared Note
published: 2026-05-20
tags:
  - fixture-course-a
  - fixture-course-b
type: Lecture
lead: Tagged with one active and one inactive course.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a-lec",
            )

            self.assertTrue(Path(output_dir, "feed-fixture-course-a-lec.xml").exists())
            self.assertTrue(Path(output_dir, "feed-fixture-course-a.xml").exists())
            self.assertFalse(Path(output_dir, "feed-fixture-course-b-lec.xml").exists())
            self.assertFalse(Path(output_dir, "feed-fixture-course-b.xml").exists())

    def test_same_date_posts_sort_deterministically_by_url(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            for name, title in [("zeta-post.md", "Zeta"), ("alpha-post.md", "Alpha"), ("mid-post.md", "Mid")]:
                self._write_post(
                    content_dir,
                    name,
                    f"""---
title: {title}
published: 2026-05-20
tags:
  - fixture-course-a
lead: Same date tie-breaker test.
---
Body
""",
                )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a",
            )

            root = ET.fromstring(Path(output_dir, "feed.xml").read_text(encoding="utf-8"))
            titles = [item.findtext("title") for item in root.findall("./channel/item")]
            self.assertEqual(["Alpha", "Mid", "Zeta"], titles)

    def test_url_slug_problem_matches_build_allowlist(self):
        for safe in ("lesson", "Lesson", "lesson_plan", "lesson-plan", "a1", "a"):
            self.assertIsNone(generate_feed.url_slug_problem(safe), safe)

        for unsafe in (
            "",
            "-lesson-",
            "-lesson",
            "lesson-",
            "_lesson",
            "lesson_",
            "lesson ",
            " lesson",
            "lesson.html",
            "a#b",
            "a?b",
            "a%b",
            "a b",
            "café",
            "lesson\n",
        ):
            problem = generate_feed.url_slug_problem(unsafe)
            self.assertIsNotNone(problem, repr(unsafe))
            self.assertIn("allowed", problem)

    def test_standalone_feed_rejects_disallowed_slugs(self):
        for rel_path in (
            "-lesson-.md",
            "-lesson.md",
            "lesson-.md",
            "fixture-course-a/-lesson-/index.md",
            "lesson.html.md",
            "lesson .md",
        ):
            with self.subTest(rel_path=rel_path):
                with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
                    target = Path(content_dir, rel_path)
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_text(
                        """---
title: Disallowed Slug Material
published: 2026-05-20
tags:
  - fixture-course-a
lead: Must fail standalone feed validation.
---
Body
""",
                        encoding="utf-8",
                    )

                    with self.assertRaises(ValueError) as ctx:
                        self._run_generate_feed(
                            content_dir,
                            output_dir,
                            static_gen_time="2026-05-25T23:20:01Z",
                            term_start="2026-01-19",
                            term_end="2026-05-26",
                            active_courses="fixture-course-a",
                        )

                    self.assertIn("allowed", str(ctx.exception))
                    self.assertFalse(Path(output_dir, "feed.xml").exists())

    def test_standalone_feed_rejects_duplicate_slugs_case_insensitively(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            for rel_path, title in (
                ("one/lesson.md", "First Lesson"),
                ("two/Lesson.md", "Second Lesson"),
            ):
                target = Path(content_dir, rel_path)
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text(
                    f"""---
title: {title}
published: 2026-05-20
tags:
  - fixture-course-a
lead: Duplicate slug test.
---
Body
""",
                    encoding="utf-8",
                )

            with self.assertRaises(ValueError) as ctx:
                self._run_generate_feed(
                    content_dir,
                    output_dir,
                    static_gen_time="2026-05-25T23:20:01Z",
                    term_start="2026-01-19",
                    term_end="2026-05-26",
                    active_courses="fixture-course-a",
                )

            self.assertIn("lesson", str(ctx.exception).lower())
            self.assertFalse(Path(output_dir, "feed.xml").exists())

    def test_iter_markdown_files_includes_dotfiles_and_skips_md_directories(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            # A directory ending in .md must be skipped, not treated as a material file.
            Path(content_dir, "notes.md").mkdir()

            # A valid material inside a dot-prefixed folder must be discovered and published.
            dot_dir = Path(content_dir, ".hidden-dir")
            dot_dir.mkdir()
            (dot_dir / "hidden-folder-post.md").write_text(
                """---
title: Hidden Folder Post
published: 2026-05-20
tags:
  - fixture-course-a
lead: Material under a dot-prefixed directory.
---
Body
""",
                encoding="utf-8",
            )

            discovered = generate_feed.iter_markdown_files(content_dir)
            self.assertEqual([str(dot_dir / "hidden-folder-post.md")], discovered)

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a",
            )

            feed_xml = Path(output_dir, "feed.xml").read_text(encoding="utf-8")
            self.assertIn("Hidden Folder Post", feed_xml)

            # A dotfile .hidden.md must also be enumerated and rejected by the slug allowlist.
            Path(content_dir, ".hidden.md").write_text(
                "---\ntitle: Dotfile\npublished: 2026-05-20\n---\n",
                encoding="utf-8",
            )
            with self.assertRaises(ValueError) as ctx:
                generate_feed.validate_unique_slugs(content_dir)
            self.assertIn("allowed", str(ctx.exception))

    def test_invalid_term_start_raises_value_error(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            with self.assertRaises(ValueError) as ctx:
                self._run_generate_feed(
                    content_dir,
                    output_dir,
                    static_gen_time="2026-05-25T23:20:01Z",
                    term_start="not-a-date",
                    term_end="2026-05-26",
                )
            self.assertIn("TERM_START", str(ctx.exception))
            self.assertFalse(Path(output_dir, "feed.xml").exists())

    def test_invalid_term_end_raises_value_error(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            with self.assertRaises(ValueError) as ctx:
                self._run_generate_feed(
                    content_dir,
                    output_dir,
                    static_gen_time="2026-05-25T23:20:01Z",
                    term_start="2026-01-19",
                    term_end="not-a-date",
                )
            self.assertIn("TERM_END", str(ctx.exception))
            self.assertFalse(Path(output_dir, "feed.xml").exists())

    def test_build_course_key_does_not_double_append_existing_suffix(self):
        self.assertEqual("fixture-course-a-lec", generate_feed.build_course_key("fixture-course-a", "Lecture"))
        self.assertEqual("fixture-course-a-lec", generate_feed.build_course_key("fixture-course-a-lec", "Lecture"))
        self.assertEqual("FIXTURE-COURSE-A-LEC", generate_feed.build_course_key("FIXTURE-COURSE-A-LEC", "Lecture"))
        self.assertEqual("fixture-course-a-lab", generate_feed.build_course_key("fixture-course-a-lab", "Laboratory"))
        self.assertEqual("fixture-course-a-lec-lab", generate_feed.build_course_key("fixture-course-a-lec", "Laboratory"))
        self.assertEqual("-lec-lec", generate_feed.build_course_key("-lec", "Lecture"))
        self.assertEqual("", generate_feed.build_course_key("   ", "Lecture"))
        self.assertEqual("", generate_feed.build_course_key(None, "Lecture"))

        self.assertEqual(
            ["fixture-course-a-lec"],
            generate_feed.effective_course_keys(["fixture-course-a-lec", "fixture-course-a"], "Lecture"),
        )
        self.assertEqual(
            ["fixture-course-a-lec"],
            generate_feed.feed_course_keys(["fixture-course-a-lec"], "Lecture"),
        )
        self.assertEqual(
            ["FIXTURE-COURSE-A-LEC"],
            generate_feed.feed_course_keys(["FIXTURE-COURSE-A-LEC"], "Lecture"),
        )

    def test_already_suffixed_tag_with_matching_type_does_not_emit_double_suffixed_feed(self):
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "fixture-course-a-lec1.md",
                """---
title: Already Suffixed Lecture
published: 2026-05-20
tags:
  - fixture-course-a-lec
type: Lecture
lead: Tag already carries the -lec suffix.
---
Body
""",
            )

            self._run_generate_feed(
                content_dir,
                output_dir,
                static_gen_time="2026-05-25T23:20:01Z",
                term_start="2026-01-19",
                term_end="2026-05-26",
                active_courses="fixture-course-a-lec",
            )

            tag_feeds = sorted(path.name for path in Path(output_dir).glob("feed-*.xml"))
            self.assertEqual(["feed-fixture-course-a-lec.xml"], tag_feeds)

    def test_generate_rss_xml_formats_pubdate_with_rfc2822(self):
        posts = [
            {
                "title": "Date Format Post",
                "subtitle": "",
                "url": "articles/date-format",
                "date": datetime.datetime(2026, 5, 20, 0, 0, tzinfo=datetime.timezone.utc),
                "tags": [],
                "abstract": "Checks locale-independent RFC 2822 pubDate.",
            }
        ]

        with mock.patch("email.utils.format_datetime", wraps=generate_feed.email.utils.format_datetime) as fmt:
            xml_text = generate_feed.generate_rss_xml(posts)
            fmt.assert_called_once_with(posts[0]["date"])

        root = ET.fromstring(xml_text)
        self.assertEqual(
            "Wed, 20 May 2026 00:00:00 +0000",
            root.findtext("./channel/item/pubDate"),
        )

    def test_missing_content_dir_raises_file_not_found(self):
        with tempfile.TemporaryDirectory() as temp_dir, tempfile.TemporaryDirectory() as output_dir:
            missing_dir = str(Path(temp_dir, "does-not-exist"))
            with self.assertRaises(FileNotFoundError) as ctx:
                self._run_generate_feed(
                    missing_dir,
                    output_dir,
                    static_gen_time="2026-05-25T23:20:01Z",
                    term_start="2026-01-19",
                    term_end="2026-05-26",
                )
            self.assertIn(missing_dir, str(ctx.exception))
            self.assertFalse(Path(output_dir, "feed.xml").exists())

    def test_get_current_time_parses_offset_iso_timestamps(self):
        with mock.patch.dict(
            os.environ,
            {"STATIC_GEN_TIME": "2026-05-26T08:30:00+08:00"},
            clear=False,
        ):
            parsed = generate_feed.get_current_time()
        self.assertEqual(
            datetime.datetime(2026, 5, 26, 0, 30, 0, tzinfo=datetime.timezone.utc),
            parsed,
        )

    def test_generate_feed_raises_on_malformed_frontmatter(self):
        import io
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "broken-post.md",
                "---\ntitle: [unterminated\npublished: 2026-05-20\n---\nBody\n",
            )
            stderr_buf = io.StringIO()
            with mock.patch("sys.stderr", stderr_buf):
                with self.assertRaises(RuntimeError) as ctx:
                    self._run_generate_feed(
                        content_dir,
                        output_dir,
                        static_gen_time="2026-05-25T23:20:01Z",
                        term_start="2026-01-19",
                        term_end="2026-05-26",
                        active_courses="fixture-course-a",
                    )
            self.assertIn("broken-post.md", str(ctx.exception))
            self.assertIn("broken-post.md", stderr_buf.getvalue())
            self.assertFalse(Path(output_dir, "feed.xml").exists())

    def test_parse_date_default_tz_utc_treats_naive_inputs_as_utc(self):
        parsed_iso = generate_feed.parse_date(
            "2026-05-26T08:30:00",
            default_tz=datetime.timezone.utc,
        )
        parsed_date_only = generate_feed.parse_date(
            "2026-05-26",
            default_tz=datetime.timezone.utc,
        )
        parsed_native = generate_feed.parse_date(
            datetime.datetime(2026, 5, 26, 8, 30, 0),
            default_tz=datetime.timezone.utc,
        )

        self.assertEqual(
            datetime.datetime(2026, 5, 26, 8, 30, 0, tzinfo=datetime.timezone.utc),
            parsed_iso,
        )
        self.assertEqual(
            datetime.datetime(2026, 5, 26, 0, 0, 0, tzinfo=datetime.timezone.utc),
            parsed_date_only,
        )
        self.assertEqual(
            datetime.datetime(2026, 5, 26, 8, 30, 0, tzinfo=datetime.timezone.utc),
            parsed_native,
        )

    def test_get_current_time_parses_naive_timestamp_as_utc(self):
        with mock.patch.dict(
            os.environ,
            {"STATIC_GEN_TIME": "2026-05-26T08:30:00"},
            clear=False,
        ):
            parsed = generate_feed.get_current_time()
        self.assertEqual(
            datetime.datetime(2026, 5, 26, 8, 30, 0, tzinfo=datetime.timezone.utc),
            parsed,
        )

    def test_invalid_published_on_non_draft_raises_runtime_error(self):
        import io
        for label, published_line in (
            ("invalid-string", "published: not-a-date"),
            ("empty-value", "published:"),
            ("integer-value", "published: 12345"),
        ):
            with self.subTest(case=label):
                with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
                    self._write_post(
                        content_dir,
                        "bad-published.md",
                        f"""---
title: Bad Published Post
{published_line}
tags:
  - fixture-course-a
lead: Non-draft with invalid published value.
---
Body
""",
                    )
                    stderr_buf = io.StringIO()
                    with mock.patch("sys.stderr", stderr_buf):
                        with self.assertRaises(RuntimeError) as ctx:
                            self._run_generate_feed(
                                content_dir,
                                output_dir,
                                static_gen_time="2026-05-25T23:20:01Z",
                                term_start="2026-01-19",
                                term_end="2026-05-26",
                                active_courses="fixture-course-a",
                            )
                    self.assertIn("bad-published.md", str(ctx.exception))
                    self.assertIn("bad-published.md", stderr_buf.getvalue())
                    self.assertFalse(Path(output_dir, "feed.xml").exists())

    def test_invalid_published_on_draft_is_ignored(self):
        import io
        with tempfile.TemporaryDirectory() as content_dir, tempfile.TemporaryDirectory() as output_dir:
            self._write_post(
                content_dir,
                "draft-bad-published.md",
                """---
title: Draft With Bad Published
published: not-a-date
isDraft: true
tags:
  - fixture-course-a
lead: Drafts should not fail validation on published.
---
Body
""",
            )
            stderr_buf = io.StringIO()
            with mock.patch("sys.stderr", stderr_buf):
                self._run_generate_feed(
                    content_dir,
                    output_dir,
                    static_gen_time="2026-05-25T23:20:01Z",
                    term_start="2026-01-19",
                    term_end="2026-05-26",
                    active_courses="fixture-course-a",
                )
            self.assertEqual("", stderr_buf.getvalue())
            feed_xml = Path(output_dir, "feed.xml").read_text(encoding="utf-8")
            self.assertNotIn("Draft With Bad Published", feed_xml)

    def test_unsafe_tag_with_path_separator_or_dotdot_raises_value_error(self):
        for unsafe_tag in ("fixture/escape", "fixture\\escape", "fixture..escape"):
            with self.subTest(tag=unsafe_tag),                  tempfile.TemporaryDirectory() as content_dir,                  tempfile.TemporaryDirectory() as output_dir:
                self._write_post(
                    content_dir,
                    "unsafe-tag-post.md",
                    f"---\ntitle: Unsafe Tag Post\npublished: 2026-05-20\ntags:\n  - {unsafe_tag}\n---\nBody\n",
                )
                with self.assertRaises(ValueError) as ctx:
                    self._run_generate_feed(
                        content_dir,
                        output_dir,
                        static_gen_time="2026-05-25T23:20:01Z",
                        term_start="2026-01-19",
                        term_end="2026-05-26",
                        active_courses=unsafe_tag,
                    )
                self.assertIn("Unsafe tag", str(ctx.exception))

    @staticmethod
    def _write_post(content_dir: str, file_name: str, content: str) -> None:
        Path(content_dir, file_name).write_text(content, encoding="utf-8")

    def _run_generate_feed(
        self,
        content_dir: str,
        output_dir: str,
        *,
        static_gen_time: str,
        term_start: str,
        term_end: str,
        showcase_mode: str = "false",
        active_courses: str = "",
    ) -> None:
        with mock.patch.object(generate_feed, "CONTENT_DIR", content_dir), \
             mock.patch.object(generate_feed, "OUTPUT_DIR", output_dir), \
             mock.patch.dict(
                 os.environ,
                 {
                     "STATIC_GEN_TIME": static_gen_time,
                     "TERM_START": term_start,
                     "TERM_END": term_end,
                     "SHOWCASE_MODE": showcase_mode,
                     "ACTIVE_COURSES": active_courses,
                 },
                 clear=False,
             ):
            generate_feed.generate_feed()


if __name__ == "__main__":
    unittest.main()
