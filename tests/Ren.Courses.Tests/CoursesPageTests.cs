using System.Reflection;
using System.Runtime.CompilerServices;
using BlazorStatic;
using BlazorStatic.Services;
using BlazorStaticMinimalBlog.Components.Pages;
using CoursesPage = BlazorStaticMinimalBlog.Components.Pages.Courses;
using Bunit;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.Extensions.DependencyInjection;

namespace Ren.Courses.Tests;

[Collection("BuildTimeProvider")]
public class CoursesPageTests
{
    [Fact]
    public void CoursesCatalog_ListsUniqueBaseCoursesSortedWithDescriptionsAndLinks()
    {
        using var temp = new TempCoursesDir();
        temp.WriteFile("fixture-course-b.md", """
            ---
            title: "Synthetic Algorithms"
            code: "FIX 102"
            tags: [fixture-course-b]
            credits: 3.0
            description: "Synthetic course on graph traversal and dynamic programming."
            academicTerm: "1st Semester, A.Y. 2026-2027"
            ---
            """);
        temp.WriteFile("fixture-course-a.md", """
            ---
            title: "Synthetic Systems Design"
            code: "FIX 101"
            tags: [fixture-course-a]
            credits: 3.0
            description: "Synthetic course on architecture and runtime design."
            academicTerm: "1st Semester, A.Y. 2026-2027"
            ---
            """);

        var posts = new List<Post<CourseFrontMatter>>
        {
            MakePost("fixture-a-lec1", "Lecture 1", "fixture-course-a", "Lecture"),
            MakePost("fixture-a-lab1", "Lab 1", "fixture-course-a", "Laboratory"),
            MakePost("fixture-z-note1", "Note 1", "fixture-course-z", null),
        };

        using var ctx = CreateContext(posts, temp.Path);
        var head = ctx.Render<HeadOutlet>();

        var previous = BuildTimeProvider.IsShowcaseMode;
        BuildTimeProvider.IsShowcaseMode = true;
        try
        {
            var cut = ctx.Render<CoursesPage>();

            Assert.Equal($"Courses | {WebsiteKeys.Title}", Assert.Single(head.FindAll("title")).TextContent);

            var grid = cut.Find("[data-courses-grid]");
            Assert.Contains("grid-cols-1", grid.ClassList);
            Assert.Contains("md:grid-cols-2", grid.ClassList);

            var cards = cut.FindAll("article[data-course-card]");
            Assert.Equal(3, cards.Count);

            // Deterministically sorted by base course key: fixture-course-a, fixture-course-b, fixture-course-z
            Assert.Equal("fixture-course-a", cards[0].GetAttribute("data-course-card"));
            Assert.Equal("fixture-course-b", cards[1].GetAttribute("data-course-card"));
            Assert.Equal("fixture-course-z", cards[2].GetAttribute("data-course-card"));

            // Design tokens & no opacity-50/opacity-75 on text-text-dim
            Assert.Contains("bg-surface", cards[0].ClassList);
            Assert.Contains("border-border-muted", cards[0].ClassList);
            Assert.DoesNotContain("opacity-50", cut.Markup);
            Assert.DoesNotContain("opacity-75", cut.Markup);

            // Card content: code, title (h2), description, and >= 44px link to courses/{baseKey}
            Assert.Contains("FIX 101", cards[0].TextContent);
            Assert.Equal("Synthetic Systems Design", cards[0].QuerySelector("h2")!.TextContent.Trim());
            Assert.Contains("architecture and runtime design", cards[0].QuerySelector("[data-course-description]")!.TextContent);
            var linkA = cards[0].QuerySelector("a[href='courses/fixture-course-a']");
            Assert.NotNull(linkA);
            Assert.Contains("min-h-[44px]", linkA!.ClassName);

            Assert.Contains("FIX 102", cards[1].TextContent);
            Assert.Equal("Synthetic Algorithms", cards[1].QuerySelector("h2")!.TextContent.Trim());
            Assert.Contains("graph traversal", cards[1].QuerySelector("[data-course-description]")!.TextContent);
            Assert.NotNull(cards[1].QuerySelector("a[href='courses/fixture-course-b']"));

            // Material-only course still appears with fallback code/title and link
            Assert.Contains("FIXTURE COURSE Z", cards[2].TextContent);
            Assert.NotNull(cards[2].QuerySelector("a[href='courses/fixture-course-z']"));
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = previous;
        }
    }

