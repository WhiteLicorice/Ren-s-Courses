using System.Reflection;
using System.Runtime.CompilerServices;
using BlazorStatic.Services;
using BlazorStaticMinimalBlog.Components.Pages;
using Bunit;
using Microsoft.Extensions.DependencyInjection;

namespace Ren.Courses.Tests;

[Collection("BuildTimeProvider")]
public class MaterialsPageTests
{
    [Fact]
    public void TagPage_MaterialTypeChipsAndCardMarkersFollowVisibleTitles()
    {
        using var ctx = new BunitContext();
        var service = CreateServiceWithPosts([
            MaterialPost("lab-post", "Lab 1: Arrays"),
            MaterialPost("lec-post", "Lecture 1: Introduction"),
            MaterialPost("plain-post", "Reading"),
        ]);
        ctx.Services.AddSingleton(service);
        ctx.Services.AddSingleton(new CourseContentProvider(service));
        ctx.Services.AddSingleton<FrontmatterStatusService>();

        var previousShowcaseMode = BuildTimeProvider.IsShowcaseMode;
        try
        {
            BuildTimeProvider.IsShowcaseMode = true;
            var cut = ctx.Render<Materials>(parameters => parameters
                .Add(p => p.TagName, "fixture-course-a"));

            var types = cut.FindAll(".material-type-chip")
                .Select(button => button.GetAttribute("data-type"))
                .ToList();
            Assert.Equal(["lab", "lec"], types);
            Assert.Single(cut.FindAll("article[data-material-type=\"lab\"]"));
            Assert.Single(cut.FindAll("article[data-material-type=\"lec\"]"));
            Assert.Single(cut.FindAll("article:not([data-material-type])"));
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = previousShowcaseMode;
        }
    }

    [Fact]
    public void TagPage_WithoutTypedTitles_OmitsTheTypeFilter()
    {
        using var ctx = new BunitContext();
        var service = CreateServiceWithPosts([
            MaterialPost("reading-post", "Reading"),
            MaterialPost("handout-post", "Handout"),
        ]);
        ctx.Services.AddSingleton(service);
        ctx.Services.AddSingleton(new CourseContentProvider(service));
        ctx.Services.AddSingleton<FrontmatterStatusService>();

        var previousShowcaseMode = BuildTimeProvider.IsShowcaseMode;
        try
        {
            BuildTimeProvider.IsShowcaseMode = true;
            var cut = ctx.Render<Materials>(parameters => parameters
                .Add(p => p.TagName, "fixture-course-a"));

            Assert.Empty(cut.FindAll(".material-type-chip"));
            Assert.Equal(2, cut.FindAll("article:not([data-material-type])").Count);
        }
        finally
        {
            BuildTimeProvider.IsShowcaseMode = previousShowcaseMode;
        }
    }

    private static Post<CourseFrontMatter> MaterialPost(string url, string title) => new()
    {
        Url = url,
        HtmlContent = "<p>Body</p>",
        FrontMatter = new CourseFrontMatter
        {
            Title = title,
            Published = new DateTime(2026, 3, 1),
            Tags = ["fixture-course-a"],
        },
    };

    private static BlazorStaticContentService<CourseFrontMatter> CreateServiceWithPosts(
        List<Post<CourseFrontMatter>> posts)
    {
        var service = (BlazorStaticContentService<CourseFrontMatter>)
            RuntimeHelpers.GetUninitializedObject(
                typeof(BlazorStaticContentService<CourseFrontMatter>));

        var postsField = typeof(BlazorStaticContentService<CourseFrontMatter>)
            .GetField("<Posts>k__BackingField", BindingFlags.Instance | BindingFlags.NonPublic);
        postsField!.SetValue(service, posts);

        var optionsType = typeof(BlazorStaticContentService<CourseFrontMatter>).Assembly
            .GetTypes()
            .First(type => type.Name == "BlazorStaticContentOptions`1")
            .MakeGenericType(typeof(CourseFrontMatter));
        var options = RuntimeHelpers.GetUninitializedObject(optionsType);
        optionsType.GetProperty("PageUrl")!.SetValue(options, "articles");

        var tagsProperty = optionsType.GetProperty("Tags")!;
        var tags = Activator.CreateInstance(tagsProperty.PropertyType)!;
        tagsProperty.PropertyType.GetProperty("TagsPageUrl")!.SetValue(tags, "materials");
        if (tagsProperty.CanWrite)
        {
            tagsProperty.SetValue(options, tags);
        }
        else
        {
            optionsType.GetField("<Tags>k__BackingField",
                BindingFlags.Instance | BindingFlags.NonPublic)?.SetValue(options, tags);
        }

        var optionsField = typeof(BlazorStaticContentService<CourseFrontMatter>)
            .GetFields(BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public)
            .First(field => field.FieldType == optionsType);
        optionsField.SetValue(service, options);

        return service;
    }
}
