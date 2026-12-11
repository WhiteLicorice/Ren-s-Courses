using System.Reflection;
using System.Runtime.CompilerServices;
using BlazorStatic.Services;
using BlazorStaticMinimalBlog.Components.Layout;
using BlazorStaticMinimalBlog.Components.Pages;
using Bunit;
using Microsoft.Extensions.DependencyInjection;

namespace Ren.Courses.Tests;

[Collection("BuildTimeProvider")]
public class FaqsPageTests
{
    [Theory]
    [InlineData("How do I submit Lab 0?", "how-do-i-submit-lab-0")]
    [InlineData("What is the grading policy?", "what-is-the-grading-policy")]
    [InlineData("When are office hours?", "when-are-office-hours")]
    [InlineData("C++ or C#?", "c-or-c")]
    [InlineData("  leading and trailing  ", "leading-and-trailing")]
    [InlineData("Multiple   spaces", "multiple-spaces")]
    [InlineData("", "")]
    public void Slugify_ProducesExpectedSlug(string input, string expected)
    {
        Assert.Equal(expected, SlugHelper.Slugify(input));
    }

    [Fact]
    public void Slugify_OutputIsLowercase()
    {
        Assert.Equal("hello-world", SlugHelper.Slugify("Hello World"));
    }

    [Fact]
    public void Slugify_NoLeadingOrTrailingHyphens()
    {
        var result = SlugHelper.Slugify("!!! Question ???");
        Assert.False(result.StartsWith('-'), "slug must not start with hyphen");
        Assert.False(result.EndsWith('-'), "slug must not end with hyphen");
    }

    [Fact]
    public void Slugify_SameInput_ProducesSameSlug()
    {
        // TOC data-faq-target="<slug>" and <details id="<slug>"> are both derived from the same call.
        // Verifies referential consistency: same question => same anchor id.
        const string question = "How do I install the IDE?";
        Assert.Equal(SlugHelper.Slugify(question), SlugHelper.Slugify(question));
    }

    [Fact]
    public void Slugify_SpecialCharsOnly_ReturnsEmptyOrHyphenFree()
    {
        var result = SlugHelper.Slugify("???");
        Assert.True(result.Length == 0 || (!result.StartsWith('-') && !result.EndsWith('-')));
    }

    // ----------------------------------------------------------------
    // FAQs page accessibility, semantics, and mobile touch targets
    // ----------------------------------------------------------------

    [Fact]
    public void Render_NoFaqs_ShowsReadableEmptyState()
    {
        using var ctx = CreateFaqContext([]);

        var cut = ctx.Render<FAQs>();

        Assert.Contains("No FAQs available.", cut.Markup);
        Assert.DoesNotContain("opacity-50", cut.Markup);
    }

    [Fact]
    public void Render_Faqs_UsesAccessibleButtonsInsteadOfJavascriptVoidLinks()
    {
        using var ctx = CreateFaqContext([
            MakeFaq("How do I submit Lab 0?", "fixture-course-a", new DateTime(2026, 2, 10)),
            MakeFaq("When are office hours?", "fixture-course-a", new DateTime(2026, 2, 15)),
        ]);

        var cut = ctx.Render<FAQs>();

        // Never render javascript:void(0) links
        Assert.DoesNotContain("javascript:void(0)", cut.Markup);
        Assert.Empty(cut.FindAll("a[href^='javascript:']"));

        // TOC items are proper <button type="button" data-faq-target="..."> controls with >= 44px touch targets
        var tocButtons = cut.FindAll("nav button[data-faq-target]");
        Assert.Equal(2, tocButtons.Count);
        Assert.All(tocButtons, btn =>
        {
            Assert.Equal("button", btn.GetAttribute("type"));
            Assert.Contains("min-h-[44px]", btn.GetAttribute("class") ?? string.Empty);

            var targetId = btn.GetAttribute("data-faq-target");
            Assert.False(string.IsNullOrWhiteSpace(targetId));
            Assert.NotNull(cut.Find($"details#{targetId}"));
        });

        // Accordion summaries enforce >= 44px mobile touch targets
        var summaries = cut.FindAll("details > summary");
        Assert.Equal(2, summaries.Count);
        Assert.All(summaries, summary =>
            Assert.Contains("min-h-[44px]", summary.GetAttribute("class") ?? string.Empty));
    }

