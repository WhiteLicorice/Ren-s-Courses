using System.Text.RegularExpressions;

namespace BlazorStaticMinimalBlog.Models;

/// <summary>
/// Infers a material type from its title. A title that names a lab or a
/// lecture maps to one type. Any other title is untyped. When a title names
/// both, the earlier keyword wins.
/// </summary>
internal static class MaterialTypeClassifier
{
    internal const string Lab = "lab";
    internal const string Lec = "lec";

    private static readonly Regex LabPattern = new(
        @"\blabs?\b|\blaborator(?:y|ies)\b|\blab(?=\d)",
        RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

    private static readonly Regex LecPattern = new(
        @"\blecs?\b|\blectures?\b|\blec(?=\d)",
        RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

    internal static string? FromTitle(string? title)
    {
        if (string.IsNullOrWhiteSpace(title)) return null;

        var lab = LabPattern.Match(title);
        var lec = LecPattern.Match(title);

        if (!lab.Success) return lec.Success ? Lec : null;
        if (!lec.Success) return Lab;
        return lab.Index <= lec.Index ? Lab : Lec;
    }
}
