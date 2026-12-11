namespace Ren.Courses.Tests;

public class CourseMetadataProviderTests
{
    [Fact]
    public void MissingDirectory_ReturnsEmptyWithoutThrowing()
    {
        var missingPath = Path.Combine(Path.GetTempPath(), $"missing-courses-{Guid.NewGuid():N}");

        var provider = new CourseMetadataProvider(missingPath);

        Assert.Empty(provider.AllMetadata);
        Assert.Null(provider.GetMetadata("fixture-101"));
        Assert.Null(provider.GetMetadata("fixture-101-lab"));
    }

    [Fact]
    public void ParsesCourseMetadataFrontmatterAndPrerequisites()
    {
        using var temp = new TempCoursesDir();
        temp.WriteFile("fixture-101.md", """
            ---
            title: "Synthetic Systems Design"
            code: "FIX 101"
            tags: [fixture-101]
            credits: 3.0
            description: >-
              Covers synthetic architecture, abstraction layers, and runtime trade-offs.
            prerequisites:
              - code: "FIX 10"
                title: "Foundations of Computing"
              - code: "FIX 20"
                title: "Discrete Structures"
            academicTerm: "1st Semester, A.Y. 2026-2027"
            schedules:
              Lecture: "MTh, 8:00 AM - 10:00 AM"
              Laboratory: "MTh, 1:00 PM - 4:00 PM"
            venues:
              Lecture: "Hall A"
              Laboratory: "Lab 3"
            ---
            """);

        var provider = new CourseMetadataProvider(temp.Path);
        var meta = provider.GetMetadata("fixture-101");

        Assert.NotNull(meta);
        Assert.Equal("Synthetic Systems Design", meta.Title);
        Assert.Equal("FIX 101", meta.Code);
        Assert.Equal(3.0, meta.Credits);
        Assert.Contains("synthetic architecture", meta.Description);
        Assert.Equal("1st Semester, A.Y. 2026-2027", meta.AcademicTerm);
        Assert.Equal(2, meta.Prerequisites.Count);
        Assert.Equal("FIX 10", meta.Prerequisites[0].Code);
        Assert.Equal("Foundations of Computing", meta.Prerequisites[0].Title);
        Assert.Equal("FIX 20", meta.Prerequisites[1].Code);
        Assert.Equal("Discrete Structures", meta.Prerequisites[1].Title);
    }

    [Fact]
    public void ComponentKey_FallsBackToBaseCourseMetadata()
    {
        using var temp = new TempCoursesDir();
        temp.WriteFile("fixture-101.md", """
            ---
            title: "Synthetic Systems Design"
            code: "FIX 101"
            tags: [fixture-101]
            credits: 3.0
            ---
            """);

        var provider = new CourseMetadataProvider(temp.Path);

        var lec = provider.GetMetadata("fixture-101-lec");
        var lab = provider.GetMetadata("fixture-101-lab");
        var custom = provider.GetMetadata("fixture-101-recitation");

        Assert.NotNull(lec);
        Assert.NotNull(lab);
        Assert.NotNull(custom);
        Assert.Equal("FIX 101", lec.Code);
        Assert.Equal("FIX 101", lab.Code);
        Assert.Equal("FIX 101", custom.Code);
    }

    [Fact]
    public void ComponentSpecificFile_TakesPrecedenceOverBaseCourseFallback()
    {
        using var temp = new TempCoursesDir();
        temp.WriteFile("fixture-101.md", """
            ---
            title: "Synthetic Systems Base"
            code: "FIX 101"
            tags: [fixture-101]
            credits: 3.0
            ---
            """);
        temp.WriteFile("fixture-101-lab.md", """
            ---
            title: "Synthetic Systems Lab Override"
            code: "FIX 101"
            tags: [fixture-101]
            type: Laboratory
            credits: 1.0
            ---
            """);

        var provider = new CourseMetadataProvider(temp.Path);

        var baseMeta = provider.GetMetadata("fixture-101");
        var lecMeta = provider.GetMetadata("fixture-101-lec");
        var labMeta = provider.GetMetadata("fixture-101-lab");

        Assert.Equal("Synthetic Systems Base", baseMeta?.Title);
        Assert.Equal("Synthetic Systems Base", lecMeta?.Title);
        Assert.Equal("Synthetic Systems Lab Override", labMeta?.Title);
        Assert.Equal(1.0, labMeta?.Credits);
    }

