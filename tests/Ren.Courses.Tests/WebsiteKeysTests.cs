using System.Reflection;
using System.Runtime.CompilerServices;
using System.Security.Cryptography;
using BlazorStatic;
using BlazorStatic.Services;

namespace Ren.Courses.Tests;

[Collection("BuildTimeProvider")]
public class WebsiteKeysTests
{
    [Fact]
    public void VersionedAsset_AppendsAssetContentHash()
    {
        var result = WebsiteKeys.VersionedAsset("css/site.css");
        var assetPath = Path.GetFullPath(Path.Combine(
            AppContext.BaseDirectory, "..", "..", "..", "..", "..", "wwwroot", "css", "site.css"));
        var bytes = File.ReadAllBytes(assetPath);
        var expectedHash = Convert.ToHexString(SHA256.HashData(bytes))[..12].ToLowerInvariant();

        Assert.Equal($"css/site.css?v={expectedHash}", result);
    }

    [Fact]
    public void BlogLead_IsNonEmptyAndOmitsLegalBoilerplate()
    {
        Assert.False(string.IsNullOrWhiteSpace(WebsiteKeys.BlogLead));
        Assert.DoesNotContain("All rights reserved", WebsiteKeys.BlogLead, StringComparison.OrdinalIgnoreCase);
    }

    // ----------------------------------------------------------------
    // 1. RemovePostPages removes pages matching service PageUrl prefix
    // ----------------------------------------------------------------
    [Fact]
    public void RemovePostPages_RemovesPagesMatchingPageUrlPrefix()
    {
        var (svc, contentService) = CreateServicePair<BookingFrontmatter>(
            pageUrl: "_disabled",
            pages: [
                ("_disabled/post-1", "<p>body</p>"),
                ("_disabled/post-2", "<p>body</p>"),
                ("projects", "<p>listing</p>"),
                ("projects/tag-fixture-course-b", "<p>tag</p>"),
            ]);

        WebsiteKeys.RemovePostPages(svc, contentService);

        var remaining = svc.Options.PagesToGenerate.Select(p => GetUrl(p)).ToList();
        Assert.DoesNotContain("_disabled/post-1", remaining);
        Assert.DoesNotContain("_disabled/post-2", remaining);
        Assert.Contains("projects", remaining);
        Assert.Contains("projects/tag-fixture-course-b", remaining);
    }

    // ----------------------------------------------------------------
    // 2. RemovePostPages does not remove pages with different prefixes
    // ----------------------------------------------------------------
    [Fact]
    public void RemovePostPages_DoesNotRemoveUnrelatedPages()
    {
        var (svc, contentService) = CreateServicePair<ProjectFrontMatter>(
            pageUrl: "_disabled",
            pages: [
                ("articles/post-1", "<p>body</p>"),
                ("materials", "<p>listing</p>"),
            ]);

        WebsiteKeys.RemovePostPages(svc, contentService);

        Assert.Equal(2, svc.Options.PagesToGenerate.Count);
    }

    // ----------------------------------------------------------------
    // 3. RemovePostPages with empty PagesToGenerate does not throw
    // ----------------------------------------------------------------
    [Fact]
    public void RemovePostPages_EmptyPages_DoesNotThrow()
    {
        var (svc, contentService) = CreateServicePair<ProjectFrontMatter>(
            pageUrl: "_disabled",
            pages: []);

        var exception = Record.Exception(() => WebsiteKeys.RemovePostPages(svc, contentService));
        Assert.Null(exception);
    }

    // ================================================================
    // RemoveHiddenArticlePages
    // ================================================================

    // ----------------------------------------------------------------
    // 1. Removes article pages for invisible posts, keeps visible ones
    // ----------------------------------------------------------------
    [Fact]
    public void RemoveHiddenArticlePages_RemovesInvisiblePostPages_KeepsVisible()
    {
        var (svc, contentService) = CreateServicePair<CourseFrontMatter>(
            pageUrl: "articles",
            pages: [
                ("articles/active-post", "<p>active</p>"),
                ("articles/inactive-post", "<p>inactive</p>"),
                ("materials", "<p>listing</p>"),
                ("materials/tag-fixture-course-a", "<p>tag</p>"),
            ]);
        SetPosts(contentService, new List<Post<CourseFrontMatter>>
        {
            MakePost("active-post", "fixture-course-a"),
            MakePost("inactive-post", "fixture-course-c"),
        });

        WebsiteKeys.RemoveHiddenArticlePages(svc, contentService);

        var remaining = svc.Options.PagesToGenerate.Select(p => GetUrl(p)).ToList();
        Assert.Contains("articles/active-post", remaining);
        Assert.DoesNotContain("articles/inactive-post", remaining);
        Assert.Contains("materials", remaining);
        Assert.Contains("materials/tag-fixture-course-a", remaining);
    }

