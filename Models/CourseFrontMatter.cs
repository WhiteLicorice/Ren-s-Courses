using BlazorStatic;

namespace BlazorStaticMinimalBlog.Models;

public class CourseFrontMatter : MarkdownFrontMatter, IFrontMatter, IFrontMatterWithTags
{
    /// <summary>
    /// The filterable type inferred from the title. Null means the title names
    /// no lab or lecture, so the card stays visible until a type is selected.
    /// </summary>
    public string? MaterialTypeKey => MaterialTypeClassifier.FromTitle(Title);
}
