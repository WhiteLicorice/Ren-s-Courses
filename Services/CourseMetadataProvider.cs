using System.Text;
using BlazorStaticMinimalBlog.Models;
using YamlDotNet.Serialization;
using YamlDotNet.Serialization.NamingConventions;

namespace BlazorStaticMinimalBlog.Services;

/// <summary>
/// Loads optional course metadata frontmatter from <c>Content/Courses/*.md</c> and resolves
/// exact component overrides with automatic fallback to base course metadata.
/// Missing directories or unreadable files never throw so builds without the private depot succeed.
/// </summary>
public class CourseMetadataProvider
{
    private static readonly (string Suffix, string Label, string ShortCode)[] KnownComponentSuffixes =
    [
        ("-lec", "Lecture", "LEC"),
        ("-lecture", "Lecture", "LEC"),
        ("-lab", "Laboratory", "LAB"),
        ("-laboratory", "Laboratory", "LAB"),
        ("-recitation", "Recitation", "REC"),
        ("-rec", "Recitation", "REC"),
        ("-seminar", "Seminar", "SEM"),
        ("-studio", "Studio", "STUDIO"),
        ("-workshop", "Workshop", "WORKSHOP"),
        ("-discussion", "Discussion", "DISC"),
        ("-tutorial", "Tutorial", "TUT"),
    ];

    private static readonly IDeserializer YamlDeserializer = new DeserializerBuilder()
        .WithNamingConvention(CamelCaseNamingConvention.Instance)
        .IgnoreUnmatchedProperties()
        .Build();

    private readonly Dictionary<string, CourseMetadataFrontMatter> _metadata;

    public CourseMetadataProvider()
        : this(ResolveDefaultCoursesDirectory())
    {
    }

    public CourseMetadataProvider(string coursesDirectory)
    {
        _metadata = LoadMetadata(coursesDirectory);
    }

    public IReadOnlyDictionary<string, CourseMetadataFrontMatter> AllMetadata => _metadata;

    /// <summary>
    /// Resolves metadata for <paramref name="courseKey"/> by checking exact effective key first
    /// (e.g. <c>cmsc-124-lab</c>), then falling back to the base course key (e.g. <c>cmsc-124</c>).
    /// </summary>
    public CourseMetadataFrontMatter? GetMetadata(string? courseKey)
    {
        if (string.IsNullOrWhiteSpace(courseKey) || _metadata.Count == 0)
        {
            return null;
        }

        var trimmed = courseKey.Trim();
        if (_metadata.TryGetValue(trimmed, out var exact))
        {
            return exact;
        }

        var baseKey = GetBaseCourseKey(trimmed);
        if (!string.Equals(baseKey, trimmed, StringComparison.OrdinalIgnoreCase)
            && _metadata.TryGetValue(baseKey, out var baseMatch))
        {
            return baseMatch;
        }

        // Longest base-key prefix fallback restricted to recognized component suffixes
        // (e.g. cmsc-124-studio-workshop matches cmsc-124, while cmsc-197-gdd never matches cmsc-197).
        CourseMetadataFrontMatter? prefixMatch = null;
        var longestPrefix = 0;
        foreach (var kv in _metadata)
        {
            if (kv.Key.Length > longestPrefix
                && trimmed.StartsWith(kv.Key + "-", StringComparison.OrdinalIgnoreCase)
                && IsRecognizedComponentSuffix(trimmed[kv.Key.Length..]))
            {
                longestPrefix = kv.Key.Length;
                prefixMatch = kv.Value;
            }
        }

        return prefixMatch;
    }

    /// <summary>
    /// Strips a known component suffix (such as <c>-lec</c> or <c>-lab</c>) to recover
    /// the bare base course key (e.g. <c>cmsc-124-lab</c> -> <c>cmsc-124</c>).
    /// Leaves untyped keys such as <c>cmsc-197-gdd</c> unchanged.
    /// </summary>
    public static string GetBaseCourseKey(string? courseKey)
    {
        if (string.IsNullOrWhiteSpace(courseKey))
        {
            return string.Empty;
        }

        var trimmed = courseKey.Trim();
        foreach (var (suffix, _, _) in KnownComponentSuffixes)
        {
            if (trimmed.Length > suffix.Length
                && trimmed.EndsWith(suffix, StringComparison.OrdinalIgnoreCase))
            {
                return trimmed[..^suffix.Length];
            }
        }

        return trimmed;
    }