    // ----------------------------------------------------------------
    // 2. Showcase mode keeps every non-draft article page
    // ----------------------------------------------------------------
    [Fact]
    public void RemoveHiddenArticlePages_ShowcaseMode_KeepsInactivePostPages()
    {
        var (svc, contentService) = CreateServicePair<CourseFrontMatter>(
            pageUrl: "articles",
            pages: [("articles/inactive-post", "<p>inactive</p>")]);
        SetPosts(contentService, new List<Post<CourseFrontMatter>>
        {
            MakePost("inactive-post", "fixture-course-c"),
        });

        var previous = BuildTimeProvider.IsShowcaseMode;
        BuildTimeProvider.IsShowcaseMode = true;
        try
        {
            WebsiteKeys.RemoveHiddenArticlePages(svc, contentService);
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = previous;
        }

        var remaining = svc.Options.PagesToGenerate.Select(p => GetUrl(p)).ToList();
        Assert.Contains("articles/inactive-post", remaining);
    }

    // ----------------------------------------------------------------
    // 3. Empty PagesToGenerate does not throw
    // ----------------------------------------------------------------
    [Fact]
    public void RemoveHiddenArticlePages_EmptyPages_DoesNotThrow()
    {
        var (svc, contentService) = CreateServicePair<CourseFrontMatter>(
            pageUrl: "articles",
            pages: []);
        SetPosts(contentService, []);

        var exception = Record.Exception(() => WebsiteKeys.RemoveHiddenArticlePages(svc, contentService));
        Assert.Null(exception);
    }

    // ----------------------------------------------------------------
    // 4. Removes pages for future releases (published after now)
    // ----------------------------------------------------------------
    [Fact]
    public void RemoveHiddenArticlePages_RemovesFutureReleasePages()
    {
        var (svc, contentService) = CreateServicePair<CourseFrontMatter>(
            pageUrl: "articles",
            pages: [("articles/future-post", "<p>future</p>")]);
        SetPosts(contentService, new List<Post<CourseFrontMatter>>
        {
            new()
            {
                FrontMatter = new CourseFrontMatter
                {
                    Title = "Future",
                    Published = new DateTime(2026, 4, 1), // > LocalNow
                    Tags = new List<string> { "fixture-course-a" },
                },
                Url = "future-post",
                HtmlContent = "<p>future</p>",
            },
        });

        WebsiteKeys.RemoveHiddenArticlePages(svc, contentService);

        var remaining = svc.Options.PagesToGenerate.Select(p => GetUrl(p)).ToList();
        Assert.DoesNotContain("articles/future-post", remaining);
    }

    // ----------------------------------------------------------------
    // 5. Does not touch non-article pages
    // ----------------------------------------------------------------
    [Fact]
    public void RemoveHiddenArticlePages_DoesNotRemoveUnrelatedPages()
    {
        var (svc, contentService) = CreateServicePair<CourseFrontMatter>(
            pageUrl: "articles",
            pages: [
                ("materials", "<p>listing</p>"),
                ("projects/fixture-course-a", "<p>projects</p>"),
                ("articles/active-post", "<p>active</p>"),
            ]);
        SetPosts(contentService, new List<Post<CourseFrontMatter>>
        {
            MakePost("active-post", "fixture-course-a"),
        });

        WebsiteKeys.RemoveHiddenArticlePages(svc, contentService);

        Assert.Equal(3, svc.Options.PagesToGenerate.Count);
    }

    // ----------------------------------------------------------------
    // 6. Uses contentService.Options.PageUrl, not hardcoded "_disabled"
    // ----------------------------------------------------------------
    [Fact]
    public void RemovePostPages_UsesServicePageUrlPrefix()
    {
        var (svc, contentService) = CreateServicePair<BookingFrontmatter>(
            pageUrl: "my-prefix",
            pages: [
                ("my-prefix/post-1", "<p>body</p>"),
                ("other/post-2", "<p>body</p>"),
                ("listing", "<p>listing</p>"),
            ]);

        WebsiteKeys.RemovePostPages(svc, contentService);

        var remaining = svc.Options.PagesToGenerate.Select(p => GetUrl(p)).ToList();
        Assert.DoesNotContain("my-prefix/post-1", remaining);
        Assert.Contains("other/post-2", remaining);
        Assert.Contains("listing", remaining);
    }

