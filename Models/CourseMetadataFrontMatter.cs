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
    public string? Title { get; set; }

    public string? Code { get; set; }

    public List<string> Tags { get; set; } = new();

    public string? Type { get; set; }

    public double? Credits { get; set; }

    public string? Description { get; set; }

    public List<CoursePrerequisite> Prerequisites { get; set; } = new();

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
    /// Resolves the schedule for a specific component (e.g. <c>"Lecture"</c>, <c>"lec"</c>, <c>"Laboratory"</c>, <c>"lab"</c>),
    /// falling back to a combined string when <paramref name="component"/> is omitted or has no dedicated entry.
    /// Returns <c>null</c> when no schedule entries are present.
    /// </summary>
    public string? ResolveSchedule(string? component = null) =>
        ResolveComponentEntry(Schedules, component);

    /// <summary>
    /// Resolves the venue for a specific component (e.g. <c>"Lecture"</c>, <c>"lec"</c>, <c>"Laboratory"</c>, <c>"lab"</c>),
    /// falling back to a combined string when <paramref name="component"/> is omitted or has no dedicated entry.
    /// Returns <c>null</c> when no venue entries are present.
    /// </summary>
    public string? ResolveVenue(string? component = null) =>
        ResolveComponentEntry(Venues, component);

    private static string? ResolveComponentEntry(Dictionary<string, string>? entries, string? component)
    {
        if (entries is null || entries.Count == 0)
        {
            return null;
        }

        var valid = entries
            .Where(kv => !string.IsNullOrWhiteSpace(kv.Key) && !string.IsNullOrWhiteSpace(kv.Value))
            .Select(kv => new KeyValuePair<string, string>(kv.Key.Trim(), kv.Value.Trim()))
            .ToList();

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
        }

        if (valid.Count == 1)
        {
            return valid[0].Value;
        }

        return string.Join(" | ", valid.Select(kv => $"{kv.Key}: {kv.Value}"));
    }
}
