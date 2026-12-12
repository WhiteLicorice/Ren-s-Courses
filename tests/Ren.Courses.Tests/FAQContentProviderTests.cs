using System.Reflection;
using System.Runtime.CompilerServices;
using BlazorStatic.Services;

namespace Ren.Courses.Tests;

[Collection("BuildTimeProvider")]
public class FAQContentProviderTests
{
    // ----------------------------------------------------------------
    // 1. Valid post within term is included
    // ----------------------------------------------------------------
    [Fact]
    public void GetVisiblePosts_ValidPost_ReturnsPost()
    {
        var provider = CreateEmptyProvider();
        var post = MakeFaqPost("fixture-course-a", new DateTime(2026, 3, 1));

        var result = provider.GetVisiblePosts(new[] { post });

        Assert.Contains(post, result);
    }

    // ----------------------------------------------------------------
    // 2. Untagged post published before term start is excluded
    //    (term-window fallback applies only to untagged content)
    // ----------------------------------------------------------------
    [Fact]
    public void GetVisiblePosts_BeforeTermStart_Excluded()
    {
        // termStart (UTC) = 2026-01-14 16:00 (from PH local "2026-01-15")
        var provider = CreateEmptyProvider();
        var post = new Post<FAQFrontmatter>
        {
            FrontMatter = new FAQFrontmatter
            {
                Question = "Untagged before term",
                Tags = [],
                Published = new DateTime(2026, 1, 1),
            },
            Url = "untagged-before-term",
            HtmlContent = "<p>Answer</p>",
        };

        var result = provider.GetVisiblePosts(new[] { post });

        Assert.DoesNotContain(post, result);
    }

    [Fact]
    public void GetVisiblePosts_PublishedBeforeTermStartWithTime_Excluded()
    {
        var provider = CreateEmptyProvider();
        var post = MakeFaqPost("fixture-course-a", new DateTime(2026, 1, 14, 20, 0, 0));

        var result = provider.GetVisiblePosts(new[] { post });

        Assert.DoesNotContain(post, result);
    }

    // ----------------------------------------------------------------
    // 3. Post published after term end is excluded
    // ----------------------------------------------------------------
    [Fact]
    public void GetVisiblePosts_AfterTermEnd_Excluded()
    {
        // termEnd (UTC) = 2026-05-31 16:00 (from PH local "2026-05-31")
        var provider = CreateEmptyProvider();
        var post = MakeFaqPost("fixture-course-a", new DateTime(2026, 6, 15));

        var result = provider.GetVisiblePosts(new[] { post });

        Assert.DoesNotContain(post, result);
    }

    [Fact]
    public void GetVisiblePosts_UsesUtcTermEndInstant()
    {
        var provider = CreateEmptyProvider();
        var post = MakeFaqPost("fixture-course-a", new DateTime(2026, 3, 1));
        var beforeTermEnd = new DateTime(2026, 5, 31, 8, 0, 1, DateTimeKind.Utc);
        var atTermEnd = new DateTime(2026, 5, 31, 16, 0, 0, DateTimeKind.Utc);

        var beforeResult = provider.GetVisiblePosts(new[] { post }, false, beforeTermEnd);
        var atResult = provider.GetVisiblePosts(new[] { post }, false, atTermEnd);

        Assert.Contains(post, beforeResult);
        Assert.DoesNotContain(post, atResult);
    }

    // ----------------------------------------------------------------
    // 4. Future post (Published > LocalNow) is excluded
    // ----------------------------------------------------------------
    [Fact]
    public void GetVisiblePosts_FuturePublished_Excluded()
    {
        // LocalNow = 2026-03-15 18:00 PHT
        var provider = CreateEmptyProvider();
        var post = MakeFaqPost("fixture-course-a", new DateTime(2026, 3, 20));

        var result = provider.GetVisiblePosts(new[] { post });

        Assert.DoesNotContain(post, result);
    }

    // ----------------------------------------------------------------
    // 5. Empty source returns empty
    // ----------------------------------------------------------------
    [Fact]
    public void GetVisiblePosts_EmptySource_ReturnsEmpty()
    {
        var provider = CreateEmptyProvider();

        var result = provider.GetVisiblePosts(Array.Empty<Post<FAQFrontmatter>>());

        Assert.Empty(result);
    }