    [Fact]
    public void CourseDetail_RendersDescriptionPrerequisitesMaterialCountScheduleVenueAndMaterialsLinks()
    {
        using var temp = new TempCoursesDir();
        temp.WriteFile("fixture-course-a.md", """
            ---
            title: "Synthetic Systems Design"
            code: "FIX 101"
            tags: [fixture-course-a]
            credits: 3.0
            description: "Covers synthetic architecture, abstraction layers, and runtime trade-offs."
            prerequisites:
              - code: "FIX 10"
                title: "Foundations of Computing"
              - code: "FIX 20"
                title: "Discrete Structures"
            academicTerm: "1st Semester, A.Y. 2026-2027"
            schedules:
              Lecture: "MTh, 8:00 AM - 10:00 AM"
              Laboratory: "MTh, 1:00 PM - 4:00 PM"
            venues:
              Lecture: "Hall A"
              Laboratory: "Lab 3"
            ---
            """);

        var posts = new List<Post<CourseFrontMatter>>
        {
            MakePost("fixture-a-lec1", "Lecture 1", "fixture-course-a", "Lecture"),
            MakePost("fixture-a-lab1", "Lab 1", "fixture-course-a", "Laboratory"),
        };

        using var ctx = CreateContext(posts, temp.Path);
        var head = ctx.Render<HeadOutlet>();

        var previous = BuildTimeProvider.IsShowcaseMode;
        BuildTimeProvider.IsShowcaseMode = true;
        try
        {
            var cut = ctx.Render<CoursesPage>(p => p.Add(c => c.CourseKey, "fixture-course-a"));

            Assert.Equal($"Synthetic Systems Design | Courses | {WebsiteKeys.Title}",
                Assert.Single(head.FindAll("title")).TextContent);

            var backLink = cut.Find("a[href='courses']");
            Assert.Contains("All Courses", backLink.TextContent);
            Assert.Contains("min-h-[44px]", backLink.ClassName);

            Assert.Equal("Synthetic Systems Design", cut.Find("h1").TextContent.Trim());
            Assert.Contains("FIX 101", cut.Markup);
            Assert.Contains("Lecture + Laboratory", cut.Find("[data-course-component-badge]").TextContent);
            Assert.Contains("3 units", cut.Find("[data-course-credits]").TextContent);
            Assert.Contains("1st Semester, A.Y. 2026-2027", cut.Markup);

            var desc = cut.Find("[data-course-description]");
            Assert.Contains("synthetic architecture, abstraction layers, and runtime trade-offs", desc.TextContent);

            var prereqs = cut.Find("[data-course-prerequisites]");
            Assert.Contains("Prerequisites", prereqs.TextContent);
            Assert.Contains("FIX 10", prereqs.TextContent);
            Assert.Contains("Foundations of Computing", prereqs.TextContent);
            Assert.Contains("FIX 20", prereqs.TextContent);

            var count = cut.Find("[data-course-materials-count]");
            Assert.Equal("2 materials", count.TextContent.Trim());
            Assert.Contains("tabular-nums", count.ClassList);

            var dl = cut.Find("dl");
            Assert.Contains("grid-cols-1", dl.ClassList);
            Assert.Contains("sm:grid-cols-2", dl.ClassList);
            Assert.Contains("MTh, 8:00 AM - 10:00 AM", dl.TextContent);
            Assert.Contains("Hall A", dl.TextContent);

            var allMaterialsLink = cut.Find("a[href='materials/fixture-course-a']");
            Assert.Contains("min-h-[44px]", allMaterialsLink.ClassName);
            Assert.NotNull(cut.Find("a[href='materials/fixture-course-a-lec']"));
            Assert.NotNull(cut.Find("a[href='materials/fixture-course-a-lab']"));
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = previous;
        }
    }

