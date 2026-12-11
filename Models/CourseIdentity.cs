using System.Text.RegularExpressions;

namespace BlazorStaticMinimalBlog.Models;

/// <summary>
/// Implemented by course-tagged frontmatter models that carry an optional <c>type</c>
/// (e.g. <c>Lecture</c>, <c>Laboratory</c>, or any custom course-component label).
/// </summary>
public interface ICourseTypedFrontMatter
{
    string? Type { get; set; }
}

/// <summary>
/// Shared identity helper that combines a clean catalog course tag (e.g. <c>cmsc-124</c>)
/// with an optional frontmatter <c>type</c> (e.g. <c>Lecture</c>, <c>Laboratory</c>)
/// into an effective course key (e.g. <c>cmsc-124-lec</c>, <c>cmsc-124-lab</c>).
/// </summary>
public static partial class CourseIdentity
{
    [GeneratedRegex("[^a-z0-9]+", RegexOptions.CultureInvariant)]
    private static partial Regex NonAlphanumericRunRegex();

    [GeneratedRegex(@"^[A-Za-z0-9](?:[A-Za-z0-9_-]*[A-Za-z0-9])?\z", RegexOptions.CultureInvariant)]
    private static partial Regex RouteKeySlugRegex();

    /// <summary>
    /// Returns true when <paramref name="key"/> matches the strict route slug allowlist.
    /// </summary>
    public static bool IsValidRouteKey(string? key) =>
        !string.IsNullOrWhiteSpace(key) && RouteKeySlugRegex().IsMatch(key);

    /// <summary>
    /// Normalizes a frontmatter <c>type</c> value into a URL-safe lowercase slug:
    /// <list type="bullet">
    ///   <item><description><c>null</c> or whitespace returns <c>null</c>.</description></item>
    ///   <item><description><c>lecture</c> or <c>lec</c> (case-insensitive) returns <c>"lec"</c>.</description></item>
    ///   <item><description><c>laboratory</c> or <c>lab</c> (case-insensitive) returns <c>"lab"</c>.</description></item>
    ///   <item><description>Any other value is lowercased, non-alphanumeric runs collapsed to <c>'-'</c>, and trimmed. Empty input returns <c>null</c>.</description></item>
    /// </list>
    /// </summary>
    public static string? NormalizeTypeSlug(string? courseType)
    {
        if (string.IsNullOrWhiteSpace(courseType))
        {
            return null;
        }

        var trimmed = courseType.Trim().ToLowerInvariant();
        if (trimmed is "lecture" or "lec")
        {
            return "lec";
        }

        if (trimmed is "laboratory" or "lab")
        {
            return "lab";
        }

        var slug = NonAlphanumericRunRegex().Replace(trimmed, "-").Trim('-');
        return string.IsNullOrEmpty(slug) ? null : slug;
    }

    /// <summary>
    /// Builds an effective course key from a base catalog tag and optional <c>type</c>.
    /// Returns the trimmed base tag when <see cref="NormalizeTypeSlug"/> is <c>null</c>
    /// or when the base tag already ends with the normalized component suffix.
    /// </summary>
    public static string BuildCourseKey(string baseCourseTag, string? courseType)
    {
        var trimmed = (baseCourseTag ?? string.Empty).Trim();
        if (string.IsNullOrEmpty(trimmed))
        {
            return string.Empty;
        }

        var slug = NormalizeTypeSlug(courseType);
        if (slug is null)
        {
            return trimmed;
        }

        var suffix = $"-{slug}";
        if (trimmed.Length > suffix.Length
            && trimmed.EndsWith(suffix, StringComparison.OrdinalIgnoreCase))
        {
            return trimmed;
        }

        return $"{trimmed}{suffix}";
    }

    /// <summary>
    /// Yields distinct (case-insensitive) effective course keys for every non-blank tag in <paramref name="tags"/>.
    /// </summary>
    public static IEnumerable<string> GetEffectiveCourseKeys(IEnumerable<string>? tags, string? courseType)
    {
        if (tags is null)
        {
            yield break;
        }

        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var tag in tags)
        {
            if (string.IsNullOrWhiteSpace(tag))
            {
                continue;
            }

            var key = BuildCourseKey(tag, courseType);
            if (!string.IsNullOrEmpty(key) && seen.Add(key))
            {
                yield return key;
            }
        }
    }

    /// <summary>
    /// Yields distinct (case-insensitive) filter keys for every non-blank tag in <paramref name="tags"/>,
    /// including both the effective course key (e.g. <c>cmsc-124-lec</c>) and the bare base tag
    /// (e.g. <c>cmsc-124</c>) so umbrella course filters match all component items.
    /// </summary>
    public static IEnumerable<string> GetFilterCourseKeys(IEnumerable<string>? tags, string? courseType)
    {
        if (tags is null)
        {
            yield break;
        }

        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var tag in tags)
        {
            if (string.IsNullOrWhiteSpace(tag))
            {
                continue;
            }

            var baseTag = tag.Trim();
            var effectiveKey = BuildCourseKey(baseTag, courseType);
            if (!string.IsNullOrEmpty(effectiveKey) && seen.Add(effectiveKey))
            {
                yield return effectiveKey;
            }

            if (seen.Add(baseTag))
            {
                yield return baseTag;
            }
        }
    }
}