    // ----------------------------------------------------------------
    // 6. Results ordered by Published ascending
    // ----------------------------------------------------------------
    [Fact]
    public void GetVisiblePosts_OrderedByPublishedAscending()
    {
        var provider = CreateEmptyProvider();
        var older = MakeFaqPost("fixture-course-b", new DateTime(2026, 1, 20));
        var newer = MakeFaqPost("fixture-course-b", new DateTime(2026, 3, 1));

        var result = provider.GetVisiblePosts(new[] { newer, older }).ToList();

        Assert.Equal(2, result.Count);
        Assert.Equal(older.FrontMatter.Published, result[0].FrontMatter.Published);
        Assert.Equal(newer.FrontMatter.Published, result[1].FrontMatter.Published);
    }

    // ----------------------------------------------------------------
    // 7. GetAllTags returns distinct sorted tags
    // ----------------------------------------------------------------
    [Fact]
    public void GetAllTags_ReturnsDistinctSortedTags()
    {
        var posts = new List<Post<FAQFrontmatter>>
        {
            MakeFaqPost("fixture-course-a", new DateTime(2026, 2, 1)),
            MakeFaqPost("fixture-course-b", new DateTime(2026, 2, 15)),
            MakeFaqPost("fixture-course-a", new DateTime(2026, 3, 1)),
        };

        var service = CreateServiceWithPosts(posts);
        var provider = new FAQContentProvider(service);

        var tags = provider.GetAllTags();

        Assert.Equal(2, tags.Count);
        Assert.Equal("fixture-course-a", tags[0]);
        Assert.Equal("fixture-course-b", tags[1]);
    }

    // ----------------------------------------------------------------
    // 8. GetAllTags with multiple tags per post (all tags included)
    // ----------------------------------------------------------------
    [Fact]
    public void GetAllTags_MultiTagPost_AllTagsIncluded()
    {
        var post = new Post<FAQFrontmatter>
        {
            FrontMatter = new FAQFrontmatter
            {
                Question = "Multi-tag question",
                Tags = new List<string> { "fixture-course-b", "fixture-course-a" },
                Published = new DateTime(2026, 2, 1),
            },
            Url = "multi-tag",
            HtmlContent = "<p>Answer</p>",
        };

        var service = CreateServiceWithPosts(new List<Post<FAQFrontmatter>> { post });
        var provider = new FAQContentProvider(service);

        var tags = provider.GetAllTags();

        Assert.Equal(2, tags.Count);
        Assert.Contains("fixture-course-b", tags);
        Assert.Contains("fixture-course-a", tags);
    }

    // ----------------------------------------------------------------
    // 9. Showcase mode: includes post before term start
    // ----------------------------------------------------------------
    [Fact]
    public void GetVisiblePosts_ShowcaseMode_IncludesPostBeforeTerm()
    {
        var previous = BuildTimeProvider.IsShowcaseMode;
        BuildTimeProvider.IsShowcaseMode = true;
        try
        {
            var provider = CreateEmptyProvider();
            var post = MakeFaqPost("fixture-course-a", new DateTime(2025, 6, 1));

            var result = provider.GetVisiblePosts(new[] { post });

            Assert.Contains(post, result);
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = previous;
        }
    }

    // ----------------------------------------------------------------
    // 10. Showcase mode: includes future post
    // ----------------------------------------------------------------
    [Fact]
    public void GetVisiblePosts_ShowcaseMode_IncludesFuturePost()
    {
        var previous = BuildTimeProvider.IsShowcaseMode;
        BuildTimeProvider.IsShowcaseMode = true;
        try
        {
            var provider = CreateEmptyProvider();
            var post = MakeFaqPost("fixture-course-a", new DateTime(2026, 9, 1));

            var result = provider.GetVisiblePosts(new[] { post });

            Assert.Contains(post, result);
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = previous;
        }
    }

    // ----------------------------------------------------------------
    // 11. FAQ of inactive course is excluded (even in window)
    // ----------------------------------------------------------------
    [Fact]
    public void GetVisiblePosts_InactiveCourseTag_Excluded()
    {
        var provider = CreateEmptyProvider();
        var post = MakeFaqPost("fixture-course-c", new DateTime(2026, 3, 1)); // in window, not active

        var result = provider.GetVisiblePosts(new[] { post });

        Assert.DoesNotContain(post, result);
    }

    // ----------------------------------------------------------------
    // 12. FAQ of active course is excluded outside the term window
    // ----------------------------------------------------------------
    [Fact]
    public void GetVisiblePosts_ActiveCourseTag_OutsideTermWindow_Excluded()
    {
        var provider = CreateEmptyProvider();
        var post = MakeFaqPost("fixture-course-b", new DateTime(2025, 6, 1)); // before termStart

        var result = provider.GetVisiblePosts(new[] { post });

        Assert.DoesNotContain(post, result);
    }

