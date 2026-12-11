using System.Reflection;
using System.Runtime.CompilerServices;
using BlazorStatic;
using BlazorStatic.Services;
using Microsoft.Extensions.FileProviders;

namespace Ren.Courses.Tests;

[Collection("BuildTimeProvider")]
public class ProgramTests
{
    [Fact]
    public void ResolveProductionOutputPath_returns_only_the_output_child()
    {
        using var fixture = new OutputFixture();

        var outputPath = ResolveProductionOutputPath(fixture.Root);

        Assert.Equal(Path.Combine(fixture.Root, "output"), outputPath);
    }

    [Fact]
    public void ResolveProductionOutputPath_accepts_content_root_with_trailing_separator()
    {
        using var fixture = new OutputFixture();
        var rootWithTrailingSeparator = fixture.Root + Path.DirectorySeparatorChar;

        var outputPath = ResolveProductionOutputPath(rootWithTrailingSeparator);

        Assert.Equal(Path.Combine(fixture.Root, "output"), outputPath);
    }

    [Fact]
    public void ResolveProductionOutputPath_rejects_drive_and_output_roots()
    {
        var driveRoot = Path.GetPathRoot(Environment.CurrentDirectory)!;
        Assert.Throws<InvalidOperationException>(() => ResolveProductionOutputPath(driveRoot));

        using var fixture = new OutputFixture(Path.Combine(
            Path.GetTempPath(), $"ren-courses-output-root-{Guid.NewGuid():N}", "output"));
        Assert.Throws<InvalidOperationException>(() => ResolveProductionOutputPath(fixture.Root));
    }

    [Fact]
    public void ResetProductionOutput_removes_stale_files_and_preserves_siblings()
    {
        using var fixture = new OutputFixture();
        var outputPath = Path.Combine(fixture.Root, "output");
        Directory.CreateDirectory(outputPath);
        File.WriteAllText(Path.Combine(outputPath, "stale.html"), "stale");
        var siblingPath = Path.Combine(fixture.Root, "keep.txt");
        File.WriteAllText(siblingPath, "keep");

        ResetProductionOutput(fixture.Root);

        Assert.True(Directory.Exists(outputPath));
        Assert.False(File.Exists(Path.Combine(outputPath, "stale.html")));
        Assert.True(File.Exists(siblingPath));
    }

    [Fact]
    public void ResolveOutputPath_accepts_the_fixture_site_folder()
    {
        using var fixture = new OutputFixture();

        var outputPath = ProductionOutput.Resolve(fixture.Root, SiteLayout.EndToEndFixture.OutputFolderName);

        Assert.Equal(Path.Combine(fixture.Root, "output-e2e"), outputPath);
    }

    [Fact]
    public void ResolveOutputPath_accepts_the_relative_fixture_folder()
    {
        using var fixture = new OutputFixture();

        var outputPath = ProductionOutput.Resolve(
            fixture.Root, SiteLayout.RelativeFixture.OutputFolderName);

        Assert.Equal(Path.Combine(fixture.Root, "output-e2e-relative"), outputPath);
    }

    [Theory]
    [InlineData("wwwroot")]
    [InlineData("Content")]
    [InlineData("../output")]
    [InlineData("output/nested")]
    [InlineData("")]
    public void ResolveOutputPath_rejects_any_folder_outside_the_known_outputs(string folderName)
    {
        using var fixture = new OutputFixture();
        Assert.Throws<InvalidOperationException>(() => ProductionOutput.Resolve(fixture.Root, folderName));
    }

    [Fact]
    public void ResetFixtureOutput_leaves_the_production_output_alone()
    {
        using var fixture = new OutputFixture();
        var productionOutput = Path.Combine(fixture.Root, "output");
        Directory.CreateDirectory(productionOutput);
        File.WriteAllText(Path.Combine(productionOutput, "index.html"), "real site");

        ProductionOutput.Reset(fixture.Root, SiteLayout.EndToEndFixture.OutputFolderName);

        Assert.True(Directory.Exists(Path.Combine(fixture.Root, "output-e2e")));
        Assert.True(File.Exists(Path.Combine(productionOutput, "index.html")));
    }

