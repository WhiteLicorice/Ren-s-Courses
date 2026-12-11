using BlazorStatic;

namespace BlazorStaticMinimalBlog.Models;

/// <summary>
/// Represents frontmatter for user-defined custom calendar events.
/// Allows creating calendar entries beyond holidays and course-related events.
/// </summary>
public class CalendarEventFrontmatter : IFrontMatter, IFrontMatterWithTags, ICourseTypedFrontMatter
{
    /// <summary>
    /// Course tags. Custom events with tags are course-scoped: they are hidden
    /// when none of their tags match an active course.
    /// </summary>
    public List<string> Tags { get; set; } = new();

    /// <summary>
    /// Optional course component type (e.g. <c>Lecture</c>, <c>Laboratory</c>).
    /// Defaults to <c>null</c>.
    /// </summary>
    public string? Type { get; set; }

    /// <summary>
    /// The title/name of the custom event (e.g., "University Week", "Registration Period").
    /// </summary>
    public string Title { get; set; } = "";

    /// <summary>
    /// The dates when this custom event occurs.
    /// Supports single or multiple dates for events spanning multiple days.
    /// </summary>
    public List<DateTime> Dates { get; set; } = new();

    /// <summary>
    /// Optional tooltip/description for the event.
    /// </summary>
    public string Tooltip { get; set; } = "";

    /// <summary>
    /// The type of event (Holiday, Release, Deadline, Progress, Defense, Custom).
    /// Determines the visual styling on the calendar.
    /// </summary>
    public EventType EventType { get; set; } = EventType.Custom;

    /// <summary>
    /// Optional URL to link to when the event is clicked.
    /// </summary>
    public string? Url { get; set; }

    /// <summary>
    /// Optional custom CSS classes for styling the event.
    /// If not provided, default styling based on EventType will be used.
    /// </summary>
    public string? CssClass { get; set; }
}
