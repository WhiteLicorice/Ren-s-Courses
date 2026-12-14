using System.Reflection;
using System.Runtime.CompilerServices;
using BlazorStatic;
using BlazorStatic.Services;
using BlazorStaticMinimalBlog.Components.Pages;
using Bunit;
using Microsoft.Extensions.DependencyInjection;

namespace Ren.Courses.Tests;

[Collection("BuildTimeProvider")]
public class BlogPageTests
{
    [Fact]
    public void Home_UsesParsedPostsEvenWhenProviderCapturedAnEmptyService()
    {
        using var ctx = new BunitContext();
        var post = new Post<CourseFrontMatter>
        {
            Url = "interactive-demo",
            HtmlContent = "<p>Demo</p>",
            FrontMatter = new CourseFrontMatter
            {
                Title = "Interactive demo",
                Published = new DateTime(2026, 3, 1),
                Tags = ["demo"]
            }
        };
        var parsedPosts = CreateServiceWithPosts([post]);
        var providerWithEmptySnapshot = new CourseContentProvider(CreateServiceWithPosts([]));

        ctx.Services.AddSingleton(parsedPosts);
        ctx.Services.AddSingleton(providerWithEmptySnapshot);
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var previousShowcaseMode = BuildTimeProvider.IsShowcaseMode;
        try
        {
            BuildTimeProvider.IsShowcaseMode = true;
            var cut = ctx.Render<Blog>();

            Assert.Contains("Interactive demo", cut.Markup);
            Assert.Single(cut.FindAll("article[data-course-tags]"));
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = previousShowcaseMode;
        }
    }

    [Fact]
    public void Home_NoVisiblePosts_ShowsNoMaterialsText()
    {
        using var ctx = new BunitContext();
        ctx.Services.AddSingleton(CreateServiceWithPosts([]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>();

        Assert.Contains("No materials available.", cut.Markup);
    }

    [Fact]
    public void Home_CourseFilterChips_ExcludeInactiveCourses()
    {
        using var ctx = new BunitContext();
        var posts = CreateServiceWithPosts([
            new Post<CourseFrontMatter>
            {
                Url = "active-post",
                HtmlContent = "<p>Active</p>",
                FrontMatter = new CourseFrontMatter
                {
                    Title = "Active post",
                    Published = new DateTime(2026, 3, 1),
                    Tags = ["fixture-course-a"],
                },
            },
            new Post<CourseFrontMatter>
            {
                Url = "inactive-post",
                HtmlContent = "<p>Inactive</p>",
                FrontMatter = new CourseFrontMatter
                {
                    Title = "Inactive post",
                    Published = new DateTime(2026, 3, 1),
                    Tags = ["fixture-course-c"],
                },
            },
        ]);
        ctx.Services.AddSingleton(posts);
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>();

        var chips = cut.FindAll("button[data-tag]")
            .Select(b => b.GetAttribute("data-tag"))
            .ToList();
        Assert.Contains("fixture-course-a", chips);
        Assert.DoesNotContain("fixture-course-c", chips);
    }

    [Fact]
    public void Article_WithSubmissions_RendersCompactSubmissionMenuBesideDownload()
    {
        using var ctx = new BunitContext();
        var post = new Post<CourseFrontMatter>
        {
            Url = "test-material",
            HtmlContent = "<p>Body</p>",
            FrontMatter = new CourseFrontMatter
            {
                Title = "Test Material",
                Published = new DateTime(2026, 3, 1),
                DownloadLink = "https://example.com/material.pdf",
                Submissions =
                [
                    new() { Name = "Source code", Link = "https://forms.gle/source" },
                    new() { Name = "Individual reflection", Link = "https://forms.gle/reflection" }
                ]
            }
        };

        ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>(parameters => parameters
            .Add(p => p.FileName, "test-material"));

        var actions = cut.Find("[data-material-actions]");
        var download = actions.QuerySelector("a[data-download-action]");
        Assert.NotNull(download);
        Assert.Equal("https://example.com/material.pdf", download.GetAttribute("href"));

        var menu = actions.QuerySelector("[data-submission-menu]");
        Assert.NotNull(menu);
        var trigger = menu.QuerySelector("button[data-submission-trigger]");
        Assert.NotNull(trigger);
        Assert.Equal("Submit", trigger.TextContent.Trim());
        Assert.Equal("false", trigger.GetAttribute("aria-expanded"));
        Assert.Equal("submission-menu-panel", trigger.GetAttribute("aria-controls"));
        Assert.NotNull(trigger.QuerySelector("svg[data-submit-icon]"));
        Assert.NotNull(menu.QuerySelector("#submission-menu-panel"));

        var links = menu.QuerySelectorAll("a");
        Assert.Equal(2, links.Length);
        Assert.Equal("Source code", links[0].TextContent.Trim());
        Assert.Equal("https://forms.gle/source", links[0].GetAttribute("href"));
        Assert.Equal("_blank", links[0].GetAttribute("target"));
        Assert.Equal("noopener noreferrer", links[0].GetAttribute("rel"));
        Assert.Equal("Individual reflection", links[1].TextContent.Trim());
    }

    [Fact]
    public void Article_WithDownloadLink_UsesTheExternalLinkEvenWhenAPdfExists()
    {
        using var ctx = new BunitContext();
        var post = new Post<CourseFrontMatter>
        {
            Url = "test-material",
            HtmlContent = "<p>Body</p>",
            FrontMatter = new CourseFrontMatter
            {
                Title = "Bundled Material",
                Published = new DateTime(2026, 3, 1),
                DownloadLink = "https://drive.example/folder"
            }
        };

        var manifest = new PdfGenerationManifest();
        manifest.SetResult("test-material", new PdfGenerationResult
        {
            Status = PdfGenerationStatus.Generated,
            RelativeUrl = "pdfs/test-material.abc123456789.pdf"
        });

        ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx, manifest);

        var cut = ctx.Render<Blog>(parameters => parameters
            .Add(p => p.FileName, "test-material"));

        var download = cut.Find("a[data-download-action]");
        Assert.Equal("https://drive.example/folder", download.GetAttribute("href"));
        Assert.Equal("external", download.GetAttribute("data-download-source"));
        Assert.False(download.HasAttribute("download"));
    }

    [Fact]
    public void Article_WithoutDownloadLink_UsesTheGeneratedPdf()
    {
        using var ctx = new BunitContext();
        var post = new Post<CourseFrontMatter>
        {
            Url = "test-material",
            HtmlContent = "<p>Body</p>",
            FrontMatter = new CourseFrontMatter
            {
                Title = "Native Material",
                Published = new DateTime(2026, 3, 1)
            }
        };

        var manifest = new PdfGenerationManifest();
        manifest.SetResult("test-material", new PdfGenerationResult
        {
            Status = PdfGenerationStatus.Generated,
            RelativeUrl = "pdfs/test-material.abc123456789.pdf"
        });

        ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx, manifest);

        var cut = ctx.Render<Blog>(parameters => parameters
            .Add(p => p.FileName, "test-material"));

        var download = cut.Find("a[data-download-action]");
        Assert.Equal("pdfs/test-material.abc123456789.pdf", download.GetAttribute("href"));
        Assert.Equal("generated", download.GetAttribute("data-download-source"));
        Assert.Equal("test-material.pdf", download.GetAttribute("download"));
    }

