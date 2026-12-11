namespace Ren.Courses.Tests;

[Collection("BuildTimeProvider")]
public class CourseFrontMatterTests
{
    // ----------------------------------------------------------------
    // 1. Legacy minimal frontmatter remains 100% backward compatible
    // ----------------------------------------------------------------
    [Fact]
    public void ParseFrontMatter_LegacyMinimalYaml_UsesSafeDefaultsForNewFields()
    {
        const string yaml = """
            ---
            title: Legacy Fixture Notes
            published: 2026-03-01
            tags: [fixture-course-a]
            ---
            Legacy markdown body.
            """;

        var post = new EphemeralPost<CourseFrontMatter>(yaml);
        var fm = post.FrontMatter;

        Assert.Equal("Legacy Fixture Notes", fm.Title);
        Assert.Equal(new DateTime(2026, 3, 1), fm.Published);
        Assert.Equal(["fixture-course-a"], fm.Tags);

        Assert.Null(fm.MaterialType);
        Assert.Null(fm.CourseTitle);
        Assert.Null(fm.Module);
        Assert.Null(fm.Week);
        Assert.Null(fm.Order);
        Assert.Null(fm.PdfUrl);
        Assert.Null(fm.HasPdf);

        Assert.Equal("material", fm.GetMaterialKind());
        Assert.Equal("Material", fm.GetMaterialTypeLabel());
        Assert.Equal("fixture-course-a", fm.GetPrimaryCourse());
        Assert.Equal("General", fm.GetSectionLabel());
    }

    [Fact]
    public void CreateCourse_WithDefaultsOnly_OmitsFormalFieldsAndReturnsSafeDefaults()
    {
        var post = EphemeralPost.CreateCourse(
            title: "Minimal Synthetic Post",
            tags: Array.Empty<string>());

        Assert.DoesNotContain("materialType:", post.RawMarkdown);
        Assert.DoesNotContain("courseTitle:", post.RawMarkdown);
        Assert.DoesNotContain("module:", post.RawMarkdown);
        Assert.DoesNotContain("week:", post.RawMarkdown);
        Assert.DoesNotContain("order:", post.RawMarkdown);
        Assert.DoesNotContain("pdfUrl:", post.RawMarkdown);
        Assert.DoesNotContain("hasPdf:", post.RawMarkdown);

        var fm = post.FrontMatter;
        Assert.Null(fm.MaterialType);
        Assert.Null(fm.CourseTitle);
        Assert.Null(fm.Module);
        Assert.Null(fm.Week);
        Assert.Null(fm.Order);
        Assert.Null(fm.PdfUrl);
        Assert.Null(fm.HasPdf);
        Assert.Equal("material", fm.GetMaterialKind());
        Assert.Equal("Material", fm.GetMaterialTypeLabel());
        Assert.Equal("General", fm.GetPrimaryCourse());
        Assert.Equal("General", fm.GetSectionLabel());
    }

    // ----------------------------------------------------------------
    // 2. Full formal frontmatter deserialization and round-trip
    // ----------------------------------------------------------------
    [Fact]
    public void ParseFrontMatter_FullFormalYaml_ParsesAllProperties()
    {
        const string yaml = """
            ---
            title: Fixture Syntax Analysis Guide
            subtitle: Recursive Descent Parsing
            lead: Synthetic guide covering grammar normalization.
            published: 2026-03-10
            tags: [fixture-course-a, parsing]
            materialType: Lecture
            courseTitle: Synthetic Programming Languages
            module: Syntax Analysis
            week: Week 9
            order: 2
            pdfUrl: /pdfs/fixture-syntax-analysis.pdf
            hasPdf: true
            ---
            ## Grammar Rules

            Synthetic body content.
            """;

        var post = new EphemeralPost<CourseFrontMatter>(yaml);
        var fm = post.FrontMatter;

        Assert.Equal("Fixture Syntax Analysis Guide", fm.Title);
        Assert.Equal("Recursive Descent Parsing", fm.Subtitle);
        Assert.Equal("Synthetic guide covering grammar normalization.", fm.Lead);
        Assert.Equal(new DateTime(2026, 3, 10), fm.Published);
        Assert.Equal(["fixture-course-a", "parsing"], fm.Tags);
        Assert.Equal("Lecture", fm.MaterialType);
        Assert.Equal("Synthetic Programming Languages", fm.CourseTitle);
        Assert.Equal("Syntax Analysis", fm.Module);
        Assert.Equal("Week 9", fm.Week);
        Assert.Equal(2, fm.Order);
        Assert.Equal("/pdfs/fixture-syntax-analysis.pdf", fm.PdfUrl);
        Assert.True(fm.HasPdf);

        Assert.Equal("lecture", fm.GetMaterialKind());
        Assert.Equal("Lecture Notes", fm.GetMaterialTypeLabel());
        Assert.Equal("fixture-course-a", fm.GetPrimaryCourse());
        Assert.Equal("Syntax Analysis", fm.GetSectionLabel());
    }