    [Fact]
    public void ScheduleAndVenueLookup_ResolvesComponentOrCombinedFallbackOrNull()
    {
        var meta = new CourseMetadataFrontMatter
        {
            Code = "FIX 101",
            Tags = ["fixture-101"],
            Schedules = new Dictionary<string, string>
            {
                ["Lecture"] = "MTh, 8:00 AM - 10:00 AM",
                ["Laboratory"] = "MTh, 1:00 PM - 4:00 PM",
            },
            Venues = new Dictionary<string, string>
            {
                ["Lecture"] = "Hall A",
                ["Laboratory"] = "Lab 3",
            },
        };

        Assert.Equal("MTh, 8:00 AM - 10:00 AM", meta.ResolveSchedule("Lecture"));
        Assert.Equal("MTh, 8:00 AM - 10:00 AM", meta.ResolveSchedule("lec"));
        Assert.Equal("MTh, 1:00 PM - 4:00 PM", meta.ResolveSchedule("lab"));
        Assert.Equal("Lecture: MTh, 8:00 AM - 10:00 AM | Laboratory: MTh, 1:00 PM - 4:00 PM", meta.ResolveSchedule());
        Assert.Equal("Hall A", meta.ResolveVenue("Lecture"));
        Assert.Equal("Lab 3", meta.ResolveVenue("Laboratory"));
        Assert.Equal("Lecture: Hall A | Laboratory: Lab 3", meta.ResolveVenue());

        var empty = new CourseMetadataFrontMatter { Code = "FIX 102" };
        Assert.Null(empty.ResolveSchedule());
        Assert.Null(empty.ResolveSchedule("Lecture"));
        Assert.Null(empty.ResolveVenue());
    }

    [Fact]
    public void BaseKeyComponentLabelAndChipLabels_OmitAllSuffixOnUmbrellaChips()
    {
        Assert.Equal("fixture-101", CourseMetadataProvider.GetBaseCourseKey("fixture-101-lec"));
        Assert.Equal("fixture-101", CourseMetadataProvider.GetBaseCourseKey("fixture-101-lab"));
        Assert.Equal("fixture-197-gdd", CourseMetadataProvider.GetBaseCourseKey("fixture-197-gdd"));

        Assert.Equal("Lecture", CourseMetadataProvider.ResolveComponentLabel("fixture-101-lec"));
        Assert.Equal("Laboratory", CourseMetadataProvider.ResolveComponentLabel("fixture-101-lab"));
        Assert.Null(CourseMetadataProvider.ResolveComponentLabel("fixture-101"));
        Assert.Null(CourseMetadataProvider.ResolveComponentLabel("fixture-197-gdd"));

        var meta = new CourseMetadataFrontMatter { Code = "FIX 101" };
        var umbrellaLabel = CourseMetadataProvider.FormatChipLabel("fixture-101", meta);
        Assert.Equal("FIX 101", umbrellaLabel);
        Assert.DoesNotContain("(All)", umbrellaLabel, StringComparison.OrdinalIgnoreCase);
        Assert.Equal("FIX 101 \u00B7 LEC", CourseMetadataProvider.FormatChipLabel("fixture-101-lec", meta));
        Assert.Equal("FIX 101 \u00B7 LAB", CourseMetadataProvider.FormatChipLabel("fixture-101-lab", meta));
    }

    [Fact]
    public void BuildOrderedFilterTags_PlacesUmbrellaBeforeComponentsAndPreservesUntyped()
    {
        var ordered = CourseMetadataProvider.BuildOrderedFilterTags([
            "fixture-101-lab",
            "fixture-101-lec",
            "fixture-202-lab",
            "fixture-303-elective",
        ]);

        Assert.Equal(
            ["fixture-101", "fixture-101-lec", "fixture-101-lab", "fixture-202", "fixture-202-lab", "fixture-303-elective"],
            ordered);
    }

    [Fact]
    public void GetBaseCourseKey_StripsMultiSegmentComponentSuffixes()
    {
        Assert.Equal("fixture-124", CourseMetadataProvider.GetBaseCourseKey("fixture-124-studio-workshop"));
        Assert.Equal("fixture-124", CourseMetadataProvider.GetBaseCourseKey("fixture-124-lec-lab-tutorial"));
        Assert.Equal("fixture-197-gdd", CourseMetadataProvider.GetBaseCourseKey("fixture-197-gdd-lab"));
        Assert.Equal("FIXTURE 124", CourseMetadataProvider.FormatCourseCode("fixture-124-studio-workshop"));

        var ordered = CourseMetadataProvider.BuildOrderedFilterTags([
            "fixture-124-studio-workshop",
            "fixture-124-lec",
        ]);

        Assert.Equal(
            ["fixture-124", "fixture-124-lec", "fixture-124-studio-workshop"],
            ordered);
    }

