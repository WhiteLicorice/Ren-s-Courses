using System.Net;
using System.Text;
namespace Ren.Courses.Tests;

[Collection("BuildTimeProvider")]
public class HolidaysProviderTests
{
    [Fact]
    public void CalculateEasterSunday_2026_ReturnsApril5()
    {
        DateTime easter = HolidaysProvider.CalculateEasterSunday(2026);

        Assert.Equal(new DateTime(2026, 4, 5), easter);
    }

    [Fact]
    public void CalculateEasterSunday_2025_ReturnsApril20()
    {
        DateTime easter = HolidaysProvider.CalculateEasterSunday(2025);

        Assert.Equal(new DateTime(2025, 4, 20), easter);
    }

    [Fact]
    public void CalculateEasterSunday_2024_ReturnsMarch31()
    {
        DateTime easter = HolidaysProvider.CalculateEasterSunday(2024);

        Assert.Equal(new DateTime(2024, 3, 31), easter);
    }

    [Fact]
    public void CalculateEasterSunday_2027_ReturnsMarch28()
    {
        DateTime easter = HolidaysProvider.CalculateEasterSunday(2027);

        Assert.Equal(new DateTime(2027, 3, 28), easter);
    }

    [Fact]
    public void CalculateFallbackHolidays_2026_ContainsAllFixedDateHolidays()
    {
        var provider = new HolidaysProvider();
        var holidays = provider.CalculateFallbackHolidays(2026);

        var expectedDates = new[]
        {
            new DateTime(2026, 1, 1),
            new DateTime(2026, 1, 23),
            new DateTime(2026, 2, 25),
            new DateTime(2026, 4, 9),
            new DateTime(2026, 5, 1),
            new DateTime(2026, 6, 12),
            new DateTime(2026, 8, 21),
            new DateTime(2026, 11, 1),
            new DateTime(2026, 11, 2),
            new DateTime(2026, 11, 30),
            new DateTime(2026, 12, 8),
            new DateTime(2026, 12, 25),
            new DateTime(2026, 12, 30),
            new DateTime(2026, 12, 31)
        };

        foreach (var date in expectedDates)
        {
            Assert.Contains(holidays, h => h.Date == date);
        }
    }

    [Fact]
    public void CalculateFallbackHolidays_2026_NationalHeroesDay_IsLastMondayOfAugust()
    {
        var provider = new HolidaysProvider();
        var holidays = provider.CalculateFallbackHolidays(2026);

        var heroesDays = holidays.Where(h => h.Name == "National Heroes Day").ToList();
        var heroesDay = Assert.Single(heroesDays);
        Assert.Equal(DayOfWeek.Monday, heroesDay.Date.DayOfWeek);
        Assert.Equal(8, heroesDay.Date.Month);
        Assert.Equal(31, heroesDay.Date.Day);
    }

    [Fact]
    public void CalculateFallbackHolidays_2026_HolyWeek_AlignsWithEaster()
    {
        var provider = new HolidaysProvider();
        var holidays = provider.CalculateFallbackHolidays(2026);
        DateTime easter = HolidaysProvider.CalculateEasterSunday(2026);

        Assert.Contains(holidays, h => h.Date == easter.AddDays(-3) && h.Name == "Maundy Thursday");
        Assert.Contains(holidays, h => h.Date == easter.AddDays(-2) && h.Name == "Good Friday");
        Assert.Contains(holidays, h => h.Date == easter.AddDays(-1) && h.Name == "Black Saturday");
        Assert.Contains(holidays, h => h.Date == easter && h.Name == "Easter Sunday");
    }