    [Fact]
    public void Article_WithoutSubmissions_DoesNotRenderSubmissionMenu()
    {
        using var ctx = new BunitContext();
        var post = new Post<CourseFrontMatter>
        {
            Url = "reading",
            HtmlContent = "<p>Body</p>",
            FrontMatter = new CourseFrontMatter
            {
                Title = "Reading",
                Published = new DateTime(2026, 3, 1)
            }
        };

        ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>(parameters => parameters
            .Add(p => p.FileName, "reading"));

        Assert.Empty(cut.FindAll("[data-submission-menu]"));
    }

    [Fact]
    public void Article_WithDiagram_RendersStepWidgetAndSourceFallback()
    {
        using var ctx = new BunitContext();
        var diagram = DiagramFixtures.MixedAspectSteps("k");
        var post = DiagramFixtures.BuildPost(
            "sorting",
            "<p>Before</p>\n<!-- diagram: k -->\n<p>After</p>",
            diagram);

        ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>(parameters => parameters
            .Add(p => p.FileName, "sorting"));

        var widget = cut.Find("section[data-interactive-diagram]");
        Assert.Equal(diagram.Title, widget.QuerySelector("h2")!.TextContent.Trim());
        Assert.Contains(diagram.Description, widget.TextContent);
        Assert.Equal(diagram.Steps.Count, widget.QuerySelectorAll("[data-diagram-step]").Length);
        Assert.Contains("flowchart LR", widget.QuerySelector("[data-diagram-source]")!.TextContent);
        Assert.Equal(2, widget.QuerySelectorAll("button").Length);

        // Placement assertion: widget sits between "Before" and "After" in markup
        var markup = cut.Markup;
        var beforeIdx = markup.IndexOf("Before", StringComparison.Ordinal);
        var widgetIdx = markup.IndexOf("data-interactive-diagram", StringComparison.Ordinal);
        var afterIdx = markup.IndexOf("After", StringComparison.Ordinal);
        Assert.True(beforeIdx < widgetIdx, "Widget should appear after 'Before' text");
        Assert.True(widgetIdx < afterIdx, "Widget should appear before 'After' text");
    }

    [Fact]
    public void Article_DiagramWithNarrowDirection_EmitsDirectionMetadata()
    {
        using var ctx = new BunitContext();
        var diagram = DiagramFixtures.WideTokenStream("tokens");
        var post = DiagramFixtures.BuildPost(
            "tokens",
            DiagramFixtures.MarkersFor(diagram),
            diagram);

        ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>(parameters => parameters
            .Add(p => p.FileName, "tokens"));

        var widget = cut.Find("section[data-interactive-diagram]");
        Assert.Equal("TB", widget.GetAttribute("data-diagram-narrow-direction"));
    }

