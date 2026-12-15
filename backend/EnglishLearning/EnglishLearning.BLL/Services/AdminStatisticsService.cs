using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;

namespace EnglishLearning.BLL.Services;

public sealed class AdminStatisticsService(IAdminStatisticsRepository repository) : IAdminStatisticsService
{
    public const string Today = "TODAY";
    public const string Last7Days = "LAST_7_DAYS";
    public const string Month = "MONTH";
    public const string Quarters = "QUARTERS";
    public const string Year = "YEAR";

    private const int TopSize = 5;

    // Ngày, tháng được chia theo giờ Việt Nam, còn database lưu UTC.
    private static readonly TimeSpan LocalOffset = TimeSpan.FromHours(7);

    public async Task<AdminStatisticsDto> GetAsync(
        string? period,
        int? year,
        int? month,
        CancellationToken cancellationToken)
    {
        var normalized = string.IsNullOrWhiteSpace(period) ? Month : period.Trim().ToUpperInvariant();
        var (rangeLabel, buckets) = BucketsFor(normalized, DateTime.UtcNow, year, month);
        var orders = await repository.GetPaidOrdersAsync(
            buckets[0].StartUtc,
            buckets[^1].EndUtc,
            cancellationToken);
        return Build(normalized, rangeLabel, buckets, orders);
    }

    public sealed record Bucket(string Label, DateTime StartUtc, DateTime EndUtc);

    /// <summary>
    /// Các cột của biểu đồ. Năm và tháng bỏ trống thì lấy theo thời điểm <paramref name="nowUtc"/>.
    /// </summary>
    public static (string RangeLabel, IReadOnlyList<Bucket> Buckets) BucketsFor(
        string period,
        DateTime nowUtc,
        int? year = null,
        int? month = null)
    {
        var today = (nowUtc + LocalOffset).Date;
        var selectedYear = year ?? today.Year;
        var selectedMonth = month ?? today.Month;
        if (selectedYear is < 2000 or > 2100)
            throw new ArgumentException("Năm thống kê không hợp lệ.");
        if (selectedMonth is < 1 or > 12)
            throw new ArgumentException("Tháng thống kê không hợp lệ.");

        Bucket Make(string label, DateTime start, DateTime end) => new(
            label,
            DateTime.SpecifyKind(start - LocalOffset, DateTimeKind.Utc),
            DateTime.SpecifyKind(end - LocalOffset, DateTimeKind.Utc));

        switch (period)
        {
            case Today:
            {
                var hours = Enumerable.Range(0, 24)
                    .Select(hour => Make($"{hour}h", today.AddHours(hour), today.AddHours(hour + 1)))
                    .ToList();
                return ($"Hôm nay ({today:dd'/'MM'/'yyyy})", hours);
            }
            case Last7Days:
            {
                string[] names = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
                var first = today.AddDays(-6);
                var days = Enumerable.Range(0, 7)
                    .Select(index =>
                    {
                        var day = first.AddDays(index);
                        return Make($"{names[(int)day.DayOfWeek]} {day:dd'/'MM}", day, day.AddDays(1));
                    })
                    .ToList();
                return ($"7 ngày gần nhất ({first:dd'/'MM} - {today:dd'/'MM'/'yyyy})", days);
            }
            case Month:
            {
                var days = Enumerable.Range(1, DateTime.DaysInMonth(selectedYear, selectedMonth))
                    .Select(day =>
                    {
                        var start = new DateTime(selectedYear, selectedMonth, day);
                        return Make(day.ToString(), start, start.AddDays(1));
                    })
                    .ToList();
                return ($"Tháng {selectedMonth}/{selectedYear}", days);
            }
            case Quarters:
            {
                var quarters = Enumerable.Range(0, 4)
                    .Select(index =>
                    {
                        var start = new DateTime(selectedYear, index * 3 + 1, 1);
                        return Make($"Quý {index + 1}", start, start.AddMonths(3));
                    })
                    .ToList();
                return ($"4 quý của năm {selectedYear}", quarters);
            }
            case Year:
            {
                var months = Enumerable.Range(1, 12)
                    .Select(number =>
                    {
                        var start = new DateTime(selectedYear, number, 1);
                        return Make($"T{number}", start, start.AddMonths(1));
                    })
                    .ToList();
                return ($"Năm {selectedYear}", months);
            }
            default:
                throw new ArgumentException("Kỳ thống kê không hợp lệ.");
        }
    }

    public static AdminStatisticsDto Build(
        string period,
        string rangeLabel,
        IReadOnlyList<Bucket> buckets,
        IReadOnlyList<PaidOrderRecord> orders)
    {
        var revenue = orders.Sum(order => order.Amount);
        var summary = new StatisticsSummaryDto(
            revenue,
            orders.Count,
            orders.Select(order => order.UserId).Distinct().Count(),
            orders.Count == 0 ? 0 : Math.Round(revenue / orders.Count));

        var chart = buckets
            .Select(bucket =>
            {
                var inside = orders
                    .Where(order => order.PaidAtUtc >= bucket.StartUtc && order.PaidAtUtc < bucket.EndUtc)
                    .ToList();
                return new StatisticsBucketDto(bucket.Label, inside.Sum(order => order.Amount), inside.Count);
            })
            .ToList();

        var topPackages = orders
            .GroupBy(order => order.PlanCode, StringComparer.OrdinalIgnoreCase)
            .Select(group => new TopPackageDto(
                group.Key,
                group.MaxBy(order => order.PaidAtUtc)!.PlanName,
                group.Count(),
                group.Sum(order => order.Amount)))
            .OrderByDescending(package => package.OrderCount)
            .ThenByDescending(package => package.Revenue)
            .ThenBy(package => package.PlanCode, StringComparer.Ordinal)
            .Take(TopSize)
            .ToList();

        var topCustomers = orders
            .GroupBy(order => order.UserId)
            .Select(group => new TopCustomerDto(
                group.Key,
                group.First().UserName,
                group.First().Email,
                group.Count(),
                group.Sum(order => order.Amount)))
            .OrderByDescending(customer => customer.Spent)
            .ThenByDescending(customer => customer.OrderCount)
            .ThenBy(customer => customer.UserId)
            .Take(TopSize)
            .ToList();

        return new AdminStatisticsDto(period, rangeLabel, summary, chart, topPackages, topCustomers);
    }
}
