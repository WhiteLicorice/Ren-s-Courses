using BlazorStaticMinimalBlog.Components;
using Bunit;

namespace Ren.Courses.Tests;

public class CourseFilterTests
{
    [Fact]
    public void Render_WithTypes_RendersLabAndLecChipsWithoutAnAllChip()
    {
        using var ctx = new BunitContext();

        var cut = ctx.Render<CourseFilter>(parameters => parameters
            .Add(p => p.Tags, ["cmsc-131"])
            .Add(p => p.Types, ["lab", "lec"]));

        var types = cut.FindAll(".material-type-chip")
            .Select(button => button.GetAttribute("data-type"))
            .ToList();

        Assert.Equal(["lab", "lec"], types);
        Assert.Empty(cut.FindAll(".material-type-chip[data-type=\"all\"]"));
        Assert.Equal("false",
            cut.Find(".material-type-chip[data-type=\"lab\"]").GetAttribute("aria-pressed"));
        Assert.Equal("Lab", cut.Find(".material-type-chip[data-type=\"lab\"]").TextContent.Trim());
        Assert.Equal("Lec", cut.Find(".material-type-chip[data-type=\"lec\"]").TextContent.Trim());
        Assert.Contains("none",
            cut.Find("#material-type-filter-clear").GetAttribute("style"));
    }

    [Fact]
    public void Render_WithTagsAndTypes_PlacesTheTypeFilterBelowTheCourseFilter()
    {
        using var ctx = new BunitContext();

        var cut = ctx.Render<CourseFilter>(parameters => parameters
            .Add(p => p.Tags, ["cmsc-131"])
            .Add(p => p.Types, ["lab", "lec"]));

        var courseIndex = cut.Markup.IndexOf("course-filter-chip", StringComparison.Ordinal);
        var typeIndex = cut.Markup.IndexOf("Filter by material type", StringComparison.Ordinal);

        Assert.True(courseIndex >= 0);
        Assert.True(typeIndex > courseIndex);
    }

    [Fact]
    public void Render_WithoutTypes_OmitsTheTypeFilter()
    {
        using var ctx = new BunitContext();

        var cut = ctx.Render<CourseFilter>(parameters => parameters
            .Add(p => p.Tags, ["cmsc-131"]));

        Assert.Empty(cut.FindAll(".material-type-chip"));
        Assert.Single(cut.FindAll(".course-filter-chip"));
    }
}
