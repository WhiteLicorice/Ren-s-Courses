import os
import sys
import datetime
import email.utils
import html
import re
from typing import Dict, TypedDict, List, Optional, Union

# pip install python-frontmatter
import frontmatter 

# Configuration
CONTENT_DIR: str = "Content/Materials"
OUTPUT_DIR: str = "." 

# --- SINGLE SOURCE OF TRUTH: TIMEZONE ---
# We define PHT here.
LMS_TZ = datetime.timezone(datetime.timedelta(hours=8))

class PostItem(TypedDict):
    title: str
    subtitle: str
    url: str
    date: datetime.datetime
    abstract: str
    tags: List[str]

def get_current_time() -> datetime.datetime:
    """
    Determines the reference 'now' time.
    Prioritizes the frozen environment variable for deterministic builds.
    Returns a timezone-aware UTC datetime.
    """
    frozen_time_str: Optional[str] = os.environ.get("STATIC_GEN_TIME")
    
    if frozen_time_str:
        now = parse_date(frozen_time_str, default_tz=datetime.timezone.utc)
        if now is not None:
            print(f"[FeedGen] Using Frozen Time (UTC): {now}")
            return now
        print(f"[FeedGen] Error parsing frozen time '{frozen_time_str}'. Defaulting to UTC Now.")
    
    # Fallback to current UTC time
    now = datetime.datetime.now(datetime.timezone.utc)
    print(f"[FeedGen] No frozen time found. Using UTC Now: {now}")
    return now

def is_showcase_mode() -> bool:
    showcase_mode = os.environ.get("SHOWCASE_MODE", "")
    return showcase_mode.lower() == "true" or showcase_mode == "1"

def get_active_courses() -> set:
    """Comma-separated ACTIVE_COURSES env var, mirroring BuildTimeProvider."""
    raw = os.environ.get("ACTIVE_COURSES", "")
    return {c.strip().lower() for c in raw.split(",") if c.strip()}

def normalize_course_type_slug(raw_type: Optional[object]) -> Optional[str]:
    """Mirror CourseIdentity.NormalizeTypeSlug: Lecture->lec, Laboratory->lab, arbitrary->slug."""
    if raw_type is None:
        return None
    trimmed = str(raw_type).strip().lower()
    if not trimmed:
        return None
    if trimmed in ("lecture", "lec"):
        return "lec"
    if trimmed in ("laboratory", "lab"):
        return "lab"
    slug = re.sub(r"[^a-z0-9]+", "-", trimmed).strip("-")
    return slug or None

def build_course_key(base_tag: Optional[object], raw_type: Optional[object]) -> str:
    """Mirror CourseIdentity.BuildCourseKey: avoid double-appending an existing -{slug} suffix."""
    trimmed = "" if base_tag is None else str(base_tag).strip()
    if not trimmed:
        return ""
    slug = normalize_course_type_slug(raw_type)
    if slug is None:
        return trimmed
    suffix = f"-{slug}"
    if len(trimmed) > len(suffix) and trimmed.lower().endswith(suffix):
        return trimmed
    return f"{trimmed}{suffix}"


def effective_course_keys(tags: List[str], raw_type: Optional[object]) -> List[str]:
    """Mirror CourseIdentity.GetEffectiveCourseKeys: distinct effective keys preserving order."""
    seen = set()
    keys: List[str] = []
    for tag in tags or []:
        trimmed = str(tag).strip()
        if not trimmed:
            continue
        key = build_course_key(trimmed, raw_type)
        lowered = key.lower()
        if key and lowered not in seen:
            seen.add(lowered)
            keys.append(key)
    return keys


def feed_course_keys(tags: List[str], raw_type: Optional[object]) -> List[str]:
    """Mirror CourseIdentity.GetFilterCourseKeys: effective keys plus bare base tags for umbrella feeds."""
    seen = set()
    keys: List[str] = []
    for tag in tags or []:
        trimmed = str(tag).strip()
        if not trimmed:
            continue
        effective = build_course_key(trimmed, raw_type)
        for candidate in (effective, trimmed):
            lowered = candidate.lower()
            if candidate and lowered not in seen:
                seen.add(lowered)
                keys.append(candidate)
    return keys

