namespace EnglishLearning.DAL.ReadModels;

public sealed record PaidOrderRecord(
    DateTime PaidAtUtc,
    decimal Amount,
    int UserId,
    string UserName,
    string Email,
    string PlanCode,
    string PlanName);

public sealed record StatisticsSummaryDto(
    decimal Revenue,
    int OrderCount,
    int CustomerCount,
    decimal AverageOrderValue);

public sealed record StatisticsBucketDto(string Label, decimal Revenue, int OrderCount);

public sealed record TopPackageDto(string PlanCode, string PlanName, int OrderCount, decimal Revenue);

public sealed record TopCustomerDto(int UserId, string UserName, string Email, int OrderCount, decimal Spent);

public sealed record AdminStatisticsDto(
    string Period,
    string RangeLabel,
    StatisticsSummaryDto Summary,
    IReadOnlyList<StatisticsBucketDto> Buckets,
    IReadOnlyList<TopPackageDto> TopPackages,
    IReadOnlyList<TopCustomerDto> TopCustomers);
