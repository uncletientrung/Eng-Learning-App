using EnglishLearning.DAL.ReadModels;
using EnglishLearning.DAL.Interfaces;

namespace EnglishLearning.BLL.Interfaces;

public interface IPaymentService
{
    IReadOnlyList<PaymentPlanDto> GetPlans();
    Task<PaymentOrderDto?> CreateOrderAsync(
        int userId,
        CreatePaymentOrderRequestDto request,
        CancellationToken cancellationToken);
    Task<UserPaymentOverviewDto?> GetMyOverviewAsync(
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
        ReviewPaymentOrderRequestDto request,
        int reviewerUserId,
        CancellationToken cancellationToken);
}