    [Fact]
    public void CourseDetail_SingularAndZeroMaterialCounts_FormatCorrectly()
    {
        using var temp = new TempCoursesDir();
        temp.WriteFile("fixture-course-a.md", """
            ---
            title: "Synthetic Systems Design"
            code: "FIX 101"
            tags: [fixture-course-a]
            description: "Single material course."
            ---
            """);
        temp.WriteFile("fixture-course-b.md", """
            ---
            title: "Synthetic Algorithms"
            code: "FIX 102"
            tags: [fixture-course-b]
            description: "Zero materials course."
            ---
            """);

        var posts = new List<Post<CourseFrontMatter>>
        {
            MakePost("fixture-a-lec1", "Lecture 1", "fixture-course-a", "Lecture"),
        };

        var previous = BuildTimeProvider.IsShowcaseMode;
        BuildTimeProvider.IsShowcaseMode = true;
        try
        {
            using var ctxOne = CreateContext(posts, temp.Path);
            var cutOne = ctxOne.Render<CoursesPage>(p => p.Add(c => c.CourseKey, "fixture-course-a"));
            Assert.Equal("1 material", cutOne.Find("[data-course-materials-count]").TextContent.Trim());

            using var ctxZero = CreateContext(posts, temp.Path);
            var cutZero = ctxZero.Render<CoursesPage>(p => p.Add(c => c.CourseKey, "fixture-course-b"));
            Assert.Equal("0 materials", cutZero.Find("[data-course-materials-count]").TextContent.Trim());
            Assert.Empty(cutZero.FindAll("a[href='materials/fixture-course-b']"));
            Assert.Contains("No materials published yet.", cutZero.Markup);
            var browseMaterialsLink = cutZero.Find("a[href='materials']");
            Assert.Contains("min-h-[44px]", browseMaterialsLink.ClassName);
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = previous;
        }
    }

    [Fact]
    public void CourseDetail_UnknownCourseKey_RendersNotFoundFallback()
    {
        using var temp = new TempCoursesDir();
        using var ctx = CreateContext([], temp.Path);
        var head = ctx.Render<HeadOutlet>();

        var cut = ctx.Render<CoursesPage>(p => p.Add(c => c.CourseKey, "missing-course"));

        Assert.Contains("404 - Course not found", cut.Markup);
        Assert.NotNull(cut.Find("a[href='courses']"));
        Assert.Equal($"Course Not Found | Courses | {WebsiteKeys.Title}",
            Assert.Single(head.FindAll("title")).TextContent);
    }

