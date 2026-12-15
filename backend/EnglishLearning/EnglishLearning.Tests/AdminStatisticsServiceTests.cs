using EnglishLearning.BLL.Services;
using EnglishLearning.DAL.ReadModels;
using Xunit;

namespace EnglishLearning.Tests;

public sealed class AdminStatisticsServiceTests
{
    // Thứ Tư 16/12/2026, 10:00 giờ Việt Nam.
    private static readonly DateTime Now = new(2026, 12, 16, 3, 0, 0, DateTimeKind.Utc);

    [Fact]
    public void Last7Days_EndsToday()
    {
        var (_, buckets) = AdminStatisticsService.BucketsFor(AdminStatisticsService.Last7Days, Now);

        Assert.Equal(7, buckets.Count);
        Assert.Equal("T5 10/12", buckets[0].Label);
        Assert.Equal(new DateTime(2026, 12, 9, 17, 0, 0, DateTimeKind.Utc), buckets[0].StartUtc);
        Assert.Equal("T4 16/12", buckets[6].Label);
    }

    [Fact]
    public void Today_HasOneColumnPerLocalHour()
    {
        var (label, buckets) = AdminStatisticsService.BucketsFor(AdminStatisticsService.Today, Now);

        Assert.Equal("Hôm nay (16/12/2026)", label);
        Assert.Equal(24, buckets.Count);
        Assert.Equal(new DateTime(2026, 12, 15, 17, 0, 0, DateTimeKind.Utc), buckets[0].StartUtc);
        Assert.Equal(new DateTime(2026, 12, 16, 17, 0, 0, DateTimeKind.Utc), buckets[^1].EndUtc);
    }

    [Theory]
    [InlineData(AdminStatisticsService.Month, null, null, 31, "1", "31")]
    [InlineData(AdminStatisticsService.Month, 2028, 2, 29, "1", "29")]
    [InlineData(AdminStatisticsService.Quarters, null, null, 4, "Quý 1", "Quý 4")]
    [InlineData(AdminStatisticsService.Year, 2025, null, 12, "T1", "T12")]
    public void Periods_HaveExpectedColumns(string period, int? year, int? month, int count, string first, string last)
    {
        var (_, buckets) = AdminStatisticsService.BucketsFor(period, Now, year, month);

        Assert.Equal(count, buckets.Count);
        Assert.Equal(first, buckets[0].Label);
        Assert.Equal(last, buckets[^1].Label);
    }

    [Fact]
    public void InvalidMonth_IsRejected() =>
        Assert.Throws<ArgumentException>(
            () => AdminStatisticsService.BucketsFor(AdminStatisticsService.Month, Now, 2026, 13));

    [Fact]
    public void UnknownPeriod_IsRejected() =>
        Assert.Throws<ArgumentException>(() => AdminStatisticsService.BucketsFor("DECADE", Now));

    [Fact]
    public void Build_SumsOrdersIntoLocalMonthAndRanksTops()
    {
        var (label, buckets) = AdminStatisticsService.BucketsFor(AdminStatisticsService.Year, Now);
        PaidOrderRecord Order(int userId, string code, decimal amount, DateTime paidAtUtc) =>
            new(paidAtUtc, amount, userId, $"User {userId}", $"u{userId}@example.com", code, code);

        var result = AdminStatisticsService.Build(AdminStatisticsService.Year, label, buckets,
        [
            // 30/11 18:00 UTC đã là ngày 01/12 ở Việt Nam.
            Order(1, "SPEAKING_1M", 100, new DateTime(2026, 11, 30, 18, 0, 0, DateTimeKind.Utc)),
            Order(1, "SPEAKING_1M", 100, new DateTime(2026, 12, 2, 0, 0, 0, DateTimeKind.Utc)),
            Order(2, "ALL_SKILLS_1M", 500, new DateTime(2026, 3, 2, 0, 0, 0, DateTimeKind.Utc))
        ]);

        Assert.Equal(new StatisticsSummaryDto(700, 3, 2, 233), result.Summary);
        Assert.Equal(new StatisticsBucketDto("T12", 200, 2), result.Buckets[11]);
        Assert.Equal(0, result.Buckets[10].OrderCount);
        Assert.Equal("SPEAKING_1M", result.TopPackages[0].PlanCode);
        Assert.Equal(2, result.TopCustomers[0].UserId);
    }
}