    [Fact]
    public void CreateCourse_FullFormalParameters_RoundTripsThroughYaml()
    {
        var post = EphemeralPost.CreateCourse(
            title: "Synthetic MP 1",
            published: new DateTime(2026, 3, 12),
            tags: ["fixture-course-b"],
            subtitle: "Expression Evaluator",
            lead: "Build a synthetic evaluator.",
            materialType: "Machine Problem",
            courseTitle: "Synthetic Systems Course",
            module: "Evaluation",
            week: "Week 6",
            order: 3,
            pdfUrl: "https://example.com/synthetic-mp-1.pdf",
            hasPdf: false,
            body: "## Instructions");

        var fm = post.FrontMatter;

        Assert.Equal("Synthetic MP 1", fm.Title);
        Assert.Equal("Machine Problem", fm.MaterialType);
        Assert.Equal("Synthetic Systems Course", fm.CourseTitle);
        Assert.Equal("Evaluation", fm.Module);
        Assert.Equal("Week 6", fm.Week);
        Assert.Equal(3, fm.Order);
        Assert.Equal("https://example.com/synthetic-mp-1.pdf", fm.PdfUrl);
        Assert.False(fm.HasPdf);

        Assert.Equal("mp", fm.GetMaterialKind());
        Assert.Equal("Machine Problem", fm.GetMaterialTypeLabel());
        Assert.Equal("fixture-course-b", fm.GetPrimaryCourse());
        Assert.Equal("Evaluation", fm.GetSectionLabel());
        Assert.Equal("## Instructions", post.Body);
    }

    // ----------------------------------------------------------------
    // 3. GetMaterialKind & GetMaterialTypeLabel normalization & aliases
    // ----------------------------------------------------------------
    [Theory]
    [InlineData("Lecture", "lecture", "Lecture Notes")]
    [InlineData("lec", "lecture", "Lecture Notes")]
    [InlineData("  LEC  ", "lecture", "Lecture Notes")]
    [InlineData("Lecture Notes", "lecture", "Lecture Notes")]
    [InlineData("lecture-notes", "lecture", "Lecture Notes")]
    [InlineData("lecture_notes", "lecture", "Lecture Notes")]
    [InlineData("Notes", "lecture", "Lecture Notes")]
    [InlineData("Handout", "lecture", "Lecture Notes")]
    [InlineData("Lab", "lab", "Lab Exercise")]
    [InlineData("LAB", "lab", "Lab Exercise")]
    [InlineData("Laboratory", "lab", "Lab Exercise")]
    [InlineData("Lab Exercise", "lab", "Lab Exercise")]
    [InlineData("  lab   exercise ", "lab", "Lab Exercise")]
    [InlineData("lab-exercise", "lab", "Lab Exercise")]
    [InlineData("lab_activity", "lab", "Lab Exercise")]
    [InlineData("MP", "mp", "Machine Problem")]
    [InlineData("mp", "mp", "Machine Problem")]
    [InlineData("Machine Problem", "mp", "Machine Problem")]
    [InlineData("  machine   problem  ", "mp", "Machine Problem")]
    [InlineData("machine-problem", "mp", "Machine Problem")]
    [InlineData("programming_assignment", "mp", "Machine Problem")]
    [InlineData("Exam", "exam", "Exam Review")]
    [InlineData("Exam Review", "exam", "Exam Review")]
    [InlineData("Midterm", "exam", "Exam Review")]
    [InlineData("Quiz", "exam", "Exam Review")]
    [InlineData("Slides", "slides", "Slide Deck")]
    [InlineData("Slide", "slides", "Slide Deck")]
    [InlineData("Slide Deck", "slides", "Slide Deck")]
    [InlineData("Presentation", "slides", "Slide Deck")]
    [InlineData("Reading", "reading", "Reading")]
    [InlineData("Readings", "reading", "Reading")]
    [InlineData("Reference", "reading", "Reading")]
    [InlineData("Syllabus", "reading", "Reading")]
    [InlineData("Announcement", "announcement", "Announcement")]
    [InlineData("Announcements", "announcement", "Announcement")]
    [InlineData("Notice", "announcement", "Announcement")]
    [InlineData(null, "material", "Material")]
    [InlineData("", "material", "Material")]
    [InlineData("   \t  ", "material", "Material")]
    [InlineData("Unrecognized Type", "material", "Material")]
    public void MaterialTypeHelpers_NormalizeCaseWhitespaceAndAliases(
        string? rawMaterialType,
        string expectedKind,
        string expectedLabel)
    {
        var fm = new CourseFrontMatter { MaterialType = rawMaterialType };

        Assert.Equal(expectedKind, fm.GetMaterialKind());
        Assert.Equal(expectedLabel, fm.GetMaterialTypeLabel());
    }