    [Fact]
    public void CalculateFallbackHolidays_2026_FixedHolidays_HaveCorrectNames()
    {
        var provider = new HolidaysProvider();
        var holidays = provider.CalculateFallbackHolidays(2026);

        var expected = new Dictionary<DateTime, string>
        {
            { new(2026, 1, 1), "New Year's Day" },
            { new(2026, 1, 23), "First Philippine Republic Day" },
            { new(2026, 2, 25), "EDSA Revolution Anniversary" },
            { new(2026, 4, 9), "Araw ng Kagitingan" },
            { new(2026, 5, 1), "Labor Day" },
            { new(2026, 6, 12), "Independence Day" },
            { new(2026, 8, 21), "Ninoy Aquino Day" },
            { new(2026, 11, 1), "All Saints' Day" },
            { new(2026, 11, 2), "All Souls' Day" },
            { new(2026, 11, 30), "Bonifacio Day" },
            { new(2026, 12, 8), "Feast of Immaculate Conception" },
            { new(2026, 12, 25), "Christmas Day" },
            { new(2026, 12, 30), "Rizal Day" },
            { new(2026, 12, 31), "Last Day of the Year" }
        };

        foreach (var (date, name) in expected)
        {
            Assert.Contains(holidays, h => h.Date == date && h.Name == name);
        }
    }

    // ---- GetHolidaysForRange boundary behavior ----

    [Fact]
    public void GetHolidaysForRange_EndDateIsExclusive_DoesNotLeakNextDayHoliday()
    {
        var provider = new HolidaysProvider(new[]
        {
            new Holiday { Date = new DateTime(2026, 12, 30), Name = "Synthetic Rizal Day" },
            new Holiday { Date = new DateTime(2026, 12, 31), Name = "Synthetic Year End" },
            new Holiday { Date = new DateTime(2027, 1, 1), Name = "Synthetic New Year" }
        });

        var result = provider
            .GetHolidaysForRange(new DateTime(2026, 8, 1), new DateTime(2027, 1, 1))
            .ToList();

        Assert.Equal(2, result.Count);
        Assert.Equal(new DateTime(2026, 12, 30), result[0].Date);
        Assert.Equal(new DateTime(2026, 12, 31), result[1].Date);
        Assert.DoesNotContain(result, h => h.Date == new DateTime(2027, 1, 1));
    }

    [Fact]
    public void GetHolidaysForRange_StartDateIsInclusive_ExcludesPriorDay()
    {
        var provider = new HolidaysProvider(new[]
        {
            new Holiday { Date = new DateTime(2026, 7, 31), Name = "Synthetic Prior Day" },
            new Holiday { Date = new DateTime(2026, 8, 1), Name = "Synthetic Start Day" },
            new Holiday { Date = new DateTime(2026, 8, 21), Name = "Synthetic Mid Month" }
        });

        var result = provider
            .GetHolidaysForRange(new DateTime(2026, 8, 1), new DateTime(2026, 9, 1))
            .ToList();

        Assert.Equal(2, result.Count);
        Assert.DoesNotContain(result, h => h.Date == new DateTime(2026, 7, 31));
        Assert.Equal(new DateTime(2026, 8, 1), result[0].Date);
        Assert.Equal(new DateTime(2026, 8, 21), result[1].Date);
    }

    [Fact]
    public void GetHolidaysForRange_SingleDayHalfOpenWindow_ReturnsOnlyMatchingDay()
    {
        var provider = new HolidaysProvider(new[]
        {
            new Holiday { Date = new DateTime(2026, 8, 20), Name = "Before" },
            new Holiday { Date = new DateTime(2026, 8, 21), Name = "Target" },
            new Holiday { Date = new DateTime(2026, 8, 22), Name = "After" }
        });

        var result = provider
            .GetHolidaysForRange(new DateTime(2026, 8, 21), new DateTime(2026, 8, 22))
            .ToList();

        var holiday = Assert.Single(result);
        Assert.Equal("Target", holiday.Name);
    }

    [Fact]
    public void GetHolidaysForRange_EmptyWhenStartEqualsEnd()
    {
        var provider = new HolidaysProvider(new[]
        {
            new Holiday { Date = new DateTime(2026, 8, 21), Name = "Boundary Holiday" }
        });

        var result = provider
            .GetHolidaysForRange(new DateTime(2026, 8, 21), new DateTime(2026, 8, 21))
            .ToList();

        Assert.Empty(result);
    }

    [Fact]
    public void GetHolidaysForRange_OrdersResultsChronologically()
    {
        var provider = new HolidaysProvider(new[]
        {
            new Holiday { Date = new DateTime(2026, 11, 30), Name = "Third" },
            new Holiday { Date = new DateTime(2026, 8, 21), Name = "First" },
            new Holiday { Date = new DateTime(2026, 11, 1), Name = "Second" }
        });

        var result = provider
            .GetHolidaysForRange(new DateTime(2026, 8, 1), new DateTime(2026, 12, 1))
            .Select(h => h.Name)
            .ToList();

        Assert.Equal(new[] { "First", "Second", "Third" }, result);
    }