    // ================================================================
    // AddEffectiveTagPages
    // ================================================================

    [Fact]
    public void AddEffectiveTagPages_PrunesInactiveDraftAndFutureTagRoutes_AndAddsVisibleRoutes()
    {
        var (svc, contentService) = CreateServicePair<CourseFrontMatter>(
            pageUrl: "articles",
            pages: [
                ("materials", "<p>catalog</p>"),
                ("materials/fixture-course-a", "<p>active umbrella</p>"),
                ("materials/fixture-course-c", "<p>inactive tag</p>"),
                ("materials/draft-course", "<p>draft tag</p>"),
                ("materials/future-course", "<p>future tag</p>"),
            ]);

        contentService.Options.Tags.TagsPageUrl = "materials";
        contentService.Options.Tags.AddTagPagesFromPosts = true;

        SetPosts(contentService, new List<Post<CourseFrontMatter>>
        {
            new()
            {
                Url = "active-lab",
                HtmlContent = "<p>active</p>",
                FrontMatter = new CourseFrontMatter
                {
                    Title = "Active Lab",
                    Published = new DateTime(2026, 3, 1),
                    Tags = ["fixture-course-a"],
                    Type = "Laboratory",
                },
            },
            MakePost("inactive-post", "fixture-course-c"),
            new()
            {
                Url = "draft-post",
                HtmlContent = "<p>draft</p>",
                FrontMatter = new CourseFrontMatter
                {
                    Title = "Draft",
                    Published = new DateTime(2026, 3, 1),
                    Tags = ["draft-course"],
                    IsDraft = true,
                },
            },
            new()
            {
                Url = "future-post",
                HtmlContent = "<p>future</p>",
                FrontMatter = new CourseFrontMatter
                {
                    Title = "Future",
                    Published = new DateTime(2026, 4, 1),
                    Tags = ["future-course"],
                },
            },
        });

        WebsiteKeys.AddEffectiveTagPages(svc, contentService);

        var remaining = svc.Options.PagesToGenerate.Select(p => GetUrl(p)).ToList();
        Assert.Contains("materials", remaining);
        Assert.Contains("materials/fixture-course-a", remaining);
        Assert.Contains("materials/fixture-course-a-lab", remaining);
        Assert.DoesNotContain("materials/fixture-course-c", remaining);
        Assert.DoesNotContain("materials/draft-course", remaining);
        Assert.DoesNotContain("materials/future-course", remaining);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("css/does-not-exist.css")]
    [InlineData("/etc/passwd")]
    [InlineData("/css/site.css")]
    [InlineData("../Program.cs")]
    [InlineData("css/../../Program.cs")]
    [InlineData("..")]
    [InlineData(@"css\site.css")]
    [InlineData("css/site.css?v=1")]
    [InlineData("css/site.css#top")]
    public void FindAsset_RejectsInvalidMissingRootedOrTraversalPaths(string? path)
    {
        Assert.Null(WebsiteKeys.FindAsset(path));
    }

    [Theory]
    [InlineData("css/does-not-exist.css")]
    [InlineData("/etc/passwd")]
    [InlineData("../Program.cs")]
    [InlineData("css/site.css?v=1")]
    [InlineData(@"css\site.css")]
    public void VersionedAsset_InvalidOrMissingPath_ReturnsOriginalPathUnchanged(string path)
    {
        Assert.Equal(path, WebsiteKeys.VersionedAsset(path));
    }

