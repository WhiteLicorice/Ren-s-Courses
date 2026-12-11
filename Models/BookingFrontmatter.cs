using BlazorStatic;

namespace BlazorStaticMinimalBlog.Models;

public class BookingFrontmatter : IFrontMatter, IFrontMatterWithTags, ICourseTypedFrontMatter
{
    public List<string> Tags { get; set; } = new();
    public string? Type { get; set; }
    public string Name { get; set; } = "";
    public string Calendar { get; set; } = "";
    public string Desc { get; set; } = "";
}