    [Fact]
    public void Article_DiagramWithoutNarrowDirection_OmitsDirectionMetadata()
    {
        using var ctx = new BunitContext();
        var diagram = DiagramFixtures.WideFlowchartWithoutReflow("phases");
        var post = DiagramFixtures.BuildPost(
            "phases",
            DiagramFixtures.MarkersFor(diagram),
            diagram);

        ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>(parameters => parameters
            .Add(p => p.FileName, "phases"));

        var widget = cut.Find("section[data-interactive-diagram]");
        Assert.False(widget.HasAttribute("data-diagram-narrow-direction"));
    }

    [Theory]
    [InlineData("LR")]
    [InlineData("tb")]
    [InlineData("diagonal")]
    public void Article_DiagramWithUnsupportedNarrowDirection_OmitsDirectionMetadata(string direction)
    {
        using var ctx = new BunitContext();
        var diagram = DiagramFixtures.WideTokenStream("tokens");
        diagram.NarrowDirection = direction;
        var post = DiagramFixtures.BuildPost(
            "tokens",
            DiagramFixtures.MarkersFor(diagram),
            diagram);

        ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>(parameters => parameters
            .Add(p => p.FileName, "tokens"));

        var widget = cut.Find("section[data-interactive-diagram]");
        Assert.False(widget.HasAttribute("data-diagram-narrow-direction"));
    }

    [Fact]
    public void Article_DiagramSteps_EmitUniqueViewportAndInstructionIds()
    {
        using var ctx = new BunitContext();
        var first = DiagramFixtures.WideTokenStream("tokens");
        var second = DiagramFixtures.AlreadyVerticalFlowchart("commit");
        var post = DiagramFixtures.BuildPost(
            "two-widgets",
            DiagramFixtures.MarkersFor(first, second),
            first,
            second);

        ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>(parameters => parameters
            .Add(p => p.FileName, "two-widgets"));

        var viewports = cut.FindAll("[data-diagram-viewport]");
        var hints = cut.FindAll("[data-diagram-scroll-hint]");
        Assert.Equal(first.Steps.Count + second.Steps.Count, viewports.Count);
        Assert.Equal(viewports.Count, hints.Count);

        var viewportIds = viewports.Select(viewport => viewport.Id).ToList();
        var hintIds = hints.Select(hint => hint.Id).ToList();
        Assert.All(viewportIds, id => Assert.False(string.IsNullOrWhiteSpace(id)));
        Assert.All(hintIds, id => Assert.False(string.IsNullOrWhiteSpace(id)));
        Assert.Equal(viewportIds.Count, viewportIds.Distinct(StringComparer.Ordinal).Count());
        Assert.Equal(hintIds.Count, hintIds.Distinct(StringComparer.Ordinal).Count());

        // Every viewport points at its own instruction, and every instruction starts hidden.
        for (var index = 0; index < viewports.Count; index++)
        {
            Assert.Equal(hintIds[index], viewports[index].GetAttribute("aria-describedby"));
            Assert.True(hints[index].HasAttribute("hidden"));
        }

        // The stage that receives the SVG lives inside the scrollable viewport.
        Assert.All(viewports, viewport => Assert.NotNull(viewport.QuerySelector("[data-diagram-canvas]")));
    }

    [Fact]
    public void DiagramWidgetContract_MatchesTheJavaScriptFixtureBuilder()
    {
        // tests/fixtures/diagram-fixtures.js hand-mirrors this component for the
        // Jest and Playwright suites. If the two drift, those suites keep passing
        // while the real page breaks, so every hook the component emits must
        // appear in the fixture builder.
        using var ctx = new BunitContext();
        var diagram = DiagramFixtures.WideTokenStream("k");
        var post = DiagramFixtures.BuildPost("contract", DiagramFixtures.MarkersFor(diagram), diagram);

        ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>(parameters => parameters.Add(p => p.FileName, "contract"));
        var widget = cut.Find("section[data-interactive-diagram]");

        var emitted = new SortedSet<string>(StringComparer.Ordinal);
        var pending = new Queue<AngleSharp.Dom.IElement>();
        pending.Enqueue(widget);
        while (pending.Count > 0)
        {
            var element = pending.Dequeue();
            foreach (var attribute in element.Attributes)
            {
                if (attribute.Name.StartsWith("data-", StringComparison.Ordinal))
                    emitted.Add(attribute.Name);
            }
            foreach (var child in element.Children) pending.Enqueue(child);
        }

        var fixturePath = Path.Combine(RepoPaths.Root, "tests", "fixtures", "diagram-fixtures.js");
        Assert.True(File.Exists(fixturePath), $"Fixture builder not found at {fixturePath}");
        var fixtureSource = File.ReadAllText(fixturePath);

        // Whole-token match. A substring match would accept a renamed attribute,
        // because "data-diagram-scroll-hint" sits inside "data-diagram-scroll-hintX".
        static bool Emits(string source, string name) => System.Text.RegularExpressions.Regex.IsMatch(
            source, $@"(?<![\w-]){System.Text.RegularExpressions.Regex.Escape(name)}(?![\w-])");

        var missing = emitted.Where(name => !Emits(fixtureSource, name)).ToList();
        Assert.True(missing.Count == 0,
            $"diagram-fixtures.js does not emit: {string.Join(", ", missing)}");
        Assert.Contains("data-diagram-narrow-direction", emitted);
        Assert.Contains("data-diagram-viewport", emitted);
        Assert.Contains("data-diagram-scroll-hint", emitted);
    }