    [Theory]
    [InlineData("../escape")]
    [InlineData("/etc/passwd")]
    [InlineData("fixture/nested")]
    [InlineData(@"fixture\nested")]
    [InlineData("fixture course")]
    [InlineData("-fixture-course-a")]
    [InlineData("fixture-course-a-")]
    [InlineData("fixture.course")]
    public void AddEffectiveTagPages_RejectsInvalidTraversalAndRootedTags(string badTag)
    {
        var (svc, contentService) = CreateServicePair<CourseFrontMatter>(
            pageUrl: "articles",
            pages: [("materials", "<p>catalog</p>")]);

        contentService.Options.Tags.TagsPageUrl = "materials";
        contentService.Options.Tags.AddTagPagesFromPosts = true;

        var previous = BuildTimeProvider.IsShowcaseMode;
        BuildTimeProvider.IsShowcaseMode = true;
        try
        {
            SetPosts(contentService, new List<Post<CourseFrontMatter>>
            {
                MakePost("bad-tag-post", badTag),
            });

            var ex = Assert.Throws<InvalidOperationException>(
                () => WebsiteKeys.AddEffectiveTagPages(svc, contentService));
            Assert.Contains(badTag, ex.Message);
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = previous;
        }
    }

    [Fact]
    public void AddEffectiveTagPages_NormalizesCaseVariantTagsDeterministicallyToLowercase()
    {
        var (svc, contentService) = CreateServicePair<CourseFrontMatter>(
            pageUrl: "articles",
            pages: [("materials", "<p>catalog</p>")]);

        contentService.Options.Tags.TagsPageUrl = "materials";
        contentService.Options.Tags.AddTagPagesFromPosts = true;

        SetPosts(contentService, new List<Post<CourseFrontMatter>>
        {
            MakePost("upper-post", "FIXTURE-COURSE-A"),
            MakePost("lower-post", "fixture-course-a"),
        });

        WebsiteKeys.AddEffectiveTagPages(svc, contentService);

        var tagUrls = svc.Options.PagesToGenerate
            .Select(p => GetUrl(p))
            .Where(u => u.StartsWith("materials/", StringComparison.Ordinal))
            .ToList();

        Assert.Equal(["materials/fixture-course-a"], tagUrls);
    }

    // ================================================================
    // AddCoursePages
    // ================================================================

    [Fact]
    public void AddCoursePages_GeneratesDistinctBaseCourseRoutesFromMetadataAndVisibleMaterials()
    {
        var tempDir = Path.Combine(Path.GetTempPath(), $"wk-courses-{Guid.NewGuid():N}");
        Directory.CreateDirectory(tempDir);
        try
        {
            File.WriteAllText(Path.Combine(tempDir, "fixture-course-a.md"), """
                ---
                title: "Fixture Course A"
                code: "FIX 101"
                tags: [fixture-course-a]
                ---
                """);
            File.WriteAllText(Path.Combine(tempDir, "fixture-course-b.md"), """
                ---
                title: "Fixture Course B"
                code: "FIX 102"
                tags: [fixture-course-b]
                ---
                """);
            var metadataProvider = new CourseMetadataProvider(tempDir);

            var (svc, contentService) = CreateServicePair<CourseFrontMatter>(
                pageUrl: "articles",
                pages: [
                    ("courses", "<p>catalog</p>"),
                    ("courses/stale-course", "<p>stale</p>"),
                ]);

            SetPosts(contentService, new List<Post<CourseFrontMatter>>
            {
                new()
                {
                    Url = "active-lab",
                    HtmlContent = "<p>active</p>",
                    FrontMatter = new CourseFrontMatter
                    {
                        Title = "Active Lab",
                        Published = new DateTime(2026, 3, 1),
                        Tags = ["fixture-course-a"],
                        Type = "Laboratory",
                    },
                },
                MakePost("inactive-post", "fixture-course-c"),
                new()
                {
                    Url = "draft-post",
                    HtmlContent = "<p>draft</p>",
                    FrontMatter = new CourseFrontMatter
                    {
                        Title = "Draft",
                        Published = new DateTime(2026, 3, 1),
                        Tags = ["draft-course"],
                        IsDraft = true,
                    },
                },
            });

            WebsiteKeys.AddCoursePages(svc, contentService, metadataProvider);

            Assert.Equal("courses", WebsiteKeys.Courses.PageUrl);
            var remaining = svc.Options.PagesToGenerate.Select(p => GetUrl(p)).ToList();
            Assert.Contains("courses", remaining);
            Assert.Contains("courses/fixture-course-a", remaining);
            Assert.Contains("courses/fixture-course-b", remaining);
            Assert.DoesNotContain("courses/fixture-course-a-lab", remaining);
            Assert.DoesNotContain("courses/fixture-course-c", remaining);
            Assert.DoesNotContain("courses/draft-course", remaining);
            Assert.DoesNotContain("courses/stale-course", remaining);
        }
        finally
        {
            if (Directory.Exists(tempDir))
                Directory.Delete(tempDir, recursive: true);
        }
    }