def parse_date(
    date_obj: Union[str, datetime.date, datetime.datetime],
    default_tz: datetime.tzinfo = LMS_TZ,
) -> Optional[datetime.datetime]:
    """
    Robustly parses a date input into a timezone-aware UTC datetime object.
    Accepts Strings (classic regex path) OR native datetime objects (YAML auto-parsed).
    Naive inputs default to default_tz (LMS_TZ for content dates, UTC for build timestamps).
    """
    dt = None

    # A. Handle Native Objects
    if isinstance(date_obj, (datetime.date, datetime.datetime)):
        # If it's just a date (naive), convert to datetime at midnight
        if not isinstance(date_obj, datetime.datetime):
            dt = datetime.datetime.combine(date_obj, datetime.time.min)
        else:
            dt = date_obj

        # If it's naive (no timezone), assign default_tz
        if dt.tzinfo is None:
             dt = dt.replace(tzinfo=default_tz)

    # B. Handle Strings (Fallback if YAML loaded it as a string)
    elif isinstance(date_obj, str):
        try:
            clean_date = date_obj.strip().replace("Z", "+00:00")
            
            # 1. Try parsing as full ISO 
            try:
                dt = datetime.datetime.fromisoformat(clean_date)
                
                # Treat naive strings using default_tz, matching Native Objects above.
                if dt.tzinfo is None:
                     dt = dt.replace(tzinfo=default_tz)
                     
            except ValueError:
                # 2. Fallback: Parse as Date Only (e.g. 2025-12-13)
                dt = datetime.datetime.strptime(clean_date, "%Y-%m-%d")
                dt = dt.replace(tzinfo=default_tz)

        except ValueError as e:
             print(f"[FeedGen] Date parse error for string '{date_obj}': {e}", file=sys.stderr)
             return None

    # C. Final Conversion to UTC
    if dt:
        return dt.astimezone(datetime.timezone.utc)
    
    return None

def normalize_metadata(metadata) -> dict:
    """Normalize frontmatter keys to lowercase to match C#/YamlDotNet case-insensitivity."""
    return {str(key).lower(): value for key, value in (metadata or {}).items()}

def is_draft(metadata) -> bool:
    """Match the site: it reads the draft key without case sensitivity, Python does not."""
    return any(
        str(key).lower() == "isdraft" and str(value).lower() == "true"
        for key, value in (metadata or {}).items()
    )

ALLOWED_SLUG = re.compile(r"\A[A-Za-z0-9](?:[A-Za-z0-9_-]*[A-Za-z0-9])?\Z")


def article_slug(filepath: str, content_dir: Optional[str] = None) -> str:
    """Mirror the site: relative path without extension, strip /index, last segment."""
    root = CONTENT_DIR if content_dir is None else content_dir
    relative = os.path.relpath(filepath, root)
    relative = os.path.splitext(relative)[0].replace("\\", "/")
    if relative.endswith("/index"):
        relative = relative[: -len("/index")]
    return relative.rsplit("/", 1)[-1]


def url_slug_problem(slug: str) -> Optional[str]:
    """Mirror MaterialLayout.UrlSlugProblem: ASCII letters, digits, underscore, hyphen, letter or digit at both edges."""
    if ALLOWED_SLUG.match(slug):
        return None
    return (
        f"the slug '{slug}' is outside the allowed set. "
        "Use only letters, digits, underscore, and hyphen, "
        "and start and end with a letter or digit"
    )


def iter_markdown_files(root: str) -> List[str]:
    """Enumerate all *.md files under root (including dotfiles, skipping *.md directories) matching MaterialLayout."""
    files: List[str] = []
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames.sort()
        for filename in sorted(filenames):
            if not filename.endswith(".md"):
                continue
            filepath = os.path.join(dirpath, filename)
            if os.path.isfile(filepath):
                files.append(filepath)
    return sorted(files)


