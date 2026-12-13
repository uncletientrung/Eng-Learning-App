namespace EnglishLearning.DAL.ReadModels;

public sealed record PaidPackageOrder(
    int UserId,
    string PlanCode,
    string PlanName,
    int DurationDays,
    DateTime PaidAtUtc);

public sealed class ActivePackageDto
{
    public string PlanCode { get; set; } = "";
    public string PlanName { get; set; } = "";
    public DateTime ExpiresAtUtc { get; set; }
    public IReadOnlyList<string> IncludedSkills { get; set; } = [];
}

public static class ActivePackages
{
    /// <summary>
    /// Các gói còn hạn của một người dùng, tính từ những đơn đã thanh toán.
    /// Mỗi gói có hạn riêng; mua lại đúng gói đang còn hạn thì được cộng dồn.
    /// </summary>
    public static List<ActivePackageDto> From(IEnumerable<PaidPackageOrder> paidOrders, DateTime nowUtc) =>
        paidOrders
            .GroupBy(order => order.PlanCode, StringComparer.OrdinalIgnoreCase)
            .Select(group =>
            {
                var expiresAtUtc = DateTime.MinValue;
                var latestName = group.Key;
                foreach (var order in group.OrderBy(order => order.PaidAtUtc))
                {
                    var startAtUtc = expiresAtUtc > order.PaidAtUtc ? expiresAtUtc : order.PaidAtUtc;
                    expiresAtUtc = startAtUtc.AddDays(order.DurationDays);
                    latestName = order.PlanName;
                }
                return new ActivePackageDto
                {
                    PlanCode = group.Key,
                    PlanName = latestName,
                    ExpiresAtUtc = DateTime.SpecifyKind(expiresAtUtc, DateTimeKind.Utc)
                };
            })
            .Where(package => package.ExpiresAtUtc > nowUtc)
            .OrderBy(package => package.ExpiresAtUtc)
            .ToList();
}