    [Theory]
    [InlineData("../escape")]
    [InlineData("/etc/passwd")]
    [InlineData("fixture/nested")]
    [InlineData("fixture course")]
    [InlineData("-fixture-course-a")]
    [InlineData("fixture.course")]
    public void AddCoursePages_RejectsInvalidTraversalAndRootedKeys(string badKey)
    {
        var (svc, contentService) = CreateServicePair<CourseFrontMatter>(
            pageUrl: "articles",
            pages: [("courses", "<p>catalog</p>")]);

        var previous = BuildTimeProvider.IsShowcaseMode;
        BuildTimeProvider.IsShowcaseMode = true;
        try
        {
            SetPosts(contentService, new List<Post<CourseFrontMatter>>
            {
                MakePost("bad-course-post", badKey),
            });

            var ex = Assert.Throws<InvalidOperationException>(
                () => WebsiteKeys.AddCoursePages(svc, contentService, null));
            Assert.Contains(badKey, ex.Message);
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = previous;
        }
    }

    [Fact]
    public void AddCoursePages_NormalizesCaseVariantKeysDeterministicallyToLowercase()
    {
        var (svc, contentService) = CreateServicePair<CourseFrontMatter>(
            pageUrl: "articles",
            pages: [("courses", "<p>catalog</p>")]);

        SetPosts(contentService, new List<Post<CourseFrontMatter>>
        {
            MakePost("upper-post", "FIXTURE-COURSE-A"),
            MakePost("lower-post", "fixture-course-a"),
        });

        WebsiteKeys.AddCoursePages(svc, contentService, null);

        var courseUrls = svc.Options.PagesToGenerate
            .Select(p => GetUrl(p))
            .Where(u => u.StartsWith("courses/", StringComparison.Ordinal))
            .ToList();

        Assert.Equal(["courses/fixture-course-a"], courseUrls);
    }

    [Fact]
    public void AddCoursePages_NonShowcaseMode_FiltersToActiveCoursesIncludingComponentTaggedActiveCourses()
    {
        var tempDir = Path.Combine(Path.GetTempPath(), $"wk-courses-active-{Guid.NewGuid():N}");
        Directory.CreateDirectory(tempDir);
        var prevShowcase = BuildTimeProvider.IsShowcaseMode;
        var prevActive = BuildTimeProvider.ActiveCourses;
        try
        {
            File.WriteAllText(Path.Combine(tempDir, "fixture-course-a.md"), """
                ---
                title: "Fixture Course A"
                code: "FIX 101"
                tags: [fixture-course-a]
                ---
                """);
            File.WriteAllText(Path.Combine(tempDir, "fixture-course-z.md"), """
                ---
                title: "Fixture Course Z"
                code: "FIX 999"
                tags: [fixture-course-z]
                ---
                """);
            var metadataProvider = new CourseMetadataProvider(tempDir);

            var (svc, contentService) = CreateServicePair<CourseFrontMatter>(
                pageUrl: "articles",
                pages: [
                    ("courses", "<p>catalog</p>"),
                    ("courses/fixture-course-z", "<p>inactive</p>"),
                ]);

            SetPosts(contentService, new List<Post<CourseFrontMatter>>
            {
                new()
                {
                    Url = "active-lec",
                    HtmlContent = "<p>active</p>",
                    FrontMatter = new CourseFrontMatter
                    {
                        Title = "Active Lec",
                        Published = new DateTime(2026, 3, 1),
                        Tags = ["fixture-course-a"],
                        Type = "Lecture",
                    },
                },
                MakePost("inactive-post", "fixture-course-z"),
            });

            BuildTimeProvider.IsShowcaseMode = false;
            BuildTimeProvider.ActiveCourses = BuildTimeProvider.ParseActiveCourses("fixture-course-a-lec");

            WebsiteKeys.AddCoursePages(svc, contentService, metadataProvider);

            var remaining = svc.Options.PagesToGenerate.Select(p => GetUrl(p)).ToList();
            Assert.Contains("courses", remaining);
            Assert.Contains("courses/fixture-course-a", remaining);
            Assert.DoesNotContain("courses/fixture-course-z", remaining);
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = prevShowcase;
            BuildTimeProvider.ActiveCourses = prevActive;
            if (Directory.Exists(tempDir))
                Directory.Delete(tempDir, recursive: true);
        }
    }

