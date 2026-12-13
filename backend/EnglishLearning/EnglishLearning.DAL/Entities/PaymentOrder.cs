using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EnglishLearning.DAL.Entities;

[Table("payment_orders")]
public sealed class PaymentOrder
{
    public const int PaymentWindowMinutes = 10;
    public static readonly TimeSpan PaymentWindow = TimeSpan.FromMinutes(PaymentWindowMinutes);

    public const string PendingStatus = "PENDING";
    public const string PaidStatus = "PAID";
    public const string RejectedStatus = "REJECTED";
    public const string ManualProvider = "MANUAL";
    public const string VnpayProvider = "VNPAY";

    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    public int Id { get; set; }

    public int UserId { get; set; }

    [Required, StringLength(64)]
    public string PlanCode { get; set; } = "";

    [Required, StringLength(255)]
    public string PlanName { get; set; } = "";

    public int DurationDays { get; set; }

    [Column(TypeName = "decimal(18,0)")]
    public decimal Amount { get; set; }

    [Required, StringLength(32)]
    public string TransferContent { get; set; } = "";

    [Required, StringLength(20)]
    public string Status { get; set; } = PendingStatus;

    [Required, StringLength(20)]
    public string PaymentProvider { get; set; } = ManualProvider;

    [StringLength(128)]
    public string? ProviderTransactionReference { get; set; }

    [StringLength(2048)]
    public string? CheckoutUrl { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    public DateTime? PaidAtUtc { get; set; }

    public int? ReviewedByUserId { get; set; }

    [StringLength(500)]
    public string? ReviewNote { get; set; }

    /// <summary>Admin đã xóa khỏi trang quản trị. Đơn vẫn được giữ để tính quyền và lịch sử của người mua.</summary>
    public bool IsHidden { get; set; }

    public User User { get; set; } = null!;

    public User? ReviewedByUser { get; set; }
}