    /// <summary>
    /// Returns the human-readable component label for a typed course key
    /// (e.g. <c>cmsc-124-lec</c> -> <c>"Lecture"</c>, <c>cmsc-124-lab</c> -> <c>"Laboratory"</c>),
    /// or <c>null</c> for a base or untyped course key.
    /// </summary>
    public static string? ResolveComponentLabel(string? courseKey)
    {
        if (string.IsNullOrWhiteSpace(courseKey))
        {
            return null;
        }

        var trimmed = courseKey.Trim();
        foreach (var (suffix, label, _) in KnownComponentSuffixes)
        {
            if (trimmed.Length > suffix.Length
                && trimmed.EndsWith(suffix, StringComparison.OrdinalIgnoreCase))
            {
                return label;
            }
        }

        return null;
    }

    /// <summary>
    /// Returns the compact uppercase component token (e.g. <c>"LEC"</c>, <c>"LAB"</c>)
    /// for a typed course key, or <c>null</c> for a base or untyped course key.
    /// </summary>
    public static string? ResolveComponentShortCode(string? courseKey)
    {
        if (string.IsNullOrWhiteSpace(courseKey))
        {
            return null;
        }

        var trimmed = courseKey.Trim();
        foreach (var (suffix, _, shortCode) in KnownComponentSuffixes)
        {
            if (trimmed.Length > suffix.Length
                && trimmed.EndsWith(suffix, StringComparison.OrdinalIgnoreCase))
            {
                return shortCode;
            }
        }

        return null;
    }

    /// <summary>
    /// Formats a display course code using metadata <see cref="CourseMetadataFrontMatter.Code"/>
    /// when available, otherwise uppercasing the base course key (e.g. <c>cmsc-124</c> -> <c>CMSC 124</c>).
    /// </summary>
    public static string FormatCourseCode(string? courseKey, CourseMetadataFrontMatter? metadata = null)
    {
        if (!string.IsNullOrWhiteSpace(metadata?.Code))
        {
            return metadata.Code.Trim();
        }

        var baseKey = GetBaseCourseKey(courseKey);
        if (string.IsNullOrEmpty(baseKey))
        {
            return string.Empty;
        }

        return baseKey.Replace('-', ' ').ToUpperInvariant();
    }

    /// <summary>
    /// Formats a filter chip label: clean uppercase course code for umbrella or untyped chips
    /// (e.g. <c>CMSC 124</c>, with no parenthetical suffix), and <c>CODE · COMPONENT</c> for component chips
    /// (e.g. <c>CMSC 124 · LEC</c>, <c>CMSC 124 · LAB</c>).
    /// </summary>
    public static string FormatChipLabel(string courseKey, CourseMetadataFrontMatter? metadata = null)
    {
        var code = FormatCourseCode(courseKey, metadata);
        var shortCode = ResolveComponentShortCode(courseKey);
        return shortCode is null ? code : $"{code} \u00B7 {shortCode}";
    }