    [Fact]
    public void AddCoursePages_ShowcaseMode_EmitsInactiveCourseRoutes()
    {
        var tempDir = Path.Combine(Path.GetTempPath(), $"wk-courses-showcase-{Guid.NewGuid():N}");
        Directory.CreateDirectory(tempDir);
        var prevShowcase = BuildTimeProvider.IsShowcaseMode;
        var prevActive = BuildTimeProvider.ActiveCourses;
        try
        {
            File.WriteAllText(Path.Combine(tempDir, "fixture-course-a.md"), """
                ---
                title: "Fixture Course A"
                code: "FIX 101"
                tags: [fixture-course-a]
                ---
                """);
            File.WriteAllText(Path.Combine(tempDir, "fixture-course-z.md"), """
                ---
                title: "Fixture Course Z"
                code: "FIX 999"
                tags: [fixture-course-z]
                ---
                """);
            var metadataProvider = new CourseMetadataProvider(tempDir);

            var (svc, contentService) = CreateServicePair<CourseFrontMatter>(
                pageUrl: "articles",
                pages: [("courses", "<p>catalog</p>")]);
            SetPosts(contentService, []);

            BuildTimeProvider.IsShowcaseMode = true;
            BuildTimeProvider.ActiveCourses = BuildTimeProvider.ParseActiveCourses("fixture-course-a-lec");

            WebsiteKeys.AddCoursePages(svc, contentService, metadataProvider);

            var remaining = svc.Options.PagesToGenerate.Select(p => GetUrl(p)).ToList();
            Assert.Contains("courses/fixture-course-a", remaining);
            Assert.Contains("courses/fixture-course-z", remaining);
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = prevShowcase;
            BuildTimeProvider.ActiveCourses = prevActive;
            if (Directory.Exists(tempDir))
                Directory.Delete(tempDir, recursive: true);
        }
    }

    [Fact]
    public void AddCoursePages_EmptyActiveCourses_NonShowcaseMode_PreservesUnrestrictedBehavior()
    {
        var tempDir = Path.Combine(Path.GetTempPath(), $"wk-courses-empty-{Guid.NewGuid():N}");
        Directory.CreateDirectory(tempDir);
        var prevShowcase = BuildTimeProvider.IsShowcaseMode;
        var prevActive = BuildTimeProvider.ActiveCourses;
        try
        {
            File.WriteAllText(Path.Combine(tempDir, "fixture-course-a.md"), """
                ---
                title: "Fixture Course A"
                code: "FIX 101"
                tags: [fixture-course-a]
                ---
                """);
            File.WriteAllText(Path.Combine(tempDir, "fixture-course-z.md"), """
                ---
                title: "Fixture Course Z"
                code: "FIX 999"
                tags: [fixture-course-z]
                ---
                """);
            var metadataProvider = new CourseMetadataProvider(tempDir);

            var (svc, contentService) = CreateServicePair<CourseFrontMatter>(
                pageUrl: "articles",
                pages: [("courses", "<p>catalog</p>")]);
            SetPosts(contentService, []);

            BuildTimeProvider.IsShowcaseMode = false;
            BuildTimeProvider.ActiveCourses = BuildTimeProvider.ParseActiveCourses("");

            WebsiteKeys.AddCoursePages(svc, contentService, metadataProvider);

            var remaining = svc.Options.PagesToGenerate.Select(p => GetUrl(p)).ToList();
            Assert.Contains("courses/fixture-course-a", remaining);
            Assert.Contains("courses/fixture-course-z", remaining);
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = prevShowcase;
            BuildTimeProvider.ActiveCourses = prevActive;
            if (Directory.Exists(tempDir))
                Directory.Delete(tempDir, recursive: true);
        }
    }

    [Fact]
    public void SiteLayout_CoursesDirectory_IsolatesRelativeFixture()
    {
        Assert.Equal(Path.Combine("Content", "Courses"), SiteLayout.Production.CoursesDirectory);
        Assert.Equal(Path.Combine("tests/fixtures/site/Content", "Courses"), SiteLayout.EndToEndFixture.CoursesDirectory);
        Assert.Equal(Path.Combine(AppContext.BaseDirectory, "Content", "Courses"), SiteLayout.RelativeFixture.CoursesDirectory);
    }

