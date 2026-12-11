using BlazorStatic;
using BlazorStaticMinimalBlog.Services;

namespace BlazorStaticMinimalBlog.Models
{
    public class ProjectFrontMatter : IFrontMatter, IFrontMatterWithTags, ICourseTypedFrontMatter
    {
        private int _schoolYear;

        public string Title { get; set; } = string.Empty;
        public DateTime Published { get; set; }
        public string Url { get; set; } = string.Empty;
        public List<string> Authors { get; set; } = new();
        public string Abstract { get; set; } = string.Empty;
        public string Docs { get; set; } = string.Empty;
        public string Repository { get; set; } = string.Empty;
        public string Thumbnail { get; set; } = string.Empty;
        public int SchoolYear
        {
            get => _schoolYear > 0 ? _schoolYear : BuildTimeProvider.LocalNow.Year;
            set => _schoolYear = value;
        }
        public List<string> Tags { get; set; } = new();
        public string? Type { get; set; }

        public List<ProjectAuthor> GetAuthorObjects()
        {
            return (Authors ?? Enumerable.Empty<string>())
                .Select(x => new ProjectAuthor { Name = x })
                .ToList();
        }

        public string GetSchoolYear()
        {
            // Schoolyear is always in the format of X-(X+1): e.g., 2025-2026.
            // This is unlikely to change, so we save a few bytes by doing this, shaving off build time.
            var year = SchoolYear;
            return $"{year}-{year + 1}";
        }
    }
}