namespace EnglishLearning.DAL.ReadModels;

public sealed class PaymentPlanDto
{
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public string PackageType { get; set; } = "";
    public string DisplayBadge { get; set; } = "";
    public decimal Amount { get; set; }
    public int DurationDays { get; set; }
    public IReadOnlyList<string> IncludedSkills { get; set; } = [];
    public IReadOnlyList<string> Features { get; set; } = [];
    public int DisplayOrder { get; set; }
}

public sealed class CreatePaymentOrderRequestDto
{
    public string PlanCode { get; set; } = "";
}

public sealed class ReviewPaymentOrderRequestDto
{
    public string Status { get; set; } = "";
    public string? Note { get; set; }
}

public class PaymentOrderDto
{
    public int Id { get; set; }
    public string PlanCode { get; set; } = "";
    public string PlanName { get; set; } = "";
    public decimal Amount { get; set; }
    public int DurationDays { get; set; }
    public string TransferContent { get; set; } = "";
    public string Status { get; set; } = "";
    public string PaymentProvider { get; set; } = "";
    public string? CheckoutUrl { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime ExpiresAtUtc { get; set; }
    public DateTime? PaidAtUtc { get; set; }
    public string? ReviewNote { get; set; }
}

public sealed class AdminPaymentOrderDto : PaymentOrderDto
{
    public int UserId { get; set; }
    public string UserName { get; set; } = "";
    public string Username { get; set; } = "";
    public string Email { get; set; } = "";
}

public sealed class UserPaymentOverviewDto
{
    public bool IsAdmin { get; set; }
    public bool IsPremium { get; set; }
    public IReadOnlyList<string> AllowedSkills { get; set; } = [];
    public string? PremiumPlanCode { get; set; }
    public string? PremiumPlanName { get; set; }
    public DateTime? PremiumExpiresAtUtc { get; set; }
    public List<PaymentOrderDto> Orders { get; set; } = [];
}