    /// <summary>
    /// Builds an ordered list of filter chip tags from visible effective keys, inserting the
    /// umbrella base course key ahead of its component keys whenever a base course has typed components.
    /// </summary>
    public static List<string> BuildOrderedFilterTags(IEnumerable<string> effectiveKeys)
    {
        var distinct = effectiveKeys
            .Where(k => !string.IsNullOrWhiteSpace(k))
            .Select(k => k.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        var groups = distinct
            .GroupBy(GetBaseCourseKey, StringComparer.OrdinalIgnoreCase)
            .OrderBy(g => g.Key, StringComparer.OrdinalIgnoreCase);

        var result = new List<string>();
        foreach (var group in groups)
        {
            var baseKey = group.Key;
            var hasTypedComponent = group.Any(k => !string.Equals(k, baseKey, StringComparison.OrdinalIgnoreCase));

            if (hasTypedComponent)
            {
                result.Add(baseKey);
                var components = group
                    .Where(k => !string.Equals(k, baseKey, StringComparison.OrdinalIgnoreCase))
                    .OrderBy(GetComponentSortRank)
                    .ThenBy(k => k, StringComparer.OrdinalIgnoreCase);
                result.AddRange(components);
            }
            else
            {
                result.Add(group.First());
            }
        }

        return result;
    }

    private static bool IsRecognizedComponentSuffix(string remainder)
    {
        if (string.IsNullOrWhiteSpace(remainder) || !remainder.StartsWith('-'))
        {
            return false;
        }

        var segments = remainder[1..].Split('-', StringSplitOptions.RemoveEmptyEntries);
        if (segments.Length == 0)
        {
            return false;
        }

        return segments.All(segment => KnownComponentSuffixes.Any(
            known => string.Equals(known.Suffix[1..], segment, StringComparison.OrdinalIgnoreCase)));
    }

    private static int GetComponentSortRank(string courseKey)
    {
        var label = ResolveComponentLabel(courseKey);
        return label switch
        {
            "Lecture" => 0,
            "Laboratory" => 1,
            _ => 2
        };
    }

    private static string ResolveDefaultCoursesDirectory()
    {
        var direct = Path.Combine(WebsiteKeys.ContentRoot, "Courses");
        if (Directory.Exists(direct))
        {
            return direct;
        }

        if (!Path.IsPathRooted(WebsiteKeys.ContentRoot))
        {
            var binCandidate = Path.Combine(AppContext.BaseDirectory, WebsiteKeys.ContentRoot, "Courses");
            if (Directory.Exists(binCandidate))
            {
                return binCandidate;
            }
        }

        return direct;
    }

    private static Dictionary<string, CourseMetadataFrontMatter> LoadMetadata(string coursesDirectory)
    {
        var result = new Dictionary<string, CourseMetadataFrontMatter>(StringComparer.OrdinalIgnoreCase);

        if (string.IsNullOrWhiteSpace(coursesDirectory) || !Directory.Exists(coursesDirectory))
        {
            return result;
        }

        foreach (var file in Directory.EnumerateFiles(coursesDirectory, "*.md", SearchOption.AllDirectories)
                     .OrderBy(f => f, StringComparer.OrdinalIgnoreCase))
        {
            try
            {
                var content = File.ReadAllText(file);
                var yaml = ExtractFrontMatterYaml(content);
                if (string.IsNullOrWhiteSpace(yaml))
                {
                    continue;
                }

                var parsed = YamlDeserializer.Deserialize<CourseMetadataFrontMatter>(yaml);
                if (parsed is null)
                {
                    continue;
                }

                var keys = parsed.GetEffectiveCourseKeys().ToList();
                if (keys.Count == 0)
                {
                    var stem = Path.GetFileNameWithoutExtension(file);
                    if (!string.IsNullOrWhiteSpace(stem))
                    {
                        keys.Add(CourseIdentity.BuildCourseKey(stem, parsed.Type));
                    }
                }

                foreach (var key in keys)
                {
                    if (!string.IsNullOrWhiteSpace(key))
                    {
                        result[key.Trim()] = parsed;
                    }
                }
            }
            catch (Exception ex)
            {
                // Skip unreadable or malformed course metadata files without breaking the build.
                Console.Error.WriteLine($"[CourseMetadataProvider] Failed to parse '{file}': {ex.Message}");
            }
        }

        return result;
    }

    internal static string? ExtractFrontMatterYaml(string markdown)
    {
        if (string.IsNullOrWhiteSpace(markdown))
        {
            return null;
        }

        using var reader = new StringReader(markdown);
        var firstLine = reader.ReadLine()?.Trim();
        if (!string.Equals(firstLine, "---", StringComparison.Ordinal))
        {
            return null;
        }

        var yaml = new StringBuilder();
        string? line;
        while ((line = reader.ReadLine()) is not null)
        {
            if (string.Equals(line.Trim(), "---", StringComparison.Ordinal))
            {
                return yaml.ToString();
            }

            yaml.AppendLine(line);
        }

        return null;
    }
}
