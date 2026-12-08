using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;

namespace EnglishLearning.BLL.Services;

public sealed class PaymentService : IPaymentService
{
    private readonly IPaymentOrderRepository _repository;

    public PaymentService(IPaymentOrderRepository repository)
    {
        _repository = repository;
    }

    public IReadOnlyList<PaymentPlanDto> GetPlans() =>
        PaymentPlanCatalog.GetPlans();

    public async Task<PaymentOrderDto?> CreateOrderAsync(
        int userId,
        CreatePaymentOrderRequestDto request,
        CancellationToken cancellationToken)
    {
        if (userId <= 0)
            throw new ArgumentException("ID người dùng không hợp lệ.");

        var planCode = request.PlanCode?.Trim();
        var plan = PaymentPlanCatalog.Find(planCode);
        if (plan is null)
            throw new ArgumentException("Gói thanh toán không hợp lệ.");

        var role = await _repository.GetUserRoleAsync(userId, cancellationToken);
        if (role is null)
            return null;
        if (string.Equals(role, "ADMIN", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Tài khoản Admin có toàn quyền và không cần mua gói.");

        var order = await _repository.CreateOrderAsync(
            new PaymentOrder
            {
                UserId = userId,
                PlanCode = plan.Code,
                PlanName = plan.Name,
                DurationDays = plan.DurationDays,
                Amount = plan.Amount,
                TransferContent = $"EL{Guid.NewGuid():N}"[..18].ToUpperInvariant(),
                Status = PaymentOrder.PendingStatus,
                CreatedAtUtc = DateTime.UtcNow
            },
            cancellationToken);

        return ToDto(order);
    }

    public async Task<UserPaymentOverviewDto?> GetMyOverviewAsync(
        int userId,
        CancellationToken cancellationToken)
    {
        if (userId <= 0)
            throw new ArgumentException("ID người dùng không hợp lệ.");

        var overview = await _repository.GetUserOverviewAsync(userId, cancellationToken);
        if (overview is null)
            return null;

        overview.AllowedSkills = overview.IsAdmin
            ? PremiumSkillCodes.All
            : overview.IsPremium
                ? PaymentPlanCatalog.GetIncludedSkills(overview.PremiumPlanCode)
                : [];
        return overview;
    }

    public async Task<List<AdminPaymentOrderDto>> GetAdminOrdersAsync(
        string? status,
        CancellationToken cancellationToken)
    {
        var normalizedStatus = string.IsNullOrWhiteSpace(status)
            ? null
            : status.Trim().ToUpperInvariant();
        if (normalizedStatus is not (null or PaymentOrder.PendingStatus or PaymentOrder.PaidStatus or PaymentOrder.RejectedStatus))
            throw new ArgumentException("Trạng thái đơn thanh toán không hợp lệ.");

        return await _repository.GetAdminOrdersAsync(normalizedStatus, cancellationToken);
    }

    public async Task<List<AdminPaymentOrderDto>> GetUserOrdersForAdminAsync(
        int userId,
        CancellationToken cancellationToken)
    {
        if (userId <= 0)
            throw new ArgumentException("ID người dùng không hợp lệ.");
        return await _repository.GetUserOrdersForAdminAsync(userId, cancellationToken);
    }

    public async Task<PaymentOrderReviewResult> ReviewOrderAsync(
        int orderId,
        ReviewPaymentOrderRequestDto request,
        int reviewerUserId,
        CancellationToken cancellationToken)
    {
        if (orderId <= 0 || reviewerUserId <= 0)
            throw new ArgumentException("ID đơn thanh toán không hợp lệ.");

        var status = request.Status?.Trim().ToUpperInvariant();
        if (status is not (PaymentOrder.PaidStatus or PaymentOrder.RejectedStatus))
            throw new ArgumentException("Trạng thái duyệt phải là PAID hoặc REJECTED.");

        var note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim();
        if (note?.Length > 500)
            throw new ArgumentException("Ghi chú đối soát tối đa 500 ký tự.");

        return await _repository.ReviewOrderAsync(
            orderId,
            status,
            reviewerUserId,
            note,
            DateTime.UtcNow,
            cancellationToken);
    }

    private static PaymentOrderDto ToDto(PaymentOrder order) => new()
    {
        Id = order.Id,
        PlanCode = order.PlanCode,
        PlanName = order.PlanName,
        Amount = order.Amount,
        DurationDays = order.DurationDays,
        TransferContent = order.TransferContent,
        Status = order.Status,
        CreatedAtUtc = order.CreatedAtUtc,
        ExpiresAtUtc = order.CreatedAtUtc.AddMinutes(PaymentOrder.PaymentWindowMinutes),
        PaidAtUtc = order.PaidAtUtc,
        ReviewNote = order.ReviewNote
    };
}
