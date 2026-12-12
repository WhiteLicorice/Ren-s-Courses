using BlazorStatic;
using BlazorStatic.Services;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using System.Security.Cryptography;
using BlazorStaticMinimalBlog.Components;
using BlazorStaticMinimalBlog.Models;
using BlazorStaticMinimalBlog.Services;
// YES, THESE ARE NECESSARY.

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.UseStaticWebAssets();
var contentRootPath = builder.Environment.ContentRootPath;
// SITE_PROFILE=e2e builds the Playwright fixture site from tests/fixtures/site
// into output-e2e. Unset, it builds the real site into output.
var siteLayout = SiteLayout.FromProfile(Environment.GetEnvironmentVariable("SITE_PROFILE"));
WebsiteKeys.ContentRoot = siteLayout.ContentPathFor(contentRootPath);
var productionOutputPath = Path.Combine(contentRootPath, siteLayout.OutputFolderName);
var isDevelopment = builder.Environment.IsDevelopment();

if (args.Contains("--finalize-offline", StringComparer.Ordinal))
{
    OfflineBundleGenerator.Generate(
        productionOutputPath,
        Path.Combine(builder.Environment.ContentRootPath, "Offline", "service-worker.template.js"));
    return;
}

// Two materials that share a file name would share one article URL and one PDF
// name. Fail before any generation starts, and name both paths.
MaterialLayout.ValidateUniqueSlugs(Path.GetFullPath(
    Path.Combine(contentRootPath, siteLayout.MaterialsDirectory)));

var courseMetadataProvider = new CourseMetadataProvider(
    Path.GetFullPath(Path.Combine(contentRootPath, siteLayout.CoursesDirectory)));

builder.Services.AddBlazorStaticService(opt =>
{
    opt.OutputFolderPath = productionOutputPath;
    opt.SuppressFileGeneration = isDevelopment;
    // BlazorStatic combines relative ignore paths with the output path twice.
    opt.IgnoredPathsOnContentCopy.Add(Path.Combine(productionOutputPath, "offline-manifest.json"));
    opt.IgnoredPathsOnContentCopy.Add(Path.Combine(productionOutputPath, "offline-manifest.json.gz"));
    opt.IgnoredPathsOnContentCopy.Add(Path.Combine(productionOutputPath, "service-worker.js"));
    opt.IgnoredPathsOnContentCopy.Add(Path.Combine(productionOutputPath, "service-worker.js.gz"));
    opt.IgnoredPathsOnContentCopy.Add(Path.Combine(productionOutputPath, "js", "__tests__"));
    // wwwroot/pdfs reaches the output with the rest of wwwroot. A layout that
    // generates its PDFs elsewhere publishes them to the same pdfs/ URL.
    if (!siteLayout.PublishesPdfsFromWwwroot)
        opt.ContentToCopyToOutput.Add(new ContentToCopy(
            Path.Combine(contentRootPath, siteLayout.PdfOutputDirectory), "pdfs"));
})
.AddBlazorStaticContentService<CourseFrontMatter>(opt =>
{
    opt.ContentPath = WebsiteKeys.Materials.SourcePath;
    opt.Tags.TagsPageUrl = WebsiteKeys.Materials.TagPageUrl;
    opt.PageUrl = WebsiteKeys.Materials.UrlPrefix;
    opt.AfterContentParsedAndAddedAction = (svc, content) =>
        WebsiteKeys.PrepareArticlePages(
            svc, content, Path.GetFullPath(Path.Combine(contentRootPath, siteLayout.MaterialsDirectory)), courseMetadataProvider);
})
.AddBlazorStaticContentService<ProjectFrontMatter>(opt =>
{
    opt.ContentPath = WebsiteKeys.Projects.SourcePath;
    opt.Tags.TagsPageUrl = WebsiteKeys.Projects.TagPageUrl;
    opt.PageUrl = WebsiteKeys.DisabledPage;
    opt.AfterContentParsedAndAddedAction = WebsiteKeys.RemovePostPages;
})
.AddBlazorStaticContentService<BookingFrontmatter>(opt =>
{
    opt.ContentPath = WebsiteKeys.Bookings.SourcePath;
    opt.Tags.TagsPageUrl = WebsiteKeys.DisabledPage;
    opt.PageUrl = WebsiteKeys.DisabledPage;
    opt.Tags.AddTagPagesFromPosts = false;
    opt.AfterContentParsedAndAddedAction = WebsiteKeys.RemovePostPages;
})
.AddBlazorStaticContentService<CalendarEventFrontmatter>(opt =>
{
    opt.ContentPath = WebsiteKeys.CalendarEvents.SourcePath;
    opt.Tags.TagsPageUrl = WebsiteKeys.DisabledPage;
    opt.PageUrl = WebsiteKeys.DisabledPage;
    opt.Tags.AddTagPagesFromPosts = false;
    opt.AfterContentParsedAndAddedAction = WebsiteKeys.RemovePostPages;
})
.AddBlazorStaticContentService<FAQFrontmatter>(opt =>
{
    opt.ContentPath = WebsiteKeys.FAQs.SourcePath;
    opt.Tags.TagsPageUrl = WebsiteKeys.FAQs.PageUrl;
    opt.PageUrl = WebsiteKeys.DisabledPage;
    opt.Tags.AddTagPagesFromPosts = false;
    opt.AfterContentParsedAndAddedAction = WebsiteKeys.RemovePostPages;
});

