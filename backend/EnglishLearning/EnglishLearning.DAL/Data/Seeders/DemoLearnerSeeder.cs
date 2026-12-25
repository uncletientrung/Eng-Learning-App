using System.Globalization;
using EnglishLearning.DAL.Entities;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Data.Seeders;

/// <summary>
/// 15 học viên mẫu kèm lịch sử mua gói trong tháng 12/2026 và chuỗi ngày học, để trang thống kê có dữ liệu.
/// Chỉ thêm khi chưa có học viên mẫu nào, nên tài khoản mẫu admin đã xóa riêng lẻ không bị tạo lại.
/// </summary>
public static class DemoLearnerSeeder
{
    // example.com là tên miền dành riêng cho dữ liệu mẫu, không có hộp thư thật.
    private const string EmailDomain = "@example.com";

    // Mật khẩu chung của các tài khoản mẫu: Demo@123
    private const string PasswordHash =
        "AQAAAAIAAYagAAAAECYX7twjD6OHDmm1mgtYwj9C5Amz81/cycZnVCrPW3qVtg6AoeY2JT13Cpr/vq/ONg==";

    private static readonly TimeSpan VietnamOffset = TimeSpan.FromHours(7);

    public static async Task SeedAsync(
        AppDbContext context,
        CancellationToken cancellationToken = default)
    {
        var emails = Learners.Select(learner => learner.Username + EmailDomain).ToList();
        if (await context.Users.AnyAsync(user => emails.Contains(user.Email), cancellationToken))
            return;

        // Ngày học tính lùi từ hôm nay để chuỗi còn hiệu lực lúc nạp dữ liệu.
        var today = DateOnly.FromDateTime(DateTime.UtcNow + VietnamOffset);
        var users = Learners.ToDictionary(
            learner => learner.Username,
            learner => new User
            {
                Name = learner.Name,
                Role = "USER",
                Username = learner.Username,
                Password = PasswordHash,
                Email = learner.Username + EmailDomain,
                Phone = learner.Phone,
                Status = 1,
                CurrentStreak = learner.Streak,
                LastStudyDate = learner.StudiedDaysAgo is { } days ? today.AddDays(-days) : null
            });
        context.Users.AddRange(users.Values);

        var reviewerId = await context.Users
            .Where(user => user.Role == "ADMIN")
            .OrderBy(user => user.Id)
            .Select(user => (int?)user.Id)
            .FirstOrDefaultAsync(cancellationToken);
        var packages = await context.LearningPackages
            .AsNoTracking()
            .ToDictionaryAsync(package => package.Code, cancellationToken);

        // Orders xếp theo thời gian, nên hạn Premium được cộng dồn giống lúc duyệt đơn thật.
        for (var index = 0; index < Orders.Length; index++)
        {
            var seed = Orders[index];
            if (!packages.TryGetValue(seed.PlanCode, out var package))
                continue;

            var user = users[seed.Username];
            var createdAtUtc = ParseVietnamTime(seed.CreatedAt);
            var reviewedAtUtc = createdAtUtc.AddSeconds(seed.SecondsToPay);
            context.PaymentOrders.Add(new PaymentOrder
            {
                User = user,
                PlanCode = package.Code,
                PlanName = package.Name,
                DurationDays = package.DurationDays,
                Amount = package.Amount,
                TransferContent = $"ELDEMO202612{index + 1:D4}",
                Status = seed.Rejected ? PaymentOrder.RejectedStatus : PaymentOrder.PaidStatus,
                PaymentProvider = PaymentOrder.ManualProvider,
                CreatedAtUtc = createdAtUtc,
                PaidAtUtc = seed.Rejected ? null : reviewedAtUtc,
                ReviewedByUserId = reviewerId,
                ReviewNote = seed.Rejected ? "Dữ liệu mẫu: không nhận được tiền" : "Dữ liệu mẫu"
            });

            if (seed.Rejected)
                continue;

            var startAtUtc = user.PremiumExpiresAtUtc is { } expiresAtUtc && expiresAtUtc > reviewedAtUtc
                ? expiresAtUtc
                : reviewedAtUtc;
            user.PremiumPlanCode = package.Code;
            user.PremiumExpiresAtUtc = startAtUtc.AddDays(package.DurationDays);
        }

        await context.SaveChangesAsync(cancellationToken);
    }

