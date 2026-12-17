using System.Reflection;
using System.Runtime.CompilerServices;
using BlazorStatic;
using BlazorStatic.Services;
using BlazorStaticMinimalBlog.Components.Layout;
using BlazorStaticMinimalBlog.Components.Pages;
using CoursesPage = BlazorStaticMinimalBlog.Components.Pages.Courses;
using Bunit;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;

namespace Ren.Courses.Tests;

[Collection("BuildTimeProvider")]
public class PageTitleAndStylesRegressionTests
{
    [Fact]
    public void MainLayout_EmitsSingleFallbackTitle()
    {
        using var ctx = CreateFullContext();

        var head = ctx.Render<HeadOutlet>();
        ctx.Render<MainLayout>();

        var titles = head.FindAll("title");
        var title = Assert.Single(titles);
        Assert.Equal(WebsiteKeys.Title, title.TextContent);
    }

    [Fact]
    public void BlogHome_InsideMainLayout_EmitsSingleTitle()
    {
        using var ctx = CreateFullContext();

        var head = ctx.Render<HeadOutlet>();
        ctx.Render<MainLayout>(p => p.Add(
            layout => layout.Body,
            (RenderFragment)(builder =>
            {
                builder.OpenComponent<Blog>(0);
                builder.CloseComponent();
            })));

        var titles = head.FindAll("title");
        var title = Assert.Single(titles);
        Assert.Equal(WebsiteKeys.Title, title.TextContent);
    }

    [Fact]
    public void BlogArticle_InsideMainLayout_EmitsSingleArticleQualifiedTitle()
    {
        using var ctx = CreateFullContext(coursePosts:
        [
            MakeCoursePost("Fixture Lesson", "fixture-lesson", "fixture-course-a")
        ]);

        var head = ctx.Render<HeadOutlet>();
        ctx.Render<MainLayout>(p => p.Add(
            layout => layout.Body,
            (RenderFragment)(builder =>
            {
                builder.OpenComponent<Blog>(0);
                builder.AddAttribute(1, nameof(Blog.FileName), "fixture-lesson");
                builder.CloseComponent();
            })));

        var titles = head.FindAll("title");
        var title = Assert.Single(titles);
        Assert.Equal($"Fixture Lesson | {WebsiteKeys.Title}", title.TextContent);
    }

    [Fact]
    public void BlogArticle_NotFound_EmitsNotFoundTitle()
    {
        using var ctx = CreateFullContext();

        var head = ctx.Render<HeadOutlet>();
        ctx.Render<Blog>(p => p.Add(b => b.FileName, "missing-fixture-slug"));

        var title = Assert.Single(head.FindAll("title"));
        Assert.Equal($"Material Not Found | {WebsiteKeys.Title}", title.TextContent);
    }

    [Fact]
    public void MaterialsCatalog_AndTagPage_EmitDistinctTitles()
    {
        using var catalogCtx = CreateFullContext();
        var catalogHead = catalogCtx.Render<HeadOutlet>();
        catalogCtx.Render<Materials>();
        Assert.Equal($"Materials | {WebsiteKeys.Title}", Assert.Single(catalogHead.FindAll("title")).TextContent);

        using var tagCtx = CreateFullContext(coursePosts:
        [
            MakeCoursePost("Fixture Lesson", "fixture-lesson", "fixture-course-a")
        ]);
        var tagHead = tagCtx.Render<HeadOutlet>();
        tagCtx.Render<Materials>(p => p.Add(m => m.TagName, "fixture-course-a"));
        Assert.Equal($"fixture-course-a | Materials | {WebsiteKeys.Title}", Assert.Single(tagHead.FindAll("title")).TextContent);
    }

    [Fact]
    public void CoursesCatalog_AndDetailPage_EmitDistinctTitles()
    {
        using var catalogCtx = CreateFullContext();
        var catalogHead = catalogCtx.Render<HeadOutlet>();
        catalogCtx.Render<CoursesPage>();
        Assert.Equal($"Courses | {WebsiteKeys.Title}", Assert.Single(catalogHead.FindAll("title")).TextContent);

        using var detailCtx = CreateFullContext(coursePosts:
        [
            MakeCoursePost("Fixture Lesson", "fixture-lesson", "fixture-course-a")
        ]);
        var detailHead = detailCtx.Render<HeadOutlet>();
        detailCtx.Render<CoursesPage>(p => p.Add(c => c.CourseKey, "fixture-course-a"));
        Assert.Equal($"FIXTURE COURSE A | Courses | {WebsiteKeys.Title}",
            Assert.Single(detailHead.FindAll("title")).TextContent);
    }