    [Fact]
    public void MaterialsTagPage_RemovesDescriptionPrerequisitesAndCount_AndLinksToCourseDetails()
    {
        using var temp = new TempCoursesDir();
        temp.WriteFile("fixture-course-a.md", """
            ---
            title: "Synthetic Systems Design"
            code: "FIX 101"
            tags: [fixture-course-a]
            credits: 3.0
            description: "Detailed course description that belongs on the Courses page."
            prerequisites:
              - code: "FIX 10"
                title: "Foundations of Computing"
            academicTerm: "1st Semester, A.Y. 2026-2027"
            schedules:
              Lecture: "MTh, 8:00 AM - 10:00 AM"
            venues:
              Lecture: "Hall A"
            ---
            """);

        var posts = new List<Post<CourseFrontMatter>>
        {
            MakePost("fixture-a-lec1", "Lecture 1", "fixture-course-a", "Lecture"),
        };

        using var ctx = CreateContext(posts, temp.Path);

        var previous = BuildTimeProvider.IsShowcaseMode;
        BuildTimeProvider.IsShowcaseMode = true;
        try
        {
            var cut = ctx.Render<Materials>(p => p.Add(m => m.TagName, "fixture-course-a"));

            // Overview header still shows operational metadata
            var overview = cut.Find("[data-course-overview]");
            Assert.Contains("FIX 101", overview.TextContent);
            Assert.Contains("Synthetic Systems Design", overview.TextContent);
            Assert.Contains("3 units", overview.TextContent);
            Assert.Contains("1st Semester, A.Y. 2026-2027", overview.TextContent);
            Assert.Contains("MTh, 8:00 AM - 10:00 AM", overview.TextContent);
            Assert.Contains("Hall A", overview.TextContent);

            // Description, prerequisites, and material count are removed from Materials
            Assert.DoesNotContain("Detailed course description that belongs on the Courses page.", cut.Markup);
            Assert.Empty(cut.FindAll("[data-course-prerequisites]"));
            Assert.Empty(cut.FindAll("[data-materials-count]"));

            // Course details link points to dedicated course page
            var detailsLink = overview.QuerySelector("a[href='courses/fixture-course-a']");
            Assert.NotNull(detailsLink);
            Assert.Contains("Course details", detailsLink!.TextContent);
            Assert.Contains("min-h-[44px]", detailsLink.ClassName);
            var decorativeArrow = detailsLink.QuerySelector("span[aria-hidden='true']");
            Assert.NotNull(decorativeArrow);
            Assert.Equal("\u2192", decorativeArrow!.TextContent.Trim());

            // Toggle-all button remains right-aligned
            var toggleBtn = cut.Find("[data-materials-toggle-all]");
            Assert.Contains("justify-end", toggleBtn.ParentElement!.ClassName);
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = previous;
        }
    }

    [Fact]
    public void CoursesCatalog_NonShowcaseMode_FiltersToActiveCoursesIncludingComponentTaggedActiveCourses()
    {
        using var temp = new TempCoursesDir();
        temp.WriteFile("fixture-course-a.md", """
            ---
            title: "Synthetic Systems Design"
            code: "FIX 101"
            tags: [fixture-course-a]
            description: "Active via component tag."
            ---
            """);
        temp.WriteFile("fixture-course-z.md", """
            ---
            title: "Synthetic Inactive Course"
            code: "FIX 999"
            tags: [fixture-course-z]
            description: "Should be hidden when not active."
            ---
            """);

        var posts = new List<Post<CourseFrontMatter>>
        {
            MakePost("fixture-a-lec1", "Lecture 1", "fixture-course-a", "Lecture"),
            MakePost("fixture-a-lab1", "Lab 1", "fixture-course-a", "Laboratory"),
            MakePost("fixture-z-note1", "Note 1", "fixture-course-z", null),
        };

        var prevShowcase = BuildTimeProvider.IsShowcaseMode;
        var prevActive = BuildTimeProvider.ActiveCourses;
        BuildTimeProvider.IsShowcaseMode = false;
        BuildTimeProvider.ActiveCourses = BuildTimeProvider.ParseActiveCourses("fixture-course-a-lec");
        try
        {
            using var ctx = CreateContext(posts, temp.Path);
            var cut = ctx.Render<CoursesPage>();

            var cards = cut.FindAll("article[data-course-card]");
            Assert.Single(cards);
            Assert.Equal("fixture-course-a", cards[0].GetAttribute("data-course-card"));
            Assert.Contains("1 material", cards[0].TextContent);
            Assert.DoesNotContain("fixture-course-z", cut.Markup);

            using var ctxActiveDetail = CreateContext(posts, temp.Path);
            var activeDetail = ctxActiveDetail.Render<CoursesPage>(p => p.Add(c => c.CourseKey, "fixture-course-a"));
            Assert.Equal("Synthetic Systems Design", activeDetail.Find("h1").TextContent.Trim());

            using var ctxInactiveDetail = CreateContext(posts, temp.Path);
            var inactiveDetail = ctxInactiveDetail.Render<CoursesPage>(p => p.Add(c => c.CourseKey, "fixture-course-z"));
            Assert.Contains("404 - Course not found", inactiveDetail.Markup);
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = prevShowcase;
            BuildTimeProvider.ActiveCourses = prevActive;
        }
    }