    [Fact]
    public void TocHarnessContract_MatchesTheArticleLayout()
    {
        // tests/fixtures/toc-fixtures.js hand-mirrors the article layout for the
        // Playwright TOC suite. toc.js reads these hooks, and the sidebar follow
        // scrolls the parent of #toc-content. If the two drift, that suite keeps
        // passing while the real page breaks.
        using var ctx = new BunitContext();
        var diagram = DiagramFixtures.WideTokenStream("k");
        var post = DiagramFixtures.BuildPost("toc-contract", DiagramFixtures.MarkersFor(diagram), diagram);

        ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>(parameters => parameters.Add(p => p.FileName, "toc-contract"));

        var fixturePath = Path.Combine(RepoPaths.Root, "tests", "fixtures", "toc-fixtures.js");
        Assert.True(File.Exists(fixturePath), $"Fixture builder not found at {fixturePath}");
        var fixtureSource = File.ReadAllText(fixturePath);

        var desktopToc = cut.Find("#toc-content");
        string[] hooks =
        [
            desktopToc.OuterHtml,
            cut.Find("#mobile-toc-content").OuterHtml,
            $"class=\"{desktopToc.ParentElement!.ClassName}\"",
            $"class=\"{cut.Find("article").ClassName}\"",
            $"class=\"{cut.Find("article h1").ClassName}\"",
            $"class=\"{cut.Find(".prose").ClassName}\""
        ];
        var missing = hooks.Where(hook => !fixtureSource.Contains(hook, StringComparison.Ordinal)).ToList();
        Assert.True(missing.Count == 0, $"toc-fixtures.js does not mirror: {string.Join(" | ", missing)}");
    }

    [Fact]
    public void ArticleLayout_UsesLeftTocSymmetricalGridAndCenteredHeader()
    {
        using var ctx = new BunitContext();
        var post = new Post<CourseFrontMatter>
        {
            Url = "left-toc-layout",
            HtmlContent = "<h2>Section One</h2><p>Body</p>",
            FrontMatter = new CourseFrontMatter
            {
                Title = "Relational Algebra",
                Subtitle = "Core operators",
                Published = new DateTime(2026, 3, 1),
                Submissions =
                [
                    new() { Name = "Exercise", Link = "https://forms.gle/ex" }
                ]
            }
        };

        ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>(parameters => parameters.Add(p => p.FileName, "left-toc-layout"));

        var grid = cut.Find("div.grid");
        Assert.Contains("xl:grid-cols-[minmax(240px,1fr)_minmax(0,78ch)_minmax(240px,1fr)]", grid.ClassName);

        var columns = grid.Children;
        Assert.Equal(3, columns.Length);
        Assert.Equal("ASIDE", columns[0].TagName);
        Assert.Equal("ARTICLE", columns[1].TagName);
        Assert.Equal("DIV", columns[2].TagName);
        Assert.Equal("true", columns[2].GetAttribute("aria-hidden"));
        Assert.Contains("hidden", columns[2].ClassName);
        Assert.Contains("xl:block", columns[2].ClassName);

        var article = columns[1];
        Assert.Contains("max-w-[78ch]", article.ClassName);

        var header = article.QuerySelector("header");
        Assert.NotNull(header);
        Assert.Contains("text-center", header.ClassName);
        Assert.DoesNotContain("text-left", header.ClassName);

        var panel = cut.Find("#submission-menu-panel");
        Assert.Contains("left-1/2", panel.ClassName);
        Assert.Contains("-translate-x-1/2", panel.ClassName);

        var desktopToc = columns[0].QuerySelector("#toc-content");
        Assert.NotNull(desktopToc);
        var tocParent = desktopToc.ParentElement;
        Assert.NotNull(tocParent);
        Assert.Contains("sticky", tocParent.ClassName);
        Assert.Contains("overflow-y-auto", tocParent.ClassName);
        Assert.Contains("Table of Contents", tocParent.TextContent);
        Assert.DoesNotContain("Relational Algebra", tocParent.TextContent);
        Assert.DoesNotContain("Links", tocParent.TextContent);
        Assert.Null(tocParent.QuerySelector("a[href='']"));
    }

    [Fact]
    public void Article_WithoutDiagrams_DoesNotRenderDiagramWidget()
    {
        using var ctx = new BunitContext();
        var post = new Post<CourseFrontMatter>
        {
            Url = "reading",
            HtmlContent = "<p>Body</p>",
            FrontMatter = new CourseFrontMatter
            {
                Title = "Reading",
                Published = new DateTime(2026, 3, 1)
            }
        };

        ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>(parameters => parameters
            .Add(p => p.FileName, "reading"));

        Assert.Empty(cut.FindAll("section[data-interactive-diagram]"));
    }

