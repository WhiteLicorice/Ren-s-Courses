using System.Text.Json;
using BlazorStaticMinimalBlog.Components;

namespace BlazorStaticMinimalBlog.Services;

public class MenuConfigService
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public List<MenuItem> Items { get; }

    public MenuConfigService(string menuFilePath)
    {
        var json = File.ReadAllText(menuFilePath);
        var items = JsonSerializer.Deserialize<List<MenuItemJson>>(json, JsonOptions) ?? [];

        Items = items.Select(i => new MenuItem(i.Name, i.Link, ParseIcon(i.Icon), i.Target)).ToList();
    }

    private static Svg.Icons? ParseIcon(string? icon) =>
        Enum.TryParse<Svg.Icons>(icon, ignoreCase: true, out var parsed) ? parsed : null;
}

public record MenuItem(string Name, string Link, Svg.Icons? Icon, string Target);

public class MenuItemJson
{
    public string Name { get; set; } = "";
    public string Link { get; set; } = "";
    public string? Icon { get; set; }
    public string Target { get; set; } = "_self";
}