    [Fact]
    public void CoursesCatalog_ShowcaseMode_ShowsInactiveCoursesAsWell()
    {
        using var temp = new TempCoursesDir();
        temp.WriteFile("fixture-course-a.md", """
            ---
            title: "Synthetic Systems Design"
            code: "FIX 101"
            tags: [fixture-course-a]
            ---
            """);
        temp.WriteFile("fixture-course-z.md", """
            ---
            title: "Synthetic Inactive Course"
            code: "FIX 999"
            tags: [fixture-course-z]
            ---
            """);

        var prevShowcase = BuildTimeProvider.IsShowcaseMode;
        var prevActive = BuildTimeProvider.ActiveCourses;
        BuildTimeProvider.IsShowcaseMode = true;
        BuildTimeProvider.ActiveCourses = BuildTimeProvider.ParseActiveCourses("fixture-course-a-lec");
        try
        {
            using var ctx = CreateContext([], temp.Path);
            var cut = ctx.Render<CoursesPage>();

            var cards = cut.FindAll("article[data-course-card]");
            Assert.Equal(2, cards.Count);
            Assert.Equal("fixture-course-a", cards[0].GetAttribute("data-course-card"));
            Assert.Equal("fixture-course-z", cards[1].GetAttribute("data-course-card"));
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = prevShowcase;
            BuildTimeProvider.ActiveCourses = prevActive;
        }
    }

    [Fact]
    public void CoursesCatalog_EmptyActiveCourses_NonShowcaseMode_PreservesUnrestrictedBehavior()
    {
        using var temp = new TempCoursesDir();
        temp.WriteFile("fixture-course-a.md", """
            ---
            title: "Synthetic Systems Design"
            code: "FIX 101"
            tags: [fixture-course-a]
            ---
            """);
        temp.WriteFile("fixture-course-z.md", """
            ---
            title: "Synthetic Inactive Course"
            code: "FIX 999"
            tags: [fixture-course-z]
            ---
            """);

        var prevShowcase = BuildTimeProvider.IsShowcaseMode;
        var prevActive = BuildTimeProvider.ActiveCourses;
        BuildTimeProvider.IsShowcaseMode = false;
        BuildTimeProvider.ActiveCourses = BuildTimeProvider.ParseActiveCourses("");
        try
        {
            using var ctx = CreateContext([], temp.Path);
            var cut = ctx.Render<CoursesPage>();

            var cards = cut.FindAll("article[data-course-card]");
            Assert.Equal(2, cards.Count);
            Assert.Equal("fixture-course-a", cards[0].GetAttribute("data-course-card"));
            Assert.Equal("fixture-course-z", cards[1].GetAttribute("data-course-card"));
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = prevShowcase;
            BuildTimeProvider.ActiveCourses = prevActive;
        }
    }

    [Fact]
    public void CoursesCatalog_CardLinksHavePerCourseAccessibleAriaLabel()
    {
        using var temp = new TempCoursesDir();
        temp.WriteFile("fixture-course-a.md", """
            ---
            title: "Synthetic Systems Design"
            code: "FIX 101"
            tags: [fixture-course-a]
            ---
            """);
        temp.WriteFile("fixture-course-b.md", """
            ---
            title: "Synthetic Algorithms"
            code: "FIX 102"
            tags: [fixture-course-b]
            ---
            """);

        using var ctx = CreateContext([], temp.Path);

        var previous = BuildTimeProvider.IsShowcaseMode;
        BuildTimeProvider.IsShowcaseMode = true;
        try
        {
            var cut = ctx.Render<CoursesPage>();

            var linkA = cut.Find("a[href='courses/fixture-course-a']");
            Assert.Equal("Course details for Synthetic Systems Design", linkA.GetAttribute("aria-label"));

            var linkB = cut.Find("a[href='courses/fixture-course-b']");
            Assert.Equal("Course details for Synthetic Algorithms", linkB.GetAttribute("aria-label"));
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = previous;
        }
    }

