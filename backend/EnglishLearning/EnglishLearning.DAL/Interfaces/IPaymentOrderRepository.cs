using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.ReadModels;

namespace EnglishLearning.DAL.Interfaces;

public interface IPaymentOrderRepository
{
    Task<int> DeleteExpiredPendingOrdersAsync(
        DateTime nowUtc,
        CancellationToken cancellationToken);
    Task<string?> GetUserRoleAsync(int userId, CancellationToken cancellationToken);
    Task<PaymentOrder> CreateOrderAsync(PaymentOrder order, CancellationToken cancellationToken);
    Task UpdateCheckoutUrlAsync(
        int orderId,
        string checkoutUrl,
        CancellationToken cancellationToken);
    Task<UserPaymentOverviewDto?> GetUserOverviewAsync(
        int userId,
        CancellationToken cancellationToken);
    /// <summary>Mọi đơn đã thanh toán của người dùng, dùng để tính các gói còn hạn.</summary>
    Task<List<PaidPackageOrder>> GetPaidOrdersAsync(
        int userId,
        CancellationToken cancellationToken);
    Task<List<PaymentOrderDto>> GetUserOrdersAsync(
        int userId,
        CancellationToken cancellationToken);
    Task<List<AdminPaymentOrderDto>> GetAdminOrdersAsync(
        string? status,
        CancellationToken cancellationToken);
    Task<List<AdminPaymentOrderDto>> GetUserOrdersForAdminAsync(
        int userId,
        CancellationToken cancellationToken);
    Task<PaymentOrderHideResult> HideOrderAsync(int orderId, CancellationToken cancellationToken);
    Task<PaymentOrderReviewResult> ReviewOrderAsync(
        int orderId,
        string status,
        int reviewerUserId,
        string? note,
        DateTime reviewedAtUtc,
        CancellationToken cancellationToken);
    Task<ExternalPaymentConfirmationResult> ConfirmVnpayPaymentAsync(
        long orderCode,
        decimal amount,
        string reference,
        DateTime paidAtUtc,
        CancellationToken cancellationToken);
}

public enum PaymentOrderHideResult
{
    Hidden,
    NotFound,
    StillPending
}

public enum PaymentOrderReviewResult
{
    Updated,
    NotFound,
    Expired,
    AlreadyReviewed,
    UserNotFound
}

public enum ExternalPaymentConfirmationResult
{
    Updated,
    AlreadyProcessed,
    NotFound,
    NotPending,
    Expired,
    ProviderMismatch,
    AmountMismatch,
    DuplicateReference
}