    [Fact]
    public void Render_Faqs_HasLabeledNavLandmarksCleanHeadingsAndHiddenDecorativeMarks()
    {
        using var ctx = CreateFaqContext([
            MakeFaq("How do I submit Lab 0?", "fixture-course-a", new DateTime(2026, 2, 10)),
        ]);

        var cut = ctx.Render<FAQs>();

        // Every <nav> landmark carries an explicit aria-label
        var navs = cut.FindAll("nav");
        Assert.Single(navs);
        Assert.Equal("fixture-course-a questions", navs[0].GetAttribute("aria-label"));

        // Heading hierarchy is h1 -> h2 -> h3 with no skipped levels
        Assert.Single(cut.FindAll("h1"));
        Assert.Single(cut.FindAll("h2"));
        Assert.Single(cut.FindAll("h3"));

        // Decorative prompt marks and chevron SVGs are hidden from assistive tech
        var hiddenSpans = cut.FindAll("span[aria-hidden='true']")
            .Select(s => s.TextContent.Trim())
            .ToList();
        Assert.Contains("./", hiddenSpans);
        Assert.Contains("#", hiddenSpans);
        Assert.Contains(">>", hiddenSpans);
        Assert.Contains("Q.", hiddenSpans);

        var svgs = cut.FindAll("details summary svg");
        Assert.NotEmpty(svgs);
        Assert.All(svgs, svg => Assert.Equal("true", svg.GetAttribute("aria-hidden")));
    }

    // ----------------------------------------------------------------
    // MainLayout landmarks, external link safety, contrast, and year
    // ----------------------------------------------------------------

    [Fact]
    public void MainLayout_DeduplicatesHeaderEnforcesRelRestoresContrastAndUsesDeterministicYear()
    {
        using var ctx = CreateMainLayoutContext();

        var cut = ctx.Render<MainLayout>();

        // Single <header> landmark (from NavMenu), while #header banner mount is a non-landmark <div>
        Assert.Single(cut.FindAll("header"));
        var bannerMount = cut.Find("#header");
        Assert.Equal("DIV", bannerMount.TagName);

        // All target="_blank" links include rel="noopener noreferrer"
        var externalLinks = cut.FindAll("a[target='_blank']");
        Assert.NotEmpty(externalLinks);
        Assert.All(externalLinks, link =>
            Assert.Equal("noopener noreferrer", link.GetAttribute("rel")));

        // Footer credit link does not dim contrast with opacity-75 (B-015)
        var footer = cut.Find("footer#footer");
        Assert.DoesNotContain("opacity-75", footer.InnerHtml);

        // Decorative GitHub SVG wrapper is hidden from assistive technology
        var githubLink = footer.QuerySelector("a[aria-label='GitHub Repository']");
        Assert.NotNull(githubLink);
        Assert.NotNull(githubLink!.QuerySelector("span[aria-hidden='true']"));

        // Deterministic copyright year from BuildTimeProvider.LocalNow.Year (fixture frozen at 2026)
        Assert.Contains($"© {BuildTimeProvider.LocalNow.Year}", footer.TextContent);
    }

    [Fact]
    public void NavMenu_EncodesHtmlCharactersInMenuItemNames()
    {
        using var ctx = new BunitContext();
        var menuService = (MenuConfigService)
            RuntimeHelpers.GetUninitializedObject(typeof(MenuConfigService));

        var itemsField = typeof(MenuConfigService)
            .GetField("<Items>k__BackingField",
                BindingFlags.Instance | BindingFlags.NonPublic);

        itemsField!.SetValue(menuService, new List<MenuItem>
        {
            new("Home <b>Bold</b>", "", null, "_self"),
            new("Two", "two", null, "_self"),
            new("Three", "three", null, "_self"),
            new("More <img src=x>", "more", null, "_self"),
        });

        ctx.Services.AddSingleton(menuService);

        var cut = ctx.Render<NavMenu>();

        // Neither desktop bar, desktop dropdown, nor mobile menu renders raw HTML from item names
        Assert.Empty(cut.FindAll("b"));
        Assert.Empty(cut.FindAll("img"));
        Assert.Contains("Home &lt;b&gt;Bold&lt;/b&gt;", cut.Markup);
        Assert.Contains("More &lt;img src=x&gt;", cut.Markup);
    }

    // ----------------------------------------------------------------
    // Synthetic fixture helpers
    // ----------------------------------------------------------------

    private static BunitContext CreateFaqContext(List<Post<FAQFrontmatter>> posts)
    {
        var ctx = new BunitContext();
        var service = CreateFaqServiceWithPosts(posts);
        ctx.Services.AddSingleton(service);
        ctx.Services.AddSingleton(new FAQContentProvider(service));
        return ctx;
    }

    private static Post<FAQFrontmatter> MakeFaq(string question, string tag, DateTime published) =>
        new()
        {
            FrontMatter = new FAQFrontmatter
            {
                Question = question,
                Tags = [tag],
                Published = published,
            },
            Url = SlugHelper.Slugify(question),
            HtmlContent = "<p>Synthetic answer content.</p>",
        };

    private static BlazorStaticContentService<FAQFrontmatter> CreateFaqServiceWithPosts(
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

    private static BunitContext CreateMainLayoutContext()
    {
        var ctx = new BunitContext();
        var menuService = (MenuConfigService)
            RuntimeHelpers.GetUninitializedObject(typeof(MenuConfigService));

        var itemsField = typeof(MenuConfigService)
            .GetField("<Items>k__BackingField",
                BindingFlags.Instance | BindingFlags.NonPublic);

        itemsField!.SetValue(menuService, new List<MenuItem>
        {
            new("Home", "", null, "_self"),
        });

        ctx.Services.AddSingleton(menuService);
        return ctx;
    }
}