    // ----------------------------------------------------------------
    // 4. GetPrimaryCourse helper
    // ----------------------------------------------------------------
    [Fact]
    public void GetPrimaryCourse_ReturnsFirstNonBlankTrimmedTag()
    {
        var fm = new CourseFrontMatter
        {
            Tags = ["", "   ", "  fixture-course-a  ", "fixture-course-b"]
        };

        Assert.Equal("fixture-course-a", fm.GetPrimaryCourse());
    }

    [Fact]
    public void GetPrimaryCourse_EmptyOrWhitespaceTags_ReturnsGeneral()
    {
        var emptyFm = new CourseFrontMatter { Tags = [] };
        var blankFm = new CourseFrontMatter { Tags = ["", "   "] };
        var nullFm = new CourseFrontMatter { Tags = null! };

        Assert.Equal("General", emptyFm.GetPrimaryCourse());
        Assert.Equal("General", blankFm.GetPrimaryCourse());
        Assert.Equal("General", nullFm.GetPrimaryCourse());
    }

    // ----------------------------------------------------------------
    // 5. GetSectionLabel helper (Module > Week > General)
    // ----------------------------------------------------------------
    [Theory]
    [InlineData("Syntax Analysis", "Week 9", "Syntax Analysis")]
    [InlineData("  Lexical Analysis  ", null, "Lexical Analysis")]
    [InlineData(null, "Week 9", "Week 9")]
    [InlineData("   ", "  Week 4  ", "Week 4")]
    [InlineData(null, null, "General")]
    [InlineData("", "   ", "General")]
    public void GetSectionLabel_PrefersModuleThenWeekThenGeneral(
        string? module,
        string? week,
        string expectedSection)
    {
        var fm = new CourseFrontMatter
        {
            Module = module,
            Week = week
        };

        Assert.Equal(expectedSection, fm.GetSectionLabel());
    }

    // ----------------------------------------------------------------
    // 6. Order tie-breaker sorting within a section
    // ----------------------------------------------------------------
    [Fact]
    public void Order_SupportsSortingMaterialsWithinSection()
    {
        var materials = new[]
        {
            EphemeralPost.CreateCourse(title: "Unordered", module: "Module 1", order: null).FrontMatter,
            EphemeralPost.CreateCourse(title: "Third", module: "Module 1", order: 3).FrontMatter,
            EphemeralPost.CreateCourse(title: "First", module: "Module 1", order: 1).FrontMatter,
            EphemeralPost.CreateCourse(title: "Second", module: "Module 1", order: 2).FrontMatter,
        };

        var ordered = materials
            .OrderBy(m => m.Order ?? int.MaxValue)
            .ThenBy(m => m.Title, StringComparer.Ordinal)
            .Select(m => m.Title)
            .ToList();

        Assert.Equal(["First", "Second", "Third", "Unordered"], ordered);
    }

