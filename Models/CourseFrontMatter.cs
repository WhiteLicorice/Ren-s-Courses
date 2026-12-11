using BlazorStatic;

namespace BlazorStaticMinimalBlog.Models;

/// <summary>
/// Formal frontmatter metadata schema for course materials under <c>Content/Materials</c>.
/// All properties added beyond <see cref="MarkdownFrontMatter"/> are optional so existing
/// Markdown files that omit them continue to deserialize with safe defaults.
/// </summary>
public class CourseFrontMatter : MarkdownFrontMatter, IFrontMatter, IFrontMatterWithTags, ICourseTypedFrontMatter
{
    /// <summary>
    /// Optional course component type (e.g. <c>Lecture</c>, <c>Laboratory</c>, or any custom type).
    /// Defaults to <c>null</c> for courses without a lec/lab split.
    /// </summary>
    public string? Type { get; set; }

    /// <summary>
    /// Optional material category (e.g., <c>Lecture</c>, <c>Lab</c>, <c>Machine Problem</c>,
    /// <c>Exam</c>, <c>Slides</c>, <c>Reading</c>, <c>Announcement</c>).
    /// Use <see cref="GetMaterialKind"/> or <see cref="GetMaterialTypeLabel"/> for normalized values.
    /// </summary>
    public string? MaterialType { get; set; }

    /// <summary>
    /// Optional human-readable course name (e.g., <c>"Design and Implementation of Programming Languages"</c>).
    /// </summary>
    public string? CourseTitle { get; set; }

    /// <summary>
    /// Optional module or topic heading used to group materials into sections (e.g., <c>"Syntax Analysis"</c>).
    /// Takes precedence over <see cref="Week"/> in <see cref="GetSectionLabel"/>.
    /// </summary>
    public string? Module { get; set; }

    /// <summary>
    /// Optional week or date-window label (e.g., <c>"Week 9"</c>).
    /// Used as a section fallback by <see cref="GetSectionLabel"/> when <see cref="Module"/> is unset.
    /// </summary>
    public string? Week { get; set; }

    /// <summary>
    /// Optional integer sort order tie-breaker for materials within the same section.
    /// </summary>
    public int? Order { get; set; }

    /// <summary>
    /// Optional explicit PDF URL or path, overriding or supplementing convention-based PDF resolution.
    /// </summary>
    public string? PdfUrl { get; set; }

    /// <summary>
    /// Optional explicit flag indicating whether a PDF download is available for this material.
    /// When <c>null</c>, callers fall back to convention-based PDF detection.
    /// </summary>
    public bool? HasPdf { get; set; }

    /// <summary>
    /// Returns the canonical lowercase material kind key derived from <see cref="MaterialType"/>:
    /// <c>lecture</c>, <c>lab</c>, <c>mp</c>, <c>exam</c>, <c>slides</c>, <c>reading</c>,
    /// <c>announcement</c>, or <c>material</c> when unset or unrecognized.
    /// </summary>
    public string GetMaterialKind()
    {
        if (string.IsNullOrWhiteSpace(MaterialType))
        {
            return "material";
        }

        var normalized = NormalizeMaterialType(MaterialType);

        return normalized switch
        {
            "lecture" or "lectures" or "lec" or "lecture notes" or "notes" or "handout" => "lecture",
            "lab" or "labs" or "laboratory" or "lab exercise" or "laboratory exercise" or "lab activity" => "lab",
            "mp" or "mps" or "machine problem" or "machine problems" or "programming assignment" => "mp",
            "exam" or "exams" or "exam review" or "midterm" or "final" or "quiz" or "reviewer" => "exam",
            "slides" or "slide" or "slide deck" or "deck" or "presentation" => "slides",
            "reading" or "readings" or "reference" or "guide" or "syllabus" => "reading",
            "announcement" or "announcements" or "notice" => "announcement",
            _ => "material"
        };
    }

    /// <summary>
    /// Returns a display-friendly label for <see cref="MaterialType"/> based on <see cref="GetMaterialKind"/>
    /// (e.g., <c>"Lecture Notes"</c>, <c>"Lab Exercise"</c>, <c>"Machine Problem"</c>, <c>"Material"</c>).
    /// </summary>
    public string GetMaterialTypeLabel() => GetMaterialKind() switch
    {
        "lecture" => "Lecture Notes",
        "lab" => "Lab Exercise",
        "mp" => "Machine Problem",
        "exam" => "Exam Review",
        "slides" => "Slide Deck",
        "reading" => "Reading",
        "announcement" => "Announcement",
        _ => "Material"
    };

    /// <summary>
    /// Returns the first non-blank raw catalog tag in <see cref="MarkdownFrontMatter.Tags"/> (trimmed),
    /// or <c>"General"</c> when no non-blank course tag is present.
    /// </summary>
    public string GetBaseCourse()
    {
        if (Tags is null)
        {
            return "General";
        }

        foreach (var tag in Tags)
        {
            if (!string.IsNullOrWhiteSpace(tag))
            {
                return tag.Trim();
            }
        }

        return "General";
    }

    /// <summary>
    /// Returns the effective primary course key (combining the first non-blank tag with <see cref="Type"/>),
    /// or <c>"General"</c> when no non-blank course tag is present.
    /// </summary>
    public string GetPrimaryCourse()
    {
        if (Tags is null)
        {
            return "General";
        }

        foreach (var tag in Tags)
        {
            if (!string.IsNullOrWhiteSpace(tag))
            {
                return CourseIdentity.BuildCourseKey(tag, Type);
            }
        }

        return "General";
    }

    /// <summary>
    /// Returns all distinct effective course keys derived from <see cref="MarkdownFrontMatter.Tags"/>
    /// and <see cref="Type"/>.
    /// </summary>
    public IEnumerable<string> GetCourseKeys() =>
        CourseIdentity.GetEffectiveCourseKeys(Tags, Type);

    /// <summary>
    /// Returns the section grouping label for this material: <see cref="Module"/> if non-blank,
    /// otherwise <see cref="Week"/> if non-blank, otherwise <c>"General"</c>.
    /// </summary>
    public string GetSectionLabel()
    {
        if (!string.IsNullOrWhiteSpace(Module))
        {
            return Module.Trim();
        }

        if (!string.IsNullOrWhiteSpace(Week))
        {
            return Week.Trim();
        }

        return "General";
    }

    private static string NormalizeMaterialType(string value)
    {
        var tokens = value
            .Trim()
            .ToLowerInvariant()
            .Replace('-', ' ')
            .Replace('_', ' ')
            .Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries);

        return string.Join(' ', tokens);
    }
}
