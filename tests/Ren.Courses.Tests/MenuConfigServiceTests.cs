using System.Text.Json;
using BlazorStaticMinimalBlog.Components;
using BlazorStaticMinimalBlog.Services;

namespace Ren.Courses.Tests;

public class MenuConfigServiceTests
{
    [Fact]
    public void Constructor_LoadsItemsCaseInsensitivelyWithDefaultAndExplicitTargets()
    {
        using var temp = new TempFile("""
            [
              { "name": "Materials", "link": "materials" },
              { "NAME": "Repository", "LINK": "https://example.test/repo", "target": "_blank" }
            ]
            """);

        var service = new MenuConfigService(temp.Path);

        Assert.Equal(2, service.Items.Count);
        Assert.Equal("Materials", service.Items[0].Name);
        Assert.Equal("materials", service.Items[0].Link);
        Assert.Equal("_self", service.Items[0].Target);
        Assert.Null(service.Items[0].Icon);

        Assert.Equal("Repository", service.Items[1].Name);
        Assert.Equal("https://example.test/repo", service.Items[1].Link);
        Assert.Equal("_blank", service.Items[1].Target);
    }

    [Fact]
    public void Constructor_ParsesKnownIconsCaseInsensitivelyAndIgnoresUnknownIcons()
    {
        using var temp = new TempFile("""
            [
              { "name": "GitHub", "link": "https://example.test/gh", "icon": "github" },
              { "name": "Drive", "link": "https://example.test/drive", "icon": "DRIVE" },
              { "name": "Unknown", "link": "https://example.test/other", "icon": "not-an-icon" }
            ]
            """);

        var service = new MenuConfigService(temp.Path);

        Assert.Equal(Svg.Icons.Github, service.Items[0].Icon);
        Assert.Equal(Svg.Icons.Drive, service.Items[1].Icon);
        Assert.Null(service.Items[2].Icon);
    }

    [Theory]
    [InlineData("[]")]
    [InlineData("null")]
    public void Constructor_EmptyOrNullJsonArray_ReturnsEmptyItems(string json)
    {
        using var temp = new TempFile(json);

        var service = new MenuConfigService(temp.Path);

        Assert.Empty(service.Items);
    }

    [Fact]
    public void Constructor_MissingFile_ThrowsFileNotFoundException()
    {
        var missingPath = Path.Combine(Path.GetTempPath(), $"missing-menu-{Guid.NewGuid():N}.json");

        Assert.Throws<FileNotFoundException>(() => new MenuConfigService(missingPath));
    }

    [Fact]
    public void Constructor_InvalidJson_ThrowsJsonException()
    {
        using var temp = new TempFile("{ not valid json");

        Assert.Throws<JsonException>(() => new MenuConfigService(temp.Path));
    }

    private sealed class TempFile : IDisposable
    {
        public string Path { get; }

        public TempFile(string content)
        {
            Path = System.IO.Path.Combine(
                System.IO.Path.GetTempPath(),
                $"ren-courses-menu-{Guid.NewGuid():N}.json");
            File.WriteAllText(Path, content);
        }

        public void Dispose()
        {
            if (File.Exists(Path))
                File.Delete(Path);
        }
    }
}