    // ----------------------------------------------------------------
    // 7. Synthetic site fixtures cover both formal and legacy schemas
    // ----------------------------------------------------------------
    [Fact]
    public void SiteFixtures_FormalAndLegacyMaterials_DeserializeCleanly()
    {
        var formalPath = Path.Combine(
            RepoPaths.Root,
            "tests", "fixtures", "site", "Content", "Materials", "fixture-course-a-lab1.md");
        var legacyPath = Path.Combine(
            RepoPaths.Root,
            "tests", "fixtures", "site", "Content", "Materials", "fixture-course-b-lab1.md");

        var formal = EphemeralPost<CourseFrontMatter>.ParseFrontMatter(File.ReadAllText(formalPath));
        var legacy = EphemeralPost<CourseFrontMatter>.ParseFrontMatter(File.ReadAllText(legacyPath));

        Assert.Equal("lab", formal.GetMaterialKind());
        Assert.Equal("Lab Exercise", formal.GetMaterialTypeLabel());
        Assert.Equal("fixture-course-a", formal.GetPrimaryCourse());
        Assert.Equal("Fixture Module 1", formal.GetSectionLabel());
        Assert.Equal("Week 1", formal.Week);
        Assert.Equal(1, formal.Order);
        Assert.Equal("Fixture Course A", formal.CourseTitle);

        Assert.Equal("material", legacy.GetMaterialKind());
        Assert.Equal("Material", legacy.GetMaterialTypeLabel());
        Assert.Equal("fixture-course-b", legacy.GetPrimaryCourse());
        Assert.Equal("General", legacy.GetSectionLabel());
        Assert.Null(legacy.Order);
    }

    // ----------------------------------------------------------------
    // 8. Formal course type field, CourseIdentity, and active matching
    // ----------------------------------------------------------------
    [Fact]
    public void Type_DefaultsToNull_WhenOmitted()
    {
        var fm = new CourseFrontMatter { Tags = ["fixture-197-gdd"] };

        Assert.Null(fm.Type);
        Assert.Equal("fixture-197-gdd", fm.GetBaseCourse());
        Assert.Equal("fixture-197-gdd", fm.GetPrimaryCourse());
        Assert.Equal(["fixture-197-gdd"], fm.GetCourseKeys().ToList());
    }

    [Theory]
    [InlineData(null, null)]
    [InlineData("", null)]
    [InlineData("   ", null)]
    [InlineData("---", null)]
    [InlineData("Lecture", "lec")]
    [InlineData("  lecture  ", "lec")]
    [InlineData("LEC", "lec")]
    [InlineData("Laboratory", "lab")]
    [InlineData("lab", "lab")]
    [InlineData("Recitation", "recitation")]
    [InlineData("Studio / Workshop", "studio-workshop")]
    public void CourseIdentity_NormalizeTypeSlug_HandlesStandardAndArbitraryValues(
        string? rawType,
        string? expectedSlug)
    {
        Assert.Equal(expectedSlug, CourseIdentity.NormalizeTypeSlug(rawType));
    }

    [Theory]
    [InlineData("fixture-124", null, "fixture-124", "fixture-124")]
    [InlineData("fixture-124", "Lecture", "fixture-124", "fixture-124-lec")]
    [InlineData("fixture-124", "Laboratory", "fixture-124", "fixture-124-lab")]
    [InlineData("fixture-124", "Recitation", "fixture-124", "fixture-124-recitation")]
    [InlineData("fixture-197-gdd", null, "fixture-197-gdd", "fixture-197-gdd")]
    public void GetPrimaryCourse_And_GetBaseCourse_ReflectTypeField(
        string rawTag,
        string? courseType,
        string expectedBase,
        string expectedPrimary)
    {
        var fm = new CourseFrontMatter
        {
            Tags = [rawTag],
            Type = courseType
        };

        Assert.Equal(expectedBase, fm.GetBaseCourse());
        Assert.Equal(expectedPrimary, fm.GetPrimaryCourse());
        Assert.Equal([expectedPrimary], fm.GetCourseKeys().ToList());
    }

    [Fact]
    public void ParseFrontMatter_WithTypeField_DeserializesAndBuildsEffectiveCourseKey()
    {
        const string yaml = """
            ---
            title: Fixture 124 Lab 1
            published: 2026-08-15
            tags: [fixture-124]
            type: Laboratory
            ---
            Lab body.
            """;

        var post = new EphemeralPost<CourseFrontMatter>(yaml);
        var fm = post.FrontMatter;

        Assert.Equal("Laboratory", fm.Type);
        Assert.Equal("fixture-124", fm.GetBaseCourse());
        Assert.Equal("fixture-124-lab", fm.GetPrimaryCourse());
    }

