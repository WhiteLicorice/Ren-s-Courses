namespace BlazorStaticMinimalBlog.Models;

/// <summary>
/// A prerequisite entry declared in a course metadata frontmatter file under <c>Content/Courses/*.md</c>.
/// </summary>
public class CoursePrerequisite
{
    public string Code { get; set; } = string.Empty;

    public string? Title { get; set; }
}

/// <summary>
/// Formal metadata schema for course overview files under <c>Content/Courses/*.md</c>.
/// All properties are optional so partial or legacy course files deserialize safely.
/// </summary>
public class CourseMetadataFrontMatter : ICourseTypedFrontMatter
{
    private List<string> _tags = new();
    private List<CoursePrerequisite> _prerequisites = new();

    public string? Title { get; set; }

    public string? Code { get; set; }

    public List<string> Tags
    {
        get => _tags;
        set => _tags = value ?? new();
    }

    public string? Type { get; set; }

    public double? Credits { get; set; }

    public string? Description { get; set; }

    public List<CoursePrerequisite> Prerequisites
    {
        get => _prerequisites;
        set => _prerequisites = value ?? new();
    }

    public string? AcademicTerm { get; set; }

    public Dictionary<string, string>? Schedules { get; set; }

    public Dictionary<string, string>? Venues { get; set; }

    /// <summary>
    /// Returns the primary effective course key derived from <see cref="Tags"/> and <see cref="Type"/>,
    /// falling back to a normalized slug from <see cref="Code"/> when <see cref="Tags"/> is empty.
    /// </summary>
    public string GetEffectiveCourseKey()
    {
        var firstTagKey = CourseIdentity.GetEffectiveCourseKeys(Tags, Type).FirstOrDefault();
        if (!string.IsNullOrWhiteSpace(firstTagKey))
        {
            return firstTagKey;
        }

        if (!string.IsNullOrWhiteSpace(Code))
        {
            var codeSlug = CourseIdentity.NormalizeTypeSlug(Code);
            if (!string.IsNullOrEmpty(codeSlug))
            {
                return CourseIdentity.BuildCourseKey(codeSlug, Type);
            }
        }

        return string.Empty;
    }

    /// <summary>
    /// Returns all distinct effective course keys declared by this course metadata file.
    /// </summary>
    public IEnumerable<string> GetEffectiveCourseKeys()
    {
        var keys = CourseIdentity.GetEffectiveCourseKeys(Tags, Type).ToList();
        if (keys.Count > 0)
        {
            return keys;
        }

        var fallback = GetEffectiveCourseKey();
        return string.IsNullOrEmpty(fallback) ? [] : [fallback];
    }

    /// <summary>
    /// Resolves the schedule for a specific component (e.g. <c>"Lecture"</c>, <c>"lec"</c>, <c>"Laboratory"</c>, <c>"lab"</c>).
    /// Returns <c>null</c> when a non-blank <paramref name="component"/> has no matching entry or when no schedule entries exist.
    /// When <paramref name="component"/> is omitted, returns the single or combined schedule string.
    /// </summary>
    public string? ResolveSchedule(string? component = null) =>
        ResolveComponentEntry(Schedules, component);

    /// <summary>
    /// Resolves the schedule filtered strictly to the specified <paramref name="activeComponents"/>.
    /// When <paramref name="activeComponents"/> is null or empty, returns the combined schedule string.
    /// </summary>
    public string? ResolveSchedule(IEnumerable<string>? activeComponents) =>
        ResolveComponentEntry(Schedules, activeComponents);

    /// <summary>
    /// Resolves the venue for a specific component (e.g. <c>"Lecture"</c>, <c>"lec"</c>, <c>"Laboratory"</c>, <c>"lab"</c>).
    /// Returns <c>null</c> when a non-blank <paramref name="component"/> has no matching entry or when no venue entries exist.
    /// When <paramref name="component"/> is omitted, returns the single or combined venue string.
    /// </summary>
    public string? ResolveVenue(string? component = null) =>
        ResolveComponentEntry(Venues, component);

    /// <summary>
    /// Resolves the venue filtered strictly to the specified <paramref name="activeComponents"/>.
    /// When <paramref name="activeComponents"/> is null or empty, returns the combined venue string.
    /// </summary>
    public string? ResolveVenue(IEnumerable<string>? activeComponents) =>
        ResolveComponentEntry(Venues, activeComponents);

    private static string? ResolveComponentEntry(Dictionary<string, string>? entries, string? component)
    {
        var valid = ExtractValidEntries(entries);
        if (valid.Count == 0)
        {
            return null;
        }

        if (!string.IsNullOrWhiteSpace(component))
        {
            var trimmedComponent = component.Trim();
            foreach (var kv in valid)
            {
                if (string.Equals(kv.Key, trimmedComponent, StringComparison.OrdinalIgnoreCase))
                {
                    return kv.Value;
                }
            }

            var targetSlug = CourseIdentity.NormalizeTypeSlug(trimmedComponent);
            if (targetSlug is not null)
            {
                foreach (var kv in valid)
                {
                    if (string.Equals(CourseIdentity.NormalizeTypeSlug(kv.Key), targetSlug, StringComparison.OrdinalIgnoreCase))
                    {
                        return kv.Value;
                    }
                }
            }

            return null;
        }

        return FormatCombinedEntries(valid);
    }

    private static string? ResolveComponentEntry(Dictionary<string, string>? entries, IEnumerable<string>? activeComponents)
    {
        var valid = ExtractValidEntries(entries);
        if (valid.Count == 0)
        {
            return null;
        }

        if (activeComponents is null)
        {
            return FormatCombinedEntries(valid);
        }

        var normalizedTargets = activeComponents
            .Where(c => !string.IsNullOrWhiteSpace(c))
            .Select(c => c.Trim())
            .ToList();

        if (normalizedTargets.Count == 0)
        {
            return FormatCombinedEntries(valid);
        }

        var targetSlugs = normalizedTargets
            .Select(CourseIdentity.NormalizeTypeSlug)
            .Where(s => s is not null)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var filtered = valid
            .Where(kv => normalizedTargets.Any(t => string.Equals(kv.Key, t, StringComparison.OrdinalIgnoreCase))
                || (CourseIdentity.NormalizeTypeSlug(kv.Key) is { } keySlug && targetSlugs.Contains(keySlug)))
            .ToList();

        return filtered.Count == 0 ? null : FormatCombinedEntries(filtered);
    }

    private static List<KeyValuePair<string, string>> ExtractValidEntries(Dictionary<string, string>? entries)
    {
        if (entries is null || entries.Count == 0)
        {
            return [];
        }

        return entries
            .Where(kv => !string.IsNullOrWhiteSpace(kv.Key) && !string.IsNullOrWhiteSpace(kv.Value))
            .Select(kv => new KeyValuePair<string, string>(kv.Key.Trim(), kv.Value.Trim()))
            .ToList();
    }

    private static string FormatCombinedEntries(List<KeyValuePair<string, string>> entries)
    {
        if (entries.Count == 1)
        {
            return entries[0].Value;
        }

        return string.Join(" | ", entries.Select(kv => $"{kv.Key}: {kv.Value}"));
    }
}