    [Fact]
    public void GetHolidaysForRange_PhtTermWindow_ExcludesNextYearNewYearsDay()
    {
        var fallback = new HolidaysProvider();
        var seeded = fallback.CalculateFallbackHolidays(2026)
            .Concat(fallback.CalculateFallbackHolidays(2027));
        var provider = new HolidaysProvider(seeded);

        DateTime localStart = TimeZoneInfo.ConvertTimeFromUtc(
            BuildTimeProvider.ParseTermDate("2026-08-01"),
            BuildTimeProvider.LocalTimeZone);
        DateTime localEndExclusive = TimeZoneInfo.ConvertTimeFromUtc(
            BuildTimeProvider.ParseTermDate("2026-12-31").AddDays(1),
            BuildTimeProvider.LocalTimeZone);

        var result = provider.GetHolidaysForRange(localStart, localEndExclusive).ToList();

        Assert.Contains(result, h => h.Date == new DateTime(2026, 12, 31) && h.Name == "Last Day of the Year");
        Assert.DoesNotContain(result, h => h.Date == new DateTime(2027, 1, 1));
    }

    [Fact]
    public async Task InitializeAsync_CrossYearTerm_FetchesBoth2025And2026Holidays()
    {
        Assert.True(BuildTimeProvider.TryParseStaticGenTime("2026-01-05T00:00:00Z", out var utcNow));
        var localNow = TimeZoneInfo.ConvertTimeFromUtc(utcNow, BuildTimeProvider.LocalTimeZone);
        var localTermStart = TimeZoneInfo.ConvertTimeFromUtc(
            BuildTimeProvider.ParseTermDate("2025-08-01"),
            BuildTimeProvider.LocalTimeZone);
        var localTermEnd = TimeZoneInfo.ConvertTimeFromUtc(
            BuildTimeProvider.ParseTermDate("2026-01-15").AddDays(1),
            BuildTimeProvider.LocalTimeZone);

        var requestedUrls = new List<string>();
        using var handler = new StubHolidayHandler(uri =>
        {
            requestedUrls.Add(uri.AbsoluteUri);
            var year = uri.AbsoluteUri.Contains("/2025/") ? 2025
                : uri.AbsoluteUri.Contains("/2026/") ? 2026
                : 2027;
            var json = year switch
            {
                2025 => "[{\"date\":\"2025-12-25\",\"localName\":\"Christmas Day\",\"name\":\"Christmas Day\"}]",
                2026 => "[{\"date\":\"2026-01-01\",\"localName\":\"New Year's Day\",\"name\":\"New Year's Day\"}]",
                _ => "[{\"date\":\"2027-01-01\",\"localName\":\"New Year's Day\",\"name\":\"New Year's Day\"}]"
            };
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(json, Encoding.UTF8, "application/json")
            };
        });
        using var client = new HttpClient(handler);

        var provider = new HolidaysProvider();
        await provider.InitializeAsync(localNow, localTermStart, localTermEnd, client);

        Assert.Contains(requestedUrls, url => url.EndsWith("/2025/PH", StringComparison.Ordinal));
        Assert.Contains(requestedUrls, url => url.EndsWith("/2026/PH", StringComparison.Ordinal));

        var termHolidays = provider.GetHolidaysForRange(localTermStart, localTermEnd).ToList();
        Assert.Contains(termHolidays, h => h.Date == new DateTime(2025, 12, 25));
        Assert.Contains(termHolidays, h => h.Date == new DateTime(2026, 1, 1));
    }

    [Fact]
    public void GetTargetYears_SpansFutureTermAndGuardsRange()
    {
        var years = HolidaysProvider.GetTargetYears(
            new DateTime(2026, 3, 15),
            new DateTime(2027, 8, 1),
            new DateTime(2028, 1, 16));

        Assert.Equal([2026, 2027, 2028], years);
    }

    private sealed class StubHolidayHandler(Func<Uri, HttpResponseMessage> responder) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            Task.FromResult(responder(request.RequestUri!));
    }
}
