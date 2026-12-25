using System.Text.Json;

namespace EnglishLearning.DAL.ReadModels;

public sealed record PaidPackageOrder(
    int UserId,
    int DurationDays,
    DateTime PaidAtUtc,
    string IncludedSkillsJson);

public sealed class ActiveSkillDto
{
    public string SkillCode { get; set; } = "";
    public DateTime ExpiresAtUtc { get; set; }
}

public static class ActiveSkills
{
    /// <summary>
    /// Các kỹ năng còn hạn của một người dùng, tính từ những đơn đã thanh toán.
    /// Mỗi đơn cộng đủ số ngày vào từng kỹ năng có trong gói: kỹ năng còn hạn thì nối tiếp,
    /// đã hết hạn thì tính lại từ lúc thanh toán.
    /// </summary>
    public static List<ActiveSkillDto> From(IEnumerable<PaidPackageOrder> paidOrders, DateTime nowUtc)
    {
        var expiries = new Dictionary<string, DateTime>(StringComparer.OrdinalIgnoreCase);
        foreach (var order in paidOrders.OrderBy(order => order.PaidAtUtc))
        {
            var skills = JsonSerializer.Deserialize<string[]>(order.IncludedSkillsJson) ?? [];
            foreach (var skill in skills.Distinct(StringComparer.OrdinalIgnoreCase))
            {
                var startAtUtc = expiries.TryGetValue(skill, out var expiresAtUtc) && expiresAtUtc > order.PaidAtUtc
                    ? expiresAtUtc
                    : order.PaidAtUtc;
                expiries[skill] = startAtUtc.AddDays(order.DurationDays);
            }
        }

        return expiries
            .Where(skill => skill.Value > nowUtc)
            .OrderBy(skill => skill.Value)
            .ThenBy(skill => skill.Key, StringComparer.Ordinal)
            .Select(skill => new ActiveSkillDto
            {
                SkillCode = skill.Key,
                ExpiresAtUtc = DateTime.SpecifyKind(skill.Value, DateTimeKind.Utc)
            })
            .ToList();
    }
}
