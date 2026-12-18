using System.Globalization;
using EnglishLearning.DAL.Entities;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Data.Seeders;

public static class PaymentOrderSeeder
{
    // Chỉ thêm đơn mẫu khi bảng đang trống. Gọi sau UserSeeder vì đơn cần có user.
    // Các gói học tương ứng được chèn trong migration LearningPackages.
    public static async Task SeedAsync(
        AppDbContext context,
        CancellationToken cancellationToken = default)
    {
        if (await context.PaymentOrders.AnyAsync(cancellationToken))
            return;

        var userId = await context.Users
            .Where(user => user.Email == UserSeeder.PremiumUserEmail)
            .Select(user => (int?)user.Id)
            .FirstOrDefaultAsync(cancellationToken);
        if (userId is null)
            return;

        context.PaymentOrders.AddRange(Orders.Select(seed => new PaymentOrder
        {
            UserId = userId.Value,
            PlanCode = seed.PlanCode,
            PlanName = seed.PlanName,
            DurationDays = seed.DurationDays,
            Amount = seed.Amount,
            TransferContent = seed.TransferContent,
            Status = PaymentOrder.PaidStatus,
            PaymentProvider = PaymentOrder.ManualProvider,
            CreatedAtUtc = ParseUtc(seed.CreatedAtUtc),
            PaidAtUtc = ParseUtc(seed.PaidAtUtc),
            ReviewedByUserId = userId.Value,
            ReviewNote = "Thanh toán giả lập"
        }));

        await context.SaveChangesAsync(cancellationToken);
    }

    private static DateTime ParseUtc(string value) =>
        DateTime.Parse(value, CultureInfo.InvariantCulture,
            DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal);

    private sealed record SeedOrder(
        string PlanCode, string PlanName, int DurationDays, decimal Amount,
        string TransferContent, string CreatedAtUtc, string PaidAtUtc);

    private static readonly SeedOrder[] Orders =
    [
        new("WRITING_1M", "WRITING · 1 THÁNG", 30, 149000m, "EL169FBF6671A14C23",
            "2026-12-13 21:18:32.883302", "2026-12-13 21:18:40.112027"),
        new("WRITING_1M", "WRITING · 1 THÁNG", 30, 149000m, "EL3576E21C806A4A55",
            "2026-12-13 21:18:48.352178", "2026-12-13 21:18:59.806753"),
        new("WRITING_1M", "WRITING · 1 THÁNG", 30, 149000m, "ELD14AB1ED094B4F65",
            "2026-12-13 21:22:50.598445", "2026-12-13 21:23:02.538103"),
        new("SPEAKING_1M", "SPEAKING · 1 THÁNG", 30, 149000m, "EL8A0A65353DAE42F7",
            "2026-12-13 21:27:13.222218", "2026-12-13 21:27:30.166554"),
        new("ALL_SKILLS_3M", "ĐỦ 4 KỸ NĂNG · 3 THÁNG", 90, 699000m, "EL127927CB4C1F44CF",
            "2026-12-15 01:13:27.700206", "2026-12-15 01:13:38.235775"),
        new("WRITING_1M", "WRITING · 1 THÁNG", 30, 149000m, "ELC95948156DEE4216",
            "2026-12-16 00:39:48.518255", "2026-12-16 00:39:56.748705")
    ];
}
