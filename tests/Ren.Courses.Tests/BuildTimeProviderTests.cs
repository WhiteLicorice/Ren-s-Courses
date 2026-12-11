namespace Ren.Courses.Tests;

[Collection("BuildTimeProvider")]
public class BuildTimeProviderTests
{
    // ----------------------------------------------------------------
    // 1. Tag matching is case-insensitive
    // ----------------------------------------------------------------
    [Fact]
    public void IsCourseActive_TagMatch_IsCaseInsensitive()
    {
        Assert.True(BuildTimeProvider.IsCourseActive(["FIXTURE-COURSE-A"]));
        Assert.True(BuildTimeProvider.IsCourseActive(["fixture-course-a"]));
    }

    // ----------------------------------------------------------------
    // 2. Tag not in the active set returns false
    // ----------------------------------------------------------------
    [Fact]
    public void IsCourseActive_UnknownTag_ReturnsFalse()
    {
        Assert.False(BuildTimeProvider.IsCourseActive(["fixture-course-c"]));
    }

    // ----------------------------------------------------------------
    // 3. Empty tag list returns false
    // ----------------------------------------------------------------
    [Fact]
    public void IsCourseActive_EmptyTags_ReturnsFalse()
    {
        Assert.False(BuildTimeProvider.IsCourseActive([]));
    }

    // ----------------------------------------------------------------
    // 4. Any matching tag is enough
    // ----------------------------------------------------------------
    [Fact]
    public void IsCourseActive_AnyTagMatches_ReturnsTrue()
    {
        Assert.True(BuildTimeProvider.IsCourseActive(["fixture-course-c", "fixture-course-a"]));
    }

    // ----------------------------------------------------------------
    // 5. ActiveCourses contains exactly the fixture courses
    // ----------------------------------------------------------------
    [Fact]
    public void ActiveCourses_ContainsFixtureCoursesOnly()
    {
        Assert.True(BuildTimeProvider.ActiveCourses.Contains("fixture-course-a"));
        Assert.True(BuildTimeProvider.ActiveCourses.Contains("fixture-course-b"));
        Assert.False(BuildTimeProvider.ActiveCourses.Contains("fixture-course-c"));
    }

    // ================================================================
    // ParseActiveCourses (direct unit tests — no static-ctor re-run)
    // ================================================================

    // ----------------------------------------------------------------
    // 6. Null or empty env var yields an empty set
    // ----------------------------------------------------------------
    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void ParseActiveCourses_NullOrEmpty_ReturnsEmptySet(string? raw)
    {
        var result = BuildTimeProvider.ParseActiveCourses(raw);

        Assert.Empty(result);
    }

    // ----------------------------------------------------------------
    // 7. Comma-separated values split and trim
    // ----------------------------------------------------------------
    [Fact]
    public void ParseActiveCourses_CommaSeparated_TrimsAndSplits()
    {
        var result = BuildTimeProvider.ParseActiveCourses("  fixture-course-a , fixture-course-b ,fixture-course-c  ");

        Assert.Equal(3, result.Count);
        Assert.Contains("fixture-course-a", result);
        Assert.Contains("fixture-course-b", result);
        Assert.Contains("fixture-course-c", result);
    }

    // ----------------------------------------------------------------
    // 8. Empty entries are dropped
    // ----------------------------------------------------------------
    [Fact]
    public void ParseActiveCourses_EmptyEntries_Dropped()
    {
        var result = BuildTimeProvider.ParseActiveCourses("fixture-course-a,,fixture-course-b,");

        Assert.Equal(2, result.Count);
        Assert.Contains("fixture-course-a", result);
        Assert.Contains("fixture-course-b", result);
    }

    // ----------------------------------------------------------------
    // 9. Matching is case-insensitive
    // ----------------------------------------------------------------
    [Fact]
    public void ParseActiveCourses_Matching_IsCaseInsensitive()
    {
        var result = BuildTimeProvider.ParseActiveCourses("FIXTURE-COURSE-A");

        Assert.Contains("fixture-course-a", result);
        Assert.Contains("FIXTURE-COURSE-A", result);
    }

    // ----------------------------------------------------------------
    // 10. Offset-less STATIC_GEN_TIME is parsed as UTC
    // ----------------------------------------------------------------
    [Fact]
    public void TryParseStaticGenTime_WithoutOffset_ProducesUtcKind()
    {
        var ok = BuildTimeProvider.TryParseStaticGenTime("2026-03-15T10:00:00", out var parsed);

        Assert.True(ok);
        Assert.Equal(DateTimeKind.Utc, parsed.Kind);
        Assert.Equal(new DateTime(2026, 3, 15, 10, 0, 0, DateTimeKind.Utc), parsed);
    }

    [Fact]
    public void TryParseStaticGenTime_WithExplicitOffset_ConvertsToUtcKind()
    {
        var ok = BuildTimeProvider.TryParseStaticGenTime("2026-03-15T18:00:00+08:00", out var parsed);

        Assert.True(ok);
        Assert.Equal(DateTimeKind.Utc, parsed.Kind);
        Assert.Equal(new DateTime(2026, 3, 15, 10, 0, 0, DateTimeKind.Utc), parsed);
    }
}