def validate_unique_slugs(content_dir: Optional[str] = None) -> None:
    """Mirror MaterialLayout.ValidateUniqueSlugs so standalone feed runs apply the same allowlist and duplicate check."""
    root = CONTENT_DIR if content_dir is None else content_dir
    if not os.path.exists(root):
        return

    seen: Dict[str, str] = {}
    for filepath in iter_markdown_files(root):
        slug = article_slug(filepath, root)
        problem = url_slug_problem(slug)
        if problem is not None:
            raise ValueError(
                f"Material '{filepath}' cannot publish: {problem}. Rename the file."
            )

        key = slug.lower()
        if key in seen:
            raise ValueError(
                f"Two materials share the file name '{slug}'. "
                f"Rename one of them: {seen[key]} and {filepath}"
            )
        seen[key] = filepath


def generate_rss_xml(posts: List[PostItem], title_suffix: str = "") -> str:
    """Generates a valid RSS 2.0 XML string from a list of posts."""
    
    # RFC-822 Date Format for RSS (locale-independent)
    def to_rfc822(dt: datetime.datetime) -> str:
        return email.utils.format_datetime(dt)

    items_xml = ""
    for p in posts:
        # Escape special characters to prevent XML breakage
        safe_title = html.escape(str(p['title']))
        safe_desc = html.escape(str(p['abstract']))
        safe_subtitle = html.escape(str(p['subtitle']))
        # Absolute URL is required for RSS readers/Email clients
        full_url = html.escape(f"https://renscourses.netlify.app/{p['url']}")
        
        # Inject <subtitle> tag
        items_xml += f"""
        <item>
            <title>{safe_title}</title>
            <subtitle>{safe_subtitle}</subtitle>
            <link>{full_url}</link>
            <guid>{full_url}</guid>
            <pubDate>{to_rfc822(p['date'])}</pubDate>
            <description>{safe_desc}</description>
        </item>"""

    safe_title_suffix = html.escape(str(title_suffix))

    return f"""<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
<channel>
    <title>Ren's Courses {safe_title_suffix}</title>
    <link>https://renscourses.netlify.app/</link>
    <description>Latest course materials and announcements.</description>
    <language>en-us</language>
    {items_xml}
</channel>
</rss>"""

def generate_empty_feed() -> str:
    return """<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
<channel>
    <title>Ren's Courses</title>
    <link>https://renscourses.netlify.app/</link>
    <description>No current materials. The term has ended.</description>
    <language>en-us</language>
</channel>
</rss>"""

