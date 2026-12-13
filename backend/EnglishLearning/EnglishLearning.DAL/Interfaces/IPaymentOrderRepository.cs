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
    Task<List<PaymentOrderDto>> GetUserOrdersAsync(
        int userId,
        CancellationToken cancellationToken);
    Task<List<AdminPaymentOrderDto>> GetAdminOrdersAsync(
        string? status,
        CancellationToken cancellationToken);
    Task<List<AdminPaymentOrderDto>> GetUserOrdersForAdminAsync(
        int userId,
        CancellationToken cancellationToken);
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