    [Fact]
    public void Calendar_Bookings_FAQs_AndProjects_EmitExpectedTitles()
    {
        using var calCtx = CreateFullContext();
        var calHead = calCtx.Render<HeadOutlet>();
        calCtx.Render<Calendar>();
        Assert.Equal($"Calendar | {WebsiteKeys.Title}", Assert.Single(calHead.FindAll("title")).TextContent);

        using var bookCtx = CreateFullContext();
        var bookHead = bookCtx.Render<HeadOutlet>();
        bookCtx.Render<Bookings>();
        Assert.Equal($"Bookings | {WebsiteKeys.Title}", Assert.Single(bookHead.FindAll("title")).TextContent);

        using var faqCtx = CreateFullContext();
        var faqHead = faqCtx.Render<HeadOutlet>();
        faqCtx.Render<FAQs>();
        Assert.Equal($"FAQs | {WebsiteKeys.Title}", Assert.Single(faqHead.FindAll("title")).TextContent);

        using var projCtx = CreateFullContext();
        var projHead = projCtx.Render<HeadOutlet>();
        projCtx.Render<Projects>();
        Assert.Equal($"Projects | {WebsiteKeys.Title}", Assert.Single(projHead.FindAll("title")).TextContent);

        using var projTagCtx = CreateFullContext();
        var projTagHead = projTagCtx.Render<HeadOutlet>();
        projTagCtx.Render<Projects>(p => p.Add(pr => pr.TagName, "fixture-course-a"));
        Assert.Equal($"fixture-course-a | Projects | {WebsiteKeys.Title}", Assert.Single(projTagHead.FindAll("title")).TextContent);
    }

    [Fact]
    public void NavMenu_ActiveRoute_MarksDesktopAndMobileLinksWithAriaCurrentAndAccentClass()
    {
        using var ctx = CreateFullContext();
        var nav = ctx.Services.GetRequiredService<NavigationManager>();
        nav.NavigateTo("materials");

        var cut = ctx.Render<NavMenu>();

        var desktopActive = cut.Find("#main-navbar a[aria-current='page']");
        Assert.Contains("text-accent", desktopActive.ClassList);

        var mobileActive = cut.Find("#mobile-menu-container a[aria-current='page']");
        Assert.Contains("text-accent", mobileActive.ClassList);
    }

    [Fact]
    public void NavMenu_UsesFullWidthContainerAndRightAlignedMenus()
    {
        using var ctx = CreateFullContext();

        var cut = ctx.Render<NavMenu>();

        var innerBar = cut.Find("#main-navbar > div");
        Assert.Contains("w-full", innerBar.ClassList);
        Assert.Contains("justify-between", innerBar.ClassList);
        Assert.DoesNotContain("max-w-5xl", innerBar.ClassList);
        Assert.DoesNotContain("mx-auto", innerBar.ClassList);

        var desktopNav = cut.Find("#main-navbar nav");
        var navMarkup = desktopNav.InnerHtml;
        var themeIdx = navMarkup.IndexOf("id=\"theme-switcher-btn\"", StringComparison.Ordinal);
        var dropdownIdx = navMarkup.IndexOf("id=\"desktop-dropdown-btn\"", StringComparison.Ordinal);
        Assert.True(themeIdx >= 0 && dropdownIdx > themeIdx,
            "Desktop dropdown button must sit at the far right after the theme switcher.");

        var desktopDropdown = cut.Find("#desktop-dropdown-menu");
        Assert.Contains("right-0", desktopDropdown.ClassList);
        Assert.Contains("origin-top-right", desktopDropdown.ClassList);

        var mobilePanel = cut.Find("#mobile-menu-container > div:not(#mobile-backdrop)");
        Assert.Contains("ml-auto", mobilePanel.ClassList);
        Assert.Contains("w-full", mobilePanel.ClassList);
        Assert.Contains("max-w-sm", mobilePanel.ClassList);
        Assert.Contains("border-l", mobilePanel.ClassList);
    }

    [Fact]
    public void SiteCss_RestoresActiveNavAccentColorAndOpaqueCalendarTodayTint()
    {
        var appRazor = File.ReadAllText(Path.Combine(RepoPaths.Root, "Components", "App.razor"));
        var appCssIdx = appRazor.IndexOf("css/app.css", StringComparison.Ordinal);
        var siteCssIdx = appRazor.IndexOf("css/site.css", StringComparison.Ordinal);
        Assert.True(appCssIdx >= 0 && siteCssIdx > appCssIdx, "site.css must load after app.css");

        var siteCss = File.ReadAllText(Path.Combine(RepoPaths.Root, "wwwroot", "css", "site.css"));
        var navRuleIdx = siteCss.IndexOf(":where(#main-navbar, #mobile-menu-container) a[aria-current=\"page\"]", StringComparison.Ordinal);
        var todayRuleIdx = siteCss.IndexOf(":where(#calendar-container) [data-today=\"true\"]", StringComparison.Ordinal);
        var forcedColorsIdx = siteCss.IndexOf("@media (forced-colors: active)", StringComparison.Ordinal);

        Assert.True(navRuleIdx >= 0, "Expected active nav link color override in site.css");
        Assert.True(todayRuleIdx >= 0, "Expected calendar today background override in site.css");
        Assert.True(forcedColorsIdx > navRuleIdx && forcedColorsIdx > todayRuleIdx,
            "forced-colors media query must follow active nav and calendar today rules");

        Assert.Contains("color: var(--accent);", siteCss[navRuleIdx..forcedColorsIdx], StringComparison.Ordinal);
        Assert.Contains("background-color: color-mix(in srgb, var(--accent) 5%, var(--bg-surface));",
            siteCss[todayRuleIdx..forcedColorsIdx], StringComparison.Ordinal);
    }