    // ----------------------------------------------------------------
    // Helpers
    // ----------------------------------------------------------------

    private static string GetUrl(object page) =>
        (string)page.GetType().GetProperty("Url")!.GetValue(page)!;

    private static Post<CourseFrontMatter> MakePost(string url, string tag) =>
        new()
        {
            FrontMatter = new CourseFrontMatter
            {
                Title = url,
                Published = new DateTime(2026, 3, 1), // inside term window
                Tags = new List<string> { tag },
            },
            Url = url,
            HtmlContent = "<p>body</p>",
        };

    private static void SetPosts<T>(BlazorStaticContentService<T> contentService, List<Post<T>> posts)
        where T : class, IFrontMatter, new()
    {
        var postsField = typeof(BlazorStaticContentService<T>)
            .GetField("<Posts>k__BackingField",
                BindingFlags.Instance | BindingFlags.NonPublic)!;
        postsField.SetValue(contentService, posts);
    }

    /// <summary>
    /// Creates BlazorStaticService + BlazorStaticContentService{T} with controlled state.
    /// </summary>
    private static (BlazorStaticService, BlazorStaticContentService<T>) CreateServicePair<T>(
        string pageUrl, List<(string Url, string Content)> pages)
        where T : class, IFrontMatter, new()
    {
        var svcAsm = typeof(BlazorStaticService).Assembly;
        var optionsAsm = typeof(BlazorStaticOptions).Assembly;

        // --- Create BlazorStaticService ---
        var svcType = typeof(BlazorStaticService);
        var svc = RuntimeHelpers.GetUninitializedObject(svcType);

        // --- Create BlazorStaticOptions for svc.Options ---
        var optionsType = typeof(BlazorStaticOptions);
        var options = RuntimeHelpers.GetUninitializedObject(optionsType);

        // Set PagesToGenerate via backing field
        var pageType = optionsAsm.GetTypes()
            .First(t => t.Name == "PageToGenerate" && t.IsClass);

        var listType = typeof(List<>).MakeGenericType(pageType);
        var list = (System.Collections.IList)Activator.CreateInstance(listType)!;

        foreach (var (url, content) in pages)
        {
            var pg = RuntimeHelpers.GetUninitializedObject(pageType);
            pageType.GetProperty("Url")!.SetValue(pg, url);
            var cp = pageType.GetProperty("Content");
            if (cp?.CanWrite == true) cp.SetValue(pg, content);
            list.Add(pg);
        }

        var pagesField = optionsType.GetField("<PagesToGenerate>k__BackingField",
            BindingFlags.Instance | BindingFlags.NonPublic)!;
        pagesField.SetValue(options, list);

        // Link Options to svc by finding the backing field or property
        var svcOptionsField = svcType.GetFields(BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public)
            .FirstOrDefault(f => f.Name.Contains("Options") && f.FieldType == optionsType)
            ?? (FieldInfo?)svcType.GetFields(BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public)
                .FirstOrDefault(f => f.FieldType == optionsType);

        // Try setting via field. If not found, use the Options property directly
        // (BlazorStaticService might auto-create Options when accessed)
        if (svcOptionsField != null)
        {
            svcOptionsField.SetValue(svc, options);
        }

        // --- Create BlazorStaticContentService<T> ---
        var contentSvcType = typeof(BlazorStaticContentService<T>);
        var contentSvc = RuntimeHelpers.GetUninitializedObject(contentSvcType);

        // Create BlazorStaticContentOptions<T>
        var contentOptions = new BlazorStaticContentOptions<T>
        {
            PageUrl = pageUrl,
            ContentPath = "Content/Test",
        };

        var contentOptionsField = contentSvcType.GetFields(BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public)
            .FirstOrDefault(f => f.FieldType.IsGenericType &&
                f.FieldType.GetGenericTypeDefinition().Name == "BlazorStaticContentOptions`1")
            ?? contentSvcType.GetFields(BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public)
                .FirstOrDefault(f =>
                    f.FieldType.Name.Contains("BlazorStaticContentOptions"));

        if (contentOptionsField != null)
        {
            contentOptionsField.SetValue(contentSvc, contentOptions);
        }

        return ((BlazorStaticService)svc, (BlazorStaticContentService<T>)contentSvc);
    }
}