    [Fact]
    public void CoursesCatalogAndDetail_ComponentOnlyMetadataFallback_PrefersLectureOverLaboratory()
    {
        using var temp = new TempCoursesDir();
        temp.WriteFile("fixture-course-a-lab.md", """
            ---
            title: "Synthetic Systems Lab"
            code: "FIX 101"
            tags: [fixture-course-a]
            type: Laboratory
            credits: 1.0
            description: "Laboratory fallback description."
            ---
            """);
        temp.WriteFile("fixture-course-a-lec.md", """
            ---
            title: "Synthetic Systems Lecture"
            code: "FIX 101"
            tags: [fixture-course-a]
            type: Lecture
            credits: 3.0
            description: "Lecture fallback description."
            ---
            """);
        temp.WriteFile("fixture-course-b-lab.md", """
            ---
            title: "Synthetic Algorithms Lab"
            code: "FIX 102"
            tags: [fixture-course-b-lab]
            credits: 1.0
            description: "Lab-only course description."
            ---
            """);

        var previous = BuildTimeProvider.IsShowcaseMode;
        BuildTimeProvider.IsShowcaseMode = true;
        try
        {
            using var ctxCatalog = CreateContext([], temp.Path);
            var catalog = ctxCatalog.Render<CoursesPage>();

            var cards = catalog.FindAll("article[data-course-card]");
            Assert.Equal(2, cards.Count);

            var cardA = catalog.Find("article[data-course-card='fixture-course-a']");
            Assert.Equal("Synthetic Systems Lecture", cardA.QuerySelector("h2")!.TextContent.Trim());
            Assert.Contains("Lecture fallback description.", cardA.QuerySelector("[data-course-description]")!.TextContent);
            Assert.Contains("3 units", cardA.QuerySelector("[data-course-credits]")!.TextContent);

            var cardB = catalog.Find("article[data-course-card='fixture-course-b']");
            Assert.Equal("Synthetic Algorithms Lab", cardB.QuerySelector("h2")!.TextContent.Trim());
            Assert.Contains("Lab-only course description.", cardB.QuerySelector("[data-course-description]")!.TextContent);

            using var ctxDetailA = CreateContext([], temp.Path);
            var detailA = ctxDetailA.Render<CoursesPage>(p => p.Add(c => c.CourseKey, "fixture-course-a"));
            Assert.DoesNotContain("404 - Course not found", detailA.Markup);
            Assert.Equal("Synthetic Systems Lecture", detailA.Find("h1").TextContent.Trim());
            Assert.Contains("Lecture fallback description.", detailA.Find("[data-course-description]").TextContent);
            Assert.Equal("0 materials", detailA.Find("[data-course-materials-count]").TextContent.Trim());

            using var ctxDetailB = CreateContext([], temp.Path);
            var detailB = ctxDetailB.Render<CoursesPage>(p => p.Add(c => c.CourseKey, "fixture-course-b"));
            Assert.DoesNotContain("404 - Course not found", detailB.Markup);
            Assert.Equal("Synthetic Algorithms Lab", detailB.Find("h1").TextContent.Trim());
            Assert.Contains("Lab-only course description.", detailB.Find("[data-course-description]").TextContent);
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = previous;
        }
    }

    [Fact]
    public void CourseDetail_UppercaseFrontmatterTags_EmitsLowercaseComponentRouteHrefs()
    {
        using var temp = new TempCoursesDir();
        temp.WriteFile("cmsc-124.md", """
            ---
            title: "Design of Programming Languages"
            code: "CMSC 124"
            tags: [CMSC-124]
            ---
            """);

        var posts = new List<Post<CourseFrontMatter>>
        {
            MakePost("cmsc-124-lec1", "Lecture 1", "CMSC-124", "Lecture"),
            MakePost("cmsc-124-lab1", "Lab 1", "CMSC-124", "Laboratory"),
        };

        var previous = BuildTimeProvider.IsShowcaseMode;
        BuildTimeProvider.IsShowcaseMode = true;
        try
        {
            using var ctx = CreateContext(posts, temp.Path);
            var cut = ctx.Render<CoursesPage>(p => p.Add(c => c.CourseKey, "cmsc-124"));

            var hrefs = cut.FindAll("a[href^='materials/']")
                .Select(a => a.GetAttribute("href"))
                .ToList();

            Assert.Contains("materials/cmsc-124", hrefs);
            Assert.Contains("materials/cmsc-124-lec", hrefs);
            Assert.Contains("materials/cmsc-124-lab", hrefs);
            Assert.All(hrefs, href => Assert.Equal(href!.ToLowerInvariant(), href));
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = previous;
        }
    }