    [Fact]
    public void SiteLayout_without_a_profile_is_the_production_layout()
    {
        Assert.Same(SiteLayout.Production, SiteLayout.FromProfile(null));
        Assert.Same(SiteLayout.Production, SiteLayout.FromProfile(""));
        Assert.Equal("Content", SiteLayout.Production.ContentRoot);
        Assert.Equal("output", SiteLayout.Production.OutputFolderName);
    }

    [Fact]
    public void SiteLayout_production_keeps_the_pdf_generator_defaults()
    {
        // Production must behave exactly as it did before the layout existed.
        var defaults = new RensMarkdownTemplates.PdfGeneratorOptions { ContentRoot = ".", PipelineRoot = "." };

        Assert.Equal(defaults.MaterialsDirectory, SiteLayout.Production.MaterialsDirectory);
        Assert.Equal(defaults.ArtifactsDirectory, SiteLayout.Production.PdfArtifactsDirectory);
        Assert.Equal(defaults.OutputDirectory, SiteLayout.Production.PdfOutputDirectory);
    }

    [Fact]
    public void SiteLayout_e2e_profile_isolates_every_generated_path()
    {
        // The PDF cache prunes every slug it does not see. A fixture build that
        // shared the production cache or PDF folder would delete the real PDFs.
        var e2e = SiteLayout.FromProfile("e2e");
        var production = SiteLayout.Production;

        Assert.Same(SiteLayout.EndToEndFixture, e2e);
        Assert.NotEqual(production.ContentRoot, e2e.ContentRoot);
        Assert.NotEqual(production.OutputFolderName, e2e.OutputFolderName);
        Assert.NotEqual(production.PdfArtifactsDirectory, e2e.PdfArtifactsDirectory);
        Assert.NotEqual(production.PdfOutputDirectory, e2e.PdfOutputDirectory);
        Assert.False(e2e.PdfOutputDirectory.StartsWith("wwwroot", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public void SiteLayout_content_path_stays_relative_for_production_and_the_relative_fixture()
    {
        // BlazorStatic resolves a relative ContentPath against the bin folder. The
        // relative fixture copies its tree there. The absolute e2e fixture does not.
        var root = Path.Combine(Path.GetTempPath(), "repo");

        Assert.Equal("Content", SiteLayout.Production.ContentPathFor(root));
        Assert.Equal("Content", SiteLayout.RelativeFixture.ContentPathFor(root));
        Assert.Equal(
            Path.GetFullPath(Path.Combine(root, "tests", "fixtures", "site", "Content")),
            SiteLayout.EndToEndFixture.ContentPathFor(root));
    }

    [Fact]
    public void SiteLayout_relative_fixture_reads_the_bin_content_tree()
    {
        Assert.True(Path.IsPathRooted(SiteLayout.RelativeFixture.MaterialsDirectory));
        Assert.EndsWith(Path.Combine("Content", "Materials"),
            SiteLayout.RelativeFixture.MaterialsDirectory);
    }

    [Fact]
    public void SiteLayout_relative_fixture_isolates_the_generated_paths()
    {
        var relative = SiteLayout.RelativeFixture;
        var production = SiteLayout.Production;

        Assert.NotEqual(production.OutputFolderName, relative.OutputFolderName);
        Assert.NotEqual(production.PdfArtifactsDirectory, relative.PdfArtifactsDirectory);
        Assert.NotEqual(production.PdfOutputDirectory, relative.PdfOutputDirectory);
    }

    [Fact]
    public void SiteLayout_e2e_removes_every_pdf_it_did_not_generate()
    {
        // wwwroot/pdfs reaches every output with the rest of wwwroot. A fixture
        // page must not be able to link a live material's PDF.
        using var fixture = new OutputFixture();
        var generated = Path.Combine(fixture.Root, SiteLayout.EndToEndFixture.PdfOutputDirectory);
        var published = Path.Combine(fixture.Root, "output-e2e", "pdfs");
        Directory.CreateDirectory(generated);
        Directory.CreateDirectory(published);
        File.WriteAllText(Path.Combine(generated, "fixture.abc.pdf"), "fixture");
        File.WriteAllText(Path.Combine(published, "fixture.abc.pdf"), "fixture");
        File.WriteAllText(Path.Combine(published, "live-material.def.pdf"), "live");

        SiteLayout.EndToEndFixture.RemoveForeignPdfs(fixture.Root, Path.Combine(fixture.Root, "output-e2e"));

        Assert.Equal(["fixture.abc.pdf"], Directory.GetFiles(published).Select(Path.GetFileName));
    }

    [Fact]
    public void SiteLayout_production_keeps_every_published_pdf()
    {
        using var fixture = new OutputFixture();
        var published = Path.Combine(fixture.Root, "output", "pdfs");
        Directory.CreateDirectory(published);
        File.WriteAllText(Path.Combine(published, "material.abc.pdf"), "real");

        SiteLayout.Production.RemoveForeignPdfs(fixture.Root, Path.Combine(fixture.Root, "output"));

        Assert.True(File.Exists(Path.Combine(published, "material.abc.pdf")));
    }

    [Fact]
    public void SiteLayout_rejects_an_unknown_profile()
    {
        Assert.Throws<InvalidOperationException>(() => SiteLayout.FromProfile("staging"));
    }

    [Fact]
    public void SiteLayout_relative_fixture_sets_content_working_directory_to_base_directory()
    {
        Assert.Null(SiteLayout.Production.ContentWorkingDirectory);
        Assert.Null(SiteLayout.EndToEndFixture.ContentWorkingDirectory);
        Assert.Equal(AppContext.BaseDirectory, SiteLayout.RelativeFixture.ContentWorkingDirectory);
    }

    [Fact]
    public void SiteLayout_production_and_e2e_do_not_change_content_working_directory()
    {
        var original = Environment.CurrentDirectory;
        string? observedProduction = null;
        string? observedE2e = null;

        SiteLayout.Production.RunWithContentWorkingDirectory(() => observedProduction = Environment.CurrentDirectory);
        SiteLayout.EndToEndFixture.RunWithContentWorkingDirectory(() => observedE2e = Environment.CurrentDirectory);

        Assert.Equal(original, observedProduction);
        Assert.Equal(original, observedE2e);
        Assert.Equal(original, Environment.CurrentDirectory);
    }

    [Fact]
    public void SiteLayout_e2e_content_root_holds_every_content_type()
    {
        var root = Path.Combine(RepoPaths.Root, SiteLayout.EndToEndFixture.ContentRoot);
        foreach (var folder in new[] { "Materials", "Projects", "Events", "FAQs", "Bookings" })
        {
            var path = Path.Combine(root, folder);
            Assert.True(Directory.Exists(path), $"Missing fixture folder {path}");
            Assert.NotEmpty(Directory.GetFiles(path, "*.md", SearchOption.AllDirectories));
        }
    }

    [Fact]
    public void PrepareArticlePages_relative_materials_directory_resolves_against_content_root_not_cwd()
    {
        using var contentFixture = new OutputFixture();
        using var otherCwd = new OutputFixture();

        var expectedMaterialsRoot = Path.GetFullPath(
            Path.Combine(contentFixture.Root, SiteLayout.Production.MaterialsDirectory));
        var imageFullPath = Path.Combine(expectedMaterialsRoot, "nested-unit", "diagram.png");
        Directory.CreateDirectory(Path.GetDirectoryName(imageFullPath)!);
        File.WriteAllText(imageFullPath, "png");

        var originalCwd = Environment.CurrentDirectory;
        try
        {
            Environment.CurrentDirectory = otherCwd.Root;

            var resolved = Path.GetFullPath(
                Path.Combine(contentFixture.Root, SiteLayout.Production.MaterialsDirectory));
            Assert.Equal(expectedMaterialsRoot, resolved);
            Assert.DoesNotContain(otherCwd.Root, resolved, StringComparison.OrdinalIgnoreCase);

            var resolvedRelativeFixture = Path.GetFullPath(
                Path.Combine(contentFixture.Root, SiteLayout.RelativeFixture.MaterialsDirectory));
            Assert.Equal(Path.GetFullPath(SiteLayout.RelativeFixture.MaterialsDirectory), resolvedRelativeFixture);

            var options = new BlazorStaticOptions();
            options.PagesToGenerate.Add(new PageToGenerate(
                "articles/nested-unit/fixture-lesson",
                Path.Combine("articles", "nested-unit", "fixture-lesson.html"),
                null));
            options.ContentToCopyToOutput.Add(new ContentToCopy(
                "Content/Materials/nested-unit/diagram.png",
                "Content/Materials/nested-unit/diagram.png"));

            var svc = (BlazorStaticService)RuntimeHelpers.GetUninitializedObject(typeof(BlazorStaticService));
            var svcOptionsField = typeof(BlazorStaticService)
                .GetFields(BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public)
                .First(f => f.FieldType == typeof(BlazorStaticOptions));
            svcOptionsField.SetValue(svc, options);

            var contentSvc = (BlazorStaticContentService<CourseFrontMatter>)RuntimeHelpers.GetUninitializedObject(
                typeof(BlazorStaticContentService<CourseFrontMatter>));
            var contentOptions = new BlazorStaticContentOptions<CourseFrontMatter>
            {
                PageUrl = "articles",
                ContentPath = "Content/Materials",
            };
            contentOptions.Tags.AddTagPagesFromPosts = false;
            var contentOptionsField = typeof(BlazorStaticContentService<CourseFrontMatter>)
                .GetFields(BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public)
                .First(f => f.FieldType == typeof(BlazorStaticContentOptions<CourseFrontMatter>));
            contentOptionsField.SetValue(contentSvc, contentOptions);

            var post = new Post<CourseFrontMatter>
            {
                Url = "nested-unit/fixture-lesson",
                HtmlContent = $"<p><img src=\"{imageFullPath}\"></p>",
                FrontMatter = new CourseFrontMatter
                {
                    Title = "Fixture Lesson",
                    Published = new DateTime(2026, 3, 1),
                    Tags = ["fixture-course-a"],
                },
            };
            var postsField = typeof(BlazorStaticContentService<CourseFrontMatter>)
                .GetField("<Posts>k__BackingField", BindingFlags.Instance | BindingFlags.NonPublic)!;
            postsField.SetValue(contentSvc, new List<Post<CourseFrontMatter>> { post });

            WebsiteKeys.PrepareArticlePages(svc, contentSvc, resolved);

            Assert.Equal("fixture-lesson", post.Url);
            Assert.Contains("src=\"Content/Materials/nested-unit/diagram.png\"", post.HtmlContent);
            Assert.Equal(
                Path.Combine(contentFixture.Root, "Content", "Materials", "nested-unit", "diagram.png"),
                options.ContentToCopyToOutput[0].SourcePath);
        }
        finally
        {
            Environment.CurrentDirectory = originalCwd;
        }
    }

    private static string ResolveProductionOutputPath(string contentRootPath) =>
        ProductionOutput.Resolve(contentRootPath);

    private static void ResetProductionOutput(string contentRootPath) =>
        ProductionOutput.Reset(contentRootPath);

    private sealed class OutputFixture : IDisposable
    {
        public OutputFixture(string? root = null)
        {
            Root = root ?? Path.Combine(Path.GetTempPath(), $"ren-courses-output-{Guid.NewGuid():N}");
            Directory.CreateDirectory(Root);
        }

        public string Root { get; }

        public void Dispose()
        {
            if (Directory.Exists(Root)) Directory.Delete(Root, recursive: true);
        }
    }
}

[Collection("BuildTimeProvider")]
public class RelativeFixtureStartupTests
{
    private static readonly string[] ContentSubfolders =
        ["Materials", "Projects", "Bookings", "Events", "FAQs", "Courses"];

    [Fact]
    public void RunWithContentWorkingDirectory_resolves_relative_content_without_repo_depot_checkout()
    {
        var tempRoot = Path.Combine(Path.GetTempPath(), $"ren-courses-b032-{Guid.NewGuid():N}");
        var depotlessRepoRoot = Path.Combine(tempRoot, "repo");
        var stagedBaseDir = Path.Combine(tempRoot, "bin");
        Directory.CreateDirectory(Path.Combine(depotlessRepoRoot, "Content"));
        File.WriteAllText(Path.Combine(depotlessRepoRoot, "Content", ".gitkeep"), "");

        foreach (var folder in ContentSubfolders)
        {
            Directory.CreateDirectory(Path.Combine(stagedBaseDir, "Content", folder));
        }

        File.WriteAllText(
            Path.Combine(stagedBaseDir, "Content", "Materials", "fixture-course-a-smoke.md"),
            "---\ntitle: Fixture Smoke\ntags: [fixture-course-a]\n---\nFixture body");

        var originalDirectory = Environment.CurrentDirectory;
        try
        {
            Environment.CurrentDirectory = depotlessRepoRoot;

            Assert.Equal("Content", SiteLayout.RelativeFixture.ContentPathFor(depotlessRepoRoot));
            Assert.StartsWith(AppContext.BaseDirectory, SiteLayout.RelativeFixture.MaterialsDirectory, StringComparison.OrdinalIgnoreCase);
            Assert.StartsWith(AppContext.BaseDirectory, SiteLayout.RelativeFixture.CoursesDirectory, StringComparison.OrdinalIgnoreCase);
            Assert.False(Directory.Exists(Path.Combine(depotlessRepoRoot, "Content", "Materials")));

            var resolvedRoots = new List<string>();
            SiteLayout.RunWithContentWorkingDirectory(() =>
            {
                foreach (var folder in new[] { "Materials", "Projects", "Bookings", "Events", "FAQs" })
                {
                    var fullPath = Path.GetFullPath($"Content/{folder}");
                    using var provider = new PhysicalFileProvider(fullPath);
                    Assert.True(provider.GetDirectoryContents("").Exists);
                    resolvedRoots.Add(fullPath);
                }

                using var materialsProvider = new PhysicalFileProvider(Path.GetFullPath("Content/Materials"));
                Assert.True(materialsProvider.GetFileInfo("fixture-course-a-smoke.md").Exists);
            }, stagedBaseDir);

            Assert.Equal(Path.GetFullPath(depotlessRepoRoot), Path.GetFullPath(Environment.CurrentDirectory));
            Assert.All(resolvedRoots, root =>
                Assert.StartsWith(Path.GetFullPath(Path.Combine(stagedBaseDir, "Content")), root, StringComparison.OrdinalIgnoreCase));
        }
        finally
        {
            Environment.CurrentDirectory = originalDirectory;
            if (Directory.Exists(tempRoot)) Directory.Delete(tempRoot, recursive: true);
        }
    }

    [Fact]
    public void RunWithContentWorkingDirectory_restores_directory_when_action_throws()
    {
        var tempRoot = Path.Combine(Path.GetTempPath(), $"ren-courses-b032-err-{Guid.NewGuid():N}");
        Directory.CreateDirectory(tempRoot);
        var originalDirectory = Environment.CurrentDirectory;

        try
        {
            Assert.Throws<InvalidOperationException>(() =>
                SiteLayout.RunWithContentWorkingDirectory(
                    () => throw new InvalidOperationException("boom"),
                    tempRoot));

            Assert.Equal(Path.GetFullPath(originalDirectory), Path.GetFullPath(Environment.CurrentDirectory));
        }
        finally
        {
            Environment.CurrentDirectory = originalDirectory;
            if (Directory.Exists(tempRoot)) Directory.Delete(tempRoot, recursive: true);
        }
    }
}
