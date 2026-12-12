using System.Reflection;
using System.Runtime.CompilerServices;
using BlazorStaticMinimalBlog.Components;
using BlazorStaticMinimalBlog.Components.Layout;
using BlazorStaticMinimalBlog.Models;
using Bunit;
using Microsoft.Extensions.DependencyInjection;

namespace Ren.Courses.Tests;

public class ThemeSwitcherComponentTests
{
    [Fact]
    public void ThemeSwitcher_RendersCompactPaletteTriggerAndGroupedMenu()
    {
        using var ctx = new BunitContext();

        var cut = ctx.Render<ThemeSwitcher>();

        Assert.Empty(cut.FindAll("select"));

        var trigger = cut.Find("button#theme-switcher-btn[data-theme-trigger]");
        Assert.Equal("button", trigger.GetAttribute("type"));
        Assert.Equal("Color theme", trigger.GetAttribute("aria-label"));
        Assert.Equal("true", trigger.GetAttribute("aria-haspopup"));
        Assert.Equal("false", trigger.GetAttribute("aria-expanded"));
        Assert.Equal("theme-switcher-menu", trigger.GetAttribute("aria-controls"));
        Assert.Equal($"Color theme: {SiteThemeRegistry.RootDefault.DisplayName}", trigger.GetAttribute("title"));

        var svg = trigger.QuerySelector("svg");
        Assert.NotNull(svg);
        Assert.Equal("true", svg.GetAttribute("aria-hidden"));

        var menu = cut.Find("#theme-switcher-menu[data-theme-menu]");
        Assert.Equal("menu", menu.GetAttribute("role"));
        Assert.Contains("hidden", menu.ClassList);

        var groups = menu.QuerySelectorAll("[data-theme-group]");
        Assert.Equal(SiteThemeRegistry.Groups.Count, groups.Length);
        Assert.Equal(
            SiteThemeRegistry.Groups.Select(g => g.Key),
            groups.Select(g => g.GetAttribute("data-theme-group")));

        var options = menu.QuerySelectorAll("button[role='menuitemradio'][data-theme-option]");
        Assert.Equal(SiteThemeRegistry.All.Count, options.Length);

        var checkedOptions = options.Where(o => o.GetAttribute("aria-checked") == "true").ToList();
        var activeOption = Assert.Single(checkedOptions);
        Assert.Equal(SiteThemeRegistry.DefaultThemeName, activeOption.GetAttribute("data-theme-option"));
        Assert.Contains("is-active", activeOption.ClassList);

        foreach (var theme in SiteThemeRegistry.All)
        {
            var option = menu.QuerySelector($"button[data-theme-option='{theme.Name}']");
            Assert.NotNull(option);
            var swatch = option.QuerySelector(".theme-switcher-swatch");
            Assert.NotNull(swatch);
            Assert.Contains(theme.ThemeColor, swatch.GetAttribute("style") ?? string.Empty, StringComparison.OrdinalIgnoreCase);
        }
    }

    [Fact]
    public void NavMenu_RendersDesktopAndMobilePaletteSwitchersWithParity()
    {
        using var ctx = new BunitContext();
        var menuService = (MenuConfigService)RuntimeHelpers.GetUninitializedObject(typeof(MenuConfigService));
        typeof(MenuConfigService)
            .GetField("<Items>k__BackingField", BindingFlags.Instance | BindingFlags.NonPublic)!
            .SetValue(menuService, new List<MenuItem>
            {
                new("Home", "", null, "_self"),
                new("Showcase", "projects", null, "_self"),
                new("Courses", "courses", null, "_self"),
                new("Materials", "materials", null, "_self"),
            });
        ctx.Services.AddSingleton(menuService);

        var cut = ctx.Render<NavMenu>();

        Assert.Empty(cut.FindAll("select[data-theme-select]"));

        var desktopTrigger = cut.Find("#main-navbar #theme-switcher-btn[data-theme-trigger]");
        Assert.Equal("theme-switcher-menu", desktopTrigger.GetAttribute("aria-controls"));
        Assert.NotNull(cut.Find("#main-navbar #theme-switcher-menu[data-theme-menu]"));

        var mobileTrigger = cut.Find("#mobile-menu-container #theme-switcher-mobile-btn[data-theme-trigger]");
        Assert.Equal("theme-switcher-mobile-menu", mobileTrigger.GetAttribute("aria-controls"));
        Assert.Contains("min-h-[44px]", mobileTrigger.ClassList);
        Assert.Contains("min-w-[44px]", mobileTrigger.ClassList);
        Assert.NotNull(cut.Find("#mobile-menu-container #theme-switcher-mobile-menu[data-theme-menu]"));
    }
}