    [Fact]
    public void Article_DiagramDeclaredNoMarker_DoesNotRenderWidget()
    {
        using var ctx = new BunitContext();
        var post = DiagramFixtures.BuildPost(
            "strict-mode",
            "<p>Body with no marker</p>",
            DiagramFixtures.SingleStepDiagram("unreferenced"));

        ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>(parameters => parameters
            .Add(p => p.FileName, "strict-mode"));

        Assert.Empty(cut.FindAll("section[data-interactive-diagram]"));
    }

    [Fact]
    public void Article_MarkerWithUnknownKey_NoExceptionNoWidget()
    {
        using var ctx = new BunitContext();
        var post = new Post<CourseFrontMatter>
        {
            Url = "unknown-key",
            HtmlContent = "<p>Body</p>\n<!-- diagram: nonexistent -->\n<p>More</p>",
            FrontMatter = new CourseFrontMatter
            {
                Title = "Unknown Key",
                Published = new DateTime(2026, 3, 1)
            }
        };

        ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>(parameters => parameters
            .Add(p => p.FileName, "unknown-key"));

        Assert.Empty(cut.FindAll("section[data-interactive-diagram]"));
    }

    [Fact]
    public void Article_SameKeyTwice_RendersTwoWidgetsWithDistinctIds()
    {
        using var ctx = new BunitContext();
        var post = DiagramFixtures.BuildPost(
            "twice",
            "<!-- diagram: k -->\nmid\n<!-- diagram: k -->",
            DiagramFixtures.SingleStepDiagram("k"));

        ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>(parameters => parameters
            .Add(p => p.FileName, "twice"));

        var widgets = cut.FindAll("section[data-interactive-diagram]");
        Assert.Equal(2, widgets.Count);
        Assert.Contains("learning-diagram-0-title", widgets[0].InnerHtml);
        Assert.Contains("learning-diagram-1-title", widgets[1].InnerHtml);
    }

    [Fact]
    public void Article_TwoDistinctDiagrams_RendersSequentialDistinctIds()
    {
        using var ctx = new BunitContext();
        var post = DiagramFixtures.BuildPost(
            "two-diagrams",
            "<!-- diagram: a -->\n<!-- diagram: b -->",
            DiagramFixtures.SingleStepDiagram("a"),
            DiagramFixtures.AlreadyVerticalFlowchart("b"));

        ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>(parameters => parameters
            .Add(p => p.FileName, "two-diagrams"));

        var widgets = cut.FindAll("section[data-interactive-diagram]");
        Assert.Equal(2, widgets.Count);
        Assert.Contains("learning-diagram-0-title", widgets[0].InnerHtml);
        Assert.Contains("learning-diagram-1-title", widgets[1].InnerHtml);
    }

    [Fact]
    public void Article_RendersWithoutIssuingAnyJavaScriptInterop()
    {
        // The static output ships no Blazor runtime (App.razor loads plain <script src>
        // tags only, and no @rendermode is applied), so JS init belongs to site.js on
        // DOMContentLoaded. Any interop call from a page component is dead code, and bUnit's
        // strict JSInterop mode is what proves none is issued.
        using var ctx = new BunitContext();
        var post = new Post<CourseFrontMatter>
        {
            Url = "no-interop",
            HtmlContent = "<h2 id=\"one\">One</h2>",
            FrontMatter = new CourseFrontMatter
            {
                Title = "No Interop",
                Published = new DateTime(2026, 3, 1)
            }
        };

        ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ctx.Services.AddSingleton(new PdfGenerationManifest());

        var cut = ctx.Render<Blog>(parameters => parameters
            .Add(p => p.FileName, "no-interop"));

        Assert.Contains("No Interop", cut.Markup);
    }