    private static DateTime ParseVietnamTime(string value) =>
        DateTime.SpecifyKind(
            DateTime.ParseExact(value, "yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture) - VietnamOffset,
            DateTimeKind.Utc);

    private sealed record SeedLearner(
        string Name, string Username, string Phone, int Streak, int? StudiedDaysAgo);

    // CreatedAt là giờ Việt Nam.
    private sealed record SeedOrder(
        string Username, string PlanCode, string CreatedAt, int SecondsToPay, bool Rejected = false);

    private static readonly SeedLearner[] Learners =
    [
        new("Nguyễn Minh Anh", "minhanh", "0900000001", 23, 0),
        new("Trần Quốc Bảo", "quocbao", "0900000002", 12, 0),
        new("Lê Thị Cẩm Tú", "camtu", "0900000003", 7, 1),
        new("Phạm Hoàng Duy", "hoangduy", "0900000004", 31, 0),
        new("Võ Ngọc Hân", "ngochan", "0900000005", 4, 0),
        new("Đặng Gia Huy", "giahuy", "0900000006", 15, 1),
        new("Bùi Khánh Linh", "khanhlinh", "0900000007", 9, 0),
        new("Hồ Nhật Long", "nhatlong", "0900000008", 2, 0),
        new("Dương Thảo My", "thaomy", "0900000009", 18, 0),
        new("Ngô Thành Nam", "thanhnam", "0900000010", 5, 3),
        new("Lý Bảo Ngọc", "baongoc", "0900000011", 1, 0),
        new("Phan Tấn Phát", "tanphat", "0900000012", 11, 5),
        new("Huỳnh Như Quỳnh", "nhuquynh", "0900000013", 27, 1),
        new("Trương Đức Thịnh", "ducthinh", "0900000014", 3, 9),
        new("Mai Phương Uyên", "phuonguyen", "0900000015", 0, null),
    ];

    private static readonly SeedOrder[] Orders =
    [
        new("thaomy", "WRITING_1M", "2026-12-01 06:48:27", 344),
        new("minhanh", "SPEAKING_1M", "2026-12-01 23:40:05", 86),
        new("nhuquynh", "WRITING_1M", "2026-12-02 18:05:59", 159),
        new("giahuy", "READING_LISTENING_1M", "2026-12-02 19:18:55", 201),
        new("phuonguyen", "WRITING_1M", "2026-12-02 21:35:17", 252),
        new("quocbao", "SPEAKING_1M", "2026-12-03 22:05:19", 281),
        new("hoangduy", "WRITING_1M", "2026-12-03 22:09:02", 323),
        new("hoangduy", "SPEAKING_1M", "2026-12-03 22:23:24", 173),
        new("ngochan", "SPEAKING_1M", "2026-12-04 18:52:38", 370),
        new("thaomy", "WRITING_1M", "2026-12-04 21:44:53", 405),
        new("ducthinh", "SPEAKING_1M", "2026-12-05 08:15:15", 106),
        new("camtu", "READING_LISTENING_1M", "2026-12-05 16:38:55", 93),
        new("minhanh", "SPEAKING_1M", "2026-12-06 14:22:13", 240),
        new("khanhlinh", "WRITING_1M", "2026-12-06 14:54:21", 161),
        new("hoangduy", "WRITING_1M", "2026-12-06 21:05:34", 257),
        new("nhatlong", "SPEAKING_1M", "2026-12-07 09:49:49", 176, Rejected: true),
        new("thaomy", "SPEAKING_1M", "2026-12-07 21:29:01", 234),
        new("thanhnam", "WRITING_1M", "2026-12-07 21:56:38", 304),
        new("camtu", "SPEAKING_1M", "2026-12-08 07:42:18", 320),
        new("baongoc", "ALL_SKILLS_3M", "2026-12-08 08:39:45", 259),
        new("nhatlong", "ALL_SKILLS_1M", "2026-12-08 20:45:57", 211),
        new("giahuy", "READING_LISTENING_1M", "2026-12-09 20:40:18", 112),
        new("nhuquynh", "SPEAKING_1M", "2026-12-09 21:54:20", 209),
        new("phuonguyen", "WRITING_1M", "2026-12-10 18:07:16", 230),
        new("hoangduy", "SPEAKING_1M", "2026-12-10 18:40:45", 217, Rejected: true),
        new("nhuquynh", "WRITING_1M", "2026-12-10 21:56:43", 260),
        new("khanhlinh", "ALL_SKILLS_1M", "2026-12-11 00:38:08", 391),
        new("thanhnam", "READING_LISTENING_1M", "2026-12-11 16:26:16", 106),
        new("tanphat", "SPEAKING_1M", "2026-12-11 18:09:10", 407),
        new("giahuy", "READING_LISTENING_1M", "2026-12-12 16:33:20", 248, Rejected: true),
        new("thanhnam", "READING_LISTENING_1M", "2026-12-12 20:50:13", 389),
        new("nhuquynh", "ALL_SKILLS_1M", "2026-12-13 09:55:00", 285),
        new("tanphat", "SPEAKING_1M", "2026-12-13 22:37:50", 314, Rejected: true),
        new("tanphat", "SPEAKING_1M", "2026-12-14 07:14:13", 187),
        new("hoangduy", "ALL_SKILLS_1M", "2026-12-14 20:31:48", 139),
        new("quocbao", "READING_LISTENING_1M", "2026-12-15 11:08:48", 223),
        new("minhanh", "WRITING_1M", "2026-12-15 14:24:27", 58),
        new("ngochan", "ALL_SKILLS_3M", "2026-12-15 19:12:16", 370),
        new("khanhlinh", "ALL_SKILLS_1M", "2026-12-16 20:22:00", 242),
        new("minhanh", "SPEAKING_1M", "2026-12-16 22:38:17", 359),
        new("quocbao", "WRITING_1M", "2026-12-17 20:20:18", 370),
        new("phuonguyen", "ALL_SKILLS_1M", "2026-12-17 21:13:45", 397),
        new("quocbao", "WRITING_1M", "2026-12-18 09:32:42", 155),
        new("giahuy", "READING_LISTENING_1M", "2026-12-18 11:06:09", 239),
        new("minhanh", "ALL_SKILLS_6M", "2026-12-18 18:36:34", 275),
        new("thaomy", "ALL_SKILLS_3M", "2026-12-19 09:04:32", 191),
        new("ducthinh", "ALL_SKILLS_1M", "2026-12-19 13:11:46", 118),
        new("camtu", "READING_LISTENING_1M", "2026-12-19 14:58:02", 205),
    ];
}
