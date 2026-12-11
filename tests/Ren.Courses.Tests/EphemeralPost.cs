using System.Text;
using YamlDotNet.Serialization;
using YamlDotNet.Serialization.NamingConventions;

namespace Ren.Courses.Tests;

/// <summary>
/// Ephemeral markdown post harness. Creates frontmatter-backed markdown
/// entirely in memory, with no fixture files on disk. Exists only for the
/// lifetime of the test that creates it.
///
/// Usage:
/// <code>
/// var post = new EphemeralPost&lt;CourseFrontMatter&gt;(new CourseFrontMatter
/// {
///     Title = "Test",
///     Published = new DateTime(2026, 3, 1),
///     Tags = new List&lt;string&gt; { "fixture-course-a" }
/// }, body: "## Hello");
///
/// var fm = post.FrontMatter; // deserialized CourseFrontMatter
/// var md = post.RawMarkdown; // "---\ntitle: Test\n..."
/// var html = post.Body;      // "## Hello"
/// </code>
/// </summary>
public class EphemeralPost<T> where T : class, new()
{
    /// <summary>Raw markdown with YAML frontmatter delimiters.</summary>
    public string RawMarkdown { get; }

    /// <summary>Deserialized frontmatter (read from RawMarkdown).</summary>
    public T FrontMatter { get; }

    /// <summary>Markdown body after the frontmatter block.</summary>
    public string Body { get; }

    /// <summary>
    /// Create an ephemeral post from a frontmatter object and optional body.
    /// Round-trips through YAML serialization/deserialization to match the
    /// BlazorStatic content pipeline.
    /// </summary>
    public EphemeralPost(T frontMatter, string body = "", bool omitNullValues = false)
    {
        Body = body;

        var builder = new SerializerBuilder()
            .WithNamingConvention(CamelCaseNamingConvention.Instance);

        if (omitNullValues)
        {
            builder = builder.ConfigureDefaultValuesHandling(DefaultValuesHandling.OmitNull);
        }

        var serializer = builder.Build();
        var yaml = serializer.Serialize(frontMatter);
        RawMarkdown = $"---\n{yaml}---\n{body}";
        FrontMatter = ParseFrontMatter(RawMarkdown);
    }

    /// <summary>
    /// Create from explicit markdown string. Useful for testing YAML edge
    /// cases (missing fields, malformed data, etc.).
    /// </summary>
    public EphemeralPost(string rawMarkdown)
    {
        RawMarkdown = rawMarkdown;
        FrontMatter = ParseFrontMatter(rawMarkdown);
        Body = ExtractBody(rawMarkdown);
    }

    /// <summary>
    /// Parse YAML frontmatter from markdown string. Expects content between
    /// leading "---" and closing "---" delimiters.
    /// </summary>
    public static T ParseFrontMatter(string markdown)
    {
        const string delimiter = "---";
        using var reader = new StringReader(markdown);

        var firstLine = reader.ReadLine()?.Trim();
        if (firstLine != delimiter)
            throw new InvalidOperationException("Markdown must start with frontmatter delimiter (---).");

        var yaml = new StringBuilder();
        string? line;
        while ((line = reader.ReadLine()) != null)
        {
            if (line.Trim() == delimiter)
                break;
            yaml.AppendLine(line);
        }

        var deserializer = new DeserializerBuilder()
            .WithNamingConvention(CamelCaseNamingConvention.Instance)
            .IgnoreUnmatchedProperties()
            .Build();

        return deserializer.Deserialize<T>(yaml.ToString()) ?? new T();
    }

    private static string ExtractBody(string markdown)
    {
        const string delimiter = "---";
        using var reader = new StringReader(markdown);

        // Skip first delimiter
        reader.ReadLine();

        // Skip YAML until closing delimiter
        string? line;
        while ((line = reader.ReadLine()) != null)
        {
            if (line.Trim() == delimiter)
                break;
        }

        // Remaining content is the body
        var body = new StringBuilder();
        while ((line = reader.ReadLine()) != null)
            body.AppendLine(line);

        return body.ToString().TrimEnd();
    }
}

/// <summary>
/// Factory helpers for creating synthetic in-memory <see cref="EphemeralPost{T}"/> instances
/// with backward-compatible optional parameters.
/// </summary>
public static class EphemeralPost
{
    /// <summary>
    /// Creates an in-memory <see cref="CourseFrontMatter"/> post using synthetic defaults
    /// and optional formal metadata fields.
    /// </summary>
    public static EphemeralPost<CourseFrontMatter> CreateCourse(
        string title = "Fixture Material",
        DateTime? published = null,
        IEnumerable<string>? tags = null,
        string? subtitle = null,
        string? lead = null,
        bool isDraft = false,
        string? materialType = null,
        string? courseTitle = null,
        string? module = null,
        string? week = null,
        int? order = null,
        string? pdfUrl = null,
        bool? hasPdf = null,
        string body = "",
        bool omitNullValues = true)
    {
        var frontMatter = new CourseFrontMatter
        {
            Title = title,
            Published = published ?? new DateTime(2026, 3, 1),
            IsDraft = isDraft,
            Tags = tags is not null ? new List<string>(tags) : new List<string> { "fixture-course-a" },
            MaterialType = materialType,
            CourseTitle = courseTitle,
            Module = module,
            Week = week,
            Order = order,
            PdfUrl = pdfUrl,
            HasPdf = hasPdf,
        };

        if (subtitle is not null)
        {
            frontMatter.Subtitle = subtitle;
        }

        if (lead is not null)
        {
            frontMatter.Lead = lead;
        }

        return new EphemeralPost<CourseFrontMatter>(frontMatter, body: body, omitNullValues: omitNullValues);
    }
}