    [Fact]
    public void Calendar_MarksDesktopAndMobileTodayCellsWithDataTodayTrue()
    {
        using var ctx = CreateFullContext();

        var cut = ctx.Render<Calendar>();

        var todayCells = cut.FindAll("#calendar-container [data-today='true']");
        Assert.Equal(2, todayCells.Count);
        Assert.Contains(todayCells, el => el.ClassList.Contains("bg-surface"));
    }

    private static BunitContext CreateFullContext(List<Post<CourseFrontMatter>>? coursePosts = null)
    {
        var ctx = new BunitContext();
        ctx.JSInterop.Setup<string?>("Blazor._internal.PageTitle.getAndRemoveExistingTitle").SetResult(null);

        var menuService = (MenuConfigService)RuntimeHelpers.GetUninitializedObject(typeof(MenuConfigService));
        typeof(MenuConfigService)
            .GetField("<Items>k__BackingField", BindingFlags.Instance | BindingFlags.NonPublic)!
            .SetValue(menuService, new List<MenuItem>
            {
                new("Home", "", null, "_self"),
                new("Materials", "materials", null, "_self"),
                new("Calendar", "calendar", null, "_self"),
                new("Bookings", "bookings", null, "_self"),
            });
        ctx.Services.AddSingleton(menuService);

        var courseService = CreateContentService(coursePosts ?? [], tagsPageUrl: WebsiteKeys.Materials.TagPageUrl);
        var courseProvider = new CourseContentProvider(courseService);
        ctx.Services.AddSingleton(courseService);
        ctx.Services.AddSingleton(courseProvider);
        ctx.Services.AddSingleton(new FrontmatterStatusService());
        ctx.Services.AddSingleton(new PdfGenerationManifest());
        ctx.Services.AddSingleton<Microsoft.Extensions.Logging.ILogger<Blog>>(NullLogger<Blog>.Instance);

        var bookingService = CreateContentService(new List<Post<BookingFrontmatter>>());
        ctx.Services.AddSingleton(bookingService);
        ctx.Services.AddSingleton(new BookingContentProvider(bookingService));

        var faqService = CreateContentService(new List<Post<FAQFrontmatter>>());
        ctx.Services.AddSingleton(faqService);
        ctx.Services.AddSingleton(new FAQContentProvider(faqService));

        var projectService = CreateContentService(new List<Post<ProjectFrontMatter>>());
        ctx.Services.AddSingleton(projectService);

        var eventService = CreateContentService(new List<Post<CalendarEventFrontmatter>>());
        var holidaysProvider = new HolidaysProvider();
        ctx.Services.AddSingleton(eventService);
        ctx.Services.AddSingleton(holidaysProvider);
        ctx.Services.AddSingleton(new CalendarEventProvider(holidaysProvider, courseProvider, eventService, courseService));

        return ctx;
    }

    private static Post<CourseFrontMatter> MakeCoursePost(string title, string url, string tag) =>
        new()
        {
            FrontMatter = new CourseFrontMatter
            {
                Title = title,
                Published = new DateTime(2026, 2, 1),
                Tags = [tag],
            },
            Url = url,
            HtmlContent = "<p>Synthetic fixture lesson.</p>",
        };

    private static BlazorStaticContentService<T> CreateContentService<T>(
        List<Post<T>> posts,
        string? tagsPageUrl = null) where T : class, IFrontMatter, new()
    {
        var service = (BlazorStaticContentService<T>)
            RuntimeHelpers.GetUninitializedObject(typeof(BlazorStaticContentService<T>));

        typeof(BlazorStaticContentService<T>)
            .GetField("<Posts>k__BackingField", BindingFlags.Instance | BindingFlags.NonPublic)!
            .SetValue(service, posts);

        if (tagsPageUrl is not null)
        {
            var options = new BlazorStaticContentOptions<T> { PageUrl = WebsiteKeys.Materials.UrlPrefix };
            options.Tags.TagsPageUrl = tagsPageUrl;
            var optionsField = typeof(BlazorStaticContentService<T>)
                .GetFields(BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public)
                .First(field => field.FieldType == typeof(BlazorStaticContentOptions<T>));
            optionsField.SetValue(service, options);
        }

        return service;
    }
}