    [Fact]
    public void FilterCourseKeys_IncludesEffectiveKeyAndBaseTagWithoutDuplicates()
    {
        Assert.Equal(
            ["fixture-101-lec", "fixture-101"],
            CourseIdentity.GetFilterCourseKeys(["fixture-101"], "Lecture").ToList());
        Assert.Equal(
            ["fixture-303-elective"],
            CourseIdentity.GetFilterCourseKeys(["fixture-303-elective"], null).ToList());
    }

    [Fact]
    public void ResolveScheduleAndVenue_MissingComponent_ReturnsNullWithoutFallingBack()
    {
        var meta = new CourseMetadataFrontMatter
        {
            Code = "FIX 131",
            Tags = ["fixture-131"],
            Schedules = new Dictionary<string, string>
            {
                ["Lecture"] = "TF, 9:00 AM - 10:30 AM",
            },
            Venues = new Dictionary<string, string>
            {
                ["Lecture"] = "Hall B",
            },
        };

        Assert.Equal("TF, 9:00 AM - 10:30 AM", meta.ResolveSchedule("Lecture"));
        Assert.Null(meta.ResolveSchedule("Laboratory"));
        Assert.Null(meta.ResolveSchedule("lab"));
        Assert.Equal("Hall B", meta.ResolveVenue("Lecture"));
        Assert.Null(meta.ResolveVenue("Laboratory"));
        Assert.Null(meta.ResolveVenue("lab"));
    }

    [Fact]
    public void ResolveScheduleAndVenue_ActiveComponents_FiltersUmbrellaEntriesStrictly()
    {
        var meta = new CourseMetadataFrontMatter
        {
            Code = "FIX 131",
            Tags = ["fixture-131"],
            Schedules = new Dictionary<string, string>
            {
                ["Lecture"] = "TF, 9:00 AM - 10:30 AM",
                ["Laboratory"] = "TF, 1:00 PM - 4:00 PM",
            },
            Venues = new Dictionary<string, string>
            {
                ["Lecture"] = "Hall B",
                ["Laboratory"] = "Lab 2",
            },
        };

        Assert.Equal("TF, 1:00 PM - 4:00 PM", meta.ResolveSchedule(["Laboratory"]));
        Assert.Equal("Lab 2", meta.ResolveVenue(["Laboratory"]));
        Assert.Equal(
            "Lecture: TF, 9:00 AM - 10:30 AM | Laboratory: TF, 1:00 PM - 4:00 PM",
            meta.ResolveSchedule(["Lecture", "Laboratory"]));
        Assert.Null(meta.ResolveSchedule(["Recitation"]));
        Assert.Null(meta.ResolveVenue(["Recitation"]));
    }

    [Fact]
    public void PrefixFallback_RestrictedToRecognizedComponentSuffixes()
    {
        using var temp = new TempCoursesDir();
        temp.WriteFile("fixture-197.md", """
            ---
            title: "Special Topics Base"
            code: "FIXTURE 197"
            tags: [fixture-197]
            ---
            """);
        temp.WriteFile("fixture-124.md", """
            ---
            title: "Programming Languages"
            code: "FIXTURE 124"
            tags: [fixture-124]
            ---
            """);

        var provider = new CourseMetadataProvider(temp.Path);

        Assert.NotNull(provider.GetMetadata("fixture-197"));
        Assert.NotNull(provider.GetMetadata("fixture-197-lab"));
        Assert.Null(provider.GetMetadata("fixture-197-gdd"));
        Assert.Null(provider.GetMetadata("fixture-197-gdd-lab"));
        Assert.NotNull(provider.GetMetadata("fixture-124-studio-workshop"));
    }

    [Fact]
    public void NullYamlCollections_DeserializeSafelyWithoutNullReference()
    {
        using var temp = new TempCoursesDir();
        temp.WriteFile("fixture-nulls.md", """
            ---
            title: "Null Collections Course"
            code: "FIX 199"
            tags:
            prerequisites:
            ---
            """);

        var provider = new CourseMetadataProvider(temp.Path);
        var meta = provider.GetMetadata("fix-199");

        Assert.NotNull(meta);
        Assert.NotNull(meta.Tags);
        Assert.Empty(meta.Tags);
        Assert.NotNull(meta.Prerequisites);
        Assert.Empty(meta.Prerequisites);
    }

    private sealed class TempCoursesDir : IDisposable
    {
        public string Path { get; }

        public TempCoursesDir()
        {
            Path = System.IO.Path.Combine(System.IO.Path.GetTempPath(), $"courses-test-{Guid.NewGuid():N}");
            Directory.CreateDirectory(Path);
        }

        public void WriteFile(string name, string content)
        {
            File.WriteAllText(System.IO.Path.Combine(Path, name), content);
        }

        public void Dispose()
        {
            if (Directory.Exists(Path))
            {
                Directory.Delete(Path, recursive: true);
            }
        }
    }
}