builder.Services.AddRazorComponents();

// Load configurable values from appsettings.json
WebsiteKeys.BlogLead = builder.Configuration.GetValue<string>("BlogLead") ?? WebsiteKeys.BlogLead;

var holidaysProvider = new HolidaysProvider();
await holidaysProvider.InitializeAsync();
builder.Services.AddSingleton(holidaysProvider);

builder.Services.AddSingleton<CourseContentProvider>();
builder.Services.AddSingleton(courseMetadataProvider);
builder.Services.AddSingleton<FAQContentProvider>();
builder.Services.AddSingleton<BookingContentProvider>();
builder.Services.AddSingleton<FrontmatterStatusService>();
builder.Services.AddSingleton<CalendarEventProvider>();

// PDF generation services
var markdownPipelineRoot = Path.Combine(
    builder.Environment.ContentRootPath, "Dependencies", "RensMarkdownTemplates");
var pdfOptions = new PdfGeneratorOptions
{
    ContentRoot = builder.Environment.ContentRootPath,
    PipelineRoot = markdownPipelineRoot,
    MaterialsDirectory = siteLayout.MaterialsDirectory,
    ArtifactsDirectory = siteLayout.PdfArtifactsDirectory,
    OutputDirectory = siteLayout.PdfOutputDirectory
};
var pdfManifest = new PdfGenerationManifest();
builder.Services.AddSingleton(pdfManifest);
builder.Services.AddSingleton(pdfOptions);
builder.Services.AddSingleton<IProcessRunner>(sp => new SystemProcessRunner());
builder.Services.AddSingleton<IToolchainProvider>(
    sp => new ToolchainProvider(pdfOptions));
builder.Services.AddSingleton<IPdfCacheService, PdfCacheService>();
builder.Services.AddSingleton<IMermaidRenderer, MermaidRenderer>();
builder.Services.AddSingleton<PdfGeneratorService>(sp =>
{
    var toolchain = sp.GetRequiredService<IToolchainProvider>();
    var runner = sp.GetRequiredService<IProcessRunner>();
    var mermaid = sp.GetRequiredService<IMermaidRenderer>();
    var cache = sp.GetRequiredService<IPdfCacheService>();
    var manifest = sp.GetRequiredService<PdfGenerationManifest>();
    return new PdfGeneratorService(toolchain, runner, mermaid, cache, manifest, pdfOptions);
});

var menuFilePath = Path.Combine(builder.Environment.ContentRootPath, "menu.json");
builder.Services.AddSingleton(new MenuConfigService(menuFilePath));

var app = builder.Build();

