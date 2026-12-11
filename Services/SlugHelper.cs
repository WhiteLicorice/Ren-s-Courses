using System.Text.RegularExpressions;

namespace BlazorStaticMinimalBlog.Services;

public static partial class SlugHelper
{
    [GeneratedRegex(@"[^a-z0-9\s-]")]
    private static partial Regex NonSlugCharsRegex();

    [GeneratedRegex(@"[\s-]+")]
    private static partial Regex WhitespaceOrHyphensRegex();

    public static string Slugify(string? text)
    {
        if (string.IsNullOrWhiteSpace(text)) return string.Empty;

        var s = text.ToLowerInvariant();
        s = NonSlugCharsRegex().Replace(s, "");
        s = WhitespaceOrHyphensRegex().Replace(s, "-");
        return s.Trim('-');
    }
}
