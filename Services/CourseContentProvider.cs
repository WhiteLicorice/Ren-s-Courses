using BlazorStatic;
using BlazorStaticMinimalBlog.Models;
using BlazorStatic.Services;

namespace BlazorStaticMinimalBlog.Services;

public class CourseContentProvider
{
    private readonly BlazorStaticContentService<CourseFrontMatter> _staticService;

    // Internal setter for testing via InternalsVisibleTo
    internal HashSet<string> GlobalHiddenTags { get; set; } = new(StringComparer.OrdinalIgnoreCase);

    public CourseContentProvider(BlazorStaticContentService<CourseFrontMatter> staticService)
    {
        _staticService = staticService;
    }

    public IEnumerable<Post<CourseFrontMatter>> GetVisiblePosts()
        => GetVisiblePosts(_staticService.Posts);

    // Delegates to internal overload with current showcase mode
    public IEnumerable<Post<CourseFrontMatter>> GetVisiblePosts(IEnumerable<Post<CourseFrontMatter>> sourcePosts)
        => GetVisiblePosts(sourcePosts, BuildTimeProvider.IsShowcaseMode);

    // Pure filtering function: showcaseMode bypasses term window and future check
    internal IEnumerable<Post<CourseFrontMatter>> GetVisiblePosts(
        IEnumerable<Post<CourseFrontMatter>> sourcePosts, bool showcaseMode)
    {
        var localTermStart = TimeZoneInfo.ConvertTimeFromUtc(BuildTimeProvider.TermStart, BuildTimeProvider.LocalTimeZone);
        var localTermEnd = TimeZoneInfo.ConvertTimeFromUtc(BuildTimeProvider.TermEnd, BuildTimeProvider.LocalTimeZone);
        if (!showcaseMode && BuildTimeProvider.UtcNow >= BuildTimeProvider.TermEnd)
            return Enumerable.Empty<Post<CourseFrontMatter>>();

        return sourcePosts.Where(p =>
            !p.FrontMatter.IsDraft
            && !(p.FrontMatter.Tags?.Any(t => t is not null && GlobalHiddenTags.Contains(t.Trim())) ?? false)
            && !p.FrontMatter.GetCourseKeys().Any(t => GlobalHiddenTags.Contains(t))
            && (showcaseMode || IsVisibleOutsideShowcase(p.FrontMatter, localTermStart, localTermEnd))
        )
        .OrderByDescending(p => p.FrontMatter.Published)
        .ThenBy(p => p.Url, StringComparer.Ordinal)
        .ThenBy(p => p.FrontMatter.Title, StringComparer.Ordinal);
    }

    // Tagged posts are course-scoped: visible iff their course is active AND
    // published inside the term window. Posts outside the window are not
    // published at all, even for active courses. Future releases stay hidden.
    private static bool IsVisibleOutsideShowcase(
        CourseFrontMatter fm, DateTime localTermStart, DateTime localTermEnd)
    {
        if (fm.Published > BuildTimeProvider.LocalNow)
            return false;
        if (fm.Published < localTermStart
            || fm.Published >= localTermEnd)
            return false;
        return !(fm.Tags?.Any() ?? false) || BuildTimeProvider.IsCourseActive(fm.Tags, fm.Type);
    }

    public List<string> GetAllTags()
    {
        return GetAllTags(GetVisiblePosts());
    }

    public List<string> GetAllTags(IEnumerable<Post<CourseFrontMatter>> filteredPosts)
    {
        return filteredPosts
            .SelectMany(p => CourseIdentity.GetEffectiveCourseKeys(p.FrontMatter.Tags, p.FrontMatter.Type))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(t => t, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }
}
