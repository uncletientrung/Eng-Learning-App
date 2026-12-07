using EnglishLearning.DAL.ReadModels;

namespace EnglishLearning.BLL.Services;

public static class PremiumSkillCodes
{
    public const string Speaking = "SPEAKING";
    public const string Writing = "WRITING";
    public const string Translation = "TRANSLATION";
    public const string Reading = "READING";
    public const string Listening = "LISTENING";

    public static IReadOnlyList<string> All { get; } =
    [
        Speaking,
        Writing,
        Translation,
        Reading,
        Listening
    ];
}

public static class PaymentPlanCatalog
{
    private static readonly PaymentPlanDto[] Plans =
    [
        new() { Code = "SPEAKING_1M", Name = "SPEAKING · 1 THÁNG", Amount = 149000, DurationDays = 30 },
        new() { Code = "WRITING_1M", Name = "WRITING · 1 THÁNG", Amount = 149000, DurationDays = 30 },
        new() { Code = "READING_LISTENING_1M", Name = "READING + LISTENING · 1 THÁNG", Amount = 199000, DurationDays = 30 },
        new() { Code = "ALL_SKILLS_1M", Name = "ĐỦ 4 KỸ NĂNG · 1 THÁNG", Amount = 299000, DurationDays = 30 },
        new() { Code = "ALL_SKILLS_3M", Name = "ĐỦ 4 KỸ NĂNG · 3 THÁNG", Amount = 699000, DurationDays = 90 },
        new() { Code = "ALL_SKILLS_6M", Name = "ĐỦ 4 KỸ NĂNG · 6 THÁNG", Amount = 1111111, DurationDays = 180 }
    ];

    public static IReadOnlyList<PaymentPlanDto> GetPlans() =>
        Plans.Select(Copy).ToArray();

    public static PaymentPlanDto? Find(string? code) =>
        Plans.FirstOrDefault(plan =>
            string.Equals(plan.Code, code, StringComparison.OrdinalIgnoreCase)) is { } plan
                ? Copy(plan)
                : null;

    public static IReadOnlyList<string> GetIncludedSkills(string? planCode) =>
        planCode?.Trim().ToUpperInvariant() switch
        {
            "SPEAKING_1M" => [PremiumSkillCodes.Speaking],
            "WRITING_1M" => [PremiumSkillCodes.Writing, PremiumSkillCodes.Translation],
            "READING_LISTENING_1M" => [PremiumSkillCodes.Reading, PremiumSkillCodes.Listening],
            "ALL_SKILLS_1M" or "ALL_SKILLS_3M" or "ALL_SKILLS_6M" => PremiumSkillCodes.All,
            _ => []
        };

    public static bool HasSkillAccess(string? planCode, string skillCode) =>
        GetIncludedSkills(planCode).Contains(skillCode, StringComparer.OrdinalIgnoreCase);

    private static PaymentPlanDto Copy(PaymentPlanDto plan) => new()
    {
        Code = plan.Code,
        Name = plan.Name,
        Amount = plan.Amount,
        DurationDays = plan.DurationDays
    };
}