    [Fact]
    public void MenuJson_HasCoursesTabRightBeforeMaterials()
    {
        var menuPath = Path.Combine(RepoPaths.Root, "menu.json");
        var service = new MenuConfigService(menuPath);

        Assert.True(service.Items.Count >= 8, "Expected 8 menu items including Courses");
        Assert.Equal(["Home", "Showcase", "Courses"], service.Items.Take(3).Select(i => i.Name).ToList());
        Assert.Equal("Courses", service.Items[2].Name);
        Assert.Equal("courses", service.Items[2].Link);
        Assert.Equal("_self", service.Items[2].Target);
        Assert.Equal("FAQs", service.Items[3].Name);
        Assert.Equal("Materials", service.Items[4].Name);
    }

    private static BunitContext CreateContext(List<Post<CourseFrontMatter>> posts, string coursesDir)
    {
        var ctx = new BunitContext();
        ctx.JSInterop.Setup<string?>("Blazor._internal.PageTitle.getAndRemoveExistingTitle").SetResult(null);

        var contentService = CreateContentService(posts);
        ctx.Services.AddSingleton(contentService);
        ctx.Services.AddSingleton(new CourseContentProvider(contentService));
        ctx.Services.AddSingleton(new CourseMetadataProvider(coursesDir));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ctx.Services.AddSingleton(new PdfGenerationManifest());
        return ctx;
    }

    private static Post<CourseFrontMatter> MakePost(string url, string title, string tag, string? type) =>
        new()
        {
            Url = url,
            HtmlContent = "<p>Fixture content</p>",
            FrontMatter = new CourseFrontMatter
            {
                Title = title,
                Published = new DateTime(2026, 3, 1),
                Tags = [tag],
                Type = type,
            },
        };

    private static BlazorStaticContentService<CourseFrontMatter> CreateContentService(List<Post<CourseFrontMatter>> posts)
    {
        var service = (BlazorStaticContentService<CourseFrontMatter>)
            RuntimeHelpers.GetUninitializedObject(typeof(BlazorStaticContentService<CourseFrontMatter>));

        typeof(BlazorStaticContentService<CourseFrontMatter>)
            .GetField("<Posts>k__BackingField", BindingFlags.Instance | BindingFlags.NonPublic)!
            .SetValue(service, posts);

        var options = new BlazorStaticContentOptions<CourseFrontMatter>
        {
            PageUrl = WebsiteKeys.Materials.UrlPrefix,
        };
        options.Tags.TagsPageUrl = WebsiteKeys.Materials.TagPageUrl;

        var optionsField = typeof(BlazorStaticContentService<CourseFrontMatter>)
            .GetFields(BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public)
            .First(field => field.FieldType == typeof(BlazorStaticContentOptions<CourseFrontMatter>));
        optionsField.SetValue(service, options);

        return service;
    }

    private sealed class TempCoursesDir : IDisposable
    {
        public string Path { get; }

        public TempCoursesDir()
        {
            Path = System.IO.Path.Combine(System.IO.Path.GetTempPath(), $"courses-page-test-{Guid.NewGuid():N}");
            Directory.CreateDirectory(Path);
        }

        public void WriteFile(string name, string content) =>
            File.WriteAllText(System.IO.Path.Combine(Path, name), content);

        public void Dispose()
        {
            if (Directory.Exists(Path))
            {
                Directory.Delete(Path, recursive: true);
            }
        }
    }
}
