using System.Reflection;
using System.Runtime.CompilerServices;
using AngleSharp.Dom;
using BlazorStatic.Services;
using BlazorStaticMinimalBlog.Components.Pages;
using Bunit;
using Microsoft.Extensions.DependencyInjection;

namespace Ren.Courses.Tests;

public class ProjectsPageTests
{
    // ----------------------------------------------------------------
    // 1. No projects renders the empty state
    // ----------------------------------------------------------------
    [Fact]
    public void Render_NoProjects_ShowsEmptyState()
    {
        using var ctx = new BunitContext();
        ctx.Services.AddSingleton(CreateServiceWithPosts([]));

        var cut = ctx.Render<Projects>();

        Assert.Contains("No projects available.", cut.Markup);
        Assert.Null(cut.FindAll("[data-showcase-root]").FirstOrDefault());
    }

    // ----------------------------------------------------------------
    // 2. Unified multi-School-Year view orders newest School Year first
    // ----------------------------------------------------------------
    [Fact]
    public void Render_MultipleSchoolYears_GroupsDescendingWithFilterChipsAndCounts()
    {
        using var ctx = new BunitContext();
        ctx.Services.AddSingleton(CreateServiceWithPosts(CreateSyntheticMultiYearPosts()));

        var cut = ctx.Render<Projects>();

        Assert.DoesNotContain("No projects available.", cut.Markup);

        // School Year sections ordered descending: 2026-2027 then 2025-2026
        var sections = cut.FindAll("details[data-showcase-year-section]");
        Assert.Equal(2, sections.Count);
        Assert.Equal("2026-2027", sections[0].GetAttribute("data-showcase-year-section"));
        Assert.Equal("2025-2026", sections[1].GetAttribute("data-showcase-year-section"));
        Assert.All(sections, s => Assert.True(s.HasAttribute("open")));

        // Proper singular vs plural counts
        Assert.Equal("3 projects", cut.Find("[data-showcase-count]").TextContent.Trim());
        Assert.Equal("2 projects", sections[0].QuerySelector("[data-showcase-section-count]")!.TextContent.Trim());
        Assert.Equal("1 project", sections[1].QuerySelector("[data-showcase-section-count]")!.TextContent.Trim());

        // Live region attribute on count
        Assert.Equal("polite", cut.Find("[data-showcase-count]").GetAttribute("aria-live"));

        // Two-axis filter chips exist (All Years + 2 years; All Courses + 2 courses)
        var yearChips = cut.FindAll("[data-showcase-year]");
        Assert.Equal(3, yearChips.Count);
        Assert.Equal("all", yearChips[0].GetAttribute("data-showcase-year"));
        Assert.Equal("2026-2027", yearChips[1].GetAttribute("data-showcase-year"));
        Assert.Equal("2025-2026", yearChips[2].GetAttribute("data-showcase-year"));

        var courseChips = cut.FindAll("[data-showcase-course]");
        Assert.Equal(3, courseChips.Count);
        Assert.Equal("all", courseChips[0].GetAttribute("data-showcase-course"));
        Assert.Equal("fixture-course-a", courseChips[1].GetAttribute("data-showcase-course"));
        Assert.Equal("fixture-course-b", courseChips[2].GetAttribute("data-showcase-course"));

        // Utility controls and showcase-filter.js script tag
        Assert.NotNull(cut.Find("[data-showcase-reset]"));
        Assert.NotNull(cut.Find("[data-showcase-toggle-all]"));
        Assert.Contains("js/showcase-filter.js", cut.Markup);
    }

    // ----------------------------------------------------------------
    // 3. /projects/{TagName} deep link preserves route via data-initial-course
    // ----------------------------------------------------------------
    [Fact]
    public void Render_WithTagName_SetsInitialCourseAttributeAndKeepsAllProjects()
    {
        using var ctx = new BunitContext();
        ctx.Services.AddSingleton(CreateServiceWithPosts(CreateSyntheticMultiYearPosts()));

        var cut = ctx.Render<Projects>(parameters => parameters
            .Add(p => p.TagName, "fixture-course-a"));

        var root = cut.Find("[data-showcase-root]");
        Assert.Equal("fixture-course-a", root.GetAttribute("data-initial-course"));
        // All projects remain in DOM so visitor can toggle/reset courses client-side
        Assert.Equal(3, cut.FindAll("[data-showcase-project]").Count);
    }

    // ----------------------------------------------------------------
    // 4. Mobile-first ergonomics & accessibility invariants
    // ----------------------------------------------------------------
    [Fact]
    public void Render_ProjectCards_EnforceAccessibilityAndMobileErgonomics()
    {
        using var ctx = new BunitContext();
        ctx.Services.AddSingleton(CreateServiceWithPosts(CreateSyntheticMultiYearPosts()));

        var cut = ctx.Render<Projects>();

        // Zero interactive <a> elements nested inside <summary>
        Assert.Empty(cut.FindAll("summary a"));

        // No hidden mobile action labels, no justified abstracts, no 10px year labels
        Assert.DoesNotContain("hidden sm:inline", cut.Markup);
        Assert.DoesNotContain("text-justify", cut.Markup);
        Assert.DoesNotContain("text-[10px]", cut.Markup);

        // External Documentation and Repository links have visible labels and rel="noopener noreferrer"
        var actionLinks = cut.FindAll("article[data-showcase-project] a[target='_blank']");
        Assert.NotEmpty(actionLinks);
        Assert.All(actionLinks, link =>
        {
            Assert.Equal("noopener noreferrer", link.GetAttribute("rel"));
            Assert.Contains("min-h-[44px]", link.GetAttribute("class") ?? string.Empty);
        });
        Assert.Contains("Documentation", cut.Markup);
        Assert.Contains("Repository", cut.Markup);

        // Decorative SVGs are hidden from screen readers
        var svgs = cut.FindAll("[data-showcase-root] svg");
        Assert.NotEmpty(svgs);
        Assert.All(svgs, svg => Assert.Equal("true", svg.GetAttribute("aria-hidden")));
    }