    // ----------------------------------------------------------------
    // 13. FAQ of active course inside the window is visible
    // ----------------------------------------------------------------
    [Fact]
    public void GetVisiblePosts_ActiveCourseTag_InsideTermWindow_Visible()
    {
        var provider = CreateEmptyProvider();
        var post = MakeFaqPost("fixture-course-b", new DateTime(2026, 3, 1)); // inside term window

        var result = provider.GetVisiblePosts(new[] { post });

        Assert.Contains(post, result);
    }

    // ----------------------------------------------------------------
    // 14. Showcase mode bypasses the active-course check
    // ----------------------------------------------------------------
    [Fact]
    public void GetVisiblePosts_InactiveCourseTag_ShowcaseMode_Visible()
    {
        var previous = BuildTimeProvider.IsShowcaseMode;
        BuildTimeProvider.IsShowcaseMode = true;
        try
        {
            var provider = CreateEmptyProvider();
            var post = MakeFaqPost("fixture-course-c", new DateTime(2026, 3, 1));

            var result = provider.GetVisiblePosts(new[] { post });

            Assert.Contains(post, result);
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = previous;
        }
    }

    // ----------------------------------------------------------------
    // 15. Omitted Published (default) resolves deterministically via LocalNow
    // ----------------------------------------------------------------
    [Fact]
    public void GetVisiblePosts_OmittedPublished_UsesFrozenLocalNowDeterministically()
    {
        var provider = CreateEmptyProvider();
        var omitted = new Post<FAQFrontmatter>
        {
            FrontMatter = new FAQFrontmatter
            {
                Question = "Omitted published date",
                Tags = new List<string> { "fixture-course-a" },
            },
            Url = "faq-omitted",
            HtmlContent = "<p>Answer</p>",
        };
        var earlier = MakeFaqPost("fixture-course-a", new DateTime(2026, 2, 1));

        // Inside term window: omitted Published resolves to frozen LocalNow (2026-03-15 18:00 PHT)
        var inTerm = provider.GetVisiblePosts(new[] { omitted, earlier }).ToList();
        Assert.Equal(2, inTerm.Count);
        Assert.Same(earlier, inTerm[0]);
        Assert.Same(omitted, inTerm[1]);

        // Before term start: omitted Published resolves to localNow < localTermStart -> excluded
        var beforeTermUtc = new DateTime(2026, 1, 10, 0, 0, 0, DateTimeKind.Utc);
        var preTerm = provider.GetVisiblePosts(new[] { omitted }, false, beforeTermUtc).ToList();
        Assert.Empty(preTerm);
    }

    [Fact]
    public void GetVisiblePosts_WhitespaceOnlyTagsWithinTermWindow_TreatedAsUntaggedAndIncluded()
    {
        var provider = CreateEmptyProvider();
        var faq = new Post<FAQFrontmatter>
        {
            FrontMatter = new FAQFrontmatter
            {
                Question = "Fixture whitespace tag question?",
                Tags = new List<string> { "", "   ", "	" },
                Published = new DateTime(2026, 3, 1),
            },
            Url = "fixture-whitespace-tag-faq",
            HtmlContent = "<p>Answer</p>",
        };

        var result = provider.GetVisiblePosts(new[] { faq }, showcaseMode: false);

        Assert.Contains(faq, result);
    }

    // ----------------------------------------------------------------
    // Helpers
    // ----------------------------------------------------------------

    private static Post<FAQFrontmatter> MakeFaqPost(string tag, DateTime published) =>
        new()
        {
            FrontMatter = new FAQFrontmatter
            {
                Question = $"Question for {tag}",
                Tags = new List<string> { tag },
                Published = published,
            },
            Url = $"faq-{tag}-{published:yyyyMMdd}",
            HtmlContent = "<p>Answer</p>",
        };

    private static FAQContentProvider CreateEmptyProvider()
        => new(CreateServiceWithPosts([]));

    private static BlazorStaticContentService<FAQFrontmatter> CreateServiceWithPosts(
        List<Post<FAQFrontmatter>> posts)
    {
        var service = (BlazorStaticContentService<FAQFrontmatter>)
            RuntimeHelpers.GetUninitializedObject(
                typeof(BlazorStaticContentService<FAQFrontmatter>));

        var postsField = typeof(BlazorStaticContentService<FAQFrontmatter>)
            .GetField("<Posts>k__BackingField",
                BindingFlags.Instance | BindingFlags.NonPublic);

        postsField!.SetValue(service, posts);

        return service;
    }
}