    [Fact]
    public void Home_RendersMoodleSectionsAndActivityRowsConsumingCourseFrontMatter()
    {
        using var ctx = new BunitContext();
        var lecture = new Post<CourseFrontMatter>
        {
            Url = "fixture-a-lec1",
            HtmlContent = "<p>Lecture body</p>",
            FrontMatter = new CourseFrontMatter
            {
                Title = "Fixture Lecture One",
                Subtitle = "syntax-basics",
                Lead = "Readable introduction to synthetic course syntax.",
                Published = new DateTime(2026, 3, 1),
                Tags = ["fixture-course-a"],
                MaterialType = "Lecture",
                CourseTitle = "Synthetic Systems",
                Module = "Module 1",
                Order = 1,
                PdfUrl = "https://example.com/fixture-a-lec1.pdf",
                NoDeadline = true,
            }
        };
        var mp = new Post<CourseFrontMatter>
        {
            Url = "fixture-a-mp1",
            HtmlContent = "<p>MP body</p>",
            FrontMatter = new CourseFrontMatter
            {
                Title = "Fixture MP One",
                Lead = "Synthetic programming assignment.",
                Published = new DateTime(2026, 3, 5),
                Tags = ["fixture-course-a"],
                MaterialType = "Machine Problem",
                CourseTitle = "Synthetic Systems",
                Week = "Week 2",
                Order = 2,
                HasPdf = true,
                Deadline = new DateTime(2026, 3, 20),
            }
        };
        var noPdfExam = new Post<CourseFrontMatter>
        {
            Url = "fixture-b-exam1",
            HtmlContent = "<p>Exam body</p>",
            FrontMatter = new CourseFrontMatter
            {
                Title = "Fixture Midterm Guide",
                Published = new DateTime(2026, 3, 6),
                Tags = ["fixture-course-b"],
                MaterialType = "Exam Review",
                HasPdf = false,
                NoDeadline = true,
            }
        };

        var manifest = new PdfGenerationManifest();
        manifest.SetResult("fixture-b-exam1", new PdfGenerationResult
        {
            Status = PdfGenerationStatus.Generated,
            RelativeUrl = "pdfs/fixture-b-exam1.abc123456789.pdf"
        });

        ctx.Services.AddSingleton(CreateServiceWithPosts([lecture, mp, noPdfExam]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx, manifest);

        var previousShowcaseMode = BuildTimeProvider.IsShowcaseMode;
        try
        {
            BuildTimeProvider.IsShowcaseMode = true;
            var cut = ctx.Render<Blog>();

            // Lead blurb uses WebsiteKeys.BlogLead (never the /materials A.Y. subtitle)
            Assert.Equal(WebsiteKeys.BlogLead, cut.Find("p.text-text-dim").TextContent.Trim());
            Assert.DoesNotContain("Materials for A.Y.", cut.Markup);

            // Card grid footer ($ ./read.sh) and line-clamp-2 truncation are gone
            Assert.DoesNotContain("./read.sh", cut.Markup);
            Assert.DoesNotContain("line-clamp-2", cut.Markup);

            // Collapsible Moodle-style sections (<details open>)
            var sections = cut.FindAll("details[data-course-section]");
            Assert.Equal(2, sections.Count);
            Assert.All(sections, s => Assert.True(s.HasAttribute("open")));
            Assert.Contains("Synthetic Systems", sections[0].TextContent);
            Assert.Empty(cut.FindAll("[data-course-section-count]"));

            // Activity rows consume CourseFrontMatter.GetMaterialKind() / GetMaterialTypeLabel()
            var rows = cut.FindAll("article[data-course-tags]");
            Assert.Equal(3, rows.Count);
            Assert.Equal("lecture", rows[0].GetAttribute("data-material-kind"));
            Assert.Contains("Lecture Notes", rows[0].QuerySelector("[data-material-type-label]")!.TextContent);
            Assert.Contains("// syntax-basics", rows[0].TextContent);
            Assert.Contains("tabular-nums", rows[0].QuerySelector("time")!.ClassName);

            // PdfUrl renders a link, HasPdf=true renders a badge, and HasPdf=false suppresses the manifest PDF
            var lecturePdf = rows[0].QuerySelector("a[data-material-pdf]");
            Assert.NotNull(lecturePdf);
            Assert.Equal("https://example.com/fixture-a-lec1.pdf", lecturePdf.GetAttribute("href"));

            Assert.Equal("mp", rows[1].GetAttribute("data-material-kind"));
            Assert.Contains("Machine Problem", rows[1].QuerySelector("[data-material-type-label]")!.TextContent);
            Assert.NotNull(rows[1].QuerySelector("span[data-material-pdf]"));

            Assert.Equal("exam", rows[2].GetAttribute("data-material-kind"));
            Assert.Null(rows[2].QuerySelector("[data-material-pdf]"));
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = previousShowcaseMode;
        }
    }

    [Fact]
    public void Home_CourseFilterRendersMultiSelectChipsAndUtilityBarWithSingularPluralCounts()
    {
        using var ctx = new BunitContext();
        var singlePost = new Post<CourseFrontMatter>
        {
            Url = "fixture-single",
            HtmlContent = "<p>Single</p>",
            FrontMatter = new CourseFrontMatter
            {
                Title = "Single Material",
                Published = new DateTime(2026, 3, 1),
                Tags = ["fixture-course-a"],
            }
        };

        ctx.Services.AddSingleton(CreateServiceWithPosts([singlePost]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var previousShowcaseMode = BuildTimeProvider.IsShowcaseMode;
        try
        {
            BuildTimeProvider.IsShowcaseMode = true;
            var cut = ctx.Render<Blog>();

            var allChip = cut.Find("button[data-course-all]");
            Assert.Equal("true", allChip.GetAttribute("aria-pressed"));
            Assert.Contains("min-h-[44px]", allChip.ClassName);

            var courseChip = cut.Find("button.course-filter-chip[data-tag='fixture-course-a']");
            Assert.Equal("false", courseChip.GetAttribute("aria-pressed"));
            Assert.Contains("min-h-[44px]", courseChip.ClassName);

            var countEl = cut.Find("[data-materials-count]");
            Assert.Equal("1 material", countEl.TextContent.Trim());

            var toggleAllBtn = cut.Find("[data-materials-toggle-all]");
            Assert.Equal("Collapse all", toggleAllBtn.TextContent.Trim());
            Assert.Equal("true", toggleAllBtn.GetAttribute("aria-expanded"));
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = previousShowcaseMode;
        }
    }

    [Fact]
    public void Home_CourseAccordionsOmitCountDescriptionAndPrerequisites_AndLinkToCourseOverview()
    {
        var tempCoursesDir = Path.Combine(Path.GetTempPath(), $"ren-courses-b079-{Guid.NewGuid():N}");
        Directory.CreateDirectory(tempCoursesDir);
        try
        {
            File.WriteAllText(Path.Combine(tempCoursesDir, "fixture-course-a.md"), """
                ---
                title: "Synthetic Systems Design"
                code: "FIX 101"
                tags: [fixture-course-a]
                description: "Course description that belongs on the dedicated course page."
                prerequisites:
                  - code: "FIX 99"
                    title: "Foundations of Computing"
                ---
                """);

            using var ctx = new BunitContext();
            var labPost = new Post<CourseFrontMatter>
            {
                Url = "fixture-a-lab1",
                HtmlContent = "<p>Lab body</p>",
                FrontMatter = new CourseFrontMatter
                {
                    Title = "Fixture Lab 1",
                    Published = new DateTime(2026, 3, 10),
                    Tags = ["fixture-course-a"],
                    Type = "Laboratory",
                }
            };
            var generalPost = new Post<CourseFrontMatter>
            {
                Url = "fixture-general-1",
                HtmlContent = "<p>General body</p>",
                FrontMatter = new CourseFrontMatter
                {
                    Title = "General Notice",
                    Published = new DateTime(2026, 3, 9),
                    Tags = [],
                }
            };

            ctx.Services.AddSingleton(CreateServiceWithPosts([labPost, generalPost]));
            ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
            ctx.Services.AddSingleton<FrontmatterStatusService>();
            ctx.Services.AddSingleton(new CourseMetadataProvider(tempCoursesDir));
            ConfigureArticleScripts(ctx);

            var previousShowcaseMode = BuildTimeProvider.IsShowcaseMode;
            try
            {
                BuildTimeProvider.IsShowcaseMode = true;
                var cut = ctx.Render<Blog>();

                // Count badge, description, and prerequisite chips are removed from home accordions.
                Assert.Empty(cut.FindAll("[data-course-section-count]"));
                Assert.DoesNotContain("Course description that belongs on the dedicated course page.", cut.Markup);
                Assert.DoesNotContain("Prerequisite", cut.Markup);
                Assert.DoesNotContain("FIX 99", cut.Markup);
                Assert.DoesNotContain("Foundations of Computing", cut.Markup);

                // Catalog course accordion removes the Course overview strip and links the course title in <summary> h2.
                Assert.DoesNotContain("Course overview", cut.Markup);
                var courseSection = cut.Find("details[data-course-section='fixture-course-a-lab']");
                Assert.Null(courseSection.QuerySelector("[data-course-summary]"));

                var badgeSpan = courseSection.QuerySelector("summary > div > span");
                Assert.NotNull(badgeSpan);
                Assert.Equal("FIX 101 · LAB", badgeSpan!.TextContent.Trim());

                var titleLink = courseSection.QuerySelector("summary h2 a[href='courses/fixture-course-a']");
                Assert.NotNull(titleLink);
                Assert.Equal("Synthetic Systems Design", titleLink!.TextContent.Trim());
                Assert.Contains("hover:text-accent", titleLink.ClassName);
                Assert.Contains("hover:underline", titleLink.ClassName);
                Assert.Contains("focus-visible:text-accent", titleLink.ClassName);
                Assert.Contains("focus-visible:underline", titleLink.ClassName);

                // General section has no course page, so its heading renders plain text without a link.
                var generalSection = cut.Find("details[data-course-section='General']");
                Assert.Null(generalSection.QuerySelector("[data-course-summary]"));
                Assert.Null(generalSection.QuerySelector("summary h2 a"));
                var generalHeading = generalSection.QuerySelector("summary h2");
                Assert.NotNull(generalHeading);
                Assert.Equal("General", generalHeading!.TextContent.Trim());
            }
            finally
            {
                BuildTimeProvider.IsShowcaseMode = previousShowcaseMode;
            }
        }
        finally
        {
            if (Directory.Exists(tempCoursesDir))
            {
                Directory.Delete(tempCoursesDir, recursive: true);
            }
        }
    }

    [Fact]
    public void Home_CourseAccordion_LinksBadgeWhenTitleEmpty_AndOmitsLinkWhenGroupBySection()
    {
        var tempCoursesDir = Path.Combine(Path.GetTempPath(), $"ren-courses-b082-{Guid.NewGuid():N}");
        Directory.CreateDirectory(tempCoursesDir);
        try
        {
            File.WriteAllText(Path.Combine(tempCoursesDir, "fixture-course-b.md"), """
                ---
                title: ""
                code: "FIX 202"
                tags: [fixture-course-b]
                ---
                """);

            using var ctx = new BunitContext();
            var post = new Post<CourseFrontMatter>
            {
                Url = "fixture-b-note1",
                HtmlContent = "<p>Note body</p>",
                FrontMatter = new CourseFrontMatter
                {
                    Title = "Fixture Note 1",
                    Published = new DateTime(2026, 3, 11),
                    Tags = ["fixture-course-b"],
                    Week = "Week 1",
                }
            };

            ctx.Services.AddSingleton(CreateServiceWithPosts([post]));
            ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
            ctx.Services.AddSingleton<FrontmatterStatusService>();
            ctx.Services.AddSingleton(new CourseMetadataProvider(tempCoursesDir));
            ConfigureArticleScripts(ctx);

            var previousShowcaseMode = BuildTimeProvider.IsShowcaseMode;
            try
            {
                BuildTimeProvider.IsShowcaseMode = true;

                // When Title is empty and course has a catalog page, the badge inside <h2> is linked.
                var blogCut = ctx.Render<Blog>();
                Assert.DoesNotContain("Course overview", blogCut.Markup);

                var courseSection = blogCut.Find("details[data-course-section='fixture-course-b']");
                Assert.Null(courseSection.QuerySelector("[data-course-summary]"));

                var badgeLink = courseSection.QuerySelector("summary h2 a[href='courses/fixture-course-b']");
                Assert.NotNull(badgeLink);
                Assert.Equal("FIX 202", badgeLink!.TextContent.Trim());
                Assert.Contains("hover:underline", badgeLink.ClassName);
                Assert.Contains("focus-visible:underline", badgeLink.ClassName);

                // When GroupBySection is true, <h2> renders plain text without an <a> link.
                var groupedCut = ctx.Render<BlazorStaticMinimalBlog.Components.PostsList>(parameters => parameters
                    .Add(p => p.Posts, [post])
                    .Add(p => p.GroupBySection, true));

                Assert.Null(groupedCut.Find("details").QuerySelector("[data-course-summary]"));
                Assert.Null(groupedCut.Find("details").QuerySelector("summary h2 a"));
                Assert.Equal("Week 1", groupedCut.Find("details summary h2").TextContent.Trim());
            }
            finally
            {
                BuildTimeProvider.IsShowcaseMode = previousShowcaseMode;
            }
        }
        finally
        {
            if (Directory.Exists(tempCoursesDir))
            {
                Directory.Delete(tempCoursesDir, recursive: true);
            }
        }
    }

    [Fact]
    public void Home_RendersWebsiteKeysBlogLeadInsteadOfAcademicYearSubtitle()
    {
        using var ctx = new BunitContext();
        ctx.Services.AddSingleton(CreateServiceWithPosts([]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>();

        var lead = cut.Find("p.text-text-dim");
        Assert.Equal(WebsiteKeys.BlogLead, lead.TextContent.Trim());
        Assert.DoesNotContain("Materials for A.Y.", cut.Markup);
    }

    [Fact]
    public void Article_NotFound_RendersMaterialNotFoundCopy()
    {
        using var ctx = new BunitContext();
        ctx.Services.AddSingleton(CreateServiceWithPosts([]));
        ctx.Services.AddSingleton(new CourseContentProvider(CreateServiceWithPosts([])));
        ctx.Services.AddSingleton<FrontmatterStatusService>();
        ConfigureArticleScripts(ctx);

        var cut = ctx.Render<Blog>(parameters => parameters
            .Add(p => p.FileName, "missing-fixture-material"));

        Assert.Contains("404 - Material not found", cut.Markup);
        Assert.DoesNotContain("404 - Post not found", cut.Markup);
    }

    private static void ConfigureArticleScripts(BunitContext ctx, PdfGenerationManifest? manifest = null)
    {
        ctx.Services.AddSingleton(manifest ?? new PdfGenerationManifest());
    }

    private static BlazorStaticContentService<CourseFrontMatter> CreateServiceWithPosts(
        List<Post<CourseFrontMatter>> posts)
    {
        var service = (BlazorStaticContentService<CourseFrontMatter>)
            RuntimeHelpers.GetUninitializedObject(
                typeof(BlazorStaticContentService<CourseFrontMatter>));

        var postsField = typeof(BlazorStaticContentService<CourseFrontMatter>)
            .GetField("<Posts>k__BackingField", BindingFlags.Instance | BindingFlags.NonPublic);

        postsField!.SetValue(service, posts);

        var optionsType = typeof(BlazorStaticContentService<CourseFrontMatter>).Assembly
            .GetTypes()
            .First(type => type.Name == "BlazorStaticContentOptions`1")
            .MakeGenericType(typeof(CourseFrontMatter));
        var options = RuntimeHelpers.GetUninitializedObject(optionsType);
        optionsType.GetProperty("PageUrl")!.SetValue(options, "articles");
        var optionsField = typeof(BlazorStaticContentService<CourseFrontMatter>)
            .GetFields(BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public)
            .First(field => field.FieldType == optionsType);
        optionsField.SetValue(service, options);

        return service;
    }
}