    // ----------------------------------------------------------------
    // Helpers
    // ----------------------------------------------------------------

    private static List<Post<ProjectFrontMatter>> CreateSyntheticMultiYearPosts() =>
    [
        new Post<ProjectFrontMatter>
        {
            FrontMatter = new ProjectFrontMatter
            {
                Title = "Fixture Project Alpha",
                Authors = ["Fixture Student One", "Fixture Student Two"],
                Abstract = "Synthetic abstract for Alpha in 2026.",
                Docs = "https://example.com/alpha/docs",
                Repository = "https://example.com/alpha/repo",
                SchoolYear = 2026,
                Tags = ["fixture-course-a"],
            },
            Url = "fixture-project-alpha",
            HtmlContent = "<p>alpha</p>",
        },
        new Post<ProjectFrontMatter>
        {
            FrontMatter = new ProjectFrontMatter
            {
                Title = "Fixture Project Beta",
                Authors = ["Fixture Student Three"],
                Abstract = "Synthetic abstract for Beta in 2026.",
                Repository = "https://example.com/beta/repo",
                SchoolYear = 2026,
                Tags = ["fixture-course-b"],
            },
            Url = "fixture-project-beta",
            HtmlContent = "<p>beta</p>",
        },
        new Post<ProjectFrontMatter>
        {
            FrontMatter = new ProjectFrontMatter
            {
                Title = "Fixture Project Gamma",
                Authors = ["Fixture Student Four"],
                Abstract = "Synthetic abstract for Gamma in 2025.",
                Docs = "https://example.com/gamma/docs",
                Repository = "https://example.com/gamma/repo",
                SchoolYear = 2025,
                Tags = ["fixture-course-a"],
            },
            Url = "fixture-project-gamma",
            HtmlContent = "<p>gamma</p>",
        },
    ];

    private static BlazorStaticContentService<ProjectFrontMatter> CreateServiceWithPosts(
        List<Post<ProjectFrontMatter>> posts)
    {
        var service = (BlazorStaticContentService<ProjectFrontMatter>)
            RuntimeHelpers.GetUninitializedObject(
                typeof(BlazorStaticContentService<ProjectFrontMatter>));

        var postsField = typeof(BlazorStaticContentService<ProjectFrontMatter>)
            .GetField("<Posts>k__BackingField",
                BindingFlags.Instance | BindingFlags.NonPublic);

        postsField!.SetValue(service, posts);

        return service;
    }
}

[Collection("BuildTimeProvider")]
public class ProjectFrontMatterDefaultsTests
{
    [Fact]
    public void ParseFrontMatter_OmittedPublishedAndSchoolYear_AreDeterministicUnderFrozenBuildTime()
    {
        const string yaml = """
            ---
            title: "Fixture Project Without Dates"
            tags: [fixture-course-a]
            ---
            """;

        var post = new EphemeralPost<ProjectFrontMatter>(yaml);

        Assert.Equal(default(DateTime), post.FrontMatter.Published);
        Assert.Equal(BuildTimeProvider.LocalNow.Year, post.FrontMatter.SchoolYear);
        Assert.Equal("2026-2027", post.FrontMatter.GetSchoolYear());
    }

    [Fact]
    public void Render_OmittedSchoolYear_GroupsWithFrozenBuildYear()
    {
        const string yaml = """
            ---
            title: "Fixture Project Default Year"
            tags: [fixture-course-a]
            ---
            """;
        var omittedYearFm = new EphemeralPost<ProjectFrontMatter>(yaml).FrontMatter;

        var posts = new List<Post<ProjectFrontMatter>>
        {
            new()
            {
                FrontMatter = new ProjectFrontMatter
                {
                    Title = "Fixture Project Explicit 2026",
                    SchoolYear = 2026,
                    Tags = ["fixture-course-a"],
                },
                Url = "fixture-explicit-2026",
                HtmlContent = "<p>explicit</p>",
            },
            new()
            {
                FrontMatter = omittedYearFm,
                Url = "fixture-default-year",
                HtmlContent = "<p>default</p>",
            },
        };

        var service = (BlazorStaticContentService<ProjectFrontMatter>)
            RuntimeHelpers.GetUninitializedObject(
                typeof(BlazorStaticContentService<ProjectFrontMatter>));
        typeof(BlazorStaticContentService<ProjectFrontMatter>)
            .GetField("<Posts>k__BackingField", BindingFlags.Instance | BindingFlags.NonPublic)!
            .SetValue(service, posts);

        using var ctx = new BunitContext();
        ctx.Services.AddSingleton(service);

        var cut = ctx.Render<Projects>();

        var sections = cut.FindAll("details[data-showcase-year-section]");
        var section = Assert.Single(sections);
        Assert.Equal("2026-2027", section.GetAttribute("data-showcase-year-section"));
        Assert.Equal("2 projects", section.QuerySelector("[data-showcase-section-count]")!.TextContent.Trim());
    }
}
