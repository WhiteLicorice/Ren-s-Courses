namespace BlazorStaticMinimalBlog.Models;

/// <summary>
/// Single source of truth for site themes.
/// Each entry names the site theme (the <c>data-theme</c> value), its display
/// label and switcher group, its light/dark color scheme, the Mermaid theme it
/// harvests colours from, the browser-chrome colour for that mode, and the
/// flood colour for Mermaid's hardcoded drop shadows.
/// The browser twin lives in <c>wwwroot/js/theme.js</c> and
/// <c>wwwroot/js/interactive-diagrams.js</c> via <c>window.siteThemeRegistry</c>,
/// which <c>Components/App.razor</c> renders from this list. Keep them in step.
/// Adding a theme is one entry here and one <c>[data-theme="name"]</c> token block
/// in <c>wwwroot/css/site.css</c>. The diagram palette block is generated.
/// </summary>
/// <param name="Name">The <c>data-theme</c> value.</param>
/// <param name="DisplayName">Human-readable label for the theme switcher.</param>
/// <param name="Group">Optgroup heading in the grouped theme switcher.</param>
/// <param name="ColorScheme">Either <c>light</c> or <c>dark</c>.</param>
/// <param name="MermaidTheme">The Mermaid theme this palette harvests from.</param>
/// <param name="ThemeColor">The browser-chrome colour (aligned with <c>--bg-base</c>).</param>
/// <param name="ShadowFlood">
/// The flood colour for Mermaid's hardcoded <c>feDropShadow</c>. Mermaid picks
/// black on light canvases and white on dark ones.
/// </param>
public sealed record SiteTheme(
    string Name,
    string DisplayName,
    string Group,
    string ColorScheme,
    string MermaidTheme,
    string ThemeColor,
    string ShadowFlood);

public static class SiteThemeRegistry
{
    public const string DefaultThemeName = "rens-courses-dark";

    /// <summary>
    /// All 17 WCAG-audited site themes in display order:
    /// 2 Ren's Courses themes + 15 themes ported from cmsc-127-harness.
    /// </summary>
    public static readonly IReadOnlyList<SiteTheme> All =
    [
        // Group 1: Ren's Courses
        new("rens-courses-dark",  "Ren's Courses Dark",  "Ren's Courses", "dark",  "dark",    "#0d1117", "#FFFFFF"),
        new("rens-courses-light", "Ren's Courses Light", "Ren's Courses", "light", "default", "#ffffff", "#000000"),

        // Group 2: UP
        new("upv-light",          "UPV Light",           "UP",            "light", "default", "#f7f3ee", "#000000"),
        new("upv-dark",           "UPV Dark",            "UP",            "dark",  "dark",    "#17110f", "#FFFFFF"),

        // Group 3: GitHub
        new("github-light",       "GitHub Light",        "GitHub",        "light", "default", "#ffffff", "#000000"),
        new("github-dark",        "GitHub Dark",         "GitHub",        "dark",  "dark",    "#0d1117", "#FFFFFF"),

        // Group 4: Community
        new("one-dark",           "One Dark",            "Community",     "dark",  "dark",    "#282c34", "#FFFFFF"),
        new("nord",               "Nord",                "Community",     "dark",  "dark",    "#2e3440", "#FFFFFF"),
        new("solarized-light",    "Solarized Light",     "Community",     "light", "default", "#fdf6e3", "#000000"),
        new("solarized-dark",     "Solarized Dark",      "Community",     "dark",  "dark",    "#002b36", "#FFFFFF"),
        new("catppuccin-latte",   "Catppuccin Latte",    "Community",     "light", "default", "#e6e9ef", "#000000"),
        new("catppuccin-mocha",   "Catppuccin Mocha",    "Community",     "dark",  "dark",    "#1e1e2e", "#FFFFFF"),
        new("tokyo-night",        "Tokyo Night",         "Community",     "dark",  "dark",    "#24283b", "#FFFFFF"),
        new("gruvbox-light",      "Gruvbox Light",       "Community",     "light", "default", "#f2e5bc", "#000000"),
        new("gruvbox-dark",       "Gruvbox Dark",        "Community",     "dark",  "dark",    "#282828", "#FFFFFF"),
        new("sofia-light",        "Sofia Light",         "Community",     "light", "default", "#fbf2ef", "#000000"),
        new("sofia-dark",         "Sofia Dark",          "Community",     "dark",  "dark",    "#1d1416", "#FFFFFF"),
    ];

    /// <summary>
    /// Themes grouped by <see cref="SiteTheme.Group"/> in display order for <c>&lt;optgroup&gt;</c> rendering.
    /// </summary>
    public static IReadOnlyList<IGrouping<string, SiteTheme>> Groups { get; } =
        All.GroupBy(t => t.Group).ToList();

    /// <summary>
    /// The theme a bare <c>:root</c> falls back to when nothing sets
    /// <c>data-theme</c>. This mirrors <c>wwwroot/css/site.css</c>, where the
    /// unattributed <c>:root</c> block holds the Ren's Courses Dark tokens.
    /// </summary>
    public static SiteTheme RootDefault => Find(DefaultThemeName) ?? All[0];

    /// <summary>
    /// Migrates legacy <c>dark</c>/<c>light</c> names to their Ren's Courses equivalents.
    /// </summary>
    public static string Normalize(string? name) => name switch
    {
        "dark" => "rens-courses-dark",
        "light" => "rens-courses-light",
        _ when IsSupported(name) => name!,
        _ => DefaultThemeName
    };

    public static bool IsSupported(string? name) =>
        name is not null && All.Any(t => t.Name.Equals(name, StringComparison.Ordinal));

    public static SiteTheme? Find(string? name) =>
        name is null ? null : All.FirstOrDefault(t => t.Name.Equals(name, StringComparison.Ordinal));
}