def generate_feed() -> None:
    if is_showcase_mode():
        print("[FeedGen] Showcase mode enabled. Skipping RSS feed generation.")
        return

    now = get_current_time()
    start_str = os.environ.get("TERM_START")
    end_str = os.environ.get("TERM_END")
    
    if not start_str or not end_str:
        raise OSError(f"[FeedGen] Error: TERM_START or TERM_END not configured.")

    # These use parse_date, so they are interpreted as Midnight PHT -> Converted to UTC
    start = parse_date(start_str)
    if start is None:
        raise ValueError(f"[FeedGen] Error: Invalid TERM_START date '{start_str}'.")

    end = parse_date(end_str)
    if end is None:
        raise ValueError(f"[FeedGen] Error: Invalid TERM_END date '{end_str}'.")
    end += datetime.timedelta(days=1)
    
    print(f"[FeedGen] Term Window (UTC): {start} to {end}")
    
    # Compare UTC to UTC
    if now >= end:
        print(f"[FeedGen] Term ended on {end}. Current time is {now}. Writing empty feed.")
        with open(os.path.join(OUTPUT_DIR, "feed.xml"), 'w', encoding='utf-8') as f:
            f.write(generate_empty_feed())
        return
    
    all_posts: List[PostItem] = []
    active_courses = get_active_courses()
    print(f"[FeedGen] Active courses: {sorted(active_courses)}")

    if not os.path.exists(CONTENT_DIR):
        raise FileNotFoundError(
            f"[FeedGen] Error: Content directory '{CONTENT_DIR}' not found."
        )

    validate_unique_slugs(CONTENT_DIR)

    # 1. SCAN (Replaced Regex loop with python-frontmatter)
    parse_errors: List[str] = []
    for filepath in iter_markdown_files(CONTENT_DIR):
        try:
            # Load file and parse FrontMatter automatically
            with open(filepath, 'r', encoding='utf-8') as f:
                post: frontmatter.Post = frontmatter.load(f)
            
            metadata = normalize_metadata(post.metadata)
            
            # Safely access fields (dict.get handles missing keys)
            # Skip drafts before validating published, and skip files without published
            if is_draft(metadata) or 'published' not in metadata:
                continue

            raw_published = metadata.get('published')
            pub_date = parse_date(raw_published)
            if pub_date is None:
                msg = f"Invalid published value {raw_published!r}"
                print(f"[FeedGen] Error parsing {filepath}: {msg}", file=sys.stderr)
                parse_errors.append(f"{filepath}: {msg}")
                continue

            title = metadata.get('title')
            if title is None:
                title = 'Untitled'
            
            if pub_date > now:
                print(f"Skipping Future Post: {title} ({pub_date} > {now})")
                continue

            # Handle Tags: YAML parser gives us a List or None. Ensure List.
            raw_tags = metadata.get('tags')
            if raw_tags is None:
                tags = []
            elif isinstance(raw_tags, list):
                tags = [str(t) for t in raw_tags if t is not None and str(t).strip()]
            else:
                # Fallback if someone wrote tags: "tag1" scalar string
                tags = [str(raw_tags)] if str(raw_tags).strip() else []

            raw_type = metadata.get('type')
            course_keys = effective_course_keys(tags, raw_type)

            # Parity with CourseContentProvider: posts outside the term window
            # are not published at all. Tagged posts additionally need an
            # active course (matching either effective key or bare base tag).
            if pub_date < start:
                print(f"Skipping Past Term Post: {title} ({pub_date} < {start})")
                continue
            if tags:
                active_tags = [
                    t for t in tags
                    if t.strip().lower() in active_courses
                    or any(k.lower() in active_courses for k in effective_course_keys([t], raw_type))
                ]
                if not active_tags:
                    print(f"Skipping Inactive Course Post: {title} ({course_keys} not active)")
                    continue
            else:
                active_tags = []

            # Prepare Data
            slug = article_slug(filepath)
            url = f"articles/{slug}"

            subtitle = metadata.get('subtitle')
            if subtitle is None:
                subtitle = ''

            abstract = metadata.get('lead')
            if abstract is None:
                abstract = 'No description.'

            all_posts.append({
                "title": title,
                "subtitle": subtitle,
                "url": url,
                "date": pub_date,
                "tags": feed_course_keys(active_tags, raw_type),
                "abstract": abstract
            })

        except Exception as e:
            print(f"[FeedGen] Error parsing {filepath}: {e}", file=sys.stderr)
            parse_errors.append(f"{filepath}: {e}")

    if parse_errors:
        raise RuntimeError(
            "Failed to parse one or more material files:\n" + "\n".join(parse_errors)
        )

    # Sort Newest First
    all_posts.sort(key=lambda x: (-x['date'].timestamp(), x['url']))

    # 2. OUTPUT XML FOR RSS FEED
    # A. Master Feed
    with open(os.path.join(OUTPUT_DIR, "feed.xml"), 'w', encoding='utf-8') as f:
        f.write(generate_rss_xml(all_posts))

    # B. Tag-Specific Feeds (e.g., feed-course-tag.xml)
    # Group posts by normalized lowercase tag so mixed-case tags share one feed
    tag_groups: Dict[str, List[PostItem]] = {}
    for post in all_posts:
        seen_tags = set()
        for tag in post['tags']:
            normalized_tag = tag.lower()
            if normalized_tag in seen_tags:
                continue
            seen_tags.add(normalized_tag)
            tag_groups.setdefault(normalized_tag, []).append(post)

    for tag in sorted(tag_groups):
        if not tag or "/" in tag or "\\" in tag or ".." in tag:
            raise ValueError(
                f"Unsafe tag {tag!r} cannot be used in a feed filename"
            )
        tag_posts = tag_groups[tag]
        filename = f"feed-{tag}.xml"
        with open(os.path.join(OUTPUT_DIR, filename), 'w', encoding='utf-8') as f:
            f.write(generate_rss_xml(tag_posts, title_suffix=f"({tag})"))
        print(f"[FeedGen] Generated {filename}")

    print(f"[FeedGen] Success! Generated feed.xml and {len(tag_groups)} tag feeds.")

if __name__ == "__main__":
    generate_feed()