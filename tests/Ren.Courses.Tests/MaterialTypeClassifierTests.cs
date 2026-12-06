namespace Ren.Courses.Tests;

public class MaterialTypeClassifierTests
{
    [Theory]
    [InlineData("Lab 1: Arrays", "lab")]
    [InlineData("Laboratory Exercise 2", "lab")]
    [InlineData("Laboratories", "lab")]
    [InlineData("Pre-lab", "lab")]
    [InlineData("CMSC 131 Lab1", "lab")]
    [InlineData("Lec 1: Introduction", "lec")]
    [InlineData("Lecture 3: Graph Theory", "lec")]
    [InlineData("Lectures", "lec")]
    [InlineData("CMSC 131 Lec1", "lec")]
    [InlineData("Lab 1 Lecture Notes", "lab")]
    [InlineData("Lecture 1: Lab Safety", "lec")]
    public void FromTitle_ReturnsTheExpectedType(string title, string expected)
    {
        Assert.Equal(expected, MaterialTypeClassifier.FromTitle(title));
    }

    [Theory]
    [InlineData("Reading")]
    [InlineData("Handout")]
    [InlineData("Collaboration")]
    [InlineData("Selection")]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData(null)]
    public void FromTitle_ReturnsNullWhenTheTitleNamesNoType(string? title)
    {
        Assert.Null(MaterialTypeClassifier.FromTitle(title));
    }
}
