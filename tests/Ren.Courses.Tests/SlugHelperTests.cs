using BlazorStaticMinimalBlog.Services;

namespace Ren.Courses.Tests;

public class SlugHelperTests
{
    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("\t\r\n")]
    public void Slugify_NullOrWhitespace_ReturnsEmptyString(string? input)
    {
        Assert.Equal(string.Empty, SlugHelper.Slugify(input));
    }

    [Theory]
    [InlineData("Fixture Course Intro", "fixture-course-intro")]
    [InlineData("  Hello, World!  ", "hello-world")]
    [InlineData("Lab 01: Getting Started (2026)", "lab-01-getting-started-2026")]
    [InlineData("---already-slugged---", "already-slugged")]
    [InlineData("foo - bar", "foo-bar")]
    [InlineData("a---b   c - d", "a-b-c-d")]
    public void Slugify_ValidText_NormalizesToLowercaseHyphenSlug(string input, string expected)
    {
        Assert.Equal(expected, SlugHelper.Slugify(input));
    }
}