// Run PDF generation before middleware and BlazorStatic.
// Must not fail the build. Catch all exceptions and log warnings.
try
{
    var pdfGenerator = app.Services.GetRequiredService<PdfGeneratorService>();
    var pdfLogger = app.Services.GetRequiredService<ILogger<PdfGeneratorService>>();
    await pdfGenerator.RunAsync(pdfLogger);
}
catch (Exception ex)
{
    var logger = app.Services.GetRequiredService<ILogger<Program>>();
    logger.LogWarning(ex, "PDF generation failed. Materials without a downloadLink lose their Download action.");
}

// Configure the HTTP request pipeline.
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error", createScopeForErrors: true);
    // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
    app.UseHsts();
}

app.UseHttpsRedirection();

app.UseStaticFiles();
app.UseAntiforgery();

app.MapRazorComponents<App>();

if (!isDevelopment)
    ProductionOutput.Reset(contentRootPath, siteLayout.OutputFolderName);

siteLayout.RunWithContentWorkingDirectory(() =>
    app.UseBlazorStaticGenerator(shutdownApp: !app.Environment.IsDevelopment()));

app.Run();

if (!isDevelopment)
{
    siteLayout.RemoveForeignPdfs(contentRootPath, productionOutputPath);
    OfflineBundleGenerator.Generate(
        productionOutputPath,
        Path.Combine(contentRootPath, "Offline", "service-worker.template.js"));
}

/// <summary>
/// Where one static build reads its content and writes its files. The e2e
/// profile keeps every generated path apart from production: the PDF cache
/// prunes each slug it does not see, so a shared cache would delete real PDFs.
/// </summary>
internal sealed record SiteLayout(
    string ContentRoot,
    string OutputFolderName,
    string PdfArtifactsDirectory,
    string PdfOutputDirectory)
{
    internal static readonly SiteLayout Production = new(
        "Content", "output", "artifacts", Path.Combine("wwwroot", "pdfs"));

    internal static readonly SiteLayout EndToEndFixture = new(
        "tests/fixtures/site/Content",
        "output-e2e",
        Path.Combine("artifacts", "e2e-site"),
        Path.Combine("artifacts", "e2e-site", "pdfs"));

    // The relative fixture uses the production Content path. Its build script copies
    // the fixture tree into bin/Content, so BlazorStatic and the PDF generator read
    // the same relative path production uses. The PDF output and cache stay apart.
    internal static readonly SiteLayout RelativeFixture = new(
        "Content",
        "output-e2e-relative",
        Path.Combine("artifacts", "e2e-site-relative"),
        Path.Combine("artifacts", "e2e-site-relative", "pdfs"));

    internal string MaterialsDirectory => this == RelativeFixture
        ? Path.Combine(AppContext.BaseDirectory, "Content", "Materials")
        : Path.Combine(ContentRoot, "Materials");

    internal string CoursesDirectory => this == RelativeFixture
        ? Path.Combine(AppContext.BaseDirectory, "Content", "Courses")
        : Path.Combine(ContentRoot, "Courses");

    // BlazorStatic resolves a relative ContentPath against the bin folder when parsing
    // posts, but UseBlazorStaticContent passes Path.GetFullPath(ContentPath) to
    // PhysicalFileProvider against Environment.CurrentDirectory. Production and the
    // relative fixture use that relative path. The absolute e2e fixture does not copy
    // its tree to bin, so it passes an absolute path.
    internal string ContentPathFor(string contentRootPath) => this == EndToEndFixture
        ? Path.GetFullPath(Path.Combine(contentRootPath, ContentRoot))
        : ContentRoot;

    internal string? ContentWorkingDirectory => this == RelativeFixture
        ? AppContext.BaseDirectory
        : null;

    internal void RunWithContentWorkingDirectory(Action action) =>
        RunWithContentWorkingDirectory(action, ContentWorkingDirectory);

    internal static void RunWithContentWorkingDirectory(Action action, string? targetDirectory)
    {
        if (targetDirectory is null)
        {
            action();
            return;
        }

        var previousDirectory = Environment.CurrentDirectory;
        Environment.CurrentDirectory = targetDirectory;
        try
        {
            action();
        }
        finally
        {
            Environment.CurrentDirectory = previousDirectory;
        }
    }

    internal bool PublishesPdfsFromWwwroot => PdfOutputDirectory == Production.PdfOutputDirectory;

    /// <summary>
    /// Delete each published PDF that this layout did not generate. wwwroot/pdfs
    /// reaches every output with the rest of wwwroot, and a per-file
    /// IgnoredPathsOnContentCopy entry does not stop it. Without this step a
    /// fixture page could link a live material's PDF.
    /// </summary>
    internal void RemoveForeignPdfs(string contentRootPath, string outputPath)
    {
        if (PublishesPdfsFromWwwroot) return;

        var published = Path.Combine(outputPath, "pdfs");
        if (!Directory.Exists(published)) return;

        var generated = Path.Combine(contentRootPath, PdfOutputDirectory);
        var own = Directory.Exists(generated)
            ? Directory.EnumerateFiles(generated).Select(Path.GetFileName).ToHashSet(StringComparer.OrdinalIgnoreCase)
            : [];
        foreach (var file in Directory.EnumerateFiles(published))
        {
            if (!own.Contains(Path.GetFileName(file))) File.Delete(file);
        }
    }

    internal static SiteLayout FromProfile(string? profile) => profile switch
    {
        null or "" => Production,
        "e2e" => EndToEndFixture,
        "e2e-relative" => RelativeFixture,
        _ => throw new InvalidOperationException($"Unknown SITE_PROFILE '{profile}'. Set it to 'e2e', 'e2e-relative', or leave it unset.")
    };
}

