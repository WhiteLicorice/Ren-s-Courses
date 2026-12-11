namespace BlazorStaticMinimalBlog.Services;

using System.Globalization;
using BlazorStaticMinimalBlog.Models;

public static class BuildTimeProvider
{
    public static DateTime UtcNow => _frozenTime;
    private static readonly DateTime _frozenTime;

    public static DateTime TermStart => _termStart;
    public static DateTime TermEnd => _termEnd;
    private static readonly DateTime _termStart;
    private static readonly DateTime _termEnd;
    public static bool IsShowcaseMode { get; internal set; }
    public static TimeZoneInfo LocalTimeZone { get; private set; }
    public static DateTime LocalNow => TimeZoneInfo.ConvertTimeFromUtc(UtcNow, LocalTimeZone);
    public static DateTime LocalTermStart => TimeZoneInfo.ConvertTimeFromUtc(TermStart, LocalTimeZone);
    public static DateTime LocalTermEnd => TimeZoneInfo.ConvertTimeFromUtc(TermEnd, LocalTimeZone);
    public static IReadOnlySet<string> ActiveCourses { get; } = ParseActiveCourses(Environment.GetEnvironmentVariable("ACTIVE_COURSES"));

    // Tagged content is course-scoped: it is visible only when at least one of
    // its tags (or effective course key with type) matches an active course.
    public static bool IsCourseActive(IEnumerable<string> tags) => IsCourseActive(tags, null);

    public static bool IsCourseActive(IEnumerable<string> tags, string? courseType) =>
        IsCourseActive(tags, courseType, ActiveCourses);

    // Internal for direct unit testing via InternalsVisibleTo.
    internal static bool IsCourseActive(
        IEnumerable<string>? tags,
        string? courseType,
        IReadOnlySet<string> activeCourses)
    {
        if (tags is null)
            return false;

        foreach (var tag in tags)
        {
            if (string.IsNullOrWhiteSpace(tag))
                continue;

            var trimmed = tag.Trim();
            var effectiveKey = CourseIdentity.BuildCourseKey(trimmed, courseType);
            if (activeCourses.Contains(effectiveKey) || activeCourses.Contains(trimmed))
                return true;
        }

        return false;
    }

    // Internal for direct unit testing via InternalsVisibleTo.
    internal static HashSet<string> ParseActiveCourses(string? raw)
    {
        var set = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        if (string.IsNullOrWhiteSpace(raw))
            return set;
        foreach (var course in raw.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
            set.Add(course);
        return set;
    }

    // Internal for direct unit testing via InternalsVisibleTo.
    internal static bool TryParseStaticGenTime(string? raw, out DateTime utcTime)
    {
        if (!string.IsNullOrEmpty(raw) &&
            DateTime.TryParse(
                raw,
                CultureInfo.InvariantCulture,
                DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal,
                out var parsedDate))
        {
            utcTime = parsedDate;
            return true;
        }

        utcTime = default;
        return false;
    }

    static BuildTimeProvider()
    {
        Console.WriteLine("--------------------------------------------------");
        Console.WriteLine("[BuildTimeProvider] Initializing...");

        // 1. Initialize TimeZone (Defined once here)
        // If we change this later, it propagates everywhere.
        LocalTimeZone = TimeZoneInfo.CreateCustomTimeZone(
            "PH",
            TimeSpan.FromHours(8),
            "Philippine Time",
            "Philippine Time"
        );

        // 2. Initialize Frozen Time
        var staticGenTime = Environment.GetEnvironmentVariable("STATIC_GEN_TIME");
        Console.WriteLine($"[BuildTimeProvider] Raw STATIC_GEN_TIME env var: '{staticGenTime ?? "NULL"}'");

        if (TryParseStaticGenTime(staticGenTime, out var parsedDate))
        {
            _frozenTime = parsedDate;
            Console.WriteLine($"[BuildTimeProvider] SUCCESS: Time frozen at {_frozenTime:O}");
        }
        else
        {
            _frozenTime = DateTime.UtcNow;
            Console.WriteLine("[BuildTimeProvider] WARNING: Could not parse frozen time or variable was empty.");
            Console.WriteLine($"[BuildTimeProvider] FALLBACK: Using current machine time: {_frozenTime:O} (UTC)");
        }

        // 3. Initialize Term Dates
        // TERM_START and TERM_END are Philippine local dates.
        // Handle both plain dates and ISO timestamps with Z or explicit offsets
        // (CI env and launchSettings use YYYY-MM-DD dates). Explicit offsets convert
        // straight to UTC, while offset-less dates parse as Unspecified and convert
        // from PH to UTC.
        _termStart = ParseTermDate(Environment.GetEnvironmentVariable("TERM_START"), "TERM_START");
        Console.WriteLine($"[BuildTimeProvider] SUCCESS: Set TermStart to {_termStart:O}");

        _termEnd = ParseTermDate(Environment.GetEnvironmentVariable("TERM_END"), "TERM_END").AddDays(1);
        Console.WriteLine($"[BuildTimeProvider] SUCCESS: Set TermEnd to {_termEnd:O}");

        // 4. Initialize Showcase Mode
        var showcaseMode = Environment.GetEnvironmentVariable("SHOWCASE_MODE");
        IsShowcaseMode = string.Equals(showcaseMode, "true", StringComparison.OrdinalIgnoreCase)
                      || showcaseMode == "1";
        if (IsShowcaseMode)
        {
            Console.WriteLine("[BuildTimeProvider] Showcase mode ACTIVE: all content visible regardless of term window.");
        }
        Console.WriteLine($"[BuildTimeProvider] Active courses: {string.Join(", ", ActiveCourses.OrderBy(c => c, StringComparer.OrdinalIgnoreCase))}");
        Console.WriteLine("--------------------------------------------------");
    }

    // Internal for direct unit testing via InternalsVisibleTo.
    internal static DateTime ParseTermDate(string? raw, string variableName = "TERM_DATE")
    {
        if (string.IsNullOrWhiteSpace(raw))
            throw new InvalidOperationException($"Missing required environment variable '{variableName}'.");

        if (!DateTime.TryParse(raw, CultureInfo.InvariantCulture, DateTimeStyles.AdjustToUniversal, out var date))
            throw new InvalidOperationException($"Invalid date value '{raw}' for environment variable '{variableName}'.");

        if (date.Kind == DateTimeKind.Unspecified)
            return TimeZoneInfo.ConvertTimeToUtc(date, LocalTimeZone);

        return date;
    }
}