    [Fact]
    public void BuildTimeProvider_IsCourseActive_MatchesEffectiveKeyAndBareBaseTag()
    {
        var selective = BuildTimeProvider.ParseActiveCourses("fixture-124-lec,fixture-124-lab,fixture-131-lab");

        Assert.True(BuildTimeProvider.IsCourseActive(["fixture-124"], "Lecture", selective));
        Assert.True(BuildTimeProvider.IsCourseActive(["fixture-124"], "Laboratory", selective));
        Assert.True(BuildTimeProvider.IsCourseActive(["fixture-131"], "Laboratory", selective));
        Assert.False(BuildTimeProvider.IsCourseActive(["fixture-131"], "Lecture", selective));
        Assert.False(BuildTimeProvider.IsCourseActive(["fixture-124"], "Recitation", selective));

        var bareCourse = BuildTimeProvider.ParseActiveCourses("fixture-124");
        Assert.True(BuildTimeProvider.IsCourseActive(["fixture-124"], "Lecture", bareCourse));
        Assert.True(BuildTimeProvider.IsCourseActive(["fixture-124"], "Laboratory", bareCourse));
        Assert.True(BuildTimeProvider.IsCourseActive(["fixture-124"], "Recitation", bareCourse));
        Assert.True(BuildTimeProvider.IsCourseActive(["fixture-124"], null, bareCourse));
        Assert.False(BuildTimeProvider.IsCourseActive(["fixture-131"], "Laboratory", bareCourse));
    }

    [Theory]
    [InlineData("fixture-124-lec", "Lecture", "fixture-124-lec")]
    [InlineData("FIXTURE-124-LAB", "Laboratory", "FIXTURE-124-LAB")]
    [InlineData("fixture-124-recitation", "Recitation", "fixture-124-recitation")]
    [InlineData("fixture-124", "Lecture", "fixture-124-lec")]
    public void CourseIdentity_BuildCourseKey_AvoidsDoubleSuffixing(
        string baseTag,
        string courseType,
        string expectedKey)
    {
        Assert.Equal(expectedKey, CourseIdentity.BuildCourseKey(baseTag, courseType));
    }

    [Fact]
    public void NullYamlCollections_DoNotThrowAcrossProvidersAndModels()
    {
        var project = new ProjectFrontMatter { Title = "Null Authors", Authors = null! };
        Assert.Empty(project.GetAuthorObjects());

        var coursePost = new Post<CourseFrontMatter>
        {
            Url = "null-tags-course",
            FrontMatter = new CourseFrontMatter
            {
                Title = "Null Tags Course",
                Published = new DateTime(2026, 3, 1),
                Tags = null!,
            },
            HtmlContent = "<p>body</p>",
        };
        var courseProvider = new CourseContentProvider(null!);
        Assert.Single(courseProvider.GetVisiblePosts([coursePost], showcaseMode: true));

        var bookingPost = new Post<BookingFrontmatter>
        {
            Url = "null-tags-booking",
            FrontMatter = new BookingFrontmatter { Name = "General", Tags = null! },
            HtmlContent = "<p>body</p>",
        };
        var bookingProvider = new BookingContentProvider(null!);
        Assert.Single(bookingProvider.GetVisiblePosts([bookingPost], showcaseMode: false));

        var faqPost = new Post<FAQFrontmatter>
        {
            Url = "null-tags-faq",
            FrontMatter = new FAQFrontmatter
            {
                Question = "Null tags?",
                Published = new DateTime(2026, 3, 1),
                Tags = null!,
            },
            HtmlContent = "<p>body</p>",
        };
        var faqProvider = new FAQContentProvider(null!);
        Assert.Single(faqProvider.GetVisiblePosts([faqPost], showcaseMode: true));

        var eventPost = new Post<CalendarEventFrontmatter>
        {
            Url = "null-tags-event",
            FrontMatter = new CalendarEventFrontmatter { Title = "Holiday", Tags = null! },
            HtmlContent = "<p>body</p>",
        };
        Assert.Single(CalendarEventProvider.GetVisibleCustomEvents([eventPost], showcaseMode: false));
    }
}