internal static class ProductionOutput
{
    internal static void Reset(string contentRootPath, string folderName = "output")
    {
        var outputPath = Resolve(contentRootPath, folderName);
        if (Directory.Exists(outputPath)) Directory.Delete(outputPath, recursive: true);
        Directory.CreateDirectory(outputPath);
    }

    internal static string Resolve(string contentRootPath, string folderName = "output")
    {
        // Reset deletes this folder recursively, so accept only the known outputs.
        if (folderName != SiteLayout.Production.OutputFolderName
            && folderName != SiteLayout.EndToEndFixture.OutputFolderName
            && folderName != SiteLayout.RelativeFixture.OutputFolderName)
            throw new InvalidOperationException($"Refusing unknown output folder: '{folderName}'");

        var fullContentRoot = Path.GetFullPath(contentRootPath);
        var contentRootRoot = Path.GetPathRoot(fullContentRoot);
        if (!string.Equals(fullContentRoot, contentRootRoot, StringComparison.OrdinalIgnoreCase))
            fullContentRoot = Path.TrimEndingDirectorySeparator(fullContentRoot);
        var outputPath = Path.GetFullPath(Path.Combine(fullContentRoot, folderName));
        var pathRoot = Path.GetPathRoot(outputPath);
        var parentPath = Directory.GetParent(outputPath)?.FullName;

        if (string.Equals(fullContentRoot, contentRootRoot, StringComparison.OrdinalIgnoreCase)
            || string.Equals(Path.GetFileName(fullContentRoot), folderName, StringComparison.OrdinalIgnoreCase)
            || string.IsNullOrWhiteSpace(parentPath)
            || string.Equals(outputPath, pathRoot, StringComparison.OrdinalIgnoreCase)
            || !string.Equals(parentPath, fullContentRoot, StringComparison.OrdinalIgnoreCase)
            || !string.Equals(Path.GetFileName(outputPath), folderName, StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException($"Refusing unsafe production output path: {outputPath}");

        return outputPath;
    }
}

public static class WebsiteKeys
{
    // --- GLOBAL SETTINGS ---
    public const string GitHubRepo = "https://github.com/WhiteLicorice/Ren-s-Courses";
    public const string AuthorGitHub = "https://github.com/WhiteLicorice";
    public const string Title = "Ren's Courses";
    public static string BlogLead { get; set; } = "Ren's Courses is a headless Learning Management System designed for CS units I handle under the University of the Philippines Visayas, Division of Physical Sciences and Mathematics.";

    public static string VersionedAsset(string path)
    {
        var assetPath = FindAsset(path);
        if (assetPath is null) return path;

        using var stream = File.OpenRead(assetPath);
        var hash = Convert.ToHexString(SHA256.HashData(stream))[..12].ToLowerInvariant();
        return $"{path}?v={hash}";
    }

    internal static string? FindAsset(string? path)
    {
        if (string.IsNullOrWhiteSpace(path)) return null;
        if (path.Contains('\\', StringComparison.Ordinal)
            || path.Contains('?', StringComparison.Ordinal)
            || path.Contains('#', StringComparison.Ordinal))
            return null;
        if (Path.IsPathRooted(path) || path.StartsWith('/'))
            return null;

        var normalized = path.Replace('/', Path.DirectorySeparatorChar);
        if (TryResolveContainedAsset(Directory.GetCurrentDirectory(), normalized) is { } workingDirectoryPath)
            return workingDirectoryPath;

        for (var directory = new DirectoryInfo(AppContext.BaseDirectory);
             directory is not null;
             directory = directory.Parent)
        {
            if (TryResolveContainedAsset(directory.FullName, normalized) is { } candidate)
                return candidate;
        }

        return null;
    }

    private static string? TryResolveContainedAsset(string baseDir, string normalized)
    {
        var wwwrootRoot = Path.GetFullPath(Path.Combine(baseDir, "wwwroot"));
        var candidate = Path.GetFullPath(Path.Combine(wwwrootRoot, normalized));
        var relative = Path.GetRelativePath(wwwrootRoot, candidate);
        if (Path.IsPathRooted(relative)
            || relative.Equals("..", StringComparison.Ordinal)
            || relative.StartsWith($"..{Path.DirectorySeparatorChar}", StringComparison.Ordinal))
            return null;

        return File.Exists(candidate) ? candidate : null;
    }

    // Non-empty placeholder for content types where individual pages are not needed.
    // Generation of individual post pages is suppressed via AfterContentParsedAndAddedAction.
    public const string DisabledPage = "_disabled";

    // --- DOMAIN SPECIFIC KEYS ---
    // Set once at startup from the SiteLayout. Every SourcePath below derives from it.
    public static string ContentRoot { get; set; } = SiteLayout.Production.ContentRoot;

    public static class Courses
    {
        public const string PageUrl = "courses";
    }

    public static class Materials
    {
        public static string SourcePath => $"{ContentRoot}/Materials";
        public const string TagPageUrl = "materials";
        public const string UrlPrefix = "articles";
    }

    public static class Projects
    {
        public static string SourcePath => $"{ContentRoot}/Projects";
        public const string TagPageUrl = "projects";
    }

    public static class Bookings
    {
        public static string SourcePath => $"{ContentRoot}/Bookings";
    }

    public static class CalendarEvents
    {
        public static string SourcePath => $"{ContentRoot}/Events";
    }

    public static class FAQs
    {
        public static string SourcePath => $"{ContentRoot}/FAQs";
        public const string PageUrl = "faqs";
    }

    // AfterContentParsedAndAddedAction callback: removes individual post pages
    // for content types that only need the listing page, not detail pages.
    // BlazorStatic v1.0.0-beta.17 has no built-in option to skip individual page
    // generation, so we remove them post-parse via this hook.
    internal static void RemovePostPages<T>(BlazorStaticService svc, BlazorStaticContentService<T> contentService) where T : class, IFrontMatter, new()
    {
        // Uses contentService.Options.PageUrl for prefix matching instead of
        // the DisabledPage constant. This is more robust because it directly
        // references the service's own PageUrl, which is the actual prefix used
        // when auto-generating individual post pages.
        var prefix = contentService.Options.PageUrl + "/";
        var pagesToRemove = svc.Options.PagesToGenerate
            .Where(p => p.Url.StartsWith(prefix, StringComparison.Ordinal))
            .ToList();
        foreach (var page in pagesToRemove)
            svc.Options.PagesToGenerate.Remove(page);
    }

    // AfterContentParsedAndAddedAction callback: restores the flat article URL
    // for a nested material, then drops article pages for posts that are not
    // visible (inactive course, future release, or out-of-window untagged post).
    // Listing and tag pages are untouched. Mirrors CourseContentProvider.GetVisiblePosts.
    internal static void PrepareArticlePages(
        BlazorStaticService svc, BlazorStaticContentService<CourseFrontMatter> contentService,
        string materialsDirectory, CourseMetadataProvider? metadataProvider = null)
    {
        MaterialLayout.Normalize(svc, contentService, materialsDirectory);
        RemoveHiddenArticlePages(svc, contentService);
        AddEffectiveTagPages(svc, contentService);
        AddCoursePages(svc, contentService, metadataProvider);
    }

    internal static void AddCoursePages(
        BlazorStaticService svc,
        BlazorStaticContentService<CourseFrontMatter> contentService,
        CourseMetadataProvider? metadataProvider)
    {
        var normalizedCoursesPageUrl = Courses.PageUrl.TrimEnd('/');
        var visiblePosts = new CourseContentProvider(contentService).GetVisiblePosts().ToList();

        var rawCourseKeys = new List<string>();
        if (metadataProvider is not null)
        {
            foreach (var key in metadataProvider.AllMetadata.Keys)
            {
                var baseKey = CourseMetadataProvider.GetBaseCourseKey(key);
                if (!string.IsNullOrWhiteSpace(baseKey) && BuildTimeProvider.IsCourseVisibleInCatalog(baseKey))
                    rawCourseKeys.Add(baseKey);
            }
        }

        foreach (var post in visiblePosts)
        {
            foreach (var key in CourseIdentity.GetFilterCourseKeys(post.FrontMatter.Tags, post.FrontMatter.Type))
            {
                var baseKey = CourseMetadataProvider.GetBaseCourseKey(key);
                if (!string.IsNullOrWhiteSpace(baseKey) && BuildTimeProvider.IsCourseVisibleInCatalog(baseKey))
                    rawCourseKeys.Add(baseKey);
            }
        }

        foreach (var rawKey in rawCourseKeys)
        {
            if (Path.IsPathRooted(rawKey)
                || !CourseIdentity.IsValidRouteKey(rawKey)
                || MaterialLayout.UrlSlugProblem(rawKey) is not null)
            {
                var problem = MaterialLayout.UrlSlugProblem(rawKey) ?? "invalid route key";
                throw new InvalidOperationException(
                    $"Invalid course route key '{rawKey}': {problem}.");
            }
        }

        var routeKeys = rawCourseKeys
            .Select(k => k.ToLowerInvariant())
            .Distinct(StringComparer.Ordinal)
            .OrderBy(k => k, StringComparer.Ordinal)
            .ToList();
        var validKeySet = routeKeys.ToHashSet(StringComparer.OrdinalIgnoreCase);

        var prefix = normalizedCoursesPageUrl + "/";
        var stalePages = svc.Options.PagesToGenerate
            .Where(p => p.Url.StartsWith(prefix, StringComparison.OrdinalIgnoreCase)
                && !validKeySet.Contains(p.Url[prefix.Length..]))
            .ToList();
        foreach (var stale in stalePages)
            svc.Options.PagesToGenerate.Remove(stale);

        var existing = svc.Options.PagesToGenerate
            .Select(p => p.Url)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var coursePageRoot = Path.GetFullPath(normalizedCoursesPageUrl);
        foreach (var key in routeKeys)
        {
            var outputFile = Path.Combine(normalizedCoursesPageUrl, $"{key}.html");
            var fullOutputPath = Path.GetFullPath(outputFile);
            var relativeOutputPath = Path.GetRelativePath(coursePageRoot, fullOutputPath);
            if (Path.IsPathRooted(relativeOutputPath)
                || relativeOutputPath.Equals("..", StringComparison.Ordinal)
                || relativeOutputPath.StartsWith($"..{Path.DirectorySeparatorChar}", StringComparison.Ordinal))
            {
                throw new InvalidOperationException(
                    $"Course route key '{key}' resolves outside '{normalizedCoursesPageUrl}'.");
            }

            var url = $"{normalizedCoursesPageUrl}/{key}";
            if (existing.Add(url))
            {
                svc.Options.PagesToGenerate.Add(new PageToGenerate(
                    url,
                    outputFile,
                    null));
            }
        }
    }

    internal static void AddEffectiveTagPages(
        BlazorStaticService svc, BlazorStaticContentService<CourseFrontMatter> contentService)
    {
        if (!contentService.Options.Tags.AddTagPagesFromPosts)
            return;

        var tagPageUrl = contentService.Options.Tags.TagsPageUrl;
        if (string.IsNullOrWhiteSpace(tagPageUrl))
            return;

        var normalizedTagPageUrl = tagPageUrl.TrimEnd('/');
        var visiblePosts = new CourseContentProvider(contentService).GetVisiblePosts().ToList();
        var rawRouteKeys = visiblePosts
            .SelectMany(p => CourseIdentity.GetFilterCourseKeys(p.FrontMatter.Tags, p.FrontMatter.Type))
            .ToList();

        foreach (var rawKey in rawRouteKeys)
        {
            if (Path.IsPathRooted(rawKey)
                || !CourseIdentity.IsValidRouteKey(rawKey)
                || MaterialLayout.UrlSlugProblem(rawKey) is not null)
            {
                var problem = MaterialLayout.UrlSlugProblem(rawKey) ?? "invalid route key";
                throw new InvalidOperationException(
                    $"Invalid tag route key '{rawKey}': {problem}.");
            }
        }

        var routeKeys = rawRouteKeys
            .Select(k => k.ToLowerInvariant())
            .Distinct(StringComparer.Ordinal)
            .OrderBy(k => k, StringComparer.Ordinal)
            .ToList();
        var visibleKeySet = routeKeys.ToHashSet(StringComparer.OrdinalIgnoreCase);

        var prefix = normalizedTagPageUrl + "/";
        var stalePages = svc.Options.PagesToGenerate
            .Where(p => p.Url.StartsWith(prefix, StringComparison.OrdinalIgnoreCase)
                && !visibleKeySet.Contains(p.Url[prefix.Length..]))
            .ToList();
        foreach (var stale in stalePages)
            svc.Options.PagesToGenerate.Remove(stale);

        var existing = svc.Options.PagesToGenerate
            .Select(p => p.Url)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var tagPageRoot = Path.GetFullPath(normalizedTagPageUrl);
        foreach (var key in routeKeys)
        {
            var outputFile = Path.Combine(normalizedTagPageUrl, $"{key}.html");
            var fullOutputPath = Path.GetFullPath(outputFile);
            var relativeOutputPath = Path.GetRelativePath(tagPageRoot, fullOutputPath);
            if (Path.IsPathRooted(relativeOutputPath)
                || relativeOutputPath.Equals("..", StringComparison.Ordinal)
                || relativeOutputPath.StartsWith($"..{Path.DirectorySeparatorChar}", StringComparison.Ordinal))
            {
                throw new InvalidOperationException(
                    $"Tag route key '{key}' resolves outside '{normalizedTagPageUrl}'.");
            }

            var url = $"{normalizedTagPageUrl}/{key}";
            if (existing.Add(url))
            {
                svc.Options.PagesToGenerate.Add(new PageToGenerate(
                    url,
                    outputFile,
                    null));
            }
        }
    }

    internal static void RemoveHiddenArticlePages(
        BlazorStaticService svc, BlazorStaticContentService<CourseFrontMatter> contentService)
    {
        var prefix = contentService.Options.PageUrl + "/";
        var visibleUrls = new CourseContentProvider(contentService)
            .GetVisiblePosts()
            .Select(p => p.Url)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        var pagesToRemove = svc.Options.PagesToGenerate
            .Where(p => p.Url.StartsWith(prefix, StringComparison.Ordinal)
                && !visibleUrls.Contains(p.Url[prefix.Length..]))
            .ToList();
        foreach (var page in pagesToRemove)
            svc.Options.PagesToGenerate.Remove(page);
    }
}